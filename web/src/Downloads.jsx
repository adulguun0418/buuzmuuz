import { useEffect, useState } from 'react';

const REPO = 'adulguun0418/buuzmuuz';
const RELEASES = `https://github.com/${REPO}/releases/latest`;

// The mac zip keeps its name across releases, so GitHub's latest/download link always works.
// The Windows installer's name carries the version, so its link is looked up from the latest
// release; until that answers (or if it fails), the button opens the release page.
const PLATFORMS = [
  {
    id: 'windows',
    name: 'Windows',
    req: 'Windows 10, 11 · .exe',
    asset: /^Buuzmuuz-Setup-.*\.exe$/,
    fallback: RELEASES,
    Icon: WindowsIcon,
  },
  {
    id: 'mac',
    name: 'macOS',
    req: 'macOS 11+ · .zip',
    asset: /^Buuzmuuz-mac\.zip$/,
    fallback: `${RELEASES}/download/Buuzmuuz-mac.zip`,
    Icon: AppleIcon,
  },
];

function detectOS() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod|Android/i.test(ua)) return null;
  if (/Windows/i.test(ua)) return 'windows';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'mac';
  return null;
}

function useLatestRelease() {
  const [release, setRelease] = useState(null);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && setRelease(data))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);
  return release;
}

export default function Downloads() {
  const release = useLatestRelease();
  const [os] = useState(detectOS);

  return (
    <section className="downloads panel" aria-labelledby="downloads-title">
      <div className="downloads-text">
        <h2 id="downloads-title">Компьютертээ суулгах</h2>
        <p>
          Ямар ч програмд латинаар бичээд кириллээр гаргана.
          {release?.tag_name && <span className="version">{release.tag_name}</span>}
        </p>
      </div>
      <div className="downloads-buttons">
        {PLATFORMS.map(({ id, name, req, asset, fallback, Icon }) => {
          const file = release?.assets?.find((a) => asset.test(a.name));
          return (
            <a
              key={id}
              className={`download ${os === id ? 'primary' : ''}`}
              href={file?.browser_download_url ?? fallback}
              rel="noopener"
            >
              <Icon />
              <span className="download-label">
                <span className="download-name">{name}-д татах</span>
                <span className="download-req">{req}</span>
              </span>
            </a>
          );
        })}
      </div>
      <p className="downloads-note">
        macOS: zip-ээ задлаад тэр хавтсанд Terminal нээж <code>bash install.sh</code> гэж ажиллуулна.
      </p>
    </section>
  );
}

function WindowsIcon() {
  return (
    <svg className="download-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M3 3h8.5v8.5H3zM12.5 3H21v8.5h-8.5zM3 12.5h8.5V21H3zM12.5 12.5H21V21h-8.5z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg className="download-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
      />
    </svg>
  );
}
