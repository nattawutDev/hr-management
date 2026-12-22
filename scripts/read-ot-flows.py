#!/usr/bin/env python3
"""Read the SA's flows of ค่าล่วงเวลา (Module 4.3, V1.2.0 of 18 Dec 2569) into docs/flow-specs/ot.json (SCHEMA.md).

The lead brought them on 22 Dec 2026 in the folder ../SA/Flow-SA-20261222_2 ("SA อัพเดท flow มาใหม่ เอามาทำในเว็บเราได้เลย
เน้นใช้งานง่าย design สวย ไม่รก และทำงานได้ตาม flow"): three HTML files, one a phase,
  M4.3A  ตั้งค่ากลาง: อัตรา เพดาน เวลาราชการ ผู้อนุมัติ พักเที่ยง          (A01–A08)
  M4.3B  ขออนุมัติ ปฏิบัติงาน รับรอง รายงานผล และกรณีเดินทางไปราชการ   (B01–B20)
  M4.3C  คำนวณ ตรวจสิทธิ หลักฐานการเบิกจ่าย จบในระบบ HR                (C01–C15)
They are not the step table of the 22 Dec files (read-bpf-flows.py): each keeps its boxes as data, `window.NODES = {...}`,
a JSON object read here as text and never run. A box's id, text, lane, type and links are copied by code from it; its
links are written the way the engine reads them ("label → id / label → id"). The screens below are ours (SCHEMA.md
"Rules for screens", one a box, a decision on the screen of the step before it); a field or button we propose is marked
"[เสนอ]". The questions each box asks สป.กค. to confirm ("asks") become the spec's open issues.

Usage (from poc/):  python3 -I scripts/read-ot-flows.py
Then:               python3 -I scripts/build-work-flows.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SA = ROOT.parent / "SA"
FOLDER = "Flow-SA-20261222_2/05 เงินเดือน/ค่าล่วงเวลา/flow"
SPECS = ROOT / "docs" / "flow-specs"

# the file's type of a box → the spec's kind (SCHEMA.md); "alt" (another way) is a step of a person
KINDS = {"start": "start", "step": "task", "dec": "decision", "sys": "system", "end": "end", "alt": "task"}


def read(path):
    t = path.read_text(encoding="utf-8")
    title = re.search(r"<title>(.*?)</title>", t, re.S).group(1).strip()
    nodes = json.loads(re.search(r"window\.NODES=(\{.*?\});", t, re.S).group(1))
    return title, nodes


def link(to):
    # [["B05", "ใช่"], ["B04", "ไม่ (เร่งด่วน)"]] → "ใช่ → B05 / ไม่ (เร่งด่วน) → B04"
    return " / ".join(f"{label} → {box}" if label else box for box, label in to)


def screen(key, title, role, type_, steps, purpose, fields=(), columns=(), actions=(), source_screen="", ask_sa=""):
    return {"key": key, "title": title, "role": role, "type": type_, "steps": list(steps), "purpose": purpose, "fields": list(fields), "columns": list(columns), "actions": list(actions), "source_screen": source_screen, "ask_sa": ask_sa}


def asked(nodes, box):
    """The question a box asks สป.กค., as one line for the screen's ask_sa."""
    a = nodes[box].get("asks") or []
    return " · ".join(f"{x[0]}: {x[2]}" for x in a)


def flow(file, flow_id, summary, screens, not_screens):
    title, nodes = read(SA / FOLDER / file)
    version = re.search(r"_V(\d+\.\d+\.\d+)", file).group(1)
    steps = [{"id": k, "text": d["t"], "lane": d["ln"], "kind": KINDS[d["ty"]], "next": link(d["to"])} for k, d in nodes.items()]
    ids = {s["id"] for s in steps}
    for sc in screens:
        for b in sc["steps"]:
            assert b in ids, f"{file}: screen {sc['key']} names {b}, not in the file"
    done = {b for sc in screens for b in sc["steps"]} | {b for n in not_screens for b in n["steps"]}
    assert done == ids, f"{file}: boxes with neither a screen nor a reason: {sorted(ids - done)}"
    # each question once, with the boxes that ask it
    issues = {}
    for k, d in nodes.items():
        for topic, found, ask in d.get("asks") or []:
            issues.setdefault((topic, found, ask), []).append(k)
    return nodes, {
        "id": flow_id,
        "title": title,
        "version": version,
        "source": f"../{FOLDER}/{file}",
        "made_by": "SA",
        "summary": summary,
        "lanes": list(dict.fromkeys(s["lane"] for s in steps)),
        "steps": steps,
        "screens": screens,
        "not_screens": not_screens,
        "open_issues": [f"{' · '.join(boxes)} {topic}: {found} — {ask}" for (topic, found, ask), boxes in issues.items()],
    }


