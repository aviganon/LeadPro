#!/usr/bin/env python3
"""Resize opaque scenes (backgrounds, city cards, boards) and write WebP.
usage: python3 tools/art/pack.py <src_dir> <out_dir> <max_w> name1 name2 ...
"""
import sys, pathlib
from PIL import Image
src, out, maxw = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), int(sys.argv[3]); out.mkdir(parents=True, exist_ok=True)
for n in sys.argv[4:]:
    p = src / f'{n}.png'
    if not p.exists(): print('missing', n); continue
    im = Image.open(p).convert('RGB')
    if im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(out / f'{n}.webp', 'WEBP', quality=82, method=6); print(n, im.size, (out / f'{n}.webp').stat().st_size // 1024, 'KB')
