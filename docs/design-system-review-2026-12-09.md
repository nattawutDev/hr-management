# ตรวจ Design System — ไฟล์ Figma MOF-HR (v3.1.0)

ตรวจเมื่อ 9 ธ.ค. 2569 · ไฟล์ `ot7blhADJw5X00gciy0N4a` · หน้า Docs, Components, Screens (ไม่ได้ตรวจหน้า Sandbox)
วิธีตรวจ: อ่านค่าจากไฟล์โดยตรง (variables 238 ตัว, text style 14, component set 23 ชุด, node ในหน้า Screens 15,195 ตัว) และดูภาพหน้าจอจริง 14 ภาพ

ป้าย: [A] ยืนยันจากค่าในไฟล์แล้ว · [B] เห็นจากภาพ หรืออ้างมาตรฐานภายนอกจากความจำ ยังไม่ได้ตรวจซ้ำ

> **ตรวจรอบ 2 แล้วเมื่อ 10 ธ.ค. 2569 (ไฟล์ขึ้นเป็น v3.3.0) ให้ใช้ฉบับรอบ 2 แทนฉบับนี้**
> ฉบับรอบ 2: `poc/docs/design-system-review-2026-12-10.html` (หน้าเดียวกับ artifact ที่ส่งให้น้อง) จัดเป็น 10 เรื่อง เรื่องที่ 1 คือโครงสร้างไฟล์ Figma พร้อมโครง page ที่แนะนำ
>
> ข้อความในฉบับนี้ที่รอบ 2 พบว่าไม่ตรงแล้ว หรือเขียนผิด:
> 1. **Component ที่ขาด (ข้อ 7)**: Select, Timeline Entry, Progress Bar มีแล้วใน v3.2.0–3.3.0 ที่ยังขาดคือ Date Picker, รายการตัวเลือกของ Select, Textarea, File Upload, Breadcrumb, Tooltip, Dropdown Menu, Dialog ทั่วไป, Drawer ส่วน M1A-02 ยังไม่ได้เปลี่ยนมาใช้ Select
> 2. **Icon สีเข้มในปุ่มกรมท่า (ข้อ 4)**: ตัว component ถูกต้อง ที่ผิดคือ override ใน 3 instance (`272:61`, `329:2070`, `438:2805`) และ icon 74 ตัวโครงสร้างเดียวกันอยู่แล้ว จึงแก้ด้วยการ reset override ไม่ต้องจัด layer ของ icon ใหม่
> 3. **Contrast ของ state disabled**: WCAG 1.4.3 ยกเว้นของที่ใช้งานไม่ได้ จึงเป็นเรื่องอ่านไม่ออก (และเป็นเหตุผลให้มี state read-only) ไม่ใช่การตกเกณฑ์ WCAG เช่นเดียวกับ icon ที่มองไม่เห็น ซึ่งปุ่มมีข้อความกำกับ จึงไม่ตก 1.4.11 โดยตรง
> 4. **ลำดับความสำคัญของปุ่ม (ข้อ 5)**: `secondary` มีขอบอยู่แล้ว ตัวที่เป็นปัญหาคือ `neutral` (เทาทึบ) ที่ใช้กับปุ่มยกเลิก และการไม่มี ghost, link, loading, icon อย่างเดียว
> 5. **เอกสารไม่ตรง (ข้อ 9)**: เลขเวอร์ชันมี 3 ค่า (ปก 3.0.0 · หัว Changelog 3.0.0 · Usage Guidelines อ้าง v1.5.0) ขณะที่รายการล่าสุดคือ 3.3.0 และจำนวน icon เขียน 69 นับได้ 74
> 6. **ตัวเลข "layer ชื่อเริ่มต้น 1,018 ตัว"**: รอบ 2 นับซ้ำแล้วไม่ได้ตัวเลขนี้ ไม่ควรอ้างต่อ
> 7. **ตัวเลขการผูก token ใน component**: เปลี่ยนไปเพราะมี component ใหม่ (text style 293 จาก 341, gap 251 จาก 355, padding 710 จาก 1,075)
>
> ของใหม่ที่รอบ 2 พบเพิ่ม: จอชุด HRD และ HRM (17 จอ) ยังไม่ผูก text style และระยะห่าง เหมือน Journey 01–03 · Journey 01–03 ประกอบ Stat Card, Alert, Tabs, Input ด้วยมือทั้งที่มี component · ปุ่มเดียวกันใช้คนละสีระหว่างจอ · Checkbox ถูกย่อเหลือ 16px บน J01-5 และ J03-1 · Select มีข้อบกพร่องชุดเดียวกับ Input · จอ SANHA ซ้ำ 4 ชุดในหน้า Docs และ Sandbox

