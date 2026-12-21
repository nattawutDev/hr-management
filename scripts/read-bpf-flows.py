#!/usr/bin/env python3
"""Read the SA's HTML flows of 22 Dec 2569 (../SA/Flow-SA-20261222) into one spec each, laid out by docs/flow-specs/SCHEMA.md.

Two files came that day, each an SVG swimlane with a step table and a detail panel per box ("Expansion Node"):
  M9A  บริหารกำลังคน (the file's own code WFM)   → docs/flow-specs/wfm.json
  M10A การโอนย้าย  (the file's own code TRN)    → docs/flow-specs/trn.json

A box's id, text, lane and link are copied by code from the step table ("คำอธิบายรายละเอียดขั้นตอนการทำงานทั้งหมด"),
never retyped; its kind is read from the drawing (a diamond is a decision) and from the detail panel (type "sys").
The detail panel's script is read as text, never run. The screens below are ours (SCHEMA.md "Rules for screens");
a field or button we propose is marked "[เสนอ]".

Usage (from poc/):  python3 -I scripts/read-bpf-flows.py
Then:               python3 -I scripts/build-work-flows.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SA = ROOT.parent / "SA"
SPECS = ROOT / "docs" / "flow-specs"


def clean(s, breaks=" "):
    s = re.sub(r"<br\s*/?>", breaks, s)
    s = re.sub(r"<[^>]+>", "", s)
    return re.sub(r"[ \t\r\n]+", " ", html.unescape(s)).strip()


def read(path):
    t = path.read_text(encoding="utf-8")
    title = clean(re.search(r"<title>(.*?)</title>", t, re.S).group(1))
    rows = []
    for m in re.finditer(r'<tr class="clickable-row[^"]*" data-node="([^"]+)">(.*?)</tr>', t, re.S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", m.group(2), re.S)
        # the column "ไปต่อที่" puts each way out on its own line: they are read as the engine's " / "
        rows.append({"id": m.group(1), "stage": clean(cells[1]), "text": clean(cells[2]), "lane": clean(cells[3]), "next": clean(cells[5], " / ")})
    # the drawn shape of each box: a polygon is a decision
    shapes = {}
    for m in re.finditer(r'data-node="([A-Z][A-Z_0-9]*)"[^>]*>\s*(?:<!--.*?-->\s*)?<(rect|polygon|path)\b', t, re.S):
        shapes.setdefault(m.group(1), m.group(2))
    # the detail panel's records, read as text: only the box's type and title are used
    det = re.search(r"var NODE_DETAILS = \{(.*?)\n\};", t, re.S).group(1)
    types = {k: v for k, v in re.findall(r'"([A-Z]\d{2})"\s*:\s*\{\s*code:"[^"]*",\s*type:"([^"]*)"', det)}
    lanes = [clean(x) for x in re.findall(r"<!--\s*Lane \d+:\s*(.*?)\s*\(y=", t)]
    return title, rows, shapes, types, lanes


def kind_of(i, row, shapes, types):
    if shapes.get(row["id"]) == "polygon":
        return "decision"
    if row["next"] in ("—", "-", ""):
        return "end"
    if i == 0:
        return "start"
    if row["lane"].startswith(("ระบบ", "Module")) or types.get(row["id"]) == "sys":
        return "system"
    return "task"


def spec(file, flow_id, module, map_key, group, summary, screens, not_screens, notes):
    path = SA / "Flow-SA-20261222" / file
    title, rows, shapes, types, lanes = read(path)
    version = re.search(r"_(\d+\.\d+\.\d+(?:-DRAFT)?)", file).group(1)
    steps = [{"id": r["id"], "text": r["text"], "lane": r["lane"], "kind": kind_of(i, r, shapes, types), "next": r["next"]} for i, r in enumerate(rows)]
    # every box of the table is in the drawing, and every screen names boxes of the table
    ids = {s["id"] for s in steps}
    for sc in screens:
        for b in sc["steps"]:
            assert b in ids, f"{file}: screen {sc['key']} names {b}, not in the table"
    done = {b for sc in screens for b in sc["steps"]} | {b for n in not_screens for b in n["steps"]}
    assert done == ids, f"{file}: boxes with neither a screen nor a reason: {sorted(ids - done)}"
    return {
        "module": module,
        "map_key": map_key,
        "group": group,
        "flows": [{
            "id": flow_id,
            "title": title,
            "version": version,
            "source": f"../Flow-SA-20261222/{file}",
            "made_by": "SA",
            "summary": summary,
            "lanes": lanes or list(dict.fromkeys(s["lane"] for s in steps)),
            "steps": steps,
            "screens": screens,
            "not_screens": not_screens,
            "open_issues": [],
        }],
        "notes": notes,
    }


def screen(key, title, role, type_, steps, purpose, fields=(), columns=(), actions=(), source_screen="", ask_sa=""):
    return {"key": key, "title": title, "role": role, "type": type_, "steps": list(steps), "purpose": purpose, "fields": list(fields), "columns": list(columns), "actions": list(actions), "source_screen": source_screen, "ask_sa": ask_sa}


# ── M9A บริหารกำลังคน ────────────────────────────────────────────────────────────────────────────────────────
STRUCT = "งานโครงสร้างและอัตรากำลัง"
HRD = "กองบริหารทรัพยากรบุคคล"
# one screen a box, so each step of the work is named for what is done on it
WFM_SCREENS = [
    screen("wfm-unit", "บันทึกโครงสร้างหน่วยงาน", STRUCT, "form", ["W01"],
           "เพิ่มหรือแก้ไขส่วนราชการตามกฎกระทรวงแบ่งส่วนราชการ แสดงเป็นแผนผังและตาราง",
           ["ประเภทหน่วยงาน (ตามกฎหมาย / แบ่งงานภายใน)", "ชื่อส่วนราชการ ฐานะหน่วยงาน และอำนาจหน้าที่", "เลขที่เอกสาร"],
           actions=["[เสนอ] บันทึกโครงสร้างหน่วยงาน"], source_screen="DPIS 6.x หัวข้อ 5.1, 5.6"),
    screen("wfm-model", "สร้างแบบจำลองโครงสร้าง", STRUCT, "form", ["W02"],
           "สร้างแบบจำลองโครงสร้าง แนบเอกสารอ้างอิง ระบุวันที่มีผล แล้วยืนยันโครงสร้าง",
           ["ชื่อแบบจำลอง", "แนบไฟล์เอกสารยืนยัน", "วันที่มีผล"],
           actions=["ยืนยันโครงสร้าง"], source_screen="DPIS 6.x หัวข้อ 5.2"),
    screen("wfm-define", "ขอกำหนดหรือปรับปรุงตำแหน่ง", STRUCT, "form", ["W03"],
           "ขอกำหนดตำแหน่งใหม่ หรือปรับปรุงชื่อและระดับตำแหน่ง พร้อมระบุว่าผ่านมติ อ.ก.พ. กระทรวงแล้วหรือไม่",
           ["ประเภทคำขอ (กำหนดตำแหน่งใหม่ / ปรับปรุงตำแหน่ง)", "ผ่านมติ อ.ก.พ. กระทรวง (ผ่าน / ยังไม่ผ่าน)", "แนบเอกสารประกอบ"],
           actions=["[เสนอ] ส่งคำขอกำหนดตำแหน่ง"], source_screen="DPIS 6.x หัวข้อ 5.8–5.9"),
    screen("wfm-assign", "จัดคนลงตำแหน่งและยืนยันคำสั่ง", STRUCT, "form", ["W04"],
           "เกลี่ยอัตรากำลัง จัดคนลงตำแหน่งตามแบบจำลอง ทำบัญชีแนบท้ายคำสั่ง แล้วยืนยันคำสั่ง",
           ["เลขที่คำสั่ง", "ปีงบประมาณ", "ผู้ลงนามคำสั่ง", "บัญชีแนบท้ายคำสั่ง (ระบบคำนวณ)"],
           actions=["ยืนยันคำสั่ง"], source_screen="DPIS 6.x หัวข้อ 5.3–5.5"),
    screen("wfm-analysis", "วิเคราะห์อัตรากำลัง", HRD, "form", ["W07"],
           "เทียบกรอบที่ได้รับอนุญาตกับคนที่มีอยู่จริง และคัดตำแหน่งว่างที่ไม่ติดสงวนตำแหน่ง",
           ["กรอบที่ได้รับอนุญาต (ระบบดึง)", "คนที่มีอยู่จริง (ระบบดึง)", "ตำแหน่งว่างที่ไม่ติดสงวนตำแหน่ง (ระบบดึง)", "[เสนอ] ข้อสังเกตจากการวิเคราะห์"],
           actions=["[เสนอ] บันทึกผลการวิเคราะห์"]),
    screen("wfm-plan", "จำแนกสาเหตุการว่างและจัดทำแผน", HRD, "form", ["W08"],
           "จำแนกสาเหตุการว่าง ตรวจงบประมาณ และจัดทำแผนความต้องการกำลังคน",
           ["สาเหตุการว่าง (เกษียณ / โอน / ลาออก)", "[เสนอ] ผลตรวจงบประมาณ (มีงบประมาณ / รองบประมาณ)", "แผนความต้องการกำลังคน"],
           actions=["[เสนอ] บันทึกแผนอัตรากำลัง"]),
    screen("wfm-propose", "เสนอขอใช้กรอบอัตรากำลัง", HRD, "form", ["W09"],
           "เสนอคำขอใช้กรอบอัตรากำลังต่อ อ.ก.พ. กรม หรือปลัดกระทรวง",
           ["เสนอต่อ (อ.ก.พ. กรม / ปลัดกระทรวง)", "[เสนอ] จำนวนตำแหน่งที่ขอใช้"],
           actions=["เสนอผู้มีอำนาจพิจารณา"]),
    screen("wfm-approve", "พิจารณากรอบอัตรากำลังที่ขอใช้", "ผู้มีอำนาจ / อ.ก.พ.", "review", ["W10"],
           "พิจารณาคำขอใช้กรอบอัตรากำลัง อนุมัติเพื่อส่งต่อสรรหา หรือปรับลดให้ปรับปรุงแผน",
           ["[เสนอ] ความเห็น"], actions=["อนุมัติ", "ปรับลด"]),
    screen("wfm-receive", "รับกรอบอัตรากำลังที่อนุมัติ", "กลุ่มงานสรรหาฯ", "form", ["W11"],
           "รับเลขที่ตำแหน่ง สายงาน ระดับ สังกัด และคุณสมบัติเฉพาะตำแหน่ง เพื่อประกาศรับสมัคร",
           ["เลขที่ตำแหน่ง", "สายงาน ระดับ และสังกัด", "คุณสมบัติเฉพาะตำแหน่ง"],
           actions=["[เสนอ] รับกรอบอัตรากำลัง"]),
    screen("wfm-recruit", "ดำเนินการสรรหาหรือสอบแข่งขัน", "กลุ่มงานสรรหาฯ", "form", ["W12"],
           "สอบแข่งขัน ขอใช้บัญชี และออกคำสั่งเรียกรายงานตัว ในเมนูสรรหาและบรรจุ",
           ["[เสนอ] เลขที่งานสรรหา", "[เสนอ] วิธีสรรหา (สอบแข่งขัน / ขอใช้บัญชี)", "วันรายงานตัว"],
           actions=["[เสนอ] บันทึกผลการสรรหา"], source_screen="DPIS 6.x หัวข้อ 18"),
    screen("wfm-appoint", "บันทึกการบรรจุแต่งตั้งและรายงานตัว", "กลุ่มงานสรรหาฯ", "form", ["W13"],
           "บันทึกผู้ได้รับการบรรจุและวันรายงานตัว ออกคำสั่งบรรจุแต่งตั้ง แล้วส่งผลกลับไปปรับสถานะตำแหน่ง",
           ["ผู้ได้รับการบรรจุ", "วันรายงานตัว", "[เสนอ] เลขที่คำสั่งบรรจุแต่งตั้ง", "บัญชีแนบท้ายคำสั่ง (ระบบคำนวณ)"],
           actions=["[เสนอ] บันทึกการบรรจุและรายงานตัว"], source_screen="DPIS 6.x หัวข้อ 19"),
]
WFM_NOT = [
    {"steps": ["W05", "W06"], "why": "ระบบจัดเก็บข้อมูลตำแหน่ง ส่งเข้า DC ของ ก.พ. และดึงข้อมูลเข้าบริหารกำลังคนเอง"},
    {"steps": ["W14"], "why": "จบกระบวนการ: ระบบปรับสถานะตำแหน่งเป็นมีผู้ครองและสร้างทะเบียนประวัติ"},
]
WFM_NOTES = [
    "ชื่อไฟล์เป็น MOF-HR-BPF-M9A_1.0.0-DRAFT แต่ชื่อเรื่องและรหัสแผนภาพใช้ MOF-HR-BPF-WFM_1.0.0-DRAFT — ใช้ id \"M9A\" ตามชื่อไฟล์",
    "ไฟล์ลงวันที่ 18 ธันวาคม 2569 แต่มาในโฟลเดอร์ Flow-SA-20261222",
    "W13 ไปต่อ \"W14 Loop → W05\": เส้นวนกลับคือการอัปเดตสถานะตำแหน่ง ซึ่ง W14 ทำ (systems-hr.ts ให้ W13 ไป W14 อย่างเดียว)",
    "W01–W05 ซ้อนกับ M2A (จัดโครงสร้างและบัญชีตำแหน่ง) ที่ผังองค์กรของระบบแสดงอยู่แล้ว",
]

# ── M10A การโอนย้าย ──────────────────────────────────────────────────────────────────────────────────────────
PERSON = "บุคลากร / ผู้ประสงค์โอนย้าย"
SBK = "ส่วนบริหารงานบุคคล (สบค.)"
MOVE = "ส่วนบริหารงานบุคคล / อ.ก.พ."
TRN_SCREENS = [
    screen("trn-request", "ยื่นคำขอโอนย้าย", PERSON, "form", ["T01"],
           "ข้าราชการยื่นคำขอด้วยตนเอง หรือผู้บังคับบัญชาเสนอชื่อ ระบุตำแหน่งเป้าหมาย สังกัด และเหตุผล",
           ["ประเภทความประสงค์ (ย้ายภายในกรม / ส่งโอน / รับโอน)", "ตำแหน่งเป้าหมาย", "สังกัด", "เหตุผลความจำเป็น", "สำเนา ก.พ.7 (ระบบดึงจาก SEIS)", "แนบเอกสารรับรองคุณสมบัติ"],
           actions=["[เสนอ] ยื่นคำขอโอนย้าย"]),
    screen("trn-classify", "จำแนกประเภทคำขอโอนย้าย", SBK, "review", ["T02"],
           "แยกคำขอเป็นการโอน (รับหรือส่งภายนอกกรม) หรือการย้าย (ภายในกรม)",
           actions=["การโอน (ภายนอกกรม)", "การย้าย (ภายในกรม)"]),
    screen("trn-direction", "แยกรับโอนหรือส่งโอน", "ผู้บังคับบัญชา / สังกัดอื่น", "review", ["T03"],
           "แยกทิศทางการโอน: รับข้าราชการจากภายนอกเข้ากรม หรือส่งข้าราชการออกนอกกรม",
           actions=["รับโอนเข้ากรม", "ส่งโอนออกนอกกรม"]),
    screen("trn-receive-check", "ตรวจตำแหน่งว่างและคุณสมบัติผู้ขอรับโอน", "บุคลากร / สบค.", "form", ["T04"],
           "ตรวจอัตราว่างและคุณสมบัติของผู้ขอรับโอน จากข้อมูลโครงสร้างและตำแหน่ง",
           ["[เสนอ] ผู้ขอรับโอนและส่วนราชการต้นทาง", "เลขที่ตำแหน่งว่าง และสถานะตำแหน่ง (ระบบดึง)", "สังกัด สำนัก และกอง (ระบบดึง)", "สายงาน ระดับตำแหน่ง และกรอบเงินเดือน (ระบบดึง)", "คุณสมบัติเฉพาะสำหรับตำแหน่ง (ระบบตรวจ)"],
           actions=["[เสนอ] บันทึกผลตรวจและขอความยินยอม"]),
    screen("trn-letter", "รับหนังสือขอตัวจากส่วนราชการอื่น", SBK, "form", ["T07"],
           "บันทึกหนังสือขอตัว ตรวจภาระผูกพันและผลกระทบอัตรากำลัง แล้วส่ง ผอ.กองพิจารณา",
           ["เลขรับหนังสือ", "หน่วยงานปลายทาง", "วันที่มีผลขอรับโอน", "ภาระผูกพัน ทุนศึกษา และวินัย (ระบบตรวจ)", "[เสนอ] ผลกระทบอัตรากำลัง"],
           actions=["[เสนอ] ส่ง ผอ.กองพิจารณา"]),
    screen("trn-director", "ให้ความเห็นชอบการโอนออก", "ผู้บังคับบัญชา / สบค.", "form", ["T08"],
           "ผอ.กองให้ความเห็นชอบ โดยดูภาระผูกพัน หนี้สิน คดีวินัย และรายการส่งมอบงานจากการออกจากราชการ",
           ["สถานะภาระผูกพัน (ระบบดึง)", "ภาระหนี้สินสวัสดิการ เงินยืมราชการ และคดีวินัยค้างพิจารณา (ระบบดึง)", "รายการส่งมอบงาน", "[เสนอ] ความเห็น ผอ.กอง"],
           actions=["[เสนอ] เห็นชอบให้โอน"]),
    screen("trn-draft-transfer", "สรุปเรื่องและร่างคำสั่งโอน", SBK, "form", ["T06"],
           "รวบรวมหนังสือยินยอมและประวัติ จัดทำร่างคำสั่งรับโอนหรือให้โอน แล้วเสนอผู้มีอำนาจ",
           ["แนบหนังสือยินยอม", "เลขที่ตำแหน่งเดิม → ใหม่", "วันที่มีผลบังคับใช้"],
           actions=["[เสนอ] เสนอร่างคำสั่งโอน"]),
    screen("trn-move-check", "ตรวจตำแหน่งว่างภายในกรม", MOVE, "form", ["T09"],
           "เลือกตำแหน่งว่างหรือตำแหน่งสับเปลี่ยนภายในกรม ระบบตรวจคุณสมบัติและผลการประเมินต่อทันที",
           ["ผังโครงสร้างองค์กรภายในกรม (ระบบดึง)", "เลขที่ตำแหน่งที่เปิดว่าง หรือตำแหน่งสำหรับย้ายสับเปลี่ยน", "สถานะการครองตำแหน่ง (ระบบดึง)"],
           actions=["[เสนอ] บันทึกตำแหน่งที่จะย้าย"]),
    screen("trn-draft-move", "ร่างคำสั่งย้าย", MOVE, "form", ["T11"],
           "รวบรวมความเห็นชอบของ ผอ.กองต้นทางและปลายทาง แล้วจัดทำร่างคำสั่งย้ายภายในกรม",
           ["ความเห็นชอบ ผอ.กองต้นทาง", "ความเห็นชอบ ผอ.กองปลายทาง", "ตำแหน่งและหน่วยงานเดิม → ใหม่"],
           actions=["[เสนอ] เสนอร่างคำสั่งย้าย"]),
    screen("trn-decide", "พิจารณาอนุมัติการโอนหรือย้าย", "ผู้บริหาร / อ.ก.พ. กรม", "review", ["T12"],
           "ผู้มีอำนาจอนุมัติคำสั่งโอนหรือคำสั่งย้าย หรือไม่อนุมัติพร้อมเหตุผล",
           ["[เสนอ] เหตุผล (กรณีไม่อนุมัติ)"], actions=["อนุมัติ", "ไม่อนุมัติ"]),
    screen("trn-order", "ออกคำสั่งโอนหรือคำสั่งย้าย", SBK, "form", ["T13"],
           "ลงเลขที่คำสั่งและวันที่สั่ง แล้วแจ้งเวียนบุคลากรและหน่วยงานต้นทาง-ปลายทาง",
           ["เลขที่คำสั่ง", "วันที่สั่ง", "วันที่มีผลบังคับใช้", "[เสนอ] หน่วยงานที่แจ้งเวียน"],
           actions=["[เสนอ] ออกคำสั่ง"]),
    screen("trn-report", "รายงานตัวและส่งมอบงาน", PERSON, "form", ["T14"],
           "รับทราบคำสั่ง ส่งมอบงานจากหน่วยงานเดิม และยืนยันตัวตนผ่าน ThaiD",
           ["ยืนยันตัวตนรับทราบคำสั่ง (ระบบตรวจผ่าน Digital ID แอป ThaiD)", "[เสนอ] รายการส่งมอบงาน", "[เสนอ] วันเข้าปฏิบัติหน้าที่ในหน่วยงานใหม่"],
           actions=["[เสนอ] รายงานตัว"]),
]
TRN_NOT = [
    {"steps": ["T05"], "why": "ส่วนราชการต้นทางให้ความยินยอมนอกระบบ ระบบจำลองว่าได้รับหนังสือยินยอมแล้ว"},
    {"steps": ["T10"], "why": "ระบบดึงผลประเมิน KPI, Competency และอายุงานจากประเมินการปฏิบัติราชการ ต่อจากการตรวจตำแหน่งว่าง (T09)"},
    {"steps": ["T15"], "why": "ระบบบันทึกประวัติการโอนหรือย้ายลงข้อมูลบุคลากร"},
    {"steps": ["T16"], "why": "จบกระบวนการ"},
]
TRN_NOTES = [
    "ชื่อไฟล์เป็น MOF-HR-BPF-M10A_1.1.0-DRAFT แต่ชื่อเรื่องและรหัสแผนภาพใช้ MOF-HR-BPF-TRN_1.1.0-DRAFT — ใช้ id \"M10A\" ตามชื่อไฟล์",
    "T02 ไปต่อ \"T03 / T09\" และ T03 ไปต่อ \"T04 / T07\" ไม่มีป้ายทางเลือก: ป้ายมาจากข้อความของกล่องเอง (systems-hr.ts edges)",
    "T12 ไปต่อ \"T13 / ยุติ\": ป้าย อนุมัติ / ไม่อนุมัติ มาจากแผงรายละเอียดของกล่อง",
    "ตารางกับแผนภาพวางบางกล่องไว้คนละแถบ: T04 และ T05 วาดในแถบบุคลากร, T08 ในแถบ สบค. แต่ข้อความว่า ผอ.กองเห็นชอบ, T09–T11 วาดในแถบผู้บริหาร แต่ตารางว่า ส่วนบริหารงานบุคคล / อ.ก.พ. — ใช้ตาราง ยกเว้น T08 (ผอ.กอง) และ T05 (ส่วนราชการต้นทาง นอกระบบ)",
]


def main():
    out = {
        "wfm": spec("MOF-HR-BPF-M9A_1.0.0-DRAFT.html", "M9A", "บริหารกำลังคน", "WORK", "CORE HR DATA",
                    "ปรับโครงสร้างและตำแหน่งตามคู่มือ DPIS หัวข้อ 5 ส่งข้อมูลตำแหน่งเข้า DC แล้ววิเคราะห์อัตรากำลัง จัดทำแผน ขออนุมัติกรอบ และส่งต่อสรรหา บรรจุ จนตำแหน่งมีผู้ครอง",
                    WFM_SCREENS, WFM_NOT, WFM_NOTES),
        "trn": spec("MOF-HR-BPF-M10A_1.1.0-DRAFT.html", "M10A", "การโอนย้าย", "TRANSFER", "PERSONNEL ENTRY & MOVEMENT",
                    "ข้าราชการยื่นคำขอหรือถูกเสนอชื่อ สบค. แยกเป็นการโอน (รับหรือส่งภายนอกกรม) หรือการย้ายภายในกรม ตรวจตำแหน่งและคุณสมบัติ ผู้มีอำนาจอนุมัติ ออกคำสั่ง แล้วรายงานตัวและปรับประวัติ",
                    TRN_SCREENS, TRN_NOT, TRN_NOTES),
    }
    for name, s in out.items():
        (SPECS / f"{name}.json").write_text(json.dumps(s, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        f = s["flows"][0]
        print(f"{name}: {len(f['steps'])} boxes, {len(f['screens'])} screens · " + " ".join(f"{x['id']}:{x['kind'][0]}" for x in f["steps"]))


if __name__ == "__main__":
    main()
