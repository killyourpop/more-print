#!/usr/bin/env python3
"""Convert sources in /raw into web images in /prints, driven by prints.json.

For each entry in prints.json:
  "source"  path inside /raw (png, jpg, pdf or gif), or a list of paths for a multi-image cell
  "file"    output name in /prints (e.g. "01-carwash.webp" or "04-tuning.gif"), or a list matching "source"

Output:
  prints/<file>               full size for the side panel
                              pdf -> webp of page 1, png/jpg -> webp <= 1600px, gif -> copied as is
  prints/thumbs/<name>.webp   600px grid thumbnail (animated webp for gifs)

Run:  .venv/bin/python scripts/build.py          (skips files already built)
      .venv/bin/python scripts/build.py --force  (rebuild everything)
      .venv/bin/python scripts/build.py --force 15-la-poste-tasse.webp  (rebuild only these files)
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
ONLY = {a for a in sys.argv[1:] if not a.startswith("--")}


def fit(im, size):
    im = im.copy()
    im.thumbnail((size, size), Image.LANCZOS)
    return im


def prepare(im):
    """Keep real transparency (stickers, cut-outs) as RGBA, everything else becomes RGB."""
    im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        if im.getextrema()[3][0] < 255:
            return im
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


def build(source, file):
    src = RAW / source
    full = OUT / file
    thumb = THUMBS / (Path(file).stem + ".webp")
    forced = FORCE and (not ONLY or file in ONLY)
    if not forced and full.exists() and thumb.exists():
        return "skip"
    ext = src.suffix.lower()
    if ext == ".gif":
        shutil.copyfile(src, full)
        gif_thumb(src, thumb)
    else:
        im = pdf_to_image(src) if ext == ".pdf" else Image.open(src)
        im = prepare(im)
        fit(im, FULL_MAX).save(full, "WEBP", quality=82, method=6)
        fit(im, THUMB_MAX).save(thumb, "WEBP", quality=78, method=6)
    return "ok"


def main():
    THUMBS.mkdir(parents=True, exist_ok=True)
    prints = json.loads((ROOT / "prints.json").read_text())
    for p in prints:
        files = p["file"] if isinstance(p["file"], list) else [p["file"]]
        sources = p["source"] if isinstance(p["source"], list) else [p["source"]]
        for source, file in zip(sources, files):
            try:
                print(f"{build(source, file):5} {file}")
            except Exception as e:  # keep going
                print(f"FAIL  {file}  ({source}): {e}")


if __name__ == "__main__":
    main()