## สรุปสั้น

**โครงสร้างของ Design System ทำถูกหลักและทำได้ดี แต่ค่าที่ใส่ไว้ข้างในยังไม่ผ่านหลัก UX/UI ข้อพื้นฐาน 3 เรื่อง** จึงยังไม่ควรใช้เป็น baseline ให้ dev เริ่มทำ

1. ตัวอักษรเล็กเกินไปทั้งระบบ (Body 11px, Label 10px, Caption 9px)
2. ปุ่มและช่องกรอกเตี้ยเกินไป โดยเฉพาะบนมือถือ (ช่องกรอก 34px, checkbox 26px)
3. Input แยกไม่ออกว่าช่องไหนกรอกแล้ว ช่องไหนยังว่าง

ข้อดีคือทั้ง 3 เรื่องแก้ที่ token และ component ต้นทางได้ เพราะโครงสร้างผูกกันไว้ดีแล้ว ยกเว้นหน้าจอ Journey 01–03 ที่ยังไม่ได้ผูก (ดูข้อ 6)

## ผลตามหลัก

| หลัก | ผล | หมายเหตุ |
|---|---|---|
| โครงสร้าง token (Primitives → Semantic) | ผ่าน | 119 + 119 ตัว ตั้ง scope ครบ |
| การสร้าง component (auto-layout, variant, state) | ผ่าน | สีผูก token 99% · text style 405/407 |
| เอกสารและการดูแล (Usage, Anatomy, A11y, Governance, Changelog) | ผ่าน | มีบางจุดไม่ตรงกับของจริง (ข้อ 9) |
| ความอ่านง่าย (ขนาดตัวอักษร) | **ไม่ผ่าน** | 76% ของข้อความบนหน้าจอ ≤ 11px |
| ขนาดพื้นที่กด | **ไม่ผ่านบนมือถือ** | เดสก์ท็อปผ่านแบบเฉียด |
| Contrast ของข้อความ | ผ่านเกือบทั้งหมด | ที่ตกคือ state disabled และ icon ในปุ่ม (ข้อ 3, 4) |
| ลำดับความสำคัญของปุ่ม | ต้องแก้ | ปุ่มยกเลิกเด่นกว่าปุ่มบันทึกร่าง |
| หน้าจอใช้ของจากระบบจริงหรือไม่ | M1A ผ่าน · Journey 01–03 ไม่ผ่าน | ข้อ 6 |
| component ครบสำหรับงานฟอร์ม HR | ยังไม่ครบ | ไม่มี Select, Date Picker, Textarea (ข้อ 7) |

## สิ่งที่ทำได้ดี (คงไว้)

- [A] Token 2 ชั้น semantic ชี้ไป primitive ทุกตัว · primitive ซ่อนจาก picker (ไม่มี scope) · semantic ตั้ง scope ตรงหน้าที่
- [A] Text style ทั้ง 14 ตัวผูกตัวแปร font family, size, line-height · line-height ราว 1.5–1.6 เหมาะกับภาษาไทย
- [A] Component ทุกตัวเป็น auto-layout · ไม่มี layer ชื่อ default (Frame 123) เลย · ชื่อ property ตรงกันทั้งชุด (`variant`, `state`, `checked`, `active`)
- [A] ทุก component ที่กดได้มี state focus และใช้ Effect style `Focus/Ring` เห็นชัด
- [A] หน้า M1A ทั้ง 9 จอ ประกอบจาก instance จริง: text style 164/164, สีดิบ 0, layer ชื่อ default 1 ตัว ใช้เป็นตัวอย่างอ้างอิงของทีมได้
- [B] สถานะใช้สี + ข้อความ + จุดเสมอ ไม่พึ่งสีอย่างเดียว · ข้อมูลที่แก้ไม่ได้แสดงเป็นข้อความ ไม่ใช้ช่อง disabled · มือถือมีแถบปุ่มติดล่างสูง 48px

