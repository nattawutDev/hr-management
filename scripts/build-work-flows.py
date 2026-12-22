#!/usr/bin/env python3
"""Gather the flows of the work engine's systems into one JSON for the API's work engine (built 21 Dec 2026).

The SA's files for these systems came on 21 Dec 2569 (../SA/Flow-SA-20261221): HTML for training (M4A) and pay (M8A,
M8B), Word swimlanes for the evaluations (KPI, Competency, Probation, OM01), HiPPS, discipline, grievance and appeal.
They were read on 19 Dec 2026 into one spec per system (docs/flow-specs/<name>.json, laid out by docs/flow-specs/SCHEMA.md):
every box's id, text, lane and link copied by code from the file, never retyped; the screens beside them are ours.
This script keeps what the engine needs and nothing else. When the SA sends a new draft, read it into its spec again,
then run this; do not edit the output by hand.

Usage (from poc/):  python3 -I scripts/build-work-flows.py
Writes: apps/api/src/modules/work/work-flows.json
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SPECS = ROOT / "docs" / "flow-specs"
OUT = ROOT / "apps" / "api" / "src" / "modules" / "work" / "work-flows.json"

# system key of the engine → spec file
SYSTEMS = {
    "develop": "train",
    "perf": "eval",
    "hipps": "hipps",
    "pay": "pay",
    "discipline": "disc",
    "grievance": "grieve",
    "appeal": "appeal",
    # the systems still waiting on 21 Dec 2026, built the same night from the same folder: the timekeeping docx of
    # 21 Dec 2569 (read by code into time.json), leave (M4.1A–E), career path (M7A), qualifications (M6A),
    # decorations (SANHA v2) and leaving the service (SANHA, its overview "O" not walked)
    "time": "time",
    "leave": "leave",
    "career": "career",
    "qual": "qual",
    "decor": "decor",
    "exit": "exit",
    # the two flows of 22 Dec 2026 (the SA's folder Flow-SA-20261222), read by scripts/read-bpf-flows.py: managing
    # the workforce (M9A, the file's own code WFM) and transfer and relocation (M10A, TRN). Not "transfer", which is
    # a page of recruitment.
    "workforce": "wfm",
    "relocate": "trn",
    # ค่าล่วงเวลา (Module 4.3, three phases), brought by the lead on 22 Dec 2026 in ../SA/Flow-SA-20261222_2 and read by
    # scripts/read-ot-flows.py
    "overtime": "ot",
}
# the overview pictures summarise the detailed ones; kept for reference, never walked
OVERVIEW = {"O", "V"}


# The readers of leave (from the SVGs) and of the decorations (from the PDF pictures) wrote the links of a box as
# "A13 | label → A12b"; the engine reads " / " between links, so " | " becomes " / " for those systems only.
PIPE_LINKS = {"leave", "decor"}


def next_of(key, raw):
    return raw.replace(" | ", " / ") if key in PIPE_LINKS else raw


def strip(screen):
    return {k: screen.get(k, [] if k in ("steps", "fields", "columns", "actions") else "") for k in ("key", "title", "role", "type", "steps", "purpose", "fields", "columns", "actions")}


def main():
    out = {}
    for key, name in SYSTEMS.items():
        spec = json.loads((SPECS / f"{name}.json").read_text(encoding="utf-8"))
        flows = []
        for f in spec["flows"]:
            flows.append({
                "id": f["id"],
                "title": f["title"],
                "version": f.get("version", ""),
                "source": f["source"],
                "overview": f["id"] in OVERVIEW,
                "steps": [{**{k: s.get(k, "") for k in ("id", "text", "lane", "kind")}, "next": next_of(key, s.get("next", ""))} for s in f["steps"]],
                "screens": [strip(s) for s in f.get("screens", [])],
            })
        out[key] = {"module": spec.get("module", ""), "flows": flows}
        boxes = sum(len(f["steps"]) for f in flows if not f["overview"])
        print(f"{key:11} {len(flows)} flows, {boxes} boxes")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
