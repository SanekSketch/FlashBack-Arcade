"""Extract the largest embedded bitmap (real game art) from SWF files.

Usage: python tools/extract-swf-art.py <swf> <out.png> [--top N]
Handles uncompressed (FWS) and zlib (CWS) SWFs.
Supports DefineBitsJPEG2/JPEG3/JPEG4 and DefineBitsLossless/Lossless2 bitmaps.
With --top N saves the N largest candidates as <out>_1.png, <out>_2.png, ...
"""
import io
import os
import struct
import sys
import zlib
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")


def swf_tags(data):
    if data[:3] == b"CWS":
        data = data[:8] + zlib.decompress(data[8:])
    elif data[:3] != b"FWS":
        return []
    if len(data) < 17:
        return []
    # Skip RECT
    pos_bits = 8 * 8

    def readbits(pos, n):
        val = 0
        for _ in range(n):
            byte = data[pos // 8]
            bit = (byte >> (7 - (pos % 8))) & 1
            val = (val << 1) | bit
            pos += 1
        return val, pos

    nbits, pos_bits = readbits(pos_bits, 5)
    pos_bits += 4 * nbits
    pos_bits = (pos_bits + 7) // 8 * 8
    pos = pos_bits // 8 + 4  # frameRate(2) + frameCount(2)
    tags = []
    while pos + 2 <= len(data):
        header = struct.unpack_from("<H", data, pos)[0]
        pos += 2
        code = header >> 6
        length = header & 0x3F
        if length == 63:
            if pos + 4 > len(data):
                break
            length = struct.unpack_from("<I", data, pos)[0]
            pos += 4
        body = data[pos:pos + length]
        pos += length
        if code == 0:
            break
        tags.append((code, body))
    return tags


def decode_jpeg(code, body):
    if code == 21 and len(body) > 2:      # DefineBitsJPEG2
        jpeg = body[2:]
    elif code == 35 and len(body) > 6:    # DefineBitsJPEG3
        off = struct.unpack_from("<I", body, 2)[0]
        jpeg = body[6:6 + off]
    elif code == 90 and len(body) > 8:    # DefineBitsJPEG4
        off = struct.unpack_from("<I", body, 2)[0]
        jpeg = body[8:8 + off]
    else:
        return None
    if not jpeg or jpeg[:2] != b"\xff\xd8":
        return None
    try:
        return Image.open(io.BytesIO(jpeg)).convert("RGB")
    except Exception:
        return None


def decode_lossless(code, body):
    if len(body) < 7:
        return None
    _, fmt, w, h = struct.unpack_from("<HBHH", body, 0)
    p = 7
    alpha = code == 36  # DefineBitsLossless2 has alpha
    if fmt == 3:
        if p >= len(body):
            return None
        count = body[p] + 1
        p += 1
        entry = 4 if alpha else 3
        pal = body[p:p + count * entry]
        p += count * entry
        try:
            raw = zlib.decompress(body[p:])
        except Exception:
            return None
        stride = (w + 3) & ~3
        idx = Image.frombytes("P", (w, h), raw[:stride * h])
        # PIL palette is RGB; rebuild with alpha (ignored for plain RGB output)
        rgb = bytearray(count * 3)
        for i in range(count):
            o = i * entry
            if alpha:
                a, r, g, b = pal[o], pal[o + 1], pal[o + 2], pal[o + 3]
                rgb[i * 3:i * 3 + 3] = bytes((r, g, b))
            else:
                rgb[i * 3:i * 3 + 3] = pal[o:o + 3]
        idx.putpalette(bytes(rgb))
        return idx.convert("RGB")
    if fmt == 5:
        try:
            raw = zlib.decompress(body[p:])
        except Exception:
            return None
        if alpha:
            try:
                return Image.frombytes("RGBA", (w, h), raw[:w * h * 4]).convert("RGB")
            except Exception:
                return None
        try:
            return Image.frombytes("RGB", (w, h), raw[:w * h * 3])
        except Exception:
            return None
    return None


def extract_all(swf_path, limit=3):
    with open(swf_path, "rb") as f:
        data = f.read()
    found = []
    for code, body in swf_tags(data):
        im = None
        if code in (21, 35, 90):
            im = decode_jpeg(code, body)
        elif code in (20, 36):
            im = decode_lossless(code, body)
        if im is not None:
            found.append(im)
    # Keep the largest images (by pixel area), removing exact duplicates by size.
    found.sort(key=lambda i: i.width * i.height, reverse=True)
    return found[:limit]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    top = 1
    if "--top" in sys.argv:
        top = int(sys.argv[sys.argv.index("--top") + 1])
    args = [a for a in args if not a.isdigit()]
    if len(args) < 2:
        print(__doc__)
        return
    swf, out = args[0], args[1]
    imgs = extract_all(swf, top)
    if not imgs:
        print("no bitmap in", swf)
        return
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    base, ext = os.path.splitext(out)
    for i, im in enumerate(imgs):
        path = out if i == 0 else f"{base}_{i + 1}{ext}"
        im.save(path)
        print(swf, "->", im.size, path)


if __name__ == "__main__":
    main()