---

## P0 — ต้องแก้ก่อนใช้เป็น baseline

### 1. ขนาดตัวอักษรเล็กเกินไปทั้งระบบ

**พบอะไร** [A]

| Text style | ตอนนี้ (ขนาด/บรรทัด) |
|---|---|
| Display | 28/40 |
| H1 · H2 · H3 | 20/30 · 16/24 · 13/20 |
| Body Large · Body · Body Small | 12/20 · 11/18 · 10/16 |
| Label · Caption | 10/16 · 9/14 |
| Button Giant · Large · Medium · Small | 14 · 12 · 10 · 9 |

บนหน้าจอปัจจุบัน (M1A + Journey 01–03 รวม 34 จอ): เดสก์ท็อป 1,421 จาก 1,860 ข้อความ (76%) มีขนาด ≤ 11px · มือถือ 157 จาก 206 (76%)
ตัวอย่าง: ป้ายชื่อช่องกรอก 10px, ค่าในช่องกรอกและแถวตาราง 11px, ข้อความ error 9px, breadcrumb 10px

**ทำไมเป็นปัญหา**
- ภาษาไทยมีสระและวรรณยุกต์ซ้อนบนล่าง ที่ 9–11px อ่านยากกว่าอักษรละตินขนาดเท่ากัน และผู้ใช้กลุ่มหลักคือข้าราชการทุกช่วงวัย
- ขั้นห่างกันทีละ 1px (9, 10, 11, 12, 13, 14) ตาแยกไม่ออก ลำดับชั้นของข้อความจึงพึ่งน้ำหนักตัวอักษรอย่างเดียว
- [B] ช่องกรอกที่ตัวอักษรเล็กกว่า 16px ทำให้ iOS Safari ซูมหน้าจอทุกครั้งที่แตะช่อง
- [B] ระบบตั้งชื่อตาม shadcn/ui แต่ค่าเริ่มต้นของ shadcn คือ 14px สำหรับปุ่มและตาราง

**แก้อย่างไร** — ชุดตัวเลขตั้งต้น ให้ lead เคาะก่อนลงมือ

| Text style | ตอนนี้ | เสนอ |
|---|---|---|
| Display | 28/40 | 30/44 |
| H1 | 20/30 | 24/36 |
| H2 | 16/24 | 20/30 |
| H3 | 13/20 | 16/24 |
| Body Large | 12/20 | 16/26 (ค่าในช่องกรอกบนมือถือ) |
| Body · Body Strong | 11/18 | 14/22 (ตาราง ช่องกรอกเดสก์ท็อป) |
| Label | 10/16 | 14/20 |
| Body Small | 10/16 | 12/18 |
| Caption | 9/14 | รวมกับ Body Small (12/18) |
| Button Giant · Large · Medium · Small | 14 · 12 · 10 · 9 | 16 · 14 · 14 · 12 |

เหลือขนาดที่ใช้จริง 6 ค่า: 12 · 14 · 16 · 20 · 24 · 30
แก้ที่ตัวแปร `text/*` และ `leading/*` ในชุด Semantic แล้ว text style จะตามเอง จากนั้นไล่ดู component ที่ความสูงตายตัว

**เสร็จเมื่อ** ไม่มีข้อความต่ำกว่า 12px ในหน้า Components และ Screens · ค่าในช่องกรอกบนจอมือถือ ≥ 16px

### 2. ปุ่มและช่องกรอกเตี้ยเกินไป

