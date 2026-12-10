// End-to-end check of channel (ก) against the SA's flow, through the running API and the real database, and of
// channels (ข) and (ค), whose steps follow the SANHA guide (scenario 6: actions, effects and roles only).
//
// It drives real cases over HTTP, one box at a time, as the role that owns each box, and checks:
//   1. routes   — after every box, the boxes now waiting are exactly where the SA's "ไปต่อที่" column leads
//                 (read here straight from sa-flow.json, not through the API's own engine)
//   2. lanes    — the API names the same lane as the SA, and refuses the box to any other role (403)
//   3. effects  — appointment fills the post and creates the profile; failed checks and failed probation undo it
//   4. confirmed answers from สป.กค. — the branches marked ✔ in the SA's table 4 behave as answered
//
// Scenarios 7–9 cover what the SA team asked for on 9 Dec 2569: the e-record and user accounts (M1A), a request to
// change a post (M2B), and the chart itself (the office's real structure, four kinds of staff, the three states of
// a vacant post, the chart as it stood on an earlier day).
//
// It changes demo data, then asks the API to reset it.   Usage (from poc/, API running):  node scripts/e2e-flow.mjs
import { readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const API = `${process.env.API_URL ?? "http://127.0.0.1:3201"}/api/v1`
const flow = JSON.parse(readFileSync(resolve(root, "apps/api/src/modules/recruitment/flow/sa-flow.json"), "utf8"))
const byId = new Map(flow.steps.map((s) => [s.id, s]))
const ROLES = ["div", "hr", "head", "owner", "board", "cand", "ocsc"]

let failed = 0
let checks = 0
function check(ok, what) {
  checks += 1
  if (!ok) {
    failed += 1
    console.log(`    FAIL  ${what}`)
  }
}

// ── the SA's routes, read independently of the API ─────────────────────────────────────────────────
function links(box) {
  const next = byId.get(box).next
  if (!next || next === "—") return []
  return next
    .split(" · ")
    .map((part) => ({ ids: part.match(/\b[AB]\d{2}\b/g), dashed: part.includes("เส้นประ") }))
    .filter((l) => l.ids && !l.dashed)
    .map((l) => l.ids[l.ids.length - 1])
}
/** Where a link ends up waiting: start/end boxes are connectors and are passed through (and remembered). */
function landing(to, passed) {
  if (!byId.has(to) || passed.has(to)) return []
  const kind = byId.get(to).kind
  if (kind !== "start" && kind !== "end") return [to]
  passed.add(to)
  return links(to).flatMap((t) => landing(t, passed))
}
/** Boxes that should be waiting after `box`, given what was waiting before. */
function expectedAfter(box, choiceIndex, waitingBefore) {
  const out = links(box)
  const targets = byId.get(box).kind === "dec" ? [out[choiceIndex]] : out
  const passed = new Set()
  const next = targets.flatMap((t) => landing(t, passed))
  // B26: the appointee is ordered out, which ends every parallel branch (SA: "ยุติทุกแขนง")
  if (box === "B26" || passed.has("B26")) return []
  return [...new Set([...waitingBefore.filter((t) => t !== box), ...next])]
}

// ── HTTP ───────────────────────────────────────────────────────────────────────────────────────────
async function call(role, method, path, body) {
  const res = await fetch(`${API}${path}`, { method, headers: { "x-demo-role": role, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined })
  const text = await res.text()
  return { status: res.status, json: text ? JSON.parse(text) : null }
}
const detail = async (no) => (await call("hr", "GET", `/recruitment/cases/${no}`)).json
const position = async (no) => (await call("hr", "GET", "/org/positions")).json.find((p) => p.no === no)
const person = async (id) => (await call("hr", "GET", `/profile/people/${id}`)).json

/**
 * Walk a case box by box. `choose(box, choices, visits)` returns the index to take at a decision
 * (default: the first one allowed). Stops when the case closes or `until(detail)` says so.
 */
async function walk(no, { choose = () => undefined, until = () => false } = {}) {
  const visited = []
  const visits = {}
  let d = await detail(no)
  for (let i = 0; i < 400 && d.status === "open" && !until(d, visited); i += 1) {
    const step = d.active[0]
    const sa = byId.get(step.id)
    check(step.lane === sa.lk, `${step.id}: lane from API (${step.lane}) = lane in SA flow (${sa.lk})`)
    visits[step.id] = (visits[step.id] ?? 0) + 1
    let choice = null
    if (step.choices) {
      const wanted = choose(step.id, step.choices, visits[step.id])
      choice = wanted ?? step.choices.findIndex((c) => !c.blocked)
    }
    if (!step.system) {
      const stranger = ROLES.find((r) => r !== step.lane)
      const refused = await call(stranger, "POST", `/recruitment/cases/${no}/steps/${step.id}/complete`, { choice })
      check(refused.status === 403 && refused.json.code === "role_mismatch", `${step.id}: role ${stranger} is refused (got ${refused.status})`)
    }
    const done = await call(step.system ? "hr" : step.lane, "POST", `/recruitment/cases/${no}/steps/${step.id}/complete`, { choice })
    check(done.status === 204, `${step.id}: completed by ${step.lane} (got ${done.status} ${done.json?.title ?? ""})`)
    if (done.status !== 204) break
    const after = await detail(no)
    const expected = expectedAfter(step.id, choice, d.tokens)
    check(sameSet(after.tokens, expected), `${step.id}${step.choices ? ` [${step.choices[choice].label}]` : ""}: waiting ${after.tokens.join(",") || "none"} = SA route ${[...new Set(expected)].join(",") || "none"}`)
    visited.push({ box: step.id, choice })
    d = after
  }
  return { visited, detail: d }
}
const sameSet = (a, b) => a.length === new Set(b).size && a.every((x) => b.includes(x))
const boxes = (run) => run.visited.map((v) => v.box)
/** Every box the case has passed, connectors included, oldest first (the API's log is newest first). */
const logged = (run) => run.detail.log.map((e) => e.box).reverse()
/** Take a branch the first time a decision is reached, the default afterwards. */
const once = (plan) => (box, _choices, visit) => (visit === 1 ? plan[box] : undefined)

async function open(positionNo) {
  const refused = await call("cand", "POST", "/recruitment/cases", { positionNo })
  check(refused.status === 403, `a candidate cannot open a case (got ${refused.status})`)
  const made = await call("div", "POST", "/recruitment/cases", { positionNo })
  check(made.status === 201 || made.status === 200, `กอง / สำนัก opens a case for post ${positionNo} (got ${made.status})`)
  return made.json.no
}

async function scenario(name, run) {
  const before = { failed, checks }
  const t = Date.now()
  console.log(`\n■ ${name}`)
  try {
    await run()
  } catch (error) {
    failed += 1
    console.log(`    FAIL  threw: ${error.message}`)
  }
  console.log(`  ${failed === before.failed ? "PASS" : "FAILED"} · ${checks - before.checks} checks · ${Math.round((Date.now() - t) / 1000)} s`)
}

// ── scenarios ──────────────────────────────────────────────────────────────────────────────────────
await call("hr", "POST", "/demo/reset")

await scenario("1. เส้นหลัก: ตำแหน่งว่าง → สั่งบรรจุ → จบ 3 แขนง (ขั้นตอนที่ 1–18 ของ สป.กค.)", async () => {
  const no = await open("212")
  const first = await detail(no)
  check(first.tokens.join() === "A02" && first.log.some((e) => e.box === "A01"), "A01 is recorded and the case waits at A02")
  const toAppoint = await walk(no, { until: (d) => d.tokens.includes("B21") })
  const seen = ["A01", ...boxes(toAppoint)]
  check(seen.indexOf("A17") < seen.indexOf("A18") && seen.indexOf("A18") < seen.indexOf("A19"), "confirmed 27 พ.ย.: the list arrives (A17) before the committee is set up (A18–A19)")
  check(toAppoint.detail.candidates.length === 15, "the owning agency's list has 15 names (5 × 1 vacancy, at least 15)")
  const called = toAppoint.detail.candidates.find((c) => c.rank === 1)
  const rest = await walk(no)
  const all = ["A01", ...boxes(toAppoint), ...boxes(rest)]
  const spk = all.map((b) => byId.get(b).spk).filter(Boolean)
  check([...new Set(spk)].join() === Array.from({ length: 18 }, (_, i) => i + 1).join(), `all 18 steps of the ministry's picture are passed, in order (got ${[...new Set(spk)].join(",")})`)
  const afterAppoint = all.slice(all.indexOf("B21") + 1)
  check(["B24", "B22", "B29"].every((b) => afterAppoint.includes(b)), "B21 opens three branches: B24, B22, B29")
  check(rest.detail.status === "closed", "the case closes when the three branches end")
  const post = await position("212")
  check(post.occupant?.name === called.name && post.caseNo === null, `post 212 is held by the rank-1 candidate (${called.name}) and no longer carries a case`)
  const p = await person(rest.detail.appointee.id)
  check(p.status === "รับราชการ" && p.viaCaseNo === no, "the appointee has a profile, confirmed after probation, linked to the case")
  check(p.ledger.some((e) => e.type === "บรรจุ") && p.ledger.some((e) => e.type === "พ้นทดลองงาน"), "the career ledger holds the appointment and the end of probation")
  console.log(`    walked ${all.length} boxes`)
})

await scenario("2. ไม่มีงบประมาณ (A03 → A04) : นอกขอบเขตระบบสรรหา", async () => {
  const no = await open("422")
  const run = await walk(no, { choose: once({ A03: 1 }) })
  check(run.detail.status === "closed" && run.detail.outcome?.box === "A04", "the case ends at A04")
  const post = await position("422")
  check(!post.occupant && post.caseNo === null && post.vacancy === "blocked" && post.blockNote.includes(no), "post 422 is vacant, holds no case, and is closed to recruitment for want of budget")
  check((await call("div", "POST", "/recruitment/cases", { positionNo: "422" })).status === 409, "a post without budget cannot be opened for recruitment")
  check((await call("div", "POST", "/org/positions/422/fund")).status === 403, "only สบค. records that the post has its budget")
  check((await call("hr", "POST", "/org/positions/422/fund")).status === 204 && (await position("422")).vacancy === "ready", "once the budget is there the post is ready to recruit again")
})

await scenario("3. ทางแยกที่ สป.กค. ยืนยันแล้ว: ไม่พบบัญชี · เจ้าของบัญชีไม่ให้ใช้ · หมดสิทธิ / ไม่มารายงานตัว · ตรวจคุณสมบัติไม่ผ่าน", async () => {
  const no = await open("422")
  const run = await walk(no, { choose: once({ A08: 1, A14: 1, A15: 0, B10: 1, B13: 1, B16: 1, B25: 1 }) })
  const seen = boxes(run)
  const at = (box, n = 0) => seen.map((b, i) => (b === box ? i : -1)).filter((i) => i >= 0)[n]
  check(seen[at("A08") + 1] === "A05", "D27: no usable list (A08 ไม่พบ) → back to A05 to choose a channel")
  check(seen[at("A14") + 1] === "A15" && seen[at("A15") + 1] === "A07", "D24 ข้อ 2: owner refuses (A14) → another list exists (A15 มี) → back to A07")
  check(run.detail.listIdx === 1, "the second list is the one in use")
  check(seen.filter((b) => b === "B11").length === 3, "D24 ข้อ 4: ineligible before the call, no-show, ineligible on the day — each goes to B11")
  check(seen[at("B11") + 1] === "B08", "B11 มี → B08: the next rank is called")
  const lost = run.detail.candidates.filter((c) => c.status === "หมดสิทธิ").map((c) => c.rank).sort()
  check(lost.join() === "1,2,3", `ranks 1–3 lost their right and are not restored (got ${lost.join(",")})`)
  check(logged(run).at(-1) === "B26" && run.detail.status === "closed" && run.detail.tokens.length === 0, "D25 ข้อ 3.5.3: failed check (B25 ไม่ผ่าน) → B26, every branch ends")
  const p = await person(run.detail.appointee.id)
  const post = await position("422")
  check(p.status === "ออกจากราชการ" && !post.occupant, "the appointee is out of service and post 422 is vacant again")
})

await scenario("4. ทดลองงานไม่ผ่าน: ขยายเวลา (B32 → B29) แล้วสั่งให้ออก (B33)", async () => {
  const no = await open("502")
  let probation = 0
  const run = await walk(no, { choose: (box) => (box === "B30" ? 1 : box === "B32" ? (probation++ === 0 ? 0 : 1) : undefined) })
  const seen = boxes(run)
  check(seen.filter((b) => b === "B29").length === 2, "probation runs twice: B32 ขยาย sends the case back to B29")
  check(logged(run).includes("B33") && run.detail.status === "closed", "B32 ไม่ขยาย → B33, and the case closes")
  const p = await person(run.detail.appointee.id)
  check(p.status === "ออกจากราชการ" && !(await position("502")).occupant, "the appointee is out of service and post 502 is vacant again")
})

await scenario("5. เรียกครบทุกลำดับแล้วไม่มีผู้มารับการบรรจุ (B11 ไม่มี → B35 → A05)", async () => {
  const no = await open("422")
  const run = await walk(no, { choose: (box, choices) => (box === "B10" ? 1 : box === "B11" ? choices.findIndex((c) => !c.blocked) : undefined), until: (d, visited) => visited.some((v) => v.box === "B11" && v.choice === 1) })
  const seen = boxes(run)
  check(seen.filter((b) => b === "B10").length === 8, `every ranked candidate was called once (got ${seen.filter((b) => b === "B10").length})`)
  check(run.detail.tokens.join() === "A05" && run.detail.log.some((e) => e.box === "B35"), "D24 ข้อ 2, 4: list used up → B35 → back to A05 to choose a channel again")
  check(run.detail.candidates.filter((c) => c.status === "หมดสิทธิ").length === 8, "all 8 ranked candidates lost their right")
})

// Channels (ข) and (ค) are not in the SA's flow: their steps follow the SANHA guide's screens. Nothing here is
// checked against sa-flow.json; what is checked is that each action does what its screen says, and who may do it.
await scenario("6. ช่องทาง (ข) สอบแข่งขัน และ (ค) คัดเลือกพิเศษ: เดินจนบรรจุ และสิทธิ์ของแต่ละบทบาท", async () => {
  const act = (role, action) => call(role, "POST", "/recruitment/exams/E001/act", { action })
  const exam = async () => (await call("hr", "GET", "/recruitment/exams/E001")).json
  const start = await exam()
  check(start.status === "open" && start.step === 0 && start.position.no === "202" && (await position("202")).caseNo === "E001", "the seeded exam E001 holds post 202 while applications are open")
  check(start.counts.wait > 0 && start.counts.all === start.counts.wait + start.counts.pass + start.counts.fail, "applicants add up: all = waiting + passed + failed")
  check((await act("div", "check")).status === 403, "only สบค. moves an exam on")
  const form = { publish: true, positionNo: "202", degree: "ปริญญาตรี", quals: "", applyFrom: "2099-01-01", applyTo: "2099-01-20", eligibleAt: "", writtenAt: "2099-02-01", interviewAt: "", resultAt: "2099-03-01", fullB: 200, fullC: 100 }
  check((await call("hr", "POST", "/recruitment/exams", form)).status === 409, "a post held by an exam cannot be opened for a second exam")
  check((await call("div", "POST", "/recruitment/cases", { positionNo: "202" })).status === 409, "nor for a case: one post, one channel")
  check((await call("hr", "POST", "/recruitment/exams", { ...form, positionNo: "502", writtenAt: "2099-01-10" })).status === 422, "an exam whose dates are out of order is not published")
  check((await act("hr", "close")).status === 204, "applications close")
  check((await act("hr", "announce")).status === 409, "the eligible list is not announced while applicants wait to be checked")
  for (const a of ["check", "announce", "written", "interview"]) check((await act("hr", a)).status === 204, `step done: ${a}`)
  const scored = await exam()
  const ranked = scored.list.filter((a) => a.rank !== null).sort((a, b) => a.rank - b.rank)
  check(scored.step === 4 && ranked.length > 0 && ranked.every((a) => a.qual === "pass" && a.written >= 120 && a.interview >= 60), "everyone ranked passed their qualifications and both parts at 60%")
  check((await act("hr", "appoint")).status === 204, "the result is announced")
  const done = await exam()
  const post = await position("202")
  check(done.status === "done" && post.occupant?.name === ranked[0].name && post.caseNo === null, `post 202 is held by the first of the ranking (${ranked[0].name}) and is no longer held by the exam`)
  const p = await person("nE001")
  check(p.status === "ทดลองปฏิบัติหน้าที่ราชการ" && p.viaCaseNo === "E001" && p.ledger.some((e) => e.type === "บรรจุ"), "the appointee has a profile on probation, linked to the exam")
  check(done.list.filter((a) => a.result === "appointed").length === 1 && done.list.filter((a) => a.result === "listed").length === ranked.length - 1, "one person is appointed; the others who passed stay on the list")
  check((await act("hr", "check")).status === 409, "a finished exam takes no more actions")

  const special = async () => (await call("hr", "GET", "/recruitment/special")).json
  const s0 = await special()
  check(s0.expert?.no === "S001" && s0.expert.funnel.passed === s0.expert.passed.length && s0.expert.passed.every((x, i) => i === 0 || s0.expert.passed[i - 1].weighted >= x.weighted), "the selection of an expert lists those who met every must-have, by weighted score")
  const reserve = s0.expert.passed.find((x) => x.status === "reserve")
  const first = s0.expert.passed[0]
  check((await call("hr", "POST", "/recruitment/special/experts/S001/select", { key: reserve.key })).status === 422, "someone who was not interviewed cannot be chosen")
  check((await call("head", "POST", "/recruitment/special/experts/S001/select", { key: first.key })).status === 403, "only สบค. records the committee's choice")
  const chosen = await call("hr", "POST", "/recruitment/special/experts/S001/select", { key: first.key })
  const seat = await position("402")
  check(chosen.status === 200 && seat.occupant?.id === chosen.json.personId && seat.caseNo === null, "the person chosen holds post 402 and the selection no longer holds it")
  check((await call("hr", "POST", "/recruitment/special/experts/S001/select", { key: first.key })).status === 409, "a finished selection is not chosen again")

  const scholar = (d, id) => d.scholars.find((x) => x.id === id)
  check(scholar(s0, "g2").state === "ready" && scholar(s0, "g2").match.position.no === "502", "a scholar is matched to the free vacant post of the unit and line their contract names")
  check(scholar(s0, "g4").state === "busy" && (await call("hr", "POST", "/recruitment/special/scholars/g4/place")).status === 409, "a scholar whose post is held by another channel is not placed")
  check(scholar(s0, "g3").state === "no-seat" && (await call("hr", "POST", "/recruitment/special/scholars/g3/ask")).status === 204 && scholar(await special(), "g3").state === "asked", "with no post, the unit is told to ask for one, once")
  check((await call("div", "POST", "/recruitment/special/scholars/g2/place")).status === 403, "only สบค. places a scholar")
  const placed = await call("hr", "POST", "/recruitment/special/scholars/g2/place")
  check(placed.status === 200 && (await position("502")).occupant?.id === placed.json.personId && scholar(await special(), "g2").state === "placed", "the scholar holds post 502")
  check((await call("hr", "POST", "/recruitment/special/scholars/g2/place")).status === 409, "placing the same scholar twice is refused")

  const hub = (await call("hr", "GET", "/insight/recruiting")).json
  check(hub.totals.vacant === hub.vacancies.length && hub.totals.recruiting + hub.totals.idle + hub.totals.blocked === hub.totals.vacant, "the hub's figures add up to its table of vacant posts: under way + free to start + not open yet")
  check(hub.vacancies.filter((v) => v.blocked).every((v) => v.channel === null && v.position.vacancy === "blocked"), "a post that cannot be recruited yet carries its reason and no channel")
  check(hub.vacancies.every((v) => (v.channel === null) === (v.ref === null)) && !hub.vacancies.some((v) => ["202", "402", "502"].includes(v.position.no)), "posts filled through the channels have left the hub's table")
})

// ── what the SA team asked for on 9 Dec 2569 ───────────────────────────────────────────────────────
await call("hr", "POST", "/demo/reset")

await scenario("7. ทะเบียนประวัติ (M1A): สร้างผู้ใช้งาน · ข้อมูลส่วนบุคคล 9 รายการ · วันครบเกษียณ · สิทธิ์การสร้างผู้ใช้งาน", async () => {
  // an appointment in this system begins the person's e-record at box 02
  const no = await open("212")
  await walk(no, { until: (d) => d.appointee })
  const id = (await detail(no)).appointee.id
  const record = async (role = "hr") => (await call(role, "GET", `/profile/records/${id}`)).json
  const act = (role, step, body = {}) => call(role, "POST", `/profile/records/${id}/act`, { step, ...body })
  let r = await record()
  check(r.task.step === "02" && r.account === null && r.person.personalDone === 0, "a new appointee has no account and no personal data: the registrar's first task is box 02")
  // what box 02 asks for: the owner's national id (their user name), and how to tell them
  const USER = { nationalId: "1-1037-01234-56-7", email: "new.staff@mof.example", phone: "081-555-0142", notify: "อีเมล" }
  check(r.task.fields.map((f) => f.key).join() === "nationalId,email,phone,notify" && /^\d-\d{4}-\d{5}-\d{2}-\d$/.test(r.task.fields[0].sample) && (await record("head")).task.fields[0].sample === "", "box 02 is a form: national id, e-mail, telephone and how to tell the owner; the demo's sample id goes only to the role whose task it is")
  check((await act("div", "02", { fields: USER })).status === 403, "by default only สบค. may make a user account (M1A box 02)")
  check((await call("div", "PUT", "/profile/accounts/policy", { creators: ["hr", "div"] })).status === 403, "and only สบค. sets who may")
  check((await call("hr", "PUT", "/profile/accounts/policy", { creators: ["div"] })).status === 204, "สบค. gives กอง / สำนัก the right")
  const policy = (await call("hr", "GET", "/profile/accounts")).json
  check(policy.creators.includes("hr") && policy.creators.includes("div"), "the registrar's own right cannot be taken away by the setting")
  check((await act("div", "02")).status === 422 && (await act("div", "02", { fields: { ...USER, nationalId: "12345" } })).status === 422 && (await record()).task.step === "02", "no account without the owner's national id, and the id must have 13 digits")
  check((await act("div", "02", { fields: USER })).status === 204, "now กอง / สำนัก makes the account")
  r = await record()
  check(r.account?.status === "invited" && /^sp\d{5}$/.test(r.account.username) && r.task.step === "03", "the account exists, waits for the owner to prove who they are, and the record moves to box 03")
  check(r.account.loginId === "1-1037-0XXXX-XX-X" && r.account.email === USER.email && r.account.phone === USER.phone && r.account.notifiedVia === "อีเมล", "the account says what its owner signs in with (the national id, masked), and how they were told")
  check(r.log[0].step === "02" && r.log[0].data.some((d) => d.value === "1103701234567") && (await record("head")).log[0].data.some((d) => d.value === "1-1037-0XXXX-XX-X"), "the history keeps what was typed at box 02; the national id is masked for a role with no need of it")
  check((await act("hr", "03")).status === 403, "only the owner proves their identity")
  check((await act("cand", "03")).status === 204, "the owner signs in with Digital ID")
  r = await record("cand")
  check(r.account.status === "active" && r.task.step === "05" && r.items.name && r.items.nationalId && r.items.born && !r.items.address && !r.items.family, "box 04: name, national id and date of birth arrive from the civil registry; the rest is the owner's to fill")
  check(r.personal.nationalId === "1103701234567" && /X/.test((await record("head")).personal.nationalId), "the civil registry is asked about the id the registrar typed; it is whole for the owner and masked for a role with no need of it")
  check((await act("cand", "05")).status === 422, "the nine items cannot be sent while some are empty")
  const p = r.personal
  const full = {
    prefix: p.prefix, firstName: p.firstName, middleName: "", lastName: p.lastName, homeAddress: p.homeAddress,
    currentAddress: { line: "99/9 ถนนพระรามที่ 6", subdistrict: "แขวงพญาไท", district: "เขตพญาไท", province: "กรุงเทพมหานคร", postcode: "10400" },
    photo: { url: "/avatars/pool/it-m-3.jpg", dpi: 300 }, father: "นายทดสอบ ระบบ", mother: "นางทดสอบ ระบบ", spouse: "", children: [], disability: "ไม่มี",
    education: [{ level: "ปริญญาตรี", from: "2018-06", to: "2022-03", degree: "ศิลปศาสตรบัณฑิต", major: "ภาษาไทย", school: "มหาวิทยาลัย ก (สมมติ)" }], licences: [],
  }
  check((await call("hr", "PUT", `/profile/records/${id}/personal`, full)).status === 403, "the registrar does not type the owner's personal data")
  check((await call("cand", "PUT", `/profile/records/${id}/personal`, { ...full, firstName: "ปลอม" })).status === 204 && (await record("cand")).personal.firstName === p.firstName, "what came from the civil registry is not changed by the form")
  r = await record("cand")
  check(Object.values(r.items).every(Boolean) && r.person.personalDone === 9, "all nine items now hold a value")
  check((await act("cand", "05")).status === 204 && (await record()).task.step === "06", "the owner sends the data to สบค.")
  check((await act("hr", "06", { choice: 1 })).status === 422, "sending the data back needs a note saying what to fix")
  check((await act("hr", "06", { choice: 1, note: "ที่อยู่ปัจจุบันไม่ตรงกับหลักฐาน" })).status === 204, "สบค. sends the data back")
  r = await record("cand")
  check(r.task.step === "05" && r.returned === "ที่อยู่ปัจจุบันไม่ตรงกับหลักฐาน" && r.canEdit, "the owner sees the note and may edit again")
  for (const [role, step] of [["cand", "05"], ["hr", "06"], ["cand", "08"]]) check((await act(role, step)).status === 204, `box ${step} done by ${role}`)
  check((await act("hr", "09")).status === 422, "box 09 (P0203) needs the order's number and date")
  check((await call("cand", "GET", `/profile/verify/AAAA-BBBB-CCCC`)).json.valid === false && (await record()).verify === null, "there is no code to check a record with before it is certified")
  check((await act("hr", "09", { fields: { orderNo: "สป.กค. ที่ 318/2569", orderDate: "2026-12-08" } })).status === 204, "สบค. records the order")
  check((await act("hr", "10")).status === 403, "the registrar does not sign for the controller of records")
  check((await act("head", "10")).status === 204, "the controller signs")
  r = await record()
  check(r.done && r.task === null && r.log.map((e) => e.step).includes("12"), "the record is complete: boxes 11 and 12 are the systems' own")
  check(r.log.every((e) => e.title && e.text) && r.log.find((e) => e.step === "07" && e.note)?.title.includes("ส่งกลับ") && r.log.find((e) => e.step === "11").title.includes("QR Code") && r.log.find((e) => e.step === "06").title !== r.log.find((e) => e.step === "06").text, "every line of the history has a plain headline of this system's own, with the flow's box text kept beside it")
  // box 11: "ตรวจสอบด้วย QR Code" — the certified record carries a code, and the code leads to what proves the paper
  check(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(r.verify?.code ?? "") && r.order?.no === "สป.กค. ที่ 318/2569" && r.order.date === "2026-12-08", "the finished record has a verification code, and the order as recorded at box 09")
  check(r.signatures.map((s) => s.box).join() === "08,09,10" && r.signatures[0].name === r.person.name && r.signatures.every((s) => /T\d{2}:\d{2}$/.test(s.at)), "three electronic signatures with their time: the owner, the registrar, the controller")
  const v = (await call("ocsc", "GET", `/profile/verify/${r.verify.code}`)).json
  check(v.valid && v.ownerName === r.person.name && v.orderNo === r.order.no && v.signatures.length === 3 && !JSON.stringify(v).includes("1103701234567"), "anyone holding the code can check it: the owner, the order and the signatures, never the national id")
  check((await call("ocsc", "GET", `/profile/verify/${r.verify.code.toLowerCase()}`)).json.valid && !(await call("ocsc", "GET", "/profile/verify/0000-0000-0000")).json.valid && !(await call("ocsc", "GET", "/profile/verify/x")).json.valid, "the code is read whatever its case; an unknown or malformed code is answered as not found")
  const done = await person(id)
  check(done.ledger.some((e) => e.type === "ทะเบียนประวัติ") && done.completeness === 100 && done.bornAt && done.retireAt.endsWith("-09-30"), "the career ledger notes it, and the retirement day (30 September) is worked out from the date of birth")
  check(done.recordVerify?.code === r.verify.code && (await person("p17")).recordVerify === null, "the profile of the owner carries the same code; a record made before the system has none")
  const tasks = (await call("cand", "GET", "/profile/records/tasks")).json
  check(!tasks.some((t) => t.caseNo === id), "a finished record leaves the task list")
  await call("hr", "PUT", "/profile/accounts/policy", { creators: ["hr"] })
  // the seeded staff: every record made before the system carries the nine items
  const people = (await call("hr", "GET", "/profile/people")).json
  const old = people.filter((x) => x.id.startsWith("p") || x.id.startsWith("s"))
  check(old.length === 217 && old.every((x) => x.bornAt && x.personalDone >= 8), `217 seeded staff each have a date of birth and at least eight of the nine items (got ${old.length})`)
  const seeded = (await call("hr", "GET", "/profile/records")).json.find((x) => x.person.id === "nR003")
  check(seeded?.step === "02" && seeded.mine, "the seeded case that has appointed someone leaves their e-record waiting for สบค. at box 02")
  const ret = (await person("p17")).retireAt
  check(ret === "2028-09-30", `born 2 October 2510: leaves 30 September 2571, a year later than birth + 60 (got ${ret})`)
})

await scenario("8. ขอเปลี่ยนตำแหน่ง (M2B): คำขอ → ส่วนบริหารอัตรากำลัง → อ.ก.พ. → แจ้งมติ ปรับผัง → หน่วยงานกลาง", async () => {
  const day = new Date().toISOString().slice(0, 10)
  const change = async (no) => (await call("hr", "GET", `/org/changes/${no}`)).json
  const act = (role, no, step, choice = 0, fields = {}) => call(role, "POST", `/org/changes/${no}/act`, { step, choice, fields })
  const body = { kind: "improve", positionNo: "709", toLevel: "ชำนาญการ", reason: "ปริมาณงานตรวจสอบระบบสารสนเทศเพิ่มขึ้น ต้องใช้ผู้มีประสบการณ์" }
  check((await call("hr", "POST", "/org/changes", body)).status === 403, "the request is made by the unit that owns the post (กอง / สำนัก)")
  check((await call("div", "POST", "/org/changes", { ...body, positionNo: "104" })).status === 409, "a post being recruited cannot be changed")
  check((await call("div", "POST", "/org/changes", { ...body, toLevel: "ปฏิบัติการ" })).status === 422, "a request that changes nothing is refused")
  const made = await call("div", "POST", "/org/changes", body)
  const no = made.json?.no
  check((made.status === 201 || made.status === 200) && /^C\d{3}$/.test(no), `the unit files the request (got ${made.status})`)
  let post = await position("709")
  check(post.changeNo === no && post.vacancy === "blocked", "the post shows as not open to recruitment while its change is under way")
  check((await call("div", "POST", "/recruitment/cases", { positionNo: "709" })).status === 409, "and no recruitment can start on it")
  check((await act("div", no, "03", 0, { score: "x" })).status === 403, "box 03 belongs to ส่วนบริหารอัตรากำลัง")
  check((await act("hr", no, "03")).status === 422, "the job evaluation must be recorded")
  check((await act("hr", no, "03", 0, { score: "อยู่ในเกณฑ์ระดับชำนาญการ" })).status === 204, "box 03 done")
  check((await act("hr", no, "04", 0)).status === 204 && (await change(no)).task.step === "05", "cost goes up → a vacant post must be given up (box 05)")
  const offsets = (await change(no)).task.offsets.map((o) => o.no)
  check(offsets.includes("136") && !offsets.includes("709") && !offsets.includes("104"), "only vacant posts with money that nothing is under way on are offered")
  check((await act("hr", no, "05", 0, { offset: "104" })).status === 422, "a post under recruitment is not accepted")
  check((await act("hr", no, "05", 0, { offset: "136" })).status === 204 && (await position("136")).vacancy === "blocked", "the post given up is held too")
  check((await act("hr", no, "06", 0, { meeting: "6/2569", resolvedAt: day })).status === 403, "box 06 is the committee's")
  check((await act("head", no, "06", 0, { meeting: "6/2569", resolvedAt: day })).status === 204 && (await act("head", no, "07", 0)).status === 204, "the committee meets and approves")
  check((await act("hr", no, "09", 0, { order: "812/2569", effectiveAt: "2020-01-01" })).status === 422, "the change cannot take effect before the day of the resolution")
  check((await act("hr", no, "09", 0, { order: "812/2569", effectiveAt: day })).status === 204, "สบค. tells the unit and sets the day it takes effect")
  post = await position("709")
  check(post.level === "ชำนาญการ" && post.changeNo === null && post.vacancy === "ready", "box 12: the post is changed at once and is open again")
  check((await position("136")).vacancy === "blocked" && (await position("136")).blockNote.includes("ยุบเลิก"), "the post given up stays closed")
  const chart = (await call("hr", "GET", "/org/chart")).json
  check(chart.basis?.no === no && chart.orders[0].source === "request" && chart.orders[0].order.includes("812/2569"), "the chart now stands on this order")
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)
  const before = (await call("hr", "GET", `/org/chart?at=${yesterday}`)).json
  check(before.units.flatMap((u) => u.positions).find((x) => x.no === "709").level === "ปฏิบัติการ" && before.basis?.no === "H05", "drawn for yesterday, the post is as it was and the chart stands on the order before")
  check((await act("hr", no, "11")).status === 403 && (await act("ocsc", no, "11")).status === 204 && (await change(no)).status === "done", "the central agencies take their copy and the request ends")
  // a refused request gives the post back
  const second = (await call("div", "POST", "/org/changes", { kind: "move", positionNo: "225", toUnitId: "sbk2c", reason: "งานงบประมาณเพิ่มขึ้นในปีงบประมาณ 2570 ต้องเสริมอัตรา" })).json.no
  await act("hr", second, "03", 0, { score: "ไม่เปลี่ยนประเภทและระดับ" })
  await act("hr", second, "04", 1)
  await act("head", second, "06", 0, { meeting: "6/2569", resolvedAt: day })
  check((await act("head", second, "07", 2)).status === 204 && (await change(second)).task.step === "10", "the committee refuses → the unit is told (box 10)")
  check((await act("div", second, "10")).status === 204 && (await change(second)).status === "rejected" && (await position("225")).vacancy === "ready", "the request ends and the post is free again")
  const seeded = (await call("head", "GET", "/org/changes/tasks")).json
  check(seeded.some((t) => t.caseNo === "C001" && t.mine && t.href === "/org/changes/C001"), "the seeded request waits for the committee, and its task names the screen it is done on")
})

await scenario("9. ผังองค์กร: โครงสร้างจริงของ สป.กค. · บุคลากร 4 ประเภท · สถานะตำแหน่งว่าง · ข้อมูล ณ วันที่", async () => {
  await call("hr", "POST", "/demo/reset")
  const chart = (await call("div", "GET", "/org/chart")).json
  const unit = (name) => chart.units.find((u) => u.name === name)
  const top = chart.units.filter((u) => u.parentId === chart.units.find((x) => !x.parentId).id)
  check(top.length === 10 && ["สำนักบริหารกลาง", "ศูนย์เทคโนโลยีสารสนเทศและการสื่อสาร", "สำนักตรวจสอบและประเมินผล", "สำนักนโยบายและยุทธศาสตร์", "สำนักบริหารทรัพยากรบุคคล"].every((n) => unit(n)), "the ten units under the permanent secretary are the chart's")
  check(unit("สำนักบริหารกลาง").total === 51 && unit("ส่วนบริหารการคลัง").total === 17 && unit("ฝ่ายการเงิน").total === 7 && unit("สำนักบริหารทรัพยากรบุคคล").total === 41, "counts roll up as on the chart: สำนัก 51 · ส่วน 17 · ฝ่าย 7")
  check(chart.totals.emp === 72 && chart.totals.perm === 11 && chart.totals.temp === 182 && unit("สำนักบริหารกลาง").staff.emp === 27 && unit("ฝ่ายการเงิน").staff === null, "the other three kinds of staff are counted where the chart counts them")
  check(chart.units.every((u) => u.ready + u.recruiting + u.blocked === u.vacant) && chart.totals.ready + chart.totals.recruiting + chart.totals.blocked === chart.totals.vacant, "every vacant post is in exactly one of three states")
  check(chart.frame.asOf === "2022-11-14" && chart.asOf === chart.today && chart.basis?.order.includes("447/2565"), "the chart says which day its frame is of and which order it stands on")
  const then = (await call("div", "GET", "/org/chart?at=2019-01-01")).json
  const find = (c, no) => c.units.find((u) => u.positions.some((p) => p.no === no))
  check(find(chart, "151").id === "kpr" && find(then, "151").id === "stp" && then.basis?.no === "H01", "drawn for 1 Jan 2562, post 151 is still with สำนักตรวจสอบและประเมินผล (it moved by order 699/2562)")
  const p200 = (c) => c.units.flatMap((u) => u.positions).find((p) => p.no === "200")
  check(p200(chart).title === "นักวิชาการคอมพิวเตอร์" && p200(then).title === "เจ้าพนักงานเครื่องคอมพิวเตอร์", "and post 200 still has its old title (changed by order 1073/2564)")
  const tasks = (await call("hr", "GET", "/recruitment/tasks")).json
  check(tasks.length > 0 && tasks.every((t) => t.title && t.href.startsWith("/recruitment/R") && t.screen), "every waiting step is a task with a title and the screen it is done on")
  const k = (await call("hr", "GET", "/recruitment/cases/R002")).json
  check(k.active[0].task.title && k.active[0].task.todo.length > 0 && k.active[0].task.next, "a step says what to do and where the case goes next")
})

await scenario("10. ข้อเสนอของผู้ตรวจ 10 ธ.ค. 2569: แจ้งตำแหน่งว่างพร้อมแนบเอกสาร · เริ่มทะเบียนประวัติใหม่จากปุ่มสร้างผู้ใช้งาน · ทักษะด้านภาษา", async () => {
  // the unit's first step: report the vacancy and attach its papers (box A01), from a list of vacant posts
  // any post that is vacant and ready at this point of the run
  const post = (await call("hr", "GET", "/org/positions")).json.find((x) => x.vacancy === "ready").no
  const form = (await call("div", "GET", `/recruitment/start-form/${post}`)).json
  check(form.position.no === post && form.blocked === null && form.canStart && form.fields.map((f) => f.key).join() === "cause,memoNo,memoDate,memo,report" && form.fields.filter((f) => f.kind === "file").length === 2, "before a case exists the unit is shown the post and what reporting its vacancy asks for: the cause, the memo and two files to attach")
  check((await call("cand", "GET", `/recruitment/start-form/${post}`)).json.canStart === false, "a role that may not start a case is told so")
  const made = await call("div", "POST", "/recruitment/cases", { positionNo: post, fields: { cause: "ขอโอน", memoNo: `กค 0205/${post}`, memoDate: "2026-12-09", memo: "หนังสือแจ้งตำแหน่งว่าง.pdf", report: "รายงานตำแหน่งว่าง.pdf", stray: "x" } })
  const d = await detail(made.json.no)
  const first = d.log.find((e) => e.box === "A01")
  check(made.status < 300 && first.data.length === 5 && first.data.some((x) => x.value === "ขอโอน") && first.data.some((x) => x.value === "หนังสือแจ้งตำแหน่งว่าง.pdf") && !JSON.stringify(first.data).includes("stray"), "the case opens with what the unit reported on its first line: the cause, the memo's number and date, the names of the two files; nothing else is kept")
  check((await call("div", "GET", `/recruitment/start-form/${post}`)).json.blocked !== null, "the post is now held by that case, and the form says so")
  // a new e-record from the "create user" button: the owner and their account together
  const fresh = { kind: "บรรจุกลับ", prefix: "นางสาว", firstName: "พิมพ์ลดา", lastName: "ตัวอย่างดี", startedAt: "2026-12-08", fields: { nationalId: "3101200456789", email: "pimlada.t@mof.example", phone: "", notify: "SMS" } }
  check((await call("div", "POST", "/profile/records", fresh)).status === 403, "only a role that may make accounts begins a record this way")
  check((await call("hr", "POST", "/profile/records", { ...fresh, fields: { ...fresh.fields, nationalId: "123" } })).status === 422 && (await call("hr", "POST", "/profile/records", { ...fresh, firstName: "" })).status >= 400, "a new record needs the owner's name and a national id of 13 digits")
  const created = await call("hr", "POST", "/profile/records", fresh)
  const r = (await call("hr", "GET", `/profile/records/${created.json.id}`)).json
  check(created.status < 300 && /^nU\d{3}$/.test(created.json.id) && r.person.name === "นางสาวพิมพ์ลดา ตัวอย่างดี" && r.task.step === "03" && r.account.status === "invited" && r.account.loginId === "3-1012-0XXXX-XX-X" && r.account.notifiedVia === "SMS", "the person, their record and their account are made together: the record waits for the owner at box 03")
  check((await call("hr", "POST", "/profile/records", { ...fresh, firstName: "อีกคน" })).status === 409, "one person, one account: the same national id cannot begin a second record")
  check((await person(created.json.id)).status === "รับราชการ" && (await call("hr", "GET", "/profile/accounts")).json.accounts[0].personId === created.json.id, "someone re-appointed is in service at once, and their account heads the list")
  // language skills, asked for on the knowledge graph
  const people = (await call("hr", "GET", "/profile/people")).json
  const speakers = people.filter((x) => x.skills.some((k) => k.startsWith("ภาษา")))
  check(speakers.length >= 40 && people.find((x) => x.id === "p07").skills.includes("ภาษาญี่ปุ่น") && new Set(speakers.flatMap((x) => x.skills.filter((k) => k.startsWith("ภาษา")))).size >= 3, `people carry language skills, of at least three languages (${speakers.length} people)`)
})

const reset = await call("hr", "POST", "/demo/reset")
console.log(`\ndemo data reset: ${reset.status === 204 ? "done" : `failed (${reset.status})`}`)
console.log(`${failed ? `${failed} CHECK(S) FAILED` : "ALL CHECKS PASSED"} · ${checks} checks`)
process.exit(failed ? 1 : 0)
