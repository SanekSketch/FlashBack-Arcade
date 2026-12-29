"""Make retro title-card covers for games that have game.json but no cover.jpg.
Usage: python tools/make-covers.py
"""
import json
import os
import re
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = "games"
W, H = 1024, 640
FONT_DIRS = ["C:/Windows/Fonts", "/usr/share/fonts/truetype/dejavu", "/Library/Fonts"]


def find_font(*names):
    for name in names:
        for d in FONT_DIRS:
            p = os.path.join(d, name)
            if os.path.exists(p):
                return p
    return None


F_TITLE = find_font("impact.ttf", "DejaVuSans-Bold.ttf", "arialbd.ttf")
F_BOLD = find_font("arialbd.ttf", "DejaVuSans-Bold.ttf")
F_REG = find_font("arial.ttf", "DejaVuSans.ttf")


def hex_rgb(h):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(c1, c2):
    img = Image.new("RGB", (W, H))
    px = img.load()
    for y in range(H):
        for x in range(W):
            t = (x / W * 0.45 + y / H * 0.55)
            px[x, y] = mix(c1, c2, t)
    return img


def decorative(img, c1):
    d = ImageDraw.Draw(img, "RGBA")
    light = mix(c1, (255, 255, 255), 0.55)
    # soft diagonal stripes
    for i in range(-H, W + H, 42):
        d.polygon([(i, 0), (i + 16, 0), (i + 16 - H, H), (i - H, H)], fill=light + (16,))
    # glow circles
    d.ellipse([W - 330, -160, W + 120, 290], fill=light + (34,))
    d.ellipse([-160, H - 240, 260, H + 180], fill=(0, 0, 0, 40))
    return img


def vignette(img):
    mask = Image.new("L", (W, H), 0)
    md = ImageDraw.Draw(mask)
    md.rectangle([0, H * 0.55, W, H], fill=150)
    mask = mask.filter(ImageFilter.GaussianBlur(120))
    dark = Image.new("RGB", (W, H), (4, 8, 20))
    return Image.composite(dark, img, mask)


def wrap_title(draw, title, font, max_w):
    words = title.replace(":", " ").split()
    lines, cur = [], ""
    for w in words:
        test = (cur + " " + w).strip()
        if draw.textlength(test, font=font) <= max_w or not cur:
            cur = test
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def make_cover(folder, meta):
    c1 = hex_rgb((meta.get("colors") or ["#5c6bc0", "#263238"])[0])
    c2 = hex_rgb((meta.get("colors") or ["#5c6bc0", "#263238"])[1])
    img = gradient(c1, c2)
    img = decorative(img, c1)
    img = vignette(img)
    d = ImageDraw.Draw(img)

    title = (meta.get("title") or folder).upper()
    # pick font size so 1-3 lines fit
    size = 132
    max_w = W - 120
    while size > 40:
        f = ImageFont.truetype(F_TITLE, size)
        lines = wrap_title(d, title, f, max_w)
        if len(lines) <= 3 and all(d.textlength(l, font=f) <= max_w for l in lines):
            break
        size -= 6
    line_h = int(size * 1.08)
    block_h = line_h * len(lines)
    y = (H - block_h) // 2 - 18

    # title shadow + stroke
    for i, line in enumerate(lines):
        w = d.textlength(line, font=f)
        x = (W - w) / 2
        d.text((x + 5, y + 7), line, font=f, fill=(0, 0, 0, 160), stroke_width=8, stroke_fill=(0, 0, 0, 160))
        d.text((x, y), line, font=f, fill=(255, 214, 64), stroke_width=7, stroke_fill=(255, 255, 255))
        y += line_h

    # meta line
    parts = [str(meta["year"]) if meta.get("year") else "", meta.get("genre") or ""]
    sub = "  •  ".join(p for p in parts if p).upper()
    if sub:
        fs = ImageFont.truetype(F_BOLD, 30)
        sw = d.textlength(sub, font=fs)
        pad_x, pad_y = 22, 8
        bx0, by0 = (W - sw) / 2 - pad_x, y + 22
        bx1, by1 = (W + sw) / 2 + pad_x, y + 22 + 44
        d.rounded_rectangle([bx0, by0, bx1, by1], radius=22, fill=(20, 28, 48, 215), outline=(255, 196, 60, 255), width=3)
        d.text(((W - sw) / 2 + 1, by0 + pad_y + 1), sub, font=fs, fill=(0, 0, 0, 180))
        d.text(((W - sw) / 2, by0 + pad_y), sub, font=fs, fill=(255, 226, 120))

    # footer brand
    fb = ImageFont.truetype(F_BOLD, 22)
    brand = "FLASHBACK ARCADE"
    bw = d.textlength(brand, font=fb)
    d.text(((W - bw) / 2 + 2, H - 46), brand, font=fb, fill=(0, 0, 0))
    d.text(((W - bw) / 2, H - 48), brand, font=fb, fill=(255, 255, 255))

    out = os.path.join(ROOT, folder, "cover.jpg")
    img.save(out, "JPEG", quality=88, optimize=True)


def main():
    made = 0
    for folder in sorted(os.listdir(ROOT)):
        d = os.path.join(ROOT, folder)
        if not os.path.isdir(d):
            continue
        meta_p = os.path.join(d, "game.json")
        if not os.path.exists(meta_p) or os.path.exists(os.path.join(d, "cover.jpg")):
            continue
        with open(meta_p, encoding="utf-8-sig") as fh:
            meta = json.load(fh)
        make_cover(folder, meta)
        made += 1
        print("cover:", folder)
    print(f"covers made: {made}")


if __name__ == "__main__":
    main()