**พบอะไร** [A]

| Component | สูงตอนนี้ | เสนอ |
|---|---|---|
| Button/xs | 22 | ตัดออก หรือเหลือ ≥ 24 ใช้เฉพาะในแถวตาราง |
| Button/sm | 28 | 32 |
| Button/default | 34 | 36–40 |
| Button/lg | 40 | 44 |
| Button/xl | 48 | 48 (คงไว้) |
| Input (ช่องกรอก) | 34 | 40 เดสก์ท็อป · 48 มือถือ |
| Checkbox · Radio · Switch (ทั้งแถว) | 26 | 32 เดสก์ท็อป · 44 มือถือ |
| Tabs/Trigger | 30 | 40 · มือถือ 44 |
| Pagination/Item | 32 | 36 · มือถือ 44 |

บนจอมือถือปัจจุบันพบของที่เตี้ยกว่า 44px: Checkbox 26px 5 จุด · Radio 26px 3 จุด · Tabs 30px 4 จุด · Button/lg 40px 5 จุด · Input ทุกช่องที่ตรวจสูง 34px ตัวอักษร 11px

**ทำไมเป็นปัญหา**
- หน้า Docs ของไฟล์นี้เขียนเองว่า "วัดพื้นที่กด ≥ 44px บนมือถือ" (Laws of UX, Fitts) แต่มีแค่ Button/xl ที่ทำตาม
- [B] WCAG 2.2 ระดับ AA ข้อ 2.5.8 กำหนดเป้ากดขั้นต่ำ 24×24px ดังนั้น Button/xs 22px ตก · แนวทางของ Apple และ Material ใช้ 44–48 บนมือถือ

**แก้อย่างไร** ปรับความสูงตามตาราง · บนมือถือให้ใช้ขนาดใหญ่เป็นค่าเริ่มต้นของ Input, Checkbox, Radio, Tabs (เพิ่ม property `size` หรือ variant สำหรับมือถือ)

**เสร็จเมื่อ** ทุกจอ 390px ไม่มีของที่กดได้เตี้ยกว่า 44px · เดสก์ท็อปไม่มีต่ำกว่า 32px นอกจากในแถวตาราง

### 3. Input: ช่องที่กรอกแล้วหน้าตาเหมือนช่องว่าง

**พบอะไร** [A]

| state | สีตัวอักษรในช่อง | ขอบ |
|---|---|---|
| default | `muted-foreground` #62626A | `input` 1px |
| hover | ชื่อตัวแปร `muted-foreground` แต่สีออกเป็น #000000 | `input-hover` 1px |
| focus | `foreground` #1C1C21 | `ring` 1.5px |
| invalid | `foreground` #1C1C21 | `destructive` 1.5px |
| disabled | `disabled-foreground` #B3B3BD บนพื้น `muted` #D1D1DB | — |

- state default มีสีเดียว ใช้ทั้ง placeholder และค่าที่กรอกแล้ว หน้า M1A-02 จึงแสดงอีเมล วุฒิการศึกษา เลขที่คำสั่ง เป็นสีเทาเหมือนยังไม่ได้กรอก ส่วนช่องเบอร์โทรที่ error กลับเป็นสีเข้ม
- state hover: ตัวแปรชื่อถูกแต่สีที่ได้เป็นดำ ต้องเปิดดูว่าผูกกับตัวแปรซ้ำหรือตัวแปรที่ถูกลบไปแล้วหรือไม่ [B ส่วนสาเหตุ]
- state disabled: contrast 1.37:1 อ่านแทบไม่ออก
- ไม่มี state read-only · ไม่มีเครื่องหมายช่องบังคับกรอก · ไม่มีช่องสำหรับ icon หน้า/หลัง
- [B] เมื่อแสดงข้อความ error ระยะถึงป้ายชื่อช่องถัดไปหดจนข้อความ error ดูเป็นของช่องล่าง เห็นชัดบน M1A-02m (ช่องโทรศัพท์มือถือ)

