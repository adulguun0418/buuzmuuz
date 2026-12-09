// Draws windows/src/buuz.ico from web/public/favicon.svg, so the input method has the
// same dumpling logo as the web app. Needs Node and Chrome or Edge (used to render the SVG):
//   node windows/scripts/make-icon.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import zlib from 'node:zlib';

const here = path.dirname(fileURLToPath(import.meta.url));
const SVG = path.join(here, '..', '..', 'web', 'public', 'favicon.svg');
const OUT = path.join(here, '..', 'src', 'buuz.ico');
const SIZES = [16, 20, 24, 32, 40, 48, 64, 256];
const GAP = 8;

const browsers = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const browser = browsers.find((p) => fs.existsSync(p));
if (!browser) throw new Error('Chrome or Edge not found; set CHROME to its path');

// One page with the logo at every size side by side, rendered by the browser at each
// size (sharper than scaling one big image down), on a transparent background.
const svg = fs.readFileSync(SVG);
const src = `data:image/svg+xml;base64,${svg.toString('base64')}`;
let x = 0;
const slots = SIZES.map((size) => {
  const slot = { size, x };
  x += size + GAP;
  return slot;
});
const width = x;
const height = Math.max(...SIZES) + GAP;
const html = `<!DOCTYPE html><html><body style="margin:0;background:transparent">${slots
  .map(({ size, x }) => `<img src="${src}" width="${size}" height="${size}" style="position:absolute;left:${x}px;top:0">`)
  .join('')}</body></html>`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'buuz-icon-'));
try {
  const page = path.join(tmp, 'icon.html');
  const shot = path.join(tmp, 'icon.png');
  fs.writeFileSync(page, html);
  execFileSync(browser, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--default-background-color=00000000',
    `--user-data-dir=${path.join(tmp, 'profile')}`,
    `--window-size=${width},${height}`,
    `--screenshot=${shot}`,
    pathToFileURL(page).href,
  ], { stdio: 'ignore' });
  const sheet = decodePng(fs.readFileSync(shot));
  const images = slots.map(({ size, x }) => crop(sheet, x, 0, size));
  fs.writeFileSync(OUT, ico(images));
  console.log('wrote', path.resolve(OUT));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

function crop(img, x0, y0, size) {
  const data = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    img.data.copy(data, y * size * 4, ((y0 + y) * img.width + x0) * 4, ((y0 + y) * img.width + x0 + size) * 4);
  }
  return { width: size, height: size, data };
}

// Sizes under 256 as 32-bit bitmaps (read by everything), 256 as PNG (the usual way).
function ico(images) {
  const blobs = images.map((img) => (img.width >= 256 ? encodePng(img) : dib(img)));
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach((img, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(img.width % 256, e);
    header.writeUInt8(img.height % 256, e + 1);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(blobs[i].length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += blobs[i].length;
  });
  return Buffer.concat([header, ...blobs]);
}

function dib({ width, height, data }) {
  const maskStride = Math.ceil(width / 32) * 4;
  const info = Buffer.alloc(40);
  info.writeUInt32LE(40, 0);
  info.writeInt32LE(width, 4);
  info.writeInt32LE(height * 2, 8); // colour rows + mask rows
  info.writeUInt16LE(1, 12);
  info.writeUInt16LE(32, 14);
  info.writeUInt32LE(width * height * 4 + maskStride * height, 20);
  const pixels = Buffer.alloc(width * height * 4);
  const mask = Buffer.alloc(maskStride * height);
  for (let y = 0; y < height; y++) {
    const row = height - 1 - y; // bottom-up
    for (let x = 0; x < width; x++) {
      const s = (y * width + x) * 4;
      const d = (row * width + x) * 4;
      pixels[d] = data[s + 2];
      pixels[d + 1] = data[s + 1];
      pixels[d + 2] = data[s];
      pixels[d + 3] = data[s + 3];
      if (data[s + 3] === 0) mask[row * maskStride + (x >> 3)] |= 0x80 >> (x & 7);
    }
  }
  return Buffer.concat([info, pixels, mask]);
}

function decodePng(buf) {
  let pos = 8;
  let width, height, colorType, bitDepth, interlace;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    const body = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      bitDepth = body[8];
      colorType = body[9];
      interlace = body[12];
    } else if (type === 'IDAT') idat.push(body);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (bitDepth !== 8 || colorType !== 6 || interlace !== 0) {
    throw new Error(`screenshot is not 8-bit RGBA (depth ${bitDepth}, colour type ${colorType})`);
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const data = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= 4 ? data[y * stride + i - 4] : 0;
      const b = y > 0 ? data[(y - 1) * stride + i] : 0;
      const c = i >= 4 && y > 0 ? data[(y - 1) * stride + i - 4] : 0;
      let v = line[i];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      data[y * stride + i] = v & 0xff;
    }
  }
  return { width, height, data };
}

function encodePng({ width, height, data }) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) data.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  const chunk = (type, body) => {
    const out = Buffer.alloc(12 + body.length);
    out.writeUInt32BE(body.length, 0);
    out.write(type, 4, 'latin1');
    body.copy(out, 8);
    out.writeUInt32BE(zlib.crc32(out.subarray(4, 8 + body.length)), 8 + body.length);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
