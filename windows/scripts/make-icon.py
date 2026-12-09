"""Draws windows/src/buuz.ico: a white "Б" on a blue rounded square.
Needs Pillow:  python -m pip install pillow   then   python windows/scripts/make-icon.py
"""
import os
from PIL import Image, ImageDraw, ImageFont

FONT = os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts", "segoeuib.ttf")
OUT = os.path.join(os.path.dirname(__file__), "..", "src", "buuz.ico")
SIZES = [16, 20, 24, 32, 40, 48, 64, 256]


def draw(size):
    scale = 4  # draw large, then downsample for smooth edges
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=s * 0.18, fill=(11, 92, 173, 255))
    font = ImageFont.truetype(FONT, int(s * 0.78))
    l, t, r, b = d.textbbox((0, 0), "Б", font=font)
    d.text(((s - (r - l)) / 2 - l, (s - (b - t)) / 2 - t), "Б", font=font, fill="white")
    return img.resize((size, size), Image.LANCZOS)


images = [draw(n) for n in SIZES]
images[-1].save(OUT, format="ICO", sizes=[(n, n) for n in SIZES], append_images=images[:-1])
print("wrote", os.path.abspath(OUT))
