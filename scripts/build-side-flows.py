#!/usr/bin/env python3
"""Read the SA's swimlane drawings of M1A (the e-record), M1B (keeping it up to date) and M2B (a change of a post) into JSON.

The SA's M3 flow comes as HTML with a table (build-flow.py). M1A and M2B exist only as drawings (../SA/draft1/*.svg),
so this script reads the drawing itself: every box carries a two-digit number, its lines of text sit just under that
number, and the lane is the band of the drawing the box lies in. Box text is copied as written; nothing is retyped.

Usage (from poc/):  python3 -I scripts/build-side-flows.py
Writes: apps/api/src/modules/profile/record/m1a-flow.json · apps/api/src/modules/profile/upkeep/m1b-flow.json ·
        apps/api/src/modules/org/change/m2b-flow.json
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JOBS = [
    ("../SA/draft1/MOF-HR-BPF-M1A.svg", "apps/api/src/modules/profile/record/m1a-flow.json", 12),
    ("../SA/draft1/MOF-HR-BPF-M2B.svg", "apps/api/src/modules/org/change/m2b-flow.json", 13),
    ("../SA/draft1/MOF-HR-BPF-M1B.svg", "apps/api/src/modules/profile/upkeep/m1b-flow.json", 14),
]


def texts(svg: str):
    out = []
    for m in re.finditer(r"<text([^>]*)>(.*?)</text>", svg, flags=re.S):
        x = re.search(r'\bx="([-\d.]+)"', m.group(1))
        y = re.search(r'\by="([-\d.]+)"', m.group(1))
        t = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", m.group(2)))).strip()
        if t and x and y:
            out.append((float(x.group(1)), float(y.group(1)), t))
    return out


def build(src: Path, want: int):
    items = texts(src.read_text(encoding="utf-8"))
    header = next(t for _, _, t in items if t.startswith("MOF-HR-BPF-"))
    draft = next(t for _, _, t in items if t.startswith("ร่าง"))
    # lane titles: the first line of each lane's label, in the left column under "ผู้รับผิดชอบ"
    top = next(y for x, y, t in items if t == "ผู้รับผิดชอบ")
    legend = next(y for x, y, t in items if t == "สัญลักษณ์")
    left = sorted((y, t) for x, y, t in items if x < 100 and top < y < legend - 20)
    lanes = []
    for y, t in left:
        if lanes and y - lanes[-1]["y1"] < 30:
            lanes[-1]["sub"].append(t)
            lanes[-1]["y1"] = y
        else:
            lanes.append({"y": y, "y1": y, "name": t, "sub": []})
    labels = sorted((t, x, y) for x, y, t in items if re.fullmatch(r"\d{2}", t) and top < y < legend - 20 and x > 200)
    steps = []
    for no, lx, ly in labels:
        lines = sorted((y, t) for x, y, t in items if ly + 15 < y <= ly + 100 and lx - 20 <= x <= lx + 80 and not re.fullmatch(r"\d{2}", t))
        body = [t for _, t in lines]
        cut = next((i for i, t in enumerate(body) if t.startswith("[F]") or t.startswith("[S]")), len(body))
        lane = min(lanes, key=lambda l: abs(l["y"] - (ly + 35)))
        steps.append({"id": no, "text": " ".join(body[:cut]), "ref": " ".join(body[cut:]), "lane": lane["name"], "laneNote": " ".join(lane["sub"])})
    if len(steps) != want or [s["id"] for s in steps] != [f"{i:02d}" for i in range(1, want + 1)]:
        sys.exit(f"{src.name}: expected boxes 01–{want:02d}, found {[s['id'] for s in steps]}")
    if any(not s["text"] for s in steps):
        sys.exit(f"{src.name}: a box came out empty: {[s['id'] for s in steps if not s['text']]}")
    return {"source": f"{header.split(' · ')[0]} ({draft})", "lanes": [l["name"] for l in lanes], "steps": steps}


for src, dst, want in JOBS:
    data = build((ROOT / src).resolve(), want)
    out = ROOT / dst
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{out.relative_to(ROOT)}: {len(data['steps'])} boxes, {len(data['lanes'])} lanes · {data['source']}")
