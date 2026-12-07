#!/usr/bin/env python3
"""Convert installed .otf fonts into self-hosted .woff2 files in /fonts.
Usage: .venv/bin/python scripts/fonts.py   (only needed if the woff2 files are missing)"""
from pathlib import Path
from fontTools.ttLib import TTFont

SRC = Path.home() / "Library/Fonts"
OUT = Path(__file__).resolve().parent.parent / "fonts"
FONTS = ["NeueMachina-Ultrabold", "NeueMachina-Regular", "NeueBit-Bold", "DINPro", "DINPro-Medium"]

OUT.mkdir(exist_ok=True)
for name in FONTS:
    f = TTFont(SRC / f"{name}.otf")
    f.flavor = "woff2"
    f.save(OUT / f"{name}.woff2")
    print("ok", name)