# ── lanes, verbatim ───────────────────────────────────────────────────────────────────────────────────────
ADMIN = "ผู้ดูแลระบบ (Admin)"
ASKER = "หัวหน้างาน / ผู้ขอ"
APPROVER = "ผู้มีอำนาจอนุมัติ (หัวหน้าส่วนราชการ / ผู้มีอำนาจ)"
WORKER = "ข้าราชการผู้ปฏิบัติงาน"
CERTIFIER = "ผู้รับรองการปฏิบัติงาน"
HRO = "เจ้าหน้าที่บุคคล (สบค.)"


def main():
    _, a_nodes = read(SA / FOLDER / "MOF-HR-BPF-M4.3A_V1.2.0_Detail.html")
    _, b_nodes = read(SA / FOLDER / "MOF-HR-BPF-M4.3B_V1.2.0_Detail.html")
    _, c_nodes = read(SA / FOLDER / "MOF-HR-BPF-M4.3C_V1.2.0_Detail.html")

    # ── M4.3A ตั้งค่ากลาง ── the rates and limits of the regulation of 2550 (ข้อ 7, 8.2), offered as they stand: the
    # SA asks สป.กค. whether a later rate exists, so each is a choice of one until it answers
    a_screens = [
        screen("ot-rates", "ตั้งอัตราและเพดานชั่วโมง", ADMIN, "settings", ["A02"],
               "ตั้งอัตราเงินตอบแทนต่อชั่วโมงและเพดานชั่วโมงของวันทำการ วันหยุดราชการ และภารกิจเร่งด่วนรายครั้ง ตามระเบียบ พ.ศ. 2550 ข้อ 7",
               ["วันทำการ (Dropdown): 50 บาทต่อชั่วโมง ไม่เกิน 4 ชั่วโมงต่อวัน",
                "วันหยุดราชการ (Dropdown): 60 บาทต่อชั่วโมง ไม่เกิน 7 ชั่วโมงต่อวัน",
                "ภารกิจหลักเร่งด่วน ข้อ 7.3 (Dropdown): 60 บาทต่อชั่วโมง ไม่เกิน 7 ชั่วโมงต่อครั้ง",
                "เศษชั่วโมง (Dropdown): ไม่นับเศษที่ไม่เต็มชั่วโมง (ข้อ 8.2)"],
               actions=["[เสนอ] บันทึกอัตราและเพดาน"], ask_sa=asked(a_nodes, "A02")),
        screen("ot-hours", "ตั้งเวลาราชการและปฏิทินวันหยุด", ADMIN, "settings", ["A03", "A04"],
               "ตั้งเวลาราชการ ใช้ปฏิทินวันหยุดจากระบบลงเวลาเพื่อแยกวันทำการกับวันหยุด แล้วระบุว่ามีหน่วยงานทำงานเป็นผลัดหรือกะหรือไม่",
               ["เวลาราชการ (Dropdown): 08.30–16.30 น.",
                "ปฏิทินวันหยุดราชการ (ระบบดึงจากระบบลงเวลา M4.2A)"],
               actions=["มี", "ไม่มี"], ask_sa=asked(a_nodes, "A04")),
        screen("ot-shift", "ตั้งช่วงเวลาผลัดหรือกะ", ADMIN, "settings", ["A05"],
               "ตั้งช่วงเวลาผลัดหรือกะของหน่วยงานที่ทำงานเป็นผลัด ช่วงนั้นถือเป็นเวลาราชการของผู้นั้น (ระเบียบข้อ 4)",
               ["หน่วยงานที่ทำงานเป็นผลัดหรือกะ",
                "ช่วงเวลาผลัด: ไม่น้อยกว่า 8 ชั่วโมงรวมเวลาพัก"],
               actions=["[เสนอ] บันทึกช่วงเวลาผลัด"]),
        screen("ot-approver", "กำหนดผู้มีอำนาจอนุมัติ", ADMIN, "settings", ["A06"],
               "กำหนดว่าใครอนุมัติให้ปฏิบัติงานนอกเวลาราชการ: หัวหน้าส่วนราชการหรือผู้ที่ได้รับมอบหมาย",
               ["ผู้มีอำนาจอนุมัติ (Dropdown): ปลัดกระทรวงการคลัง · รองปลัดกระทรวงการคลัง หัวหน้ากลุ่มภารกิจด้านบริหาร · ผู้อำนวยการสำนักหรือกองที่ได้รับมอบหมาย",
                "[เสนอ] แนบคำสั่งมอบหมาย"],
               actions=["[เสนอ] บันทึกผู้มีอำนาจอนุมัติ"], ask_sa=asked(a_nodes, "A06")),
        screen("ot-lunch", "ตั้งช่วงเวลาพักเที่ยง", ADMIN, "settings", ["A07"],
               "ตั้งช่วงพักเที่ยงที่ต้องหักออกเมื่อทำงานวันหยุดคร่อมช่วงพัก แล้วเปิดใช้ค่ากลาง",
               ["ช่วงเวลาพักเที่ยง (Dropdown): 12.00–13.00 น.",
                "การหักเวลาพัก (Dropdown): หัก 1 ชั่วโมงเมื่อทำงานวันหยุดคร่อมช่วงพัก"],
               actions=["[เสนอ] บันทึกและเปิดใช้ค่ากลาง"], ask_sa=asked(a_nodes, "A07")),
    ]
    a_not = [
        {"steps": ["A01"], "why": "เหตุเริ่ม: เริ่มใช้ระบบหรือขึ้นปีงบประมาณใหม่ งานเริ่มที่การตั้งอัตรา (A02)"},
        {"steps": ["A08"], "why": "จบ: ค่ากลางพร้อมใช้กับคำขออนุมัติ (M4.3B)"},
    ]

    # ── M4.3B ขออนุมัติ ปฏิบัติงาน รับรอง รายงานผล ─────────────────────────────────────────────────────────────
    b_screens = [
        screen("ot-request", "ขออนุมัติปฏิบัติงานนอกเวลาราชการ", ASKER, "form", ["B02"],
               "หัวหน้างานยื่นคำขอ: เหตุผลความจำเป็น วันและช่วงเวลา ผู้ปฏิบัติงาน ผู้รับรอง สถานที่ และประเภทวัน ระบบตรวจต่อทันทีว่ายื่นก่อนเวลาปฏิบัติงานหรือไม่",
               ["เหตุผลความจำเป็น",
                "วันที่ปฏิบัติงาน",
                "ช่วงเวลา: เฉพาะช่วงที่จำเป็น เช่น 16.30–19.30 น. (ระเบียบข้อ 5)",
                "ประเภท (วันทำการ / วันหยุดราชการ / ภารกิจเร่งด่วนข้อ 7.3)",
                "สถานที่ปฏิบัติงาน (ในที่ตั้งสำนักงาน / นอกที่ตั้งสำนักงาน)",
                "[เสนอ] ผู้ร่วมปฏิบัติงาน",
                "ผู้รับรองการปฏิบัติงาน: ผู้ร่วมปฏิบัติงานคนหนึ่ง ทำคนเดียวให้รับรองตนเอง (ระเบียบข้อ 9.1)"],
               actions=["[เสนอ] ส่งขออนุมัติ"], ask_sa=asked(b_nodes, "B02")),
        screen("ot-urgent", "ระบุเหตุที่ขออนุมัติก่อนไม่ได้", ASKER, "form", ["B04"],
               "งานเร่งด่วนที่ต้องทำไปก่อน: ระบุเหตุที่ขออนุมัติก่อนปฏิบัติงานไม่ได้ แล้วส่งให้ผู้มีอำนาจพิจารณา",
               ["เหตุผลที่ขออนุมัติก่อนปฏิบัติงานไม่ได้"],
               actions=["[เสนอ] ส่งขออนุมัติ"]),
        screen("ot-approve", "พิจารณาอนุมัติการปฏิบัติงานนอกเวลาราชการ", APPROVER, "form", ["B06"],
               "ผู้มีอำนาจอนุมัติเฉพาะช่วงเวลาที่จำเป็น หรือไม่อนุมัติพร้อมเหตุผล ระบบแจ้งผู้ขอ ผู้ปฏิบัติงาน และผู้รับรอง",
               ["[เสนอ] ช่วงเวลาที่อนุมัติ: ปรับให้เหลือเฉพาะช่วงที่จำเป็นได้",
                "[เสนอ] เหตุผล (กรณีไม่อนุมัติ)"],
               actions=["อนุมัติ", "ไม่อนุมัติ"], ask_sa=asked(b_nodes, "B06")),
        screen("ot-work", "ปฏิบัติงานและลงเวลาเข้า–ออก", WORKER, "form", ["B09"],
               "ปฏิบัติงานตามช่วงที่อนุมัติ ลงเวลาเข้า–ออกที่เครื่องลงเวลา งานนอกที่ตั้งสำนักงานให้บันทึกเวลาและแนบหลักฐานในระบบ",
               ["เวลาเข้า–ออกจริง (ระบบดึงจากระบบลงเวลา M4.2B)",
                "[เสนอ] ผลงานที่ทำ",
                "[เสนอ] เวลาเลิกงาน: กรอกเมื่อปฏิบัติงานนอกที่ตั้งสำนักงาน",
                "แนบหลักฐานงานนอกที่ตั้ง"],
               actions=["[เสนอ] บันทึกการปฏิบัติงาน"], ask_sa=asked(b_nodes, "B09")),
        screen("ot-certify", "รับรองการปฏิบัติงานนอกเวลาราชการ", CERTIFIER, "review", ["B10"],
               "ผู้ร่วมปฏิบัติงานคนหนึ่งรับรองว่าได้ปฏิบัติงานจริงตามช่วงที่อนุมัติ ทำคนเดียวให้รับรองตนเอง",
               actions=["[เสนอ] รับรองการปฏิบัติงาน"]),
        screen("ot-report", "รายงานผลการปฏิบัติงานต่อผู้อนุมัติ", ASKER, "form", ["B11"],
               "รายงานผลการปฏิบัติงานต่อผู้มีอำนาจอนุมัติภายใน 15 วันนับแต่เสร็จงาน ระบบตรวจกำหนดต่อทันที",
               ["ผลการปฏิบัติงาน",
                "จำนวนชั่วโมงที่นับได้ (ระบบคำนวณ)"],
               actions=["[เสนอ] ส่งรายงานผล"], ask_sa=asked(b_nodes, "B14")),
        screen("ot-travel", "แจ้งคำสั่งเดินทางไปราชการ", WORKER, "form", ["B15"],
               "ผู้ได้รับคำสั่งเดินทางไปราชการแจ้งคำสั่ง ระบบตรวจต่อทันทีว่ามีการอนุมัติให้ปฏิบัติงานนอกเวลาไว้ก่อนเดินทางหรือไม่",
               ["เลขที่คำสั่งเดินทางไปราชการ",
                "วันที่เดินทาง",
                "[เสนอ] เวลากลับถึงสำนักงาน"],
               actions=["[เสนอ] แจ้งคำสั่งเดินทาง"]),
        screen("ot-travel-back", "กลับถึงสำนักงานแล้ว ต้องปฏิบัติงานต่อในวันนั้นหรือไม่", WORKER, "review", ["B18"],
               "ไม่ได้อนุมัติไว้ก่อนเดินทาง: เบิกได้เฉพาะเมื่อกลับถึงสำนักงานแล้วต้องปฏิบัติงานต่อในวันนั้น โดยขออนุมัติตามขั้นตอนปกติ (ระเบียบข้อ 6)",
               actions=["ใช่", "ไม่"], ask_sa=asked(b_nodes, "B19")),
    ]
    b_not = [
        {"steps": ["B01"], "why": "เหตุเริ่ม: มีงานจำเป็นต้องทำนอกเวลาราชการ งานเริ่มที่การยื่นคำขอ (B02)"},
        {"steps": ["B03"], "why": "ระบบตรวจทันทีหลังยื่นคำขอว่ายื่นก่อนเวลาปฏิบัติงานหรือไม่"},
        {"steps": ["B05", "B08"], "why": "ระบบแจ้งเตือนผู้มีอำนาจ บันทึกช่วงเวลาที่อนุมัติ และแจ้งผู้ปฏิบัติงานกับผู้รับรอง"},
        {"steps": ["B12"], "why": "ระบบตรวจทันทีหลังส่งรายงานผลว่ารายงานภายใน 15 วันนับแต่เสร็จงานหรือไม่"},
        {"steps": ["B16"], "why": "ระบบตรวจทันทีหลังแจ้งคำสั่งเดินทางว่ามีการอนุมัติปฏิบัติงานนอกเวลาไว้ก่อนเดินทางหรือไม่"},
        {"steps": ["B07", "B13", "B14", "B17", "B19", "B20"], "why": "จบ: แจ้งผลให้ผู้ขอ หรือส่งต่อการคำนวณประจำเดือน (M4.3C)"},
    ]

    # ── M4.3C คำนวณ ตรวจสิทธิ หลักฐานการเบิกจ่าย ──────────────────────────────────────────────────────────────
    c_screens = [
        screen("ot-month", "จัดทำหลักฐานเบิกจ่ายประจำเดือน", HRO, "form", ["C01"],
               "สิ้นเดือน: ระบบดึงช่วงที่อนุมัติ เวลาเข้า–ออกจริง ปฏิทินวันหยุด และตารางเวร แล้วนับชั่วโมง ใช้อัตราและเพดานตามประเภทวัน และตรวจรายการซ้ำซ้อนต่อทันที",
               ["งวดเดือนที่เบิก",
                "[เสนอ] หน่วยงาน (ทั้งสำนักงาน / รายสำนักหรือกอง)",
                "ช่วงที่อนุมัติและเวลาเข้า–ออกจริง (ระบบดึงจาก M4.3B และระบบลงเวลา M4.2)",
                "ปฏิทินวันหยุดและตารางเวร (ระบบดึงจาก M4.2A และ M4.4)"],
               actions=["[เสนอ] ดึงข้อมูลและคำนวณ"], ask_sa=asked(c_nodes, "C03")),
        screen("ot-cut", "ตัดรายการที่ไม่มีสิทธิหรือซ้ำซ้อน", HRO, "form", ["C11"],
               "ระบบชี้รายการที่ตรงกับตารางเวร การเดินทางไปราชการ หรือค่าตอบแทนอื่นของงานเดียวกัน เจ้าหน้าที่ตัดรายการให้เบิกได้ทางเดียว",
               ["รายการที่ตรงกับตารางเวร (ระบบตรวจกับ M4.4)",
                "รายการที่ซ้ำกับการเดินทางไปราชการหรือค่าตอบแทนอื่น (ระบบตรวจ)",
                "[เสนอ] เหตุผลการตัดรายการ"],
               actions=["[เสนอ] ยืนยันการตัดรายการ"], ask_sa=asked(c_nodes, "C11")),
        screen("ot-sign", "ลงนามรับรองหลักฐานการเบิกจ่าย", CERTIFIER, "review", ["C13"],
               "ผู้รับรองการปฏิบัติงานลงนามในหลักฐานตามแบบกรมบัญชีกลางว่าผู้มีรายชื่อปฏิบัติงานนอกเวลาจริง",
               actions=["[เสนอ] ลงนามรับรอง"], ask_sa=asked(c_nodes, "C13")),
        screen("ot-confirm", "ตรวจความครบถ้วนและยืนยันหลักฐาน", HRO, "review", ["C14"],
               "ตรวจความครบถ้วนของหลักฐาน แล้วยืนยันเพื่อปิดงวด ยอดชั่วโมงและเงินพร้อมส่งเบิก",
               actions=["[เสนอ] ยืนยันหลักฐานเบิกจ่าย"], ask_sa=asked(c_nodes, "C15")),
    ]
    c_not = [
        {"steps": ["C02", "C03", "C04"], "why": "ระบบดึงข้อมูล นับชั่วโมงเฉพาะช่วงที่อนุมัติที่ตรงกับเวลาจริง หักพักเที่ยงวันหยุด และตัดเศษชั่วโมง"},
        {"steps": ["C05", "C06", "C07", "C08", "C09"], "why": "ระบบใช้อัตราและเพดานตามประเภทวันของแต่ละรายการ: วันทำการ วันหยุด หรือรายครั้งตามข้อ 7.3"},
        {"steps": ["C10"], "why": "ระบบตรวจทันทีหลังคำนวณว่ามีรายการซ้ำซ้อนหรือไม่มีสิทธิหรือไม่"},
        {"steps": ["C12"], "why": "ระบบสร้างหลักฐานการเบิกจ่ายตามแบบกรมบัญชีกลาง"},
        {"steps": ["C15"], "why": "จบในระบบ HR: หลักฐานพร้อมส่งเบิก"},
    ]

    _, fa = flow("MOF-HR-BPF-M4.3A_V1.2.0_Detail.html", "M4.3A",
                 "ผู้ดูแลระบบตั้งค่ากลางเมื่อเริ่มใช้ระบบหรือขึ้นปีงบประมาณใหม่: อัตราและเพดานชั่วโมง เวลาราชการกับปฏิทินวันหยุด ผลัดหรือกะ ผู้มีอำนาจอนุมัติ และช่วงพักเที่ยง",
                 a_screens, a_not)
    _, fb = flow("MOF-HR-BPF-M4.3B_V1.2.0_Detail.html", "M4.3B",
                 "หัวหน้างานขออนุมัติก่อนปฏิบัติงาน (เร่งด่วนขอทีหลังพร้อมเหตุผล) ผู้มีอำนาจอนุมัติ ผู้ปฏิบัติงานลงเวลา ผู้รับรองรับรอง แล้วรายงานผลภายใน 15 วัน และกรณีเดินทางไปราชการ",
                 b_screens, b_not)
    _, fc = flow("MOF-HR-BPF-M4.3C_V1.2.0_Detail.html", "M4.3C",
                 "สิ้นเดือน ระบบดึงช่วงที่อนุมัติกับเวลาจริง นับชั่วโมงตามอัตราและเพดานของแต่ละประเภทวัน ตรวจรายการซ้ำซ้อน สร้างหลักฐานตามแบบกรมบัญชีกลาง ผู้รับรองลงนาม เจ้าหน้าที่ตรวจแล้วจบในระบบ HR",
                 c_screens, c_not)
    out = {
        "module": "ค่าล่วงเวลา",
        "map_key": "OT",
        "group": "HR ADMINISTRATION",
        "flows": [fa, fb, fc],
        "notes": [
            "ไฟล์รูปแบบ Detail (V1.2.0, 18 ธ.ค. 2569) เก็บกล่องเป็นข้อมูล window.NODES ไม่ใช่ตารางขั้นตอนแบบไฟล์ 22 ธ.ค.: อ่านด้วยสคริปต์นี้",
            "ขอบเขตเฉพาะข้าราชการ (D41) · ลูกจ้างและพนักงานราชการทำรอบถัดไป",
            "B19 เขียนว่า 'ขออนุมัติตามขั้นตอนปกติ (B01) → เบิกได้' แต่ไม่มีเส้นไป B01: ถือเป็นกล่องจบ แล้วเริ่มคำขอใหม่แยกเรื่อง",
            "C05 และ C06 เป็นการแยกตามประเภทวันของแต่ละรายการ ไม่ใช่ทางเลือกเดียวของทั้งเดือน: เดินพร้อมกันทุกทาง (systems-ot.ts forks)",
        ],
    }
    (SPECS / "ot.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for f in out["flows"]:
        print(f"{f['id']}: {len(f['steps'])} boxes, {len(f['screens'])} screens, {len(f['open_issues'])} issues · " + " ".join(f"{x['id']}:{x['kind'][0]}" for x in f["steps"]))


if __name__ == "__main__":
    main()
