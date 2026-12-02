#!/usr/bin/env python3
"""Build index.html from the files in src/ (concatenated in filename order).

    python build.py           # write index.html
    python build.py --check   # fail if index.html is out of date (used by CI)
"""
import pathlib, sys

root = pathlib.Path(__file__).parent
built = "".join((p.read_text(encoding="utf-8")) for p in sorted((root / "src").glob("[0-9]-*")))
out = root / "index.html"

if "--check" in sys.argv:
    if not out.exists() or out.read_text(encoding="utf-8") != built:
        sys.exit("index.html is out of date: edit src/ and run `python build.py`, then commit both.")
    print("index.html matches src/")
else:
    out.write_text(built, encoding="utf-8")
    print(f"wrote index.html ({len(built):,} bytes)")
