#!/usr/bin/env python3
"""Read the SA's M1A-PF flow (creating the Personal Profile once an e-record is complete) into JSON.

The SA's file is an HTML page with a table of the boxes (MOF-HR-BPF-M1A-PF_V1.0.0.html, sent on 11 Dec 2569 as a
link in their answer). This script reads that table; box text, lanes and routes are copied as written. It accepts the
HTML itself, or the text the Drive connector returns for it (a JSON with `fileContent`, where "<" is escaped).

Usage (from poc/):  python3 -I scripts/build-pf-flow.py <the SA's file>
Writes: apps/api/src/modules/profile/record/m1a-pf-flow.json
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "apps/api/src/modules/profile/record/m1a-pf-flow.json"

raw = Path(sys.argv[1]).read_text(encoding="utf-8")
if raw.lstrip().startswith("{"):
    raw = re.sub(r"\\([<>!\[\]_*#\-.()])", r"\1", json.loads(raw)["fileContent"])
raw = re.sub(r"<style>.*?</style>|<script>.*?</script>", "", raw, flags=re.S)
title = re.search(r"<title>(.*?)</title>", raw, re.S)
cell = lambda c: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", c))).strip()
steps = []
for row in re.findall(r"<tr[^>]*>(.*?)</tr>", raw, flags=re.S):
    cells = [cell(c) for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", row, flags=re.S)]
    if len(cells) >= 6 and re.fullmatch(r"P\d{2}", cells[0]):
        steps.append({"id": cells[0], "text": cells[1], "lane": cells[2].split(" (")[0], "sym": cells[3], "next": cells[4], "ref": cells[5]})
if [s["id"] for s in steps] != ["P%02d" % i for i in range(1, 13)]:
    sys.exit("expected boxes P01–P12, found %s" % [s["id"] for s in steps])
data = {"source": cell(title.group(1)) if title else "MOF-HR-BPF-M1A-PF", "steps": steps}
OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"{OUT.relative_to(ROOT)}: {len(steps)} boxes · {data['source']}")
