#!/usr/bin/env python3
"""Read the SA's HTML flows of บริหารกำลังคน and การโอนย้าย into one spec each, laid out by docs/flow-specs/SCHEMA.md.

Each file is an SVG swimlane with a step table and a detail panel per box ("Expansion Node"):
  M9A  บริหารกำลังคน (the file's own code WFM)   → docs/flow-specs/wfm.json
  M10A การโอนย้าย  (the file's own code TRN)    → docs/flow-specs/trn.json

The first drafts came on 22 Dec 2569 in ../SA/Flow-SA-20261222 (M9A 1.0.0, M10A 1.1.0); the ones read now came the same
afternoon in ../SA/Flow-SA-20261222_3 (M9A 1.2.0 of 21 Dec 2569, M10A 1.2.0-DRAFT-v5 of 22 Dec 2569, in its own folder
"การโอนย้าย" beside the OCSC rules it cites). The lead: "บริหารกำลังคน, การโอนย้าย มี SA ทำ flow มาเพิ่ม ... update web
ของเราด้วย".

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
FOLDER = "Flow-SA-20261222_3"


def clean(s, breaks=" "):
    s = re.sub(r"<br\s*/?>", breaks, s)
    s = re.sub(r"<[^>]+>", "", s)
    return re.sub(r"[ \t\r\n]+", " ", html.unescape(s)).strip()


def lane_of(s):
    # M10A 1.2.0 numbers its lanes in the table ("Lane 3: ส่วนบริหารงานบุคคล (สบค.)"): the number is the drawing's, not the name
    return re.sub(r"^Lane \d+:\s*", "", s)


def read(path):
    t = path.read_text(encoding="utf-8")
    title = clean(re.search(r"<title>(.*?)</title>", t, re.S).group(1))
    rows = []
    for m in re.finditer(r'<tr class="clickable-row[^"]*" data-node="([^"]+)">(.*?)</tr>', t, re.S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", m.group(2), re.S)
        # the column "ไปต่อที่" puts each way out on its own line: they are read as the engine's " / "
        rows.append({"id": m.group(1), "stage": clean(cells[1]), "text": clean(cells[2]), "lane": lane_of(clean(cells[3])), "next": clean(cells[5], " / ")})
    # the drawn shape of each box: a polygon is a decision
    shapes = {}
    for m in re.finditer(r'data-node="([A-Z][A-Z_0-9]*)"[^>]*>\s*(?:<!--.*?-->\s*)?<(rect|polygon|path)\b', t, re.S):
        shapes.setdefault(m.group(1), m.group(2))
    # the detail panel's records, read as text: only the box's type is used (ids such as T01A included)
    det = re.search(r"var NODE_DETAILS = \{(.*?)\n\};", t, re.S).group(1)
    types = {k: v for k, v in re.findall(r'"([A-Z]\d{2}[A-Z]?)"\s*:\s*\{\s*code:"[^"]*",\s*type:"([^"]*)"', det)}
    return title, rows, shapes, types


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
    path = SA / FOLDER / file
    title, rows, shapes, types = read(path)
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
            "source": f"../{FOLDER}/{file}",
            "made_by": "SA",
            "summary": summary,
            # the table's lanes: the drawing's comments carry notes of layout beside their names
            "lanes": list(dict.fromkeys(s["lane"] for s in steps)),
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
HRD = "กองบริหารทรัพยากรบุคคล"
BOARD = "ผู้มีอำนาจ / อ.ก.พ."
RECRUIT = "กลุ่มงานสรรหาฯ"
# one screen a box, so each step of the work is named for what is done on it
WFM_SCREENS = [
    screen("wfm-view", "เริ่มวิเคราะห์อัตรากำลังจากโครงสร้างหน่วยงาน", HRD, "form", ["W01"],
           "เลือกปีงบประมาณ สังกัด และประเภทบุคลากรที่จะตรวจสอบ ระบบดึงโครงสร้าง ตำแหน่ง และสถานะตำแหน่งล่าสุดมาให้",
           ["ปีงบประมาณ", "สังกัด", "ประเภทบุคลากร (ข้าราชการ / พนักงานราชการ / ลูกจ้างประจำ / ลูกจ้างชั่วคราว)"],
           actions=["[เสนอ] ดึงข้อมูลล่าสุดและเริ่มวิเคราะห์"], source_screen="Dashboard / Org Chart View"),
    screen("wfm-analysis", "วิเคราะห์อัตรากำลัง", HRD, "form", ["W03"],
           "เทียบกรอบที่ได้รับอนุมัติกับคนที่มีอยู่จริง คัดตำแหน่งว่างที่ไม่ติดสงวนตำแหน่ง และดูสัดส่วนสาเหตุการสูญเสีย",
           ["กรอบที่ได้รับอนุมัติ (ระบบดึง)", "คนที่มีอยู่จริง (ระบบดึง)", "ตำแหน่งว่างที่ไม่ติดสงวนตำแหน่ง (ระบบดึง)", "สัดส่วนสาเหตุการสูญเสีย (ระบบคำนวณ)", "[เสนอ] ข้อสังเกตจากการวิเคราะห์"],
           actions=["[เสนอ] บันทึกผลการวิเคราะห์"], source_screen="Workforce Analytics"),
    screen("wfm-plan", "จัดทำแผนและคำขอใช้อัตรากำลัง", HRD, "form", ["W04"],
           "จำแนกความต้องการกำลังคนตามสาเหตุ ตรวจวงเงินค่าตอบแทนเฉลี่ยภายใต้กรอบมูลค่ารวม และจัดทำแผน ถ้าถูกส่งกลับให้ปรับลดหรือเกลี่ยภายใน",
           ["สาเหตุความต้องการ (เกษียณ / โอน / ลาออก / กำหนดใหม่)", "วงเงินค่าตอบแทนเฉลี่ยภายใต้กรอบมูลค่ารวม (ระบบคำนวณ)", "แผนความต้องการกำลังคน"],
           actions=["[เสนอ] บันทึกแผนอัตรากำลัง"], source_screen="Workforce Planning"),
    screen("wfm-orders", "จัดทำคำสั่งและบัญชีแนบท้าย", HRD, "form", ["W05"],
           "จัดทำคำสั่งและบัญชีแนบท้ายคำสั่งตามหัวข้อที่ 2 ก่อนเสนอผู้มีอำนาจลงนาม",
           ["ประเภทคำสั่ง (กำหนดตำแหน่งใหม่ / ปรับปรุงตำแหน่ง / เกลี่ยอัตรากำลัง / จัดคนลง / สงวนตำแหน่ง / แก้ไขคำสั่ง คส.12 / ยกเลิกคำสั่ง คส.13)", "ผ่านมติ อ.ก.พ. กระทรวง (ผ่าน / ยังไม่ผ่าน)", "บัญชีแนบท้ายคำสั่ง (ระบบคำนวณ)"],
           actions=["[เสนอ] จัดทำคำสั่งและบัญชีแนบท้าย"], source_screen="Order & Report Generator"),
    screen("wfm-propose", "เสนอผู้มีอำนาจพิจารณา", HRD, "form", ["W06"],
           "แนบแผนอัตรากำลัง บัญชีแนบท้ายคำสั่ง และมติที่เกี่ยวข้อง เสนอ อ.ก.พ. กรม หรือปลัดกระทรวงพิจารณาอนุมัติและลงนาม",
           ["เสนอต่อ (อ.ก.พ. กรม / ปลัดกระทรวง)", "แนบแผนอัตรากำลังและบัญชีแนบท้ายคำสั่ง", "[เสนอ] มติที่เกี่ยวข้อง"],
           actions=["เสนอผู้มีอำนาจพิจารณา"], source_screen="Approval Workflow"),
    screen("wfm-approve", "พิจารณากรอบอัตรากำลัง", BOARD, "review", ["W07"],
           "พิจารณาแผน คำสั่ง และกรอบอัตรากำลังที่เสนอ อนุมัติเพื่อส่งต่อสรรหา หรือปรับลดพร้อมเหตุผลให้ปรับแผน",
           ["[เสนอ] เหตุผล (กรณีปรับลด)"], actions=["อนุมัติ", "ปรับลด"], source_screen="Approval Gate"),
    screen("wfm-receive", "รับกรอบอัตรากำลังที่อนุมัติ", RECRUIT, "form", ["W08"],
           "รับเลขที่ตำแหน่ง สายงาน ระดับ สังกัด และคุณสมบัติเฉพาะตำแหน่งที่อนุมัติ เพื่อจัดทำประกาศรับสมัคร โดยไม่ต้องบันทึกซ้ำ",
           ["เลขที่ตำแหน่ง สายงาน ระดับ และสังกัด (ระบบดึง)", "คุณสมบัติเฉพาะตำแหน่ง (ระบบดึง)"],
           actions=["[เสนอ] รับกรอบอัตรากำลัง"], source_screen="Recruitment Inbound"),
    screen("wfm-recruit", "ส่งต่อสรรหาและบรรจุแต่งตั้ง", RECRUIT, "form", ["W09"],
           "ส่งตำแหน่งว่างไปสอบแข่งขันหรือขอใช้บัญชี เรียกรายงานตัว และบรรจุแต่งตั้งตามมาตรา 57 ในเมนูสรรหาและบรรจุ แล้วระบบปรับสถานะตำแหน่งให้เอง",
           ["[เสนอ] วิธีสรรหา (สอบแข่งขัน / ขอใช้บัญชี)", "ผู้ได้รับการบรรจุ", "วันรายงานตัว", "[เสนอ] เลขที่คำสั่งบรรจุแต่งตั้ง"],
           actions=["[เสนอ] ส่งต่อสรรหาและบรรจุ"], source_screen="Module สรรหา (DPIS 6.x หัวข้อ 18)"),
]
WFM_NOT = [
    {"steps": ["W02"], "why": "ระบบดึงโครงสร้าง ตำแหน่ง อัตราเงินเดือน และสถานะตำแหน่งจากโครงสร้างและอัตรากำลังเอง"},
    {"steps": ["W10"], "why": "จบกระบวนการ: ระบบปรับสถานะตำแหน่งเป็นมีผู้ครองและสร้างทะเบียนประวัติ"},
]
WFM_NOTES = [
    "ชื่อไฟล์เป็น MOF-HR-BPF-M9A_1.2.0-DRAFT แต่ชื่อเรื่องและรหัสแผนภาพใช้ MOF-HR-BPF-WFM_1.2.0-DRAFT — ใช้ id \"M9A\" ตามชื่อไฟล์",
    "รุ่น 1.2.0 (21 ธันวาคม 2569, มาในโฟลเดอร์ Flow-SA-20261222_3) แทนรุ่น 1.0.0: ตัดแถบงานโครงสร้างฯ และ W02–W04 เดิม เพิ่ม W01 ดูโครงสร้างเป็นจุดเริ่ม และ W05 ออกคำสั่งและรายงาน แล้วเรียงเลขใหม่ W01–W10",
    "W01 วาดเป็นจุดเริ่ม แต่เป็นงานของกองบริหารทรัพยากรบุคคลที่เลือกปีงบประมาณ สังกัด และประเภทบุคลากร (systems-move.ts who)",
    "W09 ไปต่อ \"W10 / Loop → W02\": เส้นวนกลับคือการปรับสถานะตำแหน่งในฐานข้อมูลกลาง ซึ่ง W10 ทำ (systems-move.ts ให้ W09 ไป W10 อย่างเดียว)",
]

# ── M10A การโอนย้าย ──────────────────────────────────────────────────────────────────────────────────────────
PERSON = "บุคลากร / ผู้ประสงค์โอนย้าย"
DIRECTOR = "ผู้บังคับบัญชา / ผอ.กอง"
SBK = "ส่วนบริหารงานบุคคล (สบค.)"
EXEC = "ผู้บริหาร / อ.ก.พ. กรม"
TRN_SCREENS = [
    screen("trn-request", "ยื่นคำขอโอนย้าย", PERSON, "form", ["T01A"],
           "ยื่นคำขอโอนย้ายด้วยตนเอง ระบุตำแหน่งเป้าหมาย สังกัด และเหตุผล ระบบแนบสำเนา ก.พ.7 ให้",
           ["ประเภทความประสงค์ (ย้ายภายในกรม / ส่งโอน / รับโอน)", "ตำแหน่งเป้าหมาย", "สังกัด", "เหตุผลความจำเป็น", "สำเนา ก.พ.7 (ระบบดึงจาก SEIS)", "แนบเอกสารรับรองคุณสมบัติ"],
           actions=["[เสนอ] ยื่นคำขอโอนย้าย"], source_screen="Self-Service Portal"),
    screen("trn-open", "ลงรับหนังสือหรือเปิดรายการโอนย้าย", SBK, "form", ["T01B"],
           "ลงรับหนังสือขอตัวจากส่วนราชการอื่น หรือเอกสารเสนอชื่อของฝ่ายบริหาร บันทึกบุคลากรเป้าหมาย แล้วเลือกประเภทการโอนย้ายเพื่อส่งเข้าการจำแนก",
           ["ที่มา (หนังสือขอตัวจากส่วนราชการอื่น / เสนอชื่อโดยฝ่ายบริหาร / ผู้ขอโอนจากส่วนราชการอื่น)", "เลขรับหนังสือ", "ส่วนราชการอื่น"],
           actions=["[เสนอ] เปิดรายการโอนย้าย"], source_screen="HR Admin Portal"),
    screen("trn-classify", "จำแนกประเภทการโอนย้าย", SBK, "review", ["T02"],
           "แยกเรื่องเป็นการโอน (รับหรือส่งภายนอกกรม) หรือการย้าย (ภายในกรม)",
           actions=["การโอน (ภายนอกกรม)", "การย้าย (ภายในกรม)"]),
    screen("trn-direction", "แยกรับโอนหรือส่งโอน", SBK, "review", ["T03"],
           "แยกทิศทางการโอน: รับข้าราชการจากภายนอกเข้ากรม หรือส่งข้าราชการออกนอกกรม",
           actions=["รับโอนเข้ากรม", "ส่งโอนออกนอกกรม"], source_screen="Transfer Branch"),
    screen("trn-receive-check", "ตรวจตำแหน่งว่างและคุณสมบัติผู้ขอรับโอน", SBK, "form", ["T04"],
           "ตรวจอัตราว่างและคุณสมบัติของผู้ขอรับโอน จากข้อมูลโครงสร้างและตำแหน่ง",
           ["[เสนอ] ผู้ขอรับโอนและส่วนราชการต้นทาง", "เลขที่ตำแหน่งว่าง และสถานะตำแหน่ง (ระบบดึง)", "สังกัด สำนัก และกอง (ระบบดึง)", "สายงาน ระดับตำแหน่ง และกรอบเงินเดือน (ระบบดึง)", "คุณสมบัติเฉพาะสำหรับตำแหน่ง (ระบบตรวจ)"],
           actions=["[เสนอ] บันทึกผลตรวจ"], source_screen="เชื่อม Module โครงสร้างและตำแหน่ง"),
    screen("trn-consent", "ขอความยินยอมจากส่วนราชการต้นทาง", SBK, "form", ["T05"],
           "มีหนังสือขอรับโอนและขอประวัติไปยังกรมหรือกระทรวงต้นทาง ตรวจประวัติวินัย การลา และภาระชดใช้ทุน และติดตามการยับยั้งการโอนซึ่งต้องไม่เกิน 90 วัน",
           ["วันที่คาดว่าจะรับโอน", "ประวัติวินัย การลา และภาระชดใช้ทุนจากหน่วยงานต้นทาง", "การยับยั้งการโอน (ไม่มี / มี ไม่เกิน 90 วัน)"],
           actions=["[เสนอ] บันทึกการขอความยินยอม"], source_screen="Correspondence Workflow"),
    screen("trn-letter", "รับหนังสือขอตัวจากส่วนราชการอื่น", SBK, "form", ["T07"],
           "บันทึกหนังสือขอตัว ตรวจภาระผูกพัน การชดใช้ทุน วินัย และผลกระทบอัตรากำลัง แล้วส่ง ผอ.กองพิจารณา",
           ["เลขรับหนังสือ", "หน่วยงานปลายทาง", "วันที่มีผลขอรับโอน", "ภาระผูกพัน ชดใช้ทุน และวินัย (ระบบตรวจ)", "[เสนอ] ผลกระทบอัตรากำลัง"],
           actions=["[เสนอ] ส่ง ผอ.กองพิจารณา"]),
    screen("trn-director", "ให้ความเห็นชอบการโอนออก", DIRECTOR, "form", ["T08"],
           "ผอ.กองให้ความเห็นชอบ โดยดูภาระผูกพัน การชดใช้ทุน หนี้สิน คดีวินัย และรายการส่งมอบงานจากการออกจากราชการ",
           ["สถานะภาระผูกพันและการชดใช้ทุน (ระบบดึง)", "ภาระหนี้สินสวัสดิการ เงินยืมราชการ และคดีวินัยค้างพิจารณา (ระบบดึง)", "รายการส่งมอบงาน", "[เสนอ] ความเห็น ผอ.กอง"],
           actions=["[เสนอ] เห็นชอบให้โอน"]),
    screen("trn-draft-transfer", "สรุปเรื่องและร่างคำสั่งโอน", SBK, "form", ["T06"],
           "รวบรวมหนังสือยินยอมและประวัติ จัดทำร่างคำสั่งรับโอนหรือให้โอน กำหนดวันมีผล แล้วเสนอผู้มีอำนาจ",
           ["แนบหนังสือยินยอม", "เลขที่ตำแหน่งเดิม → ใหม่", "วันที่มีผลบังคับใช้"],
           actions=["[เสนอ] เสนอร่างคำสั่งโอน"], source_screen="Order Drafting"),
    screen("trn-move-check", "ตรวจตำแหน่งว่างภายในกรม", SBK, "form", ["T09"],
           "เลือกตำแหน่งว่างหรือตำแหน่งสับเปลี่ยนภายในกรม ระบบตรวจคุณสมบัติและผลการประเมินต่อทันที",
           ["ผังโครงสร้างองค์กรภายในกรม (ระบบดึง)", "เลขที่ตำแหน่งที่เปิดว่าง หรือตำแหน่งสำหรับย้ายสับเปลี่ยน", "สถานะการครองตำแหน่ง (ระบบดึง)"],
           actions=["[เสนอ] บันทึกตำแหน่งที่จะย้าย"], source_screen="เชื่อม Module โครงสร้างและตำแหน่ง"),
    screen("trn-draft-move", "ร่างคำสั่งย้าย", SBK, "form", ["T11"],
           "รวบรวมความเห็นชอบของ ผอ.กองต้นทางและปลายทาง แล้วจัดทำร่างคำสั่งย้ายภายในกรม",
           ["ความเห็นชอบ ผอ.กองต้นทาง", "ความเห็นชอบ ผอ.กองปลายทาง", "ตำแหน่งและหน่วยงานเดิม → ใหม่"],
           actions=["[เสนอ] เสนอร่างคำสั่งย้าย"], source_screen="Order Drafting"),
    screen("trn-decide", "พิจารณาอนุมัติการโอนหรือย้าย", EXEC, "review", ["T12"],
           "ผู้มีอำนาจอนุมัติคำสั่งโอนหรือคำสั่งย้าย หรือไม่อนุมัติพร้อมเหตุผล",
           ["[เสนอ] เหตุผล (กรณีไม่อนุมัติ)"], actions=["อนุมัติ", "ไม่อนุมัติ"]),
    screen("trn-order", "ออกคำสั่งโอนหรือคำสั่งย้าย", SBK, "form", ["T13"],
           "ลงเลขที่คำสั่งและวันที่สั่ง แล้วแจ้งเวียนบุคลากรและหน่วยงานต้นทาง-ปลายทาง",
           ["เลขที่คำสั่ง", "วันที่สั่ง", "วันที่มีผลบังคับใช้", "[เสนอ] หน่วยงานที่แจ้งเวียน"],
           actions=["[เสนอ] ออกคำสั่ง"], source_screen="Order Issuance"),
    screen("trn-report", "รายงานตัวและส่งมอบงาน", PERSON, "form", ["T14"],
           "รับทราบคำสั่ง ส่งมอบงานจากหน่วยงานเดิม และยืนยันตัวตนผ่าน ThaiD ระบบปรับสถานะตำแหน่งใหม่จากว่างเป็นครองให้เอง",
           ["ยืนยันตัวตนรับทราบคำสั่ง (ระบบตรวจผ่าน Digital ID แอป ThaiD)", "[เสนอ] รายการส่งมอบงาน", "[เสนอ] วันเข้าปฏิบัติหน้าที่ในหน่วยงานใหม่"],
           actions=["[เสนอ] รายงานตัว"], source_screen="Digital ID (ThaiD) + เชื่อมกลับ M-ORG"),
]
TRN_NOT = [
    {"steps": ["T10"], "why": "ระบบดึงผลประเมิน KPI, Competency สถานะทดลองงาน และอายุงานจากประเมินการปฏิบัติราชการ ต่อจากการตรวจตำแหน่งว่าง (T09)"},
    {"steps": ["T15"], "why": "ระบบบันทึกประวัติการโอนหรือย้ายลงข้อมูลบุคลากร"},
    {"steps": ["T16"], "why": "จบกระบวนการ"},
]
TRN_NOTES = [
    "ชื่อไฟล์เป็น MOF-HR-BPF-M10A_1.2.0-DRAFT แต่ชื่อเรื่องและรหัสแผนภาพใช้ MOF-HR-BPF-TRN_1.2.0-DRAFT-v5 — ใช้ id \"M10A\" ตามชื่อไฟล์",
    "รุ่น 1.2.0-DRAFT-v5 (22 ธันวาคม 2569, มาในโฟลเดอร์ Flow-SA-20261222_3/การโอนย้าย) แทนรุ่น 1.1.0: T01 แยกเป็น T01A (บุคลากรยื่นเอง) และ T01B (สบค. ลงรับหนังสือหรือเปิดรายการ), T02–T07 อยู่ในแถบ สบค. ทั้งหมด (T05 เป็นหนังสือของ สบค. ยับยั้งไม่เกิน 90 วัน), T08 อยู่ในแถบ ผอ.กอง และ T14 เชื่อมกลับโครงสร้างและตำแหน่ง (M-ORG) เพื่อปรับตำแหน่งว่างเป็นครอง",
    "ตารางเขียนแถบเป็น \"Lane 3: ส่วนบริหารงานบุคคล (สบค.)\": เลขแถบเป็นของแผนภาพ จึงตัดออก",
    "T02 ไปต่อ \"T03 / T09\" และ T03 ไปต่อ \"T04 / T07\" ไม่มีป้ายทางเลือก: ป้ายมาจากข้อความของกล่องเอง (systems-move.ts edges)",
    "T12 ไปต่อ \"T13 / ยุติ\": ป้าย อนุมัติ / ไม่อนุมัติ มาจากข้อความของกล่อง",
    "T14 แผงรายละเอียดเป็นชนิด sys (ส่งสัญญาณกลับไปปรับตำแหน่ง) แต่วาดในแถบบุคลากรและเป็นการรายงานตัวผ่าน ThaiD ของบุคลากร: เป็นงานของบุคลากร (systems-move.ts who); \"T15 & M-ORG\" อ่านเป็นไป T15 เพราะ M-ORG คือโครงสร้างและอัตรากำลัง ไม่ใช่กล่องของ flow นี้",
]


def main():
    out = {
        "wfm": spec("MOF-HR-BPF-M9A_1.2.0-DRAFT.html", "M9A", "บริหารกำลังคน", "WORK", "CORE HR DATA",
                    "ดูโครงสร้างหน่วยงานแล้วระบบดึงตำแหน่งจากโครงสร้างและอัตรากำลัง วิเคราะห์อัตรากำลัง จัดทำแผน ออกคำสั่งตามหัวข้อที่ 2 ขออนุมัติกรอบ และส่งต่อสรรหา บรรจุ จนตำแหน่งมีผู้ครอง",
                    WFM_SCREENS, WFM_NOT, WFM_NOTES),
        "trn": spec("การโอนย้าย/MOF-HR-BPF-M10A_1.2.0-DRAFT.html", "M10A", "การโอนย้าย", "TRANSFER", "PERSONNEL ENTRY & MOVEMENT",
                    "ข้าราชการยื่นคำขอเอง หรือ สบค. ลงรับหนังสือขอตัวหรือเปิดรายการที่ฝ่ายบริหารเสนอชื่อ แล้ว สบค. แยกเป็นการโอน (รับหรือส่งภายนอกกรม) หรือการย้ายภายในกรม ตรวจตำแหน่งและคุณสมบัติ ผู้มีอำนาจอนุมัติ ออกคำสั่ง แล้วรายงานตัว ปรับตำแหน่งและประวัติ",
                    TRN_SCREENS, TRN_NOT, TRN_NOTES),
    }
    for name, s in out.items():
        (SPECS / f"{name}.json").write_text(json.dumps(s, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        f = s["flows"][0]
        print(f"{name}: {len(f['steps'])} boxes, {len(f['screens'])} screens · " + " ".join(f"{x['id']}:{x['kind'][0]}" for x in f["steps"]))


if __name__ == "__main__":
    main()