**แก้อย่างไร**
- เพิ่ม property `filled` (หรือแยก layer Placeholder กับ Value) · ค่าที่กรอกแล้วใช้ `foreground` · placeholder ใช้ `muted-foreground`
- เพิ่ม state `read-only` (ตัวอักษร `foreground` บนพื้น `secondary`) สำหรับข้อมูลที่ดึงจากทะเบียนราษฎร
- disabled ให้ contrast ≥ 3:1 เช่น ตัวอักษร gray/500 บนพื้น gray/100
- เพิ่ม boolean `Required` (ดอกจันหลังป้ายชื่อ) และ slot icon หน้า/หลัง
- ให้ Helper อยู่ในความสูงของ component เสมอ ระยะระหว่างช่องจึงเท่ากันทั้งตอนมีและไม่มี error

**เสร็จเมื่อ** เปิด M1A-02 แล้วแยกได้ทันทีว่าช่องไหนกรอกแล้ว ว่าง แก้ไม่ได้ หรือ error

---

## P1 — แก้ในรอบเดียวกันถ้าทัน

### 4. Icon ในปุ่มสีเข้มมองไม่เห็น

[A] หน้า M1A-01 ปุ่ม "เปิดเคสใหม่" (`variant=default`): ข้อความใช้ `primary-foreground` (ขาว) แต่เส้น icon ผูกกับ `foreground` #1C1C21 บนพื้น `primary` #151787 contrast ราว 1.2:1 ส่วนปุ่ม "ส่งให้เจ้าของประวัติรับรอง" ใน M1A-02 icon เป็นสีขาวถูกต้อง
[B] สาเหตุน่าจะเป็นสีของ icon หลุดเมื่อ swap instance เพราะ layer ข้างใน icon แต่ละตัวชื่อและโครงสร้างไม่เหมือนกัน

แก้: ทำให้ icon ทั้ง 74 ตัวมีโครงสร้างเดียวกัน (flatten เหลือ vector ชั้นเดียว ตั้งชื่อเดียวกัน เช่น `icon`) เพื่อให้ override สีอยู่รอดหลัง swap แล้วไล่ตรวจปุ่มพื้นเข้มทุกจุด (default, neutral, success, destructive, info)

### 5. ลำดับความสำคัญของปุ่ม

