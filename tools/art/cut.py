#!/usr/bin/env python3
"""Key out the flat green background of isolated assets, trim, resize and write WebP.
usage: python3 tools/art/cut.py <src_dir> <out_dir> [max_px=512] name1 name2 ...
"""
import sys, pathlib
from PIL import Image, ImageFilter
import numpy as np

def key_green(img):
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # greenness: how much green exceeds the other two channels
    green = g - np.maximum(r, b)
    alpha = np.clip(1 - (green - 20) / 90, 0, 1)           # >=110 greenness → transparent, <=20 → opaque
    # despill: pull green down to the max of r,b where it dominates (soft edges)
    spill = np.clip(g - np.maximum(r, b), 0, None) * (alpha < 1)
    a[..., 1] = g - spill
    out = np.dstack([a.clip(0, 255).astype(np.uint8), (alpha * 255).astype(np.uint8)])
    return Image.fromarray(out, 'RGBA')

def main():
    src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
    maxpx = int(sys.argv[3]); names = sys.argv[4:]
    for n in names:
        p = src / f'{n}.png'
        if not p.exists(): print('missing', n); continue
        im = key_green(Image.open(p))
        # soften the alpha edge one pixel
        al = im.getchannel('A').filter(ImageFilter.GaussianBlur(0.6)); im.putalpha(al)
        bbox = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
        if bbox: im = im.crop(bbox)
        im.thumbnail((maxpx, maxpx), Image.LANCZOS)
        # square canvas so icons align
        s = max(im.size); canvas = Image.new('RGBA', (s, s), (0, 0, 0, 0)); canvas.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
        canvas.save(out / f'{n}.webp', 'WEBP', quality=90, method=6)
        print(n, canvas.size, (out / f'{n}.webp').stat().st_size // 1024, 'KB')

if __name__ == '__main__': main()
