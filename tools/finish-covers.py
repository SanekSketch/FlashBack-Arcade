"""Turn raw gameplay screenshots into 1024x640 cover.jpg files.

Reads PNGs from RAW_DIR (default: %TEMP%/flashback-covers-raw) named <game-id>.png,
center-crops each to 16:10 and writes games/<folder>/cover.jpg.
Blank or uniform screenshots are skipped (the old cover stays).
Usage: python tools/finish-covers.py [--all]
"""
import json
import os
import sys
import tempfile
from urllib.parse import unquote

from PIL import Image, ImageStat

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.environ.get("RAW_DIR") or os.path.join(tempfile.gettempdir(), "flashback-covers-raw")
W, H = 1024, 640
MIN_STDDEV = 8  # skip near-uniform frames (blank/black/white)

sys.stdout.reconfigure(encoding="utf-8")


def main():
    data = json.load(open(os.path.join(ROOT, "games", "games.json"), encoding="utf-8"))
    by_id = {g["id"]: g for g in data["games"]}
    all_mode = "--all" in sys.argv[1:]
    done = skipped = 0

    for name in sorted(os.listdir(RAW_DIR)):
        if not name.endswith(".png"):
            continue
        gid = name[:-4]
        g = by_id.get(gid)
        if not g or not g.get("cover"):
            continue
        src = os.path.join(RAW_DIR, name)
        im = Image.open(src).convert("RGB")
        if im.width < 200 or im.height < 120:
            print("skip (tiny)", gid)
            skipped += 1
            continue
        st = ImageStat.Stat(im.convert("L"))
        if st.stddev[0] < MIN_STDDEV or (st.mean[0] > 245 and st.stddev[0] < 10):
            print("skip (blank) %s stddev=%.1f" % (gid, st.stddev[0]))
            skipped += 1
            continue
        # Trim uniform letterbox borders (black/white/gray bars) around the frame.
        gray = im.convert("L")
        w, h = gray.size
        px = gray.load()
        def row_uniform(y):
            vals = [px[x, y] for x in range(0, w, 4)]
            return max(vals) - min(vals) < 16
        def col_uniform(x):
            vals = [px[x, y] for y in range(0, h, 4)]
            return max(vals) - min(vals) < 16
        top, bottom, left, right = 0, h - 1, 0, w - 1
        while top < bottom and row_uniform(top):
            top += 1
        while bottom > top and row_uniform(bottom):
            bottom -= 1
        while left < right and col_uniform(left):
            left += 1
        while right > left and col_uniform(right):
            right -= 1
        if right - left > 80 and bottom - top > 60:
            im = im.crop((left, top, right + 1, bottom + 1))

        # Center-crop to 16:10, then scale to 1024x640.
        target = W / H
        ratio = im.width / im.height
        if ratio > target:
            nw = int(round(im.height * target))
            x0 = (im.width - nw) // 2
            im = im.crop((x0, 0, x0 + nw, im.height))
        elif ratio < target:
            nh = int(round(im.width / target))
            y0 = (im.height - nh) // 2
            im = im.crop((0, y0, im.width, y0 + nh))
        im = im.resize((W, H), Image.LANCZOS)
        out = os.path.join(ROOT, unquote(g["cover"]))
        im.save(out, "JPEG", quality=85, optimize=True)
        print("cover %s (%d KB)" % (gid, os.path.getsize(out) // 1024))
        done += 1

    print("covers written: %d, skipped: %d" % (done, skipped))


if __name__ == "__main__":
    main()
