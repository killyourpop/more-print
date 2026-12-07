#!/usr/bin/env python3
"""Convert sources in /raw into web images in /prints, driven by prints.json.

For each entry in prints.json:
  "source"  path inside /raw (png, jpg, pdf or gif)
  "file"    output name in /prints (e.g. "01-carwash.webp" or "04-tuning.gif")

Output:
  prints/<file>               full size for the side panel
                              pdf -> webp of page 1, png/jpg -> webp <= 1600px, gif -> copied as is
  prints/thumbs/<name>.webp   600px grid thumbnail (animated webp for gifs)

Run:  .venv/bin/python scripts/build.py          (skips files already built)
      .venv/bin/python scripts/build.py --force  (rebuild everything)
"""
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageOps, ImageSequence

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw"
OUT = ROOT / "prints"
THUMBS = OUT / "thumbs"
FULL_MAX = 1600
THUMB_MAX = 600
FORCE = "--force" in sys.argv


def fit(im, size):
    im = im.copy()
    im.thumbnail((size, size), Image.LANCZOS)
    return im


def flatten(im):
    """RGBA/P -> RGB on white, so transparent PNGs don't turn black."""
    im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, "white")
        bg.paste(im, mask=im.split()[-1])
        return bg
    return im.convert("RGB")


def pdf_to_image(src):
    """Render page 1 of a PDF with macOS Quick Look (no extra installs needed)."""
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["qlmanage", "-t", "-s", str(FULL_MAX), "-o", tmp, str(src)],
                       check=True, capture_output=True)
        png = next(Path(tmp).glob("*.png"))
        im = Image.open(png)
        im.load()
        return im


def gif_thumb(src, dest):
    im = Image.open(src)
    frames, durations = [], []
    for frame in ImageSequence.Iterator(im):
        frames.append(fit(frame.convert("RGBA"), THUMB_MAX))
        durations.append(frame.info.get("duration", 100))
    frames[0].save(dest, "WEBP", save_all=True, append_images=frames[1:],
                   duration=durations, loop=0, quality=70, method=4)


def build(entry):
    src = RAW / entry["source"]
    full = OUT / entry["file"]
    thumb = THUMBS / (Path(entry["file"]).stem + ".webp")
    if not FORCE and full.exists() and thumb.exists():
        return "skip"
    ext = src.suffix.lower()
    if ext == ".gif":
        shutil.copyfile(src, full)
        gif_thumb(src, thumb)
    else:
        im = pdf_to_image(src) if ext == ".pdf" else Image.open(src)
        im = flatten(im)
        fit(im, FULL_MAX).save(full, "WEBP", quality=82, method=6)
        fit(im, THUMB_MAX).save(thumb, "WEBP", quality=78, method=6)
    return "ok"


def main():
    THUMBS.mkdir(parents=True, exist_ok=True)
    prints = json.loads((ROOT / "prints.json").read_text())
    for p in prints:
        try:
            print(f"{build(p):5} {p['file']}")
        except Exception as e:  # keep going, report at the end
            print(f"FAIL  {p['file']}  ({p.get('source')}): {e}")


if __name__ == "__main__":
    main()