[A] Button มี 7 `variant` และเป็นสีทึบทั้งหมด: default, secondary, neutral, success, warning, destructive, info · ไม่มี outline, ghost, link
- ปุ่ม "ยกเลิก" ใช้ `neutral` (เทาทึบ #73737D ตัวอักษรขาว) จึงเด่นกว่า "บันทึกร่าง" ที่เป็น `secondary` (ดู M1A-02 แถบล่าง) และสีเทาทึบอ่านเป็นปุ่ม disabled ได้
- `primary-hover` ชี้ไป navy/400 #6768B1 สว่างขึ้นมากจาก #151787 และแทบเป็นสีเดียวกับ `info` #6B6CA1 ปุ่มหลักตอน hover จึงดูเหมือนปุ่ม info
- ทิศทางของ state ไม่ตรงกัน: primary สว่างขึ้นตอน hover แล้วเข้มลงตอน active · warning สว่างขึ้นทั้งสองขั้น · สีที่เหลือเข้มลงทั้งสองขั้น
- ไม่มี state loading และไม่มีแบบ icon อย่างเดียว

แก้:
- เพิ่ม `outline`, `ghost`, `link` ตาม shadcn · ยกเลิกใช้ ghost หรือ outline
- ทบทวนว่า success, warning, info, neutral แบบทึบจำเป็นกี่ตัว เพราะปุ่มสียิ่งมาก ปุ่มหลักยิ่งไม่เด่น
- hover เข้มขึ้น 1 ขั้น active เข้มขึ้น 2 ขั้น เหมือนกันทุกสี (primary: navy/600 → navy/700)
- เพิ่ม state `loading` และ property สำหรับปุ่ม icon อย่างเดียว

### 6. หน้าจอ Journey 01–03 (25 จอ) ไม่ได้ผูกกับระบบ

[A] เทียบกับ M1A ที่ทำถูก

| ส่วน | ข้อความที่ใช้ text style | ระยะ gap ผูก token | layer ชื่อ default | สีดิบ |
|---|---|---|---|---|
| Module 1 · Phase A (9 จอ) | 164 / 164 | 147 / 170 | 1 | 0 |
| Journey 01 | 0 / 387 | 0 / 292 | 364 | 2 |
| Journey 02 | 0 / 414 | 0 / 322 | 410 | 0 |
| Journey 03 | 2 / 262 | 1 / 204 | 244 | 0 |

สีผูก token ครบ แต่ตัวอักษรตั้งค่าด้วยมือทั้งหมด (font size ก็ไม่ได้ผูกตัวแปร: 0/414 ใน Journey 02) ระยะห่างเป็นค่าดิบ และมีของที่ประกอบมือแทน component เช่น ปุ่มขอบส้มในแถบเตือน (J02-2), แท็ก, timeline, dropdown เลือกหน่วยงาน, การ์ดตัวเลขใน J01-3 ที่หน้าตาไม่เหมือน Stat Card
ค่าดิบที่พบมีค่านอก scale: gap 5, 6, 7, 10 · padding 3, 8.5, 9, 18 · radius 3, 6, 10, 18, 24

**ผลที่ตามมา** เมื่อแก้ type scale ตามข้อ 1 ทั้ง 25 จอนี้จะไม่เปลี่ยนตาม

แก้: ผูก text style และ spacing token ให้ 25 จอนี้**ก่อน**เปลี่ยนค่าในข้อ 1 · ของที่ประกอบมือซ้ำเกิน 2 ที่ให้ยกเป็น component ตามขั้นตอนใน Governance ของไฟล์เอง

### 7. Component ที่งานฟอร์ม HR ต้องใช้แต่ยังไม่มี

[A] ไม่มีในหน้า Components: Select / Combobox · Date Picker · Textarea · File Upload · Tag · Breadcrumb · Tooltip · Dropdown Menu · Dialog ทั่วไป (มีแค่ Alert Dialog) · Drawer / Sheet · Timeline · Progress · Card
- M1A-02 ใช้ Input ธรรมดาแทน Select (สถานภาพสมรส, วุฒิการศึกษา, ตำแหน่ง) และแทน Date Picker (วันที่คำสั่งมีผล) ผู้ใช้ไม่รู้ว่าช่องไหนพิมพ์ ช่องไหนเลือก
- Heuristic Evaluation ในหน้า Docs บันทึก "ต้องมี Date Picker" ไว้แล้ว สถานะยังเปิด
- Checkbox, Radio, Switch ไม่มี state invalid

ลำดับที่ควรทำก่อน: Select, Date Picker (พ.ศ.), Textarea, File Upload, Tag, Breadcrumb, Tooltip

### 8. Semantic token ที่ควรปรับ

- [A] `muted` ชี้ไป gray/300 #D1D1DB คู่กับ `muted-foreground` #62626A ได้ contrast 3.99:1 ต่ำกว่า 4.5 · [B] ใน shadcn คู่นี้ถูกใช้เป็นพื้นอ่อนของ Tabs, Skeleton, Calendar ถ้า dev map ตามชื่อ ของพวกนั้นจะเทาเข้มและอ่านยาก → เปลี่ยน `muted` เป็น gray/100 หรืออ่อนกว่า แล้วตั้ง token แยกสำหรับพื้น disabled
- [A] `border-muted` (gray/400) เข้มกว่า `border` (gray/100) ชื่อกลับด้านกับค่า → เปลี่ยนชื่อ หรือสลับค่า
- [A] `info` (#6B6CA1) อยู่โทนเดียวกับ primary และ accent แยกจากสีแบรนด์ไม่ออก → ขยับ hue ของ info หรือยุบรวมกับ accent
- [A] primitive ซ้ำค่า: navy/100 = indigo/200 (#C5C5E1) · navy/200 = indigo/300 (#B2B2D7)
- [A] navy/400 → navy/500 กระโดดจาก #6768B1 ไป #151787 และ 500–950 เข้มจนแยกกันยาก ทำให้เลือกสี hover/active ได้ลำบาก (ต้นเหตุของข้อ 5)
- [A] gray บางขั้นติดฟ้า (300, 400, 500) บางขั้นเป็นกลาง (50, 75, 100, 200)

---

## P2 — เก็บงาน

### 9. เอกสารไม่ตรงกับของจริง

- [A] ปกเขียน "เวอร์ชัน 3.0.0" แต่ Changelog ล่าสุดคือ v3.1.0 (2 ธ.ค. 2569)
- [A] จำนวน icon: Docs เขียน 69 (2 ที่) ชื่อ section ในหน้า Components เขียน 74 นับจริงได้ 74
- [A] หน้า 1.1 สี แสดง hex ไม่ตรงกับ token ที่ component ใช้: Success #2A9958 (token `success` = #24824B) · Destructive #D64545 (= #B63B3B) · Status/Info #7E7FBD (= #6B6CA1) และยังใช้ชื่อชุดเก่า Base/Light/Dark, Cancel, Disable, Status ที่ไม่มีใน token
- [A] บท 2.2 พูดถึง Tag แต่ไม่มี component Tag · [B] บท 2.4 ฟอร์ม และ 2.7 เมนูและป๊อปโอเวอร์ น่าจะเป็นของรุ่นเก่าเช่นกัน ยังไม่ได้เปิดดูละเอียด
- [A] Governance ยังเป็น "[ชื่อ]" ทุกบทบาท
- [A] ลำดับในคู่มือ: 1.2 ตัวอักษร อยู่ก่อน 1.1 สี

แก้: ให้ swatch และตารางในหน้า Docs อ่านค่าจากตัวแปรจริงแทนการพิมพ์ hex · ลบหรือย้ายบทที่เป็นของรุ่นเก่า

### 10. โครงสร้างและชื่อของ component

- [A] Button แยกขนาดเป็น 5 component set (xl, lg, default, sm, xs ชุดละ 29 variant) ขัดกับกติกาข้อ 2 ในหน้า Naming convention ของไฟล์เอง (property ตรงกับ prop ในโค้ด: `variant`, `size`) และ Avatar ใช้ `size` เป็น property อยู่แล้ว → รวมเป็น Button ชุดเดียวที่มี `size`
- [A] ชื่อ `default` ซ้ำสองความหมาย: `Button/default` (ขนาด) กับ `variant=default` (สี)
- [A] Text style ของปุ่มชื่อ Giant / Large / Medium / Small ไม่ตรงกับขนาดปุ่ม xl / lg / default / sm / xs
- [A] ไม่มี description: Checkbox, Radio Group/Item, Switch, Pagination/Item, Pagination, Stat Card, Bottom Nav, Bottom Nav/Item
- [A] ระยะห่างใน component ยังเป็นค่าดิบราว 30% (padding 196 จาก 637 · gap 77 จาก 270) พบใน Checkbox, Radio, Switch, Navigation Menu/Link, Tabs/Trigger, Stat Card, Toast, Stepper/Step, Alert Dialog, Data Table, App Shell/Top Navigation, Bottom Nav · บางค่าไม่มีใน scale (1, 6, 7, 10)
- [A] Table/Cell สูงไม่เท่ากันตามชนิด: header 40 · text 42 · badge 44 · avatar และ checkbox 48 → กำหนดความสูงแถวค่าเดียว
- [A] Icon มีขนาดเดียวคือ 16px

### 11. ความเรียบร้อยของไฟล์

- [A] หน้า Screens ปนงานสำรวจกับจอจริง: Phase 1 และ Phase 2 User Journeys, ผังองค์กร Version 2, Wireframes, Design Directions, Typography Directions ส่วนเหล่านี้มีสีดิบรวมราว 3,800 จุด → ย้ายไปหน้า Archive หรือไฟล์แยก ให้หน้า Screens เหลือเฉพาะจอปัจจุบัน
- [A] สี่เหลี่ยมหลงอยู่ 2 ตัวบนหน้า Screens (`419:2186`, `419:2187`) · frame ชื่อ "Main" (`437:2708`) ใน Journey 01 ไม่ตามรูปแบบ `J01-n · ชื่อ`
- [A] layer ชื่อ default 1,018 ตัวใน Journey 01–03
- [A] ออกแบบมือถือที่ 390px ขนาดเดียว → ตรวจที่ 360px ด้วย

### 12. ข้อความบนหน้าจอ

- [B] หัวข้อภาษาอังกฤษในหน้าจอภาษาไทย: "Personnel Knowledge Graph", "Career History Ledger", "Cross-Department Data", "Export PDF / Excel" ขัดกับหลักในหน้า IA ของไฟล์เอง (ตั้งชื่อตามคำที่ผู้ใช้ใช้)
- [B] รหัสภายในหลุดไปอยู่บนปุ่ม: "ดูผลการปฏิบัติงานประกอบ (W2)", "ส่ง 3 ตำแหน่งไปสรรหา → Journey 03"

---

## ลำดับการแก้ที่แนะนำ

1. Lead เคาะ type scale และความสูงของ control (ข้อ 1, 2)
2. ผูก text style และ spacing token ให้ Journey 01–03 (ข้อ 6) ต้องทำก่อนขั้น 3 ไม่เช่นนั้น 25 จอจะไม่เปลี่ยนตาม
3. เปลี่ยนค่าตัวแปร `text/*`, `leading/*` และความสูง component แล้วไล่ดูจอที่ล้น
4. แก้ Input, Icon, Button (ข้อ 3, 4, 5)
5. ปรับ semantic token (ข้อ 8)
6. เพิ่ม component ที่ขาด เริ่มจาก Select และ Date Picker (ข้อ 7)
7. อัปเดต Docs และ Changelog เป็น v4.0.0 เพราะเปลี่ยนค่าและชื่อ (ข้อ 9, 10) แล้วเก็บไฟล์ (ข้อ 11, 12)

## ลิงก์ที่ใช้ตรวจ

- Button/default: `https://www.figma.com/design/ot7blhADJw5X00gciy0N4a/MOF-HR?node-id=250-376`
- Input: `...?node-id=239-46`
- M1A-01 รายการเคส (ปุ่ม "เปิดเคสใหม่"): `...?node-id=272-19`
- M1A-02 ฟอร์ม: `...?node-id=273-142` · มือถือ: `...?node-id=275-298`
- J02-2 โปรไฟล์พนักงาน: `...?node-id=438-2844` · J01-3 ผังองค์กร: `...?node-id=437-2279`
- คู่มือ 1.1 สี: `...?node-id=93-42` · 1.2 ตัวอักษร: `...?node-id=93-191`

## ข้อจำกัดของการตรวจรอบนี้

- ดูภาพจริง 14 ภาพ (จอ 6 จอ, component 5 ชุด, คู่มือ 2 หน้า, แถบเมนู 1) จอที่เหลือตรวจจากค่าในไฟล์เท่านั้น
- ไม่ได้ตรวจ prototype, หน้า Sandbox, และเนื้อหาของ Usage Guidelines / Anatomy ทีละ component
- Contrast คำนวณจากสีตัวอักษรเทียบกับพื้นที่อยู่ข้างหลังโดยอัตโนมัติ ข้อความบนรูปภาพหรือพื้นโปร่งใสไม่ได้ตรวจ
- มาตรฐานภายนอก (WCAG 2.5.8, ค่าเริ่มต้นของ shadcn, พฤติกรรมซูมของ iOS) อ้างจากความจำ ยังไม่ได้เปิดเอกสารตรวจซ้ำ
- ตัวเลข type scale และความสูงที่เสนอเป็นจุดเริ่มต้น ควรยืนยันกับผู้ใช้จริงในรอบ usability test ที่วางแผนไว้ในหน้า Docs
