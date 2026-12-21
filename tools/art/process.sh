#!/bin/sh
# Turn raw generations into web assets: isolated objects -> keyed transparent WebP, scenes -> resized WebP.
# usage: PY=/path/to/python-with-pillow-numpy sh tools/art/process.sh
set -e
PY=${PY:-python3}
RAW=tools/art/raw; OUT=public/art
names() { ls "$RAW" | grep -E "$1" | sed 's/\.png$//' | tr '\n' ' '; }
ISO=$(names '^(owl|ico|reward|sprite)_'); [ -n "$ISO" ] && $PY tools/art/cut.py $RAW $OUT 512 $ISO
ISL=$(names '^island_'); [ -n "$ISL" ] && $PY tools/art/pack.py $RAW $OUT 1280 $ISL
BIG=$(names '^(hero|bg_student)_'); [ -n "$BIG" ] && $PY tools/art/pack.py $RAW $OUT 1920 $BIG
TEX=$(names '^bg_(paper|blueprint)'); [ -n "$TEX" ] && $PY tools/art/pack.py $RAW $OUT 512 $TEX
true
