#!/usr/bin/env python3
"""Draws the app icon and the Android TV banner (the picture on the TV home screen).
Needs Pillow:  python3 tools/make-art.py
Writes app/src/main/res/drawable-xxhdpi/ic_launcher.png (192x192) and drawable-xhdpi/banner.png (640x360)."""
import os
from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'src', 'main', 'res')
INK = (18, 6, 2)
BROWN = (43, 20, 8)
GOLD = (242, 184, 75)
GRID = (184, 109, 30)
SYRUP = (184, 72, 13)
BUTTER = (255, 240, 154)
YELLOW = (255, 210, 63)
PINK = (255, 111, 145)


def font(size):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
              '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def waffle(size, scale=4):
    """A square waffle with syrup and a pat of butter, drawn big and shrunk for smooth edges."""
    s = size * scale
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pad = int(s * 0.04)
    rad = int(s * 0.17)
    d.rounded_rectangle([pad, pad, s - pad, s - pad], rad, fill=INK)
    b = int(s * 0.035)
    inner = [pad + b, pad + b, s - pad - b, s - pad - b]
    d.rounded_rectangle(inner, rad - b, fill=GOLD)
    mask = Image.new('L', (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle(inner, rad - b, fill=255)
    grid = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    g = ImageDraw.Draw(grid)
    cell = (inner[2] - inner[0]) / 4
    lw = max(2, int(s * 0.04))
    for i in range(1, 4):
        x = inner[0] + cell * i
        y = inner[1] + cell * i
        g.rectangle([x - lw / 2, inner[1], x + lw / 2, inner[3]], fill=GRID)
        g.rectangle([inner[0], y - lw / 2, inner[2], y + lw / 2], fill=GRID)
    grid.putalpha(ImageChops.multiply(grid.getchannel('A'), mask))
    im = Image.alpha_composite(im, grid)
    d = ImageDraw.Draw(im)
    cx, cy = s / 2, s / 2
    d.ellipse([cx - s * 0.30, cy - s * 0.26, cx + s * 0.30, cy + s * 0.27], fill=SYRUP)
    bw, bh = s * 0.17, s * 0.12
    d.rounded_rectangle([cx - bw, cy - bh, cx + bw, cy + bh], int(s * 0.03), fill=BUTTER, outline=INK, width=max(2, int(s * 0.012)))
    return im.resize((size, size), Image.LANCZOS)


def banner():
    w, h = 640, 360
    im = Image.new('RGB', (w, h), BROWN)
    d = ImageDraw.Draw(im)
    for x in range(0, w, 48):
        d.line([(x, 0), (x, h)], fill=(58, 30, 12), width=3)
    for y in range(0, h, 48):
        d.line([(0, y), (w, y)], fill=(58, 30, 12), width=3)
    wf = waffle(230).rotate(8, resample=Image.BICUBIC, expand=True)
    im.paste(wf, (18, (h - wf.size[1]) // 2), wf)
    size = 112
    while ImageDraw.Draw(im).textlength('Waffle', font=font(size)) > 345:   # keep it inside the picture
        size -= 4
    f = font(size)
    for text, color, y, x in (('Waffle', YELLOW, 50, 262), ('On', PINK, 170, 330)):
        d.text((x + 5, y + 5), text, font=f, fill=INK, stroke_width=8, stroke_fill=INK)
        d.text((x, y), text, font=f, fill=color, stroke_width=8, stroke_fill=INK)
    return im


if __name__ == '__main__':
    os.makedirs(os.path.join(ROOT, 'drawable-xxhdpi'), exist_ok=True)
    os.makedirs(os.path.join(ROOT, 'drawable-xhdpi'), exist_ok=True)
    waffle(192).save(os.path.join(ROOT, 'drawable-xxhdpi', 'ic_launcher.png'))
    banner().save(os.path.join(ROOT, 'drawable-xhdpi', 'banner.png'))
    print('wrote icon and banner')
