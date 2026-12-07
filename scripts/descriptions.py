#!/usr/bin/env python3
"""Round-trip print texts through a spreadsheet.

  python3 scripts/descriptions.py export   -> writes prints.csv (open it in Numbers / Excel / Google Sheets)
  python3 scripts/descriptions.py import   -> copies title, year, format, type, tags, description
                                              from prints.csv back into prints.json (matched by "id")

Tags are separated by " / " in the CSV. Layout fields (order, scale, spans, x, y) are never touched.
"""
import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JSON = ROOT / "prints.json"
CSV = ROOT / "prints.csv"
COLS = ["id", "title", "year", "format", "type", "tags", "description", "images"]


def key(p):
    return (p["file"] if isinstance(p["file"], str) else p["file"][0]).rsplit(".", 1)[0]


def export():
    prints = json.loads(JSON.read_text())
    with CSV.open("w", newline="", encoding="utf-8-sig") as f:  # BOM so Excel/Numbers keep the accents
        w = csv.DictWriter(f, COLS)
        w.writeheader()
        for p in prints:
            w.writerow({
                "id": key(p),
                "title": p.get("title", ""),
                "year": p.get("year") or "",
                "format": p.get("format") or "",
                "type": p.get("type", ""),
                "tags": " / ".join(p.get("tags", [])),
                "description": p.get("description", ""),
                "images": " + ".join(p["file"] if isinstance(p["file"], list) else [p["file"]]),
            })
    print(f"wrote {CSV.name} ({len(prints)} prints)")


def import_():
    prints = json.loads(JSON.read_text())
    text = CSV.read_text(encoding="utf-8-sig")
    delimiter = ";" if text.splitlines()[0].count(";") > text.splitlines()[0].count(",") else ","  # Numbers/Excel in EU locales use ;
    rows = {r["id"].strip(): r for r in csv.DictReader(text.splitlines(), delimiter=delimiter)}
    changed = 0
    for p in prints:
        r = rows.get(key(p))
        if not r:
            continue
        new = {
            "title": r["title"].strip(),
            "year": int(r["year"]) if r["year"].strip() else None,
            "format": r["format"].strip() or None,
            "type": r["type"].strip(),
            "tags": [t.strip() for t in r["tags"].split("/") if t.strip()],
            "description": r["description"].strip(),
        }
        if any(p.get(k) != v for k, v in new.items()):
            p.update(new)
            changed += 1
    JSON.write_text(json.dumps(prints, indent=2, ensure_ascii=False) + "\n")
    print(f"updated {changed} prints in {JSON.name}")


if __name__ == "__main__":
    {"export": export, "import": import_}[sys.argv[1] if len(sys.argv) > 1 else "export"]()
