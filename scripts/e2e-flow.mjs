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
// Scenario 11 covers the SA's M1B: keeping a record up to date (a movement, a request to change personal data, the
// yearly retirement round), with every box of that drawing passed by one route or another.
//
// Scenarios 7–9 cover what the SA team asked for on 9 Dec 2569: the e-record and user accounts (M1A), a request to
// change a post (M2B), and the chart itself (the office's real structure, four kinds of staff, the three states of
// a vacant post, the chart as it stood on an earlier day).
//
// Scenario 12 covers channel (ข) by the boxes the SA marks "Flow เดิม" (A25–A34, B38–B42), which the SA asked to be
// followed until สป.กค. sends the new flow (11 Dec 2569). Scenario 13 covers the SA's other answers of that day: a
// request sent back and a list not agreed to (M1B), and a returning person's record joined to the profile they had.
//
// Scenario 17 walks the six systems of the SA's flows of 21 Dec 2569 (time, leave, career path, qualifications,
// decorations, leaving the service), checks each one's overview for every role, and its menu parts.
// Scenario 18 does the same for the two of 22 Dec 2569 as the SA redrew them that afternoon (managing the workforce, transfer and relocation), and walks a
// move within the department that the executive does not approve.
//
// Scenario 8 also covers the OCSC's ว 2/2558, read from the PDFs the SA sent (built 13 Dec 2026): the average pay of a post
// from the table of เอกสารแนบ 6, the posts given up that must cover a rise, the definitions exempt from it, the report
// forms แบบ บอ. 1 and บอ. 2, and the half-yearly report to the OCSC.
//
// Scenarios 23–26 cover the round of 24 Dec 2026 (the meetings of 14–22 Dec 2569): what the system writes, compares and
// proposes in a recruitment case; a move, a leaving and a promotion change the chart and the record when they end; one
// fact reads the same on every page that says it; whom a post may be offered to and what a complaint is about.
//
// It changes demo data, then asks the API to reset it.   Usage (from poc/, API running):  node scripts/e2e-flow.mjs
// A part of it, by number:  node scripts/e2e-flow.mjs 17,24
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
/** A name in the four parts the e-record keeps. */
const nameOf = (prefix, firstName, lastName, middleName = "") => ({ prefix, firstName, middleName, lastName })
function check(ok, what) {
  checks += 1
  if (!ok) {
    failed += 1
    console.log(`    FAIL  ${what}`)
  }
}

// ── the SA's routes, read independently of the API ─────────────────────────────────────────────────
function links(box) {
  const s = byId.get(box)
  const next = s.next
  if (!next || next === "—") {
    // an end box whose route column is empty but whose own text says where the flow goes on (A34: "→ M3B B38")
    const on = s.kind === "end" ? /→ M3B (B\d{2})/.exec(s.text)?.[1] : undefined
    return on ? [on] : []
  }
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

const ONLY = process.argv[2]?.split(",")
async function scenario(name, run) {
  if (ONLY && !ONLY.includes(name.split(".")[0])) return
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
  // the executive now turns to the competitive exam: the case goes on in that channel, without the list's names
  const turned = await walk(no, { choose: once({ A06: 1 }), until: (d) => d.tokens.includes("A27") })
  check(boxes(turned).join() === "A05,A06,A25" && turned.detail.channel === "exam" && turned.detail.candidates.length === 0 && turned.detail.status === "open", "after a list is used up the executive may choose the competitive exam: the same case goes on at A25, and the list's names are no longer its candidates")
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
  // the executive dashboard (restyled 21 Dec 2026 after the lead's reference): its pictures add up to its figures
  const dash = (await call("head", "GET", "/insight/dashboard")).json
  check(dash.ages.reduce((s, a) => s + a.count, 0) === dash.people, "the dashboard's bands of age count every civil servant in service")
  check(dash.byType.reduce((s, t) => s + t.posts, 0) === dash.posts && dash.byType.reduce((s, t) => s + t.vacant, 0) === dash.vacant && dash.posts === dash.people + dash.vacant, "the dashboard's types of post add up to the frame: filled + vacant")
  check(dash.vacancy.ready + dash.vacancy.recruiting + dash.vacancy.blocked === dash.vacant && dash.retiring.every((r) => r.unitName && r.yearBe <= dash.retiringWithinBe), "the dashboard's vacant posts split by where they stand, and each person leaving names a unit")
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
    photo: { url: "/avatars/pool/it-m-3.jpg", dpi: 300 }, father: nameOf("นาย", "ทดสอบ", "ระบบ"), mother: nameOf("นาง", "ทดสอบ", "ระบบ"), spouse: nameOf("", "", ""), children: [], disability: "ไม่มี",
    education: [{ level: "ปริญญาตรี", from: "2018-06", to: "2022-03", degree: "ศิลปศาสตรบัณฑิต", major: "ภาษาไทย", school: "มหาวิทยาลัย ก (สมมติ)" }], licences: [],
  }
  check((await call("hr", "PUT", `/profile/records/${id}/personal`, full)).status === 403, "the registrar does not type the owner's personal data")
  // the SA team, 11 Dec 2569: father, mother, spouse and each child are asked in four parts, as the owner's name is
  check((await call("cand", "PUT", `/profile/records/${id}/personal`, { ...full, father: "นายทดสอบ ระบบ" })).status === 400, "a family member's name is no longer taken as one string")
  check((await call("cand", "PUT", `/profile/records/${id}/personal`, { ...full, children: [nameOf("เด็กชาย", "ทดลอง", "")] })).status === 204, "a draft is kept even with a child's name half typed")
  r = await record("cand")
  const half = await act("cand", "05")
  check(!r.items.family && half.status === 422 && half.json.title.includes("บุตรคนที่ 1"), "it cannot be sent so, and the refusal says which name is wanting")
  check((await call("cand", "PUT", `/profile/records/${id}/personal`, { ...full, spouse: nameOf("นาง", "", "ระบบ") })).status === 204 && (await act("cand", "05")).json.title.includes("คู่สมรส"), "a spouse's name begun must be whole; left empty it means there is none")
  check((await call("cand", "PUT", `/profile/records/${id}/personal`, { ...full, spouse: nameOf("นาง", "ทดลอง", "ระบบ", "กลาง"), children: [nameOf("เด็กชาย", "ทดลอง", "ระบบ"), nameOf("เด็กหญิง", "ทดลอง", "ระบบ", "สอง")] })).status === 204, "spouse and two children saved in four parts")
  r = await record("cand")
  check(r.items.family && r.personal.father.prefix === "นาย" && r.personal.father.lastName === "ระบบ" && r.personal.spouse.middleName === "กลาง" && r.personal.children.length === 2 && r.personal.children[1].middleName === "สอง", "the record gives each family name back in its four parts")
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
  // once part 1 is complete the profile is made ready (the SA's M1A-PF): boxes already true are passed, then the owner
  // confirms its data (P09) and the registrar opens it (P10)
  const pfFlow = JSON.parse(readFileSync(resolve(root, "apps/api/src/modules/profile/record/m1a-pf-flow.json"), "utf8"))
  const pf = async (role = "hr") => (await call(role, "GET", `/profile/records/${id}`)).json.profile
  const pfSteps = (x) => x.log.map((e) => e.step).reverse().join()
  const pfAct = (role, step, choice = 0) => call(role, "POST", `/profile/records/${id}/profile-act`, { step, choice })
  let setup = await pf("cand")
  check(pfFlow.steps.length === 12 && setup.step === "P09" && !setup.active && !setup.linked && setup.task.canAct && setup.task.lane === "cand" && pfSteps(setup) === "P01,P02,P03,P04,P06,P07,P08" && setup.log.every((e) => e.title !== e.text), "a complete record starts the profile's own steps: seven boxes of M1A-PF are passed, and the owner is asked to confirm the data (P09)")
  check((await call("cand", "GET", "/profile/records/tasks")).json.some((t) => t.caseNo === id && t.mine && t.step.id === "M1A-PF-P09") && (await call("hr", "GET", "/profile/records")).json.find((x) => x.person.id === id).profileStep === "P09" && done.profile.step === "P09" && !done.profile.active, "the owner finds that task in the work list, and the record's row and the profile say the profile is not open yet")
  check((await pfAct("hr", "P09")).status === 403 && (await pfAct("cand", "P10")).status === 409 && (await pfAct("cand", "P09", 5)).status === 400, "P09 is the owner's, and the only box that waits")
  const notRight = await pfAct("cand", "P09", 1)
  setup = await pf("cand")
  check(notRight.json.next === "edit" && setup.step === "P09" && pfSteps(setup).endsWith("P08,P09,P12") && (await call("cand", "GET", `/profile/upkeep/form/edit?person=${id}`)).json.person?.id === id, "an owner who says the data is not right is sent to ask for a change (P12 → M1B box 03), and may confirm afterwards")
  check((await pfAct("cand", "P09", 0)).json.next === null && (await pf()).step === "P10" && (await pfAct("cand", "P10")).status === 403 && (await pfAct("hr", "P10")).status < 300, "the owner confirms, and only the registrar opens the profile (P10)")
  setup = await pf()
  check(setup.active && setup.step === null && setup.task === null && pfSteps(setup).endsWith("P09,P10,P11") && (await person(id)).profile.active && pfFlow.steps.every((x) => x.id === "P05" || setup.log.some((e) => e.step === x.id)), "the profile is open for use, and every box of M1A-PF but the one for a returning person (P05) was passed")
  const tasks = (await call("cand", "GET", "/profile/records/tasks")).json
  check(!tasks.some((t) => t.caseNo === id) && (await pfAct("hr", "P10")).status === 409, "a record whose profile is open leaves the task list")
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

await scenario("8. ขอเปลี่ยนตำแหน่ง (M2B): คำขอ → ค่าตอบแทนเฉลี่ยและตำแหน่งที่ยุบเลิก (ว 2/2558) → อ.ก.พ. → แจ้งมติ ปรับผัง → แบบ บอ. 1, บอ. 2 และรายงานต่อ ก.พ.", async () => {
  const day = new Date().toISOString().slice(0, 10)
  const change = async (no) => (await call("hr", "GET", `/org/changes/${no}`)).json
  const act = (role, no, step, choice = 0, fields = {}) => call(role, "POST", `/org/changes/${no}/act`, { step, choice, fields })
  // a legal officer's post at the entry level, asked to rise two levels: out of its range, so it costs more
  const body = { kind: "improve", positionNo: "502", toLevel: "ชำนาญการพิเศษ", reason: "งานร่างกฎหมายลำดับรองมีความยุ่งยากเพิ่มขึ้น ต้องใช้ผู้มีประสบการณ์สูง" }
  check((await call("hr", "POST", "/org/changes", body)).status === 403, "the request is made by the unit that owns the post (กอง / สำนัก)")
  check((await call("div", "POST", "/org/changes", { ...body, positionNo: "104" })).status === 409, "a post being recruited cannot be changed")
  check((await call("div", "POST", "/org/changes", { ...body, toLevel: "ปฏิบัติการ" })).status === 422, "a request that changes nothing is refused")
  const made = await call("div", "POST", "/org/changes", body)
  const no = made.json?.no
  check((made.status === 201 || made.status === 200) && /^C\d{3}$/.test(no), `the unit files the request (got ${made.status})`)
  let post = await position("502")
  check(post.changeNo === no && post.vacancy === "blocked", "the post shows as not open to recruitment while its change is under way")
  check((await call("div", "POST", "/recruitment/cases", { positionNo: "502" })).status === 409, "and no recruitment can start on it")
  check((await act("div", no, "03", 0, { score: "x" })).status === 403, "box 03 belongs to ส่วนบริหารอัตรากำลัง")
  check((await act("hr", no, "03")).status === 422, "the job evaluation must be recorded")
  check((await act("hr", no, "03", 0, { score: "อยู่ในเกณฑ์ระดับชำนาญการพิเศษ" })).status === 204, "box 03 done")
  // box 04: the cost is worked out from the OCSC's table of average pay (ว 2/2558 เอกสารแนบ 6), not chosen
  let k = await change(no)
  check(k.cost.fromPay === 33960 && k.cost.toPay === 49790 && k.cost.increase === 15830 && k.cost.needsOffset && !k.cost.recorded && k.cost.source.includes("นร 1008/ว 2"), `the average pay is read from the table: a post in the range ปฏิบัติการ/ชำนาญการ counts 33,960, ชำนาญการพิเศษ 49,790, so the rise is 15,830 a month (got ${k.cost.increase})`)
  check(k.task.step === "04" && k.task.choices[0].blocked === null && !!k.task.choices[1].blocked && k.papers === false, "box 04 shows one way out that fits: it costs more")
  const wrong = await act("hr", no, "04", 1)
  check(wrong.status === 422 && wrong.json.code === "cost_more" && (await change(no)).task.step === "04", "the other way out is refused: the cost does go up")
  check((await act("hr", no, "04", 0)).status === 204 && (await change(no)).task.step === "05", "cost goes up → vacant posts must be given up (box 05)")
  k = await change(no)
  const offsets = k.task.offsets.map((o) => o.no)
  check(k.task.need === 15830 && offsets.includes("136") && !offsets.includes("502") && !offsets.includes("104") && k.task.offsets.every((o) => o.pay >= 28400), "only vacant posts with money that nothing is under way on are offered, each with its average pay, against the rise to cover")
  check((await act("hr", no, "05", 0, { offset: "104" })).status === 422, "a post under recruitment is not accepted")
  check((await act("hr", no, "05", 0, { offset: "136" })).status === 204 && (await position("136")).vacancy === "blocked", "the post given up is held too")
  k = await change(no)
  check(k.cost.recorded && k.offsetNos.join() === "136" && k.cost.offsets[0].pay === 33960 && k.cost.offsetSum === 33960 && k.cost.remainder === 18130 && k.log.find((e) => e.step === "05").note.includes("ครอบคลุม"), "the request keeps the post given up, what it is worth, and what is left over (18,130)")
  check((await call("hr", "GET", `/org/changes/${no}/bo1`)).status === 409, "the report forms are not made before the committee approves")
  check((await act("hr", no, "06", 0, { meeting: "6/2569", resolvedAt: day })).status === 403, "box 06 is the committee's")
  check((await act("head", no, "06", 0, { meeting: "6/2569", resolvedAt: day })).status === 204 && (await act("head", no, "07", 0)).status === 204, "the committee meets and approves")
  check((await act("hr", no, "09", 0, { order: "812/2569", effectiveAt: "2020-01-01" })).status === 422, "the change cannot take effect before the day of the resolution")
  check((await act("hr", no, "09", 0, { order: "812/2569", effectiveAt: day })).status === 204, "สบค. tells the unit and sets the day it takes effect")
  post = await position("502")
  check(post.level === "ชำนาญการพิเศษ" && post.changeNo === null && post.vacancy === "ready", "box 12: the post is changed at once and is open again")
  check((await position("136")).vacancy === "blocked" && (await position("136")).blockNote.includes("ยุบเลิก"), "the post given up stays closed")
  check((await position("136")).blockKind === "abolished" && (await position("136")).abolishedBy === no, "and says why: given up by this request, not for want of money")
  check((await call("hr", "POST", "/org/positions/136/fund")).status === 409 && (await position("136")).vacancy === "blocked", "recording a budget does not open a post that was given up")
  const lines = (await change(no)).log
  check(lines.every((e) => e.title && e.text) && lines.find((e) => e.step === "07").title === "อ.ก.พ. กระทรวง มีมติ" && lines.find((e) => e.step === "07").text === "มติ?", "the history is headed in the system's words, with the box of the flow beside it")
  const chart = (await call("hr", "GET", "/org/chart")).json
  check(chart.basis?.no === no && chart.orders[0].source === "request" && chart.orders[0].order.includes("812/2569"), "the chart now stands on this order")
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)
  const before = (await call("hr", "GET", `/org/chart?at=${yesterday}`)).json
  check(before.units.flatMap((u) => u.positions).find((x) => x.no === "502").level === "ปฏิบัติการ" && before.basis?.no === "H05", "drawn for yesterday, the post is as it was and the chart stands on the order before")
  // the report forms of ว 2/2558, filled from the request (เอกสารแนบ 8)
  const bo1 = (await call("ocsc", "GET", `/org/changes/${no}/bo1`)).json
  check((await change(no)).papers && bo1.meeting === "6/2569" && bo1.part1.length === 2 && bo1.part1[0].no === "502" && bo1.part1[0].level === "ปฏิบัติการหรือชำนาญการ" && bo1.part1[0].pay === 33960 && bo1.part1[1].no === "136" && bo1.part1Sum === 67920, "แบบ บอ. 1 ส่วนที่ 1: the post as it was, written as its range, and the post given up; their average pay is the frame (67,920)")
  check(bo1.part2[0].level === "ชำนาญการพิเศษ" && bo1.part2[0].pay === 49790 && bo1.part2[0].note === "ปรับปรุงใหม่" && bo1.part2[1].pay === null && bo1.part2[1].note === "ยุบเลิก" && bo1.part2Sum === 49790 && bo1.remainder === 18130 && bo1.part2Sum <= bo1.part1Sum, "ส่วนที่ 2 and 3: the post as it becomes, the post given up without a figure, and 18,130 left for the next time")
  const bo2 = (await call("hr", "GET", `/org/changes/${no}/bo2`)).json
  const row = (level) => bo2.rows.find((r) => r.level === level)
  check(bo2.totals.before - bo2.totals.after === 1 && row("ชำนาญการพิเศษ").after === row("ชำนาญการพิเศษ").before + 1 && row("ปฏิบัติการหรือชำนาญการ").after === row("ปฏิบัติการหรือชำนาญการ").before - 2 && bo2.totals.before + bo2.unfunded === 231 && bo2.totals.occupied <= bo2.totals.after, `แบบ บอ. 2: one post with money fewer after the change (${bo2.totals.before} → ${bo2.totals.after}); posts with no budget are left out`)
  check(bo2.staff.emp === 72 && bo2.staff.perm === 11 && bo2.staff.temp === 182, "and the chart's counts of the other three kinds of staff")
  const report = (await call("hr", "GET", "/org/changes/report")).json
  const mine = report.rows.find((r) => r.no === no)
  check(report.round.current && /^\d{4}-(04|10)$/.test(report.round.key) && report.round.from <= day && day <= report.round.to && mine?.offsets.join() === "136" && mine.fromPay === 33960 && mine.toPay === 49790 && report.totals.givenUp >= 1 && report.staffing.totals.before - report.staffing.totals.after >= 1, `the half-yearly report to the OCSC (ข้อ 12.3) lists the definition in the round today falls in (${report.round.label})`)
  const old = report.rounds.find((r) => r.key !== report.round.key && r.count > 0)
  const past = (await call("hr", "GET", `/org/changes/report?round=${old.key}`)).json
  check(report.rounds.length >= 4 && past.round.key === old.key && !past.round.current && past.rows.length === old.count && past.rows.every((r) => r.source === "chart" && r.fromPay === null) && past.staffing === null && (await call("hr", "GET", "/org/changes/report?round=nonsense")).json.round.key === report.round.key, "earlier rounds hold the changes noted on the office's chart; a round that makes no sense falls back to today's")
  check((await act("hr", no, "11")).status === 403 && (await act("ocsc", no, "11")).status === 204 && (await change(no)).status === "done", "the central agencies take their copy and the request ends")
  // a refused request gives the post back; a move between units costs nothing, and box 04 says so
  const second = (await call("div", "POST", "/org/changes", { kind: "move", positionNo: "225", toUnitId: "sbk2c", reason: "งานงบประมาณเพิ่มขึ้นในปีงบประมาณ 2570 ต้องเสริมอัตรา" })).json.no
  await act("hr", second, "03", 0, { score: "ไม่เปลี่ยนประเภทและระดับ" })
  const notMore = await act("hr", second, "04", 0)
  check(notMore.status === 422 && notMore.json.code === "cost_not_more" && (await change(second)).cost.increase === 0, "a move keeps type and level: the cost does not go up, and the system refuses to ask for a post")
  await act("hr", second, "04", 1)
  await act("head", second, "06", 0, { meeting: "6/2569", resolvedAt: day })
  check((await act("head", second, "07", 2)).status === 204 && (await change(second)).task.step === "10" && (await call("hr", "GET", `/org/changes/${second}/bo1`)).status === 409, "the committee refuses → the unit is told (box 10), and no report form is made")
  check((await act("div", second, "10")).status === 204 && (await change(second)).status === "rejected" && (await position("225")).vacancy === "ready", "the request ends and the post is free again")
  // an internal auditor's post in its range needs no post given up though it costs more (การยุบเลิกตำแหน่ง ข้อ 3.3.4)
  const third = (await call("div", "POST", "/org/changes", { kind: "improve", positionNo: "709", toLevel: "ชำนาญการพิเศษ", reason: "ปริมาณงานตรวจสอบระบบสารสนเทศเพิ่มขึ้น ต้องใช้ผู้มีประสบการณ์" })).json.no
  await act("hr", third, "03", 0, { score: "อยู่ในเกณฑ์ระดับชำนาญการพิเศษ" })
  k = await change(third)
  check(k.cost.increase === 15830 && !k.cost.needsOffset && k.cost.exempt.includes("3.3.4") && !!k.task.choices[0].blocked && k.task.choices[1].blocked === null && k.task.choices[1].label.includes("ยกเว้น"), "the rise is the same 15,830, but the criteria exempt it: the only way out says so")
  check((await act("hr", third, "04", 0)).status === 422 && (await act("hr", third, "04", 1)).status === 204 && (await change(third)).task.step === "06" && (await change(third)).offsetNos.length === 0, "box 05 is skipped")
  await act("head", third, "06", 0, { meeting: "6/2569", resolvedAt: day })
  await act("head", third, "07", 0)
  const free = (await call("hr", "GET", `/org/changes/${third}/bo1`)).json
  check(free.exempt.includes("3.3.4") && free.part1.length === 1 && free.part2Sum > free.part1Sum && free.remainder === 0, "its แบบ บอ. 1 says why the result may be worth more than what was brought in")
  // a rise that one vacant post does not cover: อาวุโส → ทักษะพิเศษ is 54,440 a month
  const senior = (await call("hr", "GET", "/org/positions")).json.find((x) => x.level === "อาวุโส" && !x.changeNo && !x.caseNo)
  const fourth = (await call("div", "POST", "/org/changes", { kind: "improve", positionNo: senior.no, toLevel: "ทักษะพิเศษ", reason: "ต้องใช้ทักษะและความชำนาญงานเฉพาะตัวสูงมาก" })).json.no
  await act("hr", fourth, "03", 0, { score: "อยู่ในเกณฑ์ระดับทักษะพิเศษ" })
  await act("hr", fourth, "04", 0)
  k = await change(fourth)
  const [one, two] = [...k.task.offsets].sort((x, y) => x.pay - y.pay)
  const short = await act("hr", fourth, "05", 0, { offset: one.no })
  check(k.task.need === 54440 && one.pay < 54440 && short.status === 422 && short.json.code === "offset_short" && (await position(one.no)).vacancy === "ready", `one vacant post (${one.pay}) does not cover 54,440: the system says how much is missing and holds nothing`)
  check((await act("hr", fourth, "05", 0, { offset: `${one.no},${two.no}` })).status === 204 && (await change(fourth)).offsetNos.join() === `${one.no},${two.no}` && (await change(fourth)).cost.offsetSum === one.pay + two.pay && (await position(one.no)).vacancy === "blocked" && (await position(two.no)).vacancy === "blocked", "two posts together cover it, and both are held")
  const seeded = (await call("head", "GET", "/org/changes/tasks")).json
  check(seeded.some((t) => t.caseNo === "C001" && t.mine && t.href === "/org/changes/C001"), "the seeded request waits for the committee, and its task names the screen it is done on")
})

await scenario("9. ผังองค์กร: โครงสร้างจริงของ สป.กค. · บุคลากร 4 ประเภท · สถานะตำแหน่งว่าง · ข้อมูล ณ วันที่", async () => {
  await call("hr", "POST", "/demo/reset")
  const chart = (await call("div", "GET", "/org/chart")).json
  const unit = (name) => chart.units.find((u) => u.name === name)
  const top = chart.units.filter((u) => u.parentId === chart.units.find((x) => !x.parentId).id)
  check(top.length === 10 && ["สำนักบริหารกลาง", "ศูนย์เทคโนโลยีสารสนเทศและการสื่อสาร", "สำนักตรวจสอบและประเมินผล", "สำนักนโยบายและยุทธศาสตร์", "สำนักบริหารทรัพยากรบุคคล"].every((n) => unit(n)), "the ten units under the permanent secretary are the chart's")
  const why = Object.fromEntries(chart.units.flatMap((u) => u.positions).filter((p) => p.vacancy === "blocked").map((p) => [p.no, p.blockKind]))
  check(why["808"] === "budget" && why["251"] === "budget" && why["615"] === "change", "each closed post says why it is closed: no budget yet, or a request under way")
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

await call("hr", "POST", "/demo/reset")

await scenario("11. ปรับปรุงทะเบียนประวัติ (M1B): บันทึกความเคลื่อนไหว · คำขอแก้ไขข้อมูลส่วนตัว · ควบคุมเกษียณอายุ", async () => {
  const m1b = JSON.parse(readFileSync(resolve(root, "apps/api/src/modules/profile/upkeep/m1b-flow.json"), "utf8"))
  check(m1b.steps.length === 14 && m1b.steps.map((x) => x.id).join() === "01,02,03,04,05,06,07,08,09,10,11,12,13,14", "the SA's M1B drawing gives fourteen boxes")
  // worked out here, not asked of the API: today, working days, the fiscal year, the day of retirement
  const now = new Date()
  const day = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
  const addWork = (from, n) => {
    const d = new Date(`${from}T00:00:00Z`)
    for (let left = n; left > 0; ) {
      d.setUTCDate(d.getUTCDate() + 1)
      if (![0, 6].includes(d.getUTCDay())) left -= 1
    }
    return d.toISOString().slice(0, 10)
  }
  const back = (n) => new Date(new Date(`${day}T00:00:00Z`).getTime() - n * 86_400_000).toISOString().slice(0, 10)
  const retireOn = (born) => {
    const [y, m, d] = born.split("-").map(Number)
    return `${y + 60 + (m > 10 || (m === 10 && d >= 2) ? 1 : 0)}-09-30`
  }
  const fiscal = Number(day.slice(0, 4)) + 543 + (Number(day.slice(5, 7)) >= 10 ? 1 : 0)
  const item = async (no, role = "hr") => (await call(role, "GET", `/profile/upkeep/${no}`)).json
  const steps = (k) => k.log.map((e) => e.step).reverse().join()
  const act = (role, no, step, fields = {}) => call(role, "POST", `/profile/upkeep/${no}/act`, { step, fields })
  const tasks = async (role) => (await call(role, "GET", "/profile/upkeep/tasks")).json
  const people = (await call("hr", "GET", "/profile/people")).json
  const settled = people.filter((x) => !x.recordStep && x.bornAt && x.personalDone === 9)
  const [a, b] = settled

  // who may start what
  const mf = (await call("hr", "GET", "/profile/upkeep/form/movement")).json
  check(mf.canCreate && mf.movementItems.length === 20 && mf.movementItems[2].label === "การย้าย" && mf.people.length >= 200, "the registrar is offered the twenty kinds of movement of the handbook, and everyone in service")
  const refusedForm = (await call("div", "GET", "/profile/upkeep/form/movement")).json
  check(refusedForm.canCreate === false && !!refusedForm.blocked && (await call("hr", "GET", "/profile/upkeep/form/edit")).json.canCreate === false && (await call("cand", "GET", "/profile/upkeep/form/edit")).json.canCreate === true, "each kind of work is started by its own lane: a movement by the registrar, a request by the owner")
  check((await call("hr", "GET", "/profile/upkeep/form/salary")).status === 404 && (await call("hr", "GET", "/profile/upkeep/XX999")).status === 404, "an unknown kind of work, or an unknown item, is not found")

  // ── a movement: 01 → 02 → 07 · 08
  const order = { item: "3", orderNo: "812/2569", orderDate: back(3), receivedAt: back(2) }
  check((await call("div", "POST", "/profile/upkeep", { kind: "movement", personId: a.id, fields: order })).status === 403, "only the registrar logs an order to record")
  check((await call("hr", "POST", "/profile/upkeep", { kind: "movement", personId: a.id, fields: { ...order, item: "21" } })).status === 422 && (await call("hr", "POST", "/profile/upkeep", { kind: "movement", personId: a.id, fields: { ...order, receivedAt: back(9) } })).status === 422 && (await call("hr", "POST", "/profile/upkeep", { kind: "movement", personId: "nobody", fields: order })).status === 404, "a movement must be one of the twenty, about a known person, and learned of no earlier than its order")
  const mv = (await call("hr", "POST", "/profile/upkeep", { kind: "movement", personId: a.id, fields: order })).json.no
  let k = await item(mv)
  check(/^MV\d{3}$/.test(mv) && k.status === "open" && k.task.step === "02" && k.task.lane === "hr" && k.task.canAct && k.task.dueAt === addWork(back(2), 5) && k.person.id === a.id, `the movement waits for the registrar at box 02, due five working days after the order was learned of (${k.task.dueAt})`)
  check(k.task.fields.map((f) => f.key).join() === "effectiveAt,detail,evidence" && (await item(mv, "div")).task.canAct === false && (await item(mv, "div")).task.fields.every((f) => f.value === ""), "box 02 asks for the day in force, the line for the record and the paper; another role sees the task without the demo's values")
  check((await tasks("hr")).some((t) => t.caseNo === mv && t.mine && t.href === `/upkeep/${mv}` && t.step.id === "M1B-02") && (await tasks("div")).some((t) => t.caseNo === mv && !t.mine), "the task is in the work list, with the screen it is done on")
  check((await act("div", mv, "02", { effectiveAt: day, detail: "ย้าย", evidence: "x.pdf" })).status === 403 && (await act("hr", mv, "02", { effectiveAt: day, detail: "", evidence: "x.pdf" })).status === 422 && (await act("hr", mv, "05", {})).status === 409, "box 02 is the registrar's, needs its values, and is the only box that waits")
  const ledgerBefore = (await person(a.id)).ledger.length
  check((await act("hr", mv, "02", { effectiveAt: day, detail: "ย้ายไปดำรงตำแหน่งในกลุ่มงานบัญชี", evidence: "คำสั่ง-812-2569.pdf" })).status === 204, "the registrar records the movement")
  k = await item(mv)
  const moved = await person(a.id)
  check(k.status === "done" && k.task === null && steps(k) === "01,02,07,08" && k.stages.every((x) => x.state === "done") && k.log.every((e) => e.title !== e.text), "the movement's history holds its four boxes, each headed in the system's words")
  check(moved.ledger.length === ledgerBefore + 1 && moved.ledger.some((e) => e.type === "ย้าย" && e.text.includes("812/2569") && e.at === day), "the movement is written into the person's career history, with the order it rests on")
  const part2 = (await call("hr", "GET", `/profile/upkeep/person/${a.id}`)).json
  check(part2.categories.length === 29 && part2.categories[9].name === "ตำแหน่ง" && part2.categories[9].rows.some((r) => r.join(" ").includes("812/2569")) && part2.filled >= 5 && (await tasks("hr")).every((t) => t.caseNo !== mv), "part 2 of the record shows it under heading 10, and the task is gone from the work list")

  // ── a request to change an address: 03 → 04 (no) → 05 → 07 · 08
  const address = { item: "currentAddress", line: "9/41 ซอยอารีย์ 4", subdistrict: "สามเสนใน", district: "พญาไท", province: "กรุงเทพมหานคร", postcode: "10400", reason: "ย้ายที่อยู่", evidence: "สำเนาทะเบียนบ้าน.pdf" }
  const underWay = people.find((x) => x.recordStep)
  check((await call("hr", "POST", "/profile/upkeep", { kind: "edit", personId: a.id, fields: address })).status === 403, "only the owner asks for a change to their personal data")
  check(!underWay || (await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: underWay.id, fields: address })).status === 409, "a record still being made is changed in its own step, not by a request")
  const ef = (await call("cand", "GET", `/profile/upkeep/form/edit?person=${a.id}`)).json
  const present = Object.fromEntries(ef.editItems.find((i) => i.key === "currentAddress").fields.map((f) => [f.key, f.value]))
  check(ef.person.id === a.id && ef.editItems.length === 11 && ef.editItems.some((i) => i.key === "bornAt" && i.note) && present.postcode.length === 5, "the owner's form offers eleven items, each holding the present value")
  check((await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: a.id, fields: { ...address, ...present } })).status === 422 && (await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: a.id, fields: { ...address, evidence: "" } })).status === 422 && (await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: a.id, fields: { ...address, postcode: "12" } })).status === 422, "a request must change something, carry a paper, and hold a real postcode")
  const ed = (await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: a.id, fields: address })).json.no
  k = await item(ed)
  check(/^ED\d{3}$/.test(ed) && k.task.step === "05" && k.task.lane === "hr" && k.task.dueAt === addWork(day, 5) && steps(k) === "03,04" && k.change.before.includes(present.line) && k.change.after.includes("9/41") && k.change.category.startsWith("หมวด 7"), "the request goes to the registrar (box 04: not the date of birth), due in five working days, and shows the item as it is and as asked")
  check((await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: a.id, fields: { ...address, line: "1" } })).status === 409 && (await act("cand", ed, "05")).status === 403, "one request per item at a time; the owner cannot confirm their own request")
  check((await act("hr", ed, "05")).status === 204, "the registrar confirms the change")
  k = await item(ed)
  const changed = await person(a.id)
  check(k.status === "done" && steps(k) === "03,04,05,07,08" && changed.personal.currentAddress.line === "9/41 ซอยอารีย์ 4" && changed.personal.homeAddress.line === moved.personal.homeAddress.line && changed.ledger.some((e) => e.type === "แก้ไขข้อมูล" && e.text.includes(ed)), "the address in the record is the new one, the registered address is untouched, and the change is in the history")

  // ── a change of name reaches the name the whole system shows
  const nameForm = (await call("cand", "GET", `/profile/upkeep/form/edit?person=${b.id}`)).json.editItems.find((i) => i.key === "name")
  const names = Object.fromEntries(nameForm.fields.map((f) => [f.key, f.value]))
  // ── the family's names are asked in four parts in a request too (the SA team, 11 Dec 2569)
  const famForm = (await call("cand", "GET", `/profile/upkeep/form/edit?person=${b.id}`)).json.editItems
  const partsOf = (key) => famForm.find((i) => i.key === key).fields
  const dad = Object.fromEntries(partsOf("father").map((f) => [f.key, f.value]))
  check(["father", "mother", "spouse"].every((key) => partsOf(key).map((f) => f.key).join() === "prefix,firstName,middleName,lastName") && dad.prefix && dad.firstName && dad.lastName && partsOf("children")[0].kind === "names", "the request form asks father, mother and spouse in four parts each, filled with the present name, and the children as a list of such names")
  const paper = { reason: "แก้ไขให้ตรงกับทะเบียนบ้าน", evidence: "สำเนาทะเบียนบ้าน.pdf" }
  check((await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: b.id, fields: { item: "father", ...dad, lastName: "", ...paper } })).status === 422 && (await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: b.id, fields: { item: "father", ...dad, ...paper } })).status === 422, "a father's name without a surname, or one that changes nothing, is refused")
  const fa = (await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: b.id, fields: { item: "father", ...dad, middleName: "ทดสอบกลาง", ...paper } })).json.no
  const kidsText = "เด็กชาย|ทดสอบหนึ่ง||ระบบ\nเด็กหญิง|ทดสอบสอง|กลาง|ระบบ"
  check((await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: b.id, fields: { item: "children", value: "เด็กชาย|ทดสอบหนึ่ง||", ...paper } })).status === 422, "a child's name without a surname is refused")
  const ch = (await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: b.id, fields: { item: "children", value: kidsText, ...paper } })).json.no
  const sp = (await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: b.id, fields: { item: "spouse", prefix: "นาย", firstName: "ทดสอบคู่", middleName: "", lastName: "ระบบ", reason: "จดทะเบียนสมรส", evidence: "ทะเบียนสมรส.pdf" } })).json.no
  k = await item(fa)
  check(k.change.after === `${dad.prefix}${dad.firstName} ทดสอบกลาง ${dad.lastName}` && (await item(ch)).change.after === "เด็กชายทดสอบหนึ่ง ระบบ, เด็กหญิงทดสอบสอง กลาง ระบบ", "each request shows the name whole, as it will be printed")
  for (const no of [fa, ch, sp]) check((await act("hr", no, "05")).status === 204, `the registrar confirms ${no}`)
  const fam = (await person(b.id)).personal
  const famRows = (await call("hr", "GET", `/profile/upkeep/person/${b.id}`)).json.categories[4].rows
  check(fam.father.middleName === "ทดสอบกลาง" && fam.father.firstName === dad.firstName && fam.children.length === 2 && fam.children[1].prefix === "เด็กหญิง" && fam.children[1].middleName === "กลาง" && fam.spouse.firstName === "ทดสอบคู่", "confirmed, the record keeps every family name in its four parts")
  check(famRows.some((row) => row[0] === "บิดา" && row[1].includes("ทดสอบกลาง")) && famRows.filter((row) => row[0] === "บุตร").length === 2 && famRows.some((row) => row[0] === "คู่สมรส" && row[1] === "นายทดสอบคู่ ระบบ"), "and heading 5 of part 2 lists them, each name whole")
  const nm = (await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: b.id, fields: { item: "name", ...names, lastName: "ทดสอบนามสกุลใหม่", reason: "เปลี่ยนนามสกุลหลังสมรส", evidence: "หนังสือสำคัญการเปลี่ยนชื่อสกุล.pdf" } })).json.no
  await act("hr", nm, "05")
  const renamed = await person(b.id)
  const b2 = (await call("hr", "GET", `/profile/upkeep/person/${b.id}`)).json
  check(renamed.name.endsWith("ทดสอบนามสกุลใหม่") && renamed.personal.lastName === "ทดสอบนามสกุลใหม่" && b2.categories[2].rows.length === 1 && b2.categories[2].rows[0][1] === b.name, "a confirmed change of surname is the person's name everywhere, and heading 3 keeps the name before it")

  // ── a change of the date of birth: 03 → 04 (yes) → 06 → 07 · 08
  // a day in the other half of the fiscal year, so that the day of retirement has to move
  const born = `${a.bornAt.slice(0, 5)}${retireOn(a.bornAt) === retireOn(`${a.bornAt.slice(0, 5)}03-15`) ? "11-15" : "03-15"}`
  const dob = (await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: a.id, fields: { item: "bornAt", value: born, reason: "วันเกิดไม่ตรงกับสูติบัตร", evidence: "สูติบัตร.pdf" } })).json.no
  k = await item(dob)
  check(k.task.step === "06" && k.task.lane === "ocsc" && k.task.dueAt === null && !!k.task.mock && steps(k) === "03,04" && k.log[0].title.includes("แก้ไขเองไม่ได้"), "a change of the date of birth goes to the OCSC (box 04: yes): the agency cannot make it itself")
  check((await act("hr", dob, "06", { approvalNo: "นร 1006/1234", approvalDate: day })).status === 403 && (await act("ocsc", dob, "06", { approvalNo: "", approvalDate: day })).status === 422 && (await person(a.id)).bornAt === a.bornAt, "the registrar cannot change a date of birth, and the OCSC needs the approval's number")
  check((await act("ocsc", dob, "06", { approvalNo: "นร 1006/1234", approvalDate: day })).status === 204, "the OCSC changes the date of birth")
  const reborn = await person(a.id)
  const a2 = (await call("div", "GET", `/profile/upkeep/person/${a.id}`)).json
  check(reborn.bornAt === born && reborn.retireAt === retireOn(born) && reborn.retireAt !== a.retireAt && steps(await item(dob)) === "03,04,06,07,08" && a2.categories[3].rows.length === 1 && a2.categories[3].rows[0][2].includes("นร 1006/1234"), `the new date of birth moves the day of retirement (${a.retireAt} → ${reborn.retireAt}), and heading 4 keeps the approval`)
  check(a2.seesId === false && /X{4}/.test(a2.personal.nationalId) && part2.seesId && /^\d{13}$/.test(part2.personal.nationalId), "part 2 masks the national id for a role that has no need of it")

  // ── the yearly retirement round: 09 → 10 → 11 → 12 → 13 · 14
  const rf = (await call("hr", "GET", "/profile/upkeep/form/retire")).json
  const now2 = (await call("hr", "GET", "/profile/people")).json
  const due = (be) => now2.filter((x) => x.status !== "ออกจากราชการ" && x.retireAt === `${be - 543}-09-30`)
  check(rf.fiscalYears.map((y) => y.be).join() === `${fiscal + 1},${fiscal + 2}` && rf.fiscalYears.every((y) => y.count === due(y.be).length && y.taken === null && y.sendBy === `${y.be - 544}-07-31`) && rf.fiscalYears[0].count > 0, `the round is offered for the next fiscal year (${fiscal + 1}: ${rf.fiscalYears[0].count} people), to be sent by the July before it begins`)
  check((await call("head", "POST", "/profile/upkeep", { kind: "retire", fields: { fiscalBe: String(fiscal + 1) } })).status === 403 && (await call("hr", "POST", "/profile/upkeep", { kind: "retire", fields: { fiscalBe: String(fiscal) } })).status === 422, "only the registrar opens a round, and only for a year that is offered")
  const rt = (await call("hr", "POST", "/profile/upkeep", { kind: "retire", fields: { fiscalBe: String(fiscal + 1) } })).json.no
  k = await item(rt)
  const names2 = due(fiscal + 1).map((x) => x.id).sort().join()
  check(rt === `RT${fiscal + 1}` && k.task.step === "10" && k.person === null && k.retire.rows.map((r) => r.id).sort().join() === names2 && k.retire.rows.every((r, i, all) => i === 0 || all[i - 1].bornAt <= r.bornAt) && k.retire.rows.every((r) => /^\d{13}$/.test(r.nationalId)), "the list holds exactly those who complete sixty in that fiscal year, eldest first, with their national ids for the registrar")
  check((await call("hr", "POST", "/profile/upkeep", { kind: "retire", fields: { fiscalBe: String(fiscal + 1) } })).status === 409 && (await call("hr", "GET", "/profile/upkeep/form/retire")).json.fiscalYears[0].taken === rt, "one round per fiscal year")
  const second = k.retire.rows[1] ?? k.retire.rows[0]
  check((await act("head", rt, "10")).status === 403 && (await act("hr", rt, "10", { [`note.${second.id}`]: "ให้รับราชการต่อไป 4 ปี" })).status === 204, "the registrar proposes the list, with a remark on one name")
  k = await item(rt, "head")
  check(k.task.step === "11" && k.task.lane === "head" && k.task.canAct && !!k.task.sign && k.retire.rows.find((r) => r.id === second.id).note === "ให้รับราชการต่อไป 4 ปี" && k.retire.rows.every((r) => /X{4}/.test(r.nationalId)) && k.retire.preparedBy !== null && k.retire.signedBy === null, "the list waits for the committee and the controller's signature; the controller sees the ids masked")
  check((await act("hr", rt, "11", { meeting: "5/2570", resolvedAt: day })).status === 403 && (await act("head", rt, "11", { meeting: "", resolvedAt: day })).status === 422 && (await act("head", rt, "11", { meeting: "5/2570", resolvedAt: "2099-01-01" })).status === 422, "the signature is the controller's, and needs the meeting and a day that has come")
  check((await act("head", rt, "11", { meeting: "5/2570", resolvedAt: day })).status === 204, "the controller records the resolution and signs")
  k = await item(rt)
  check(k.task.step === "12" && k.task.lane === "hr" && k.task.dueAt === `${fiscal + 1 - 544}-07-31` && k.retire.signedBy.name.length > 3 && k.retire.meeting === "5/2570", `the signed list is to be sent by the end of July (${k.task.dueAt})`)
  check((await act("hr", rt, "12", { sentNo: "กค 0201.3/1245", sentAt: back(1) })).status === 422 && (await act("hr", rt, "12", { sentNo: "กค 0201.3/1245", sentAt: day })).status === 204, "the list cannot be sent before it was agreed; then the registrar records that it went")
  k = await item(rt)
  check(k.status === "done" && steps(k) === "09,10,11,12,13,14" && k.retire.sentNo === "กค 0201.3/1245" && k.facts.some((f) => f.value.includes("5/2570")), "the round's history holds its six boxes")

  // every box of the drawing was passed by one route or another, and the list knows what is finished
  const all = (await call("hr", "GET", "/profile/upkeep")).json
  const seen = new Set()
  for (const x of all) for (const st of steps(await item(x.no)).split(",")) seen.add(st)
  check(all.length === 8 && all.every((x) => x.status === "done" && x.taskTitle === null) && m1b.steps.every((x) => seen.has(x.id)) && (await tasks("hr")).length === 0, `the eight items are finished, and between them every box of M1B was passed (${[...seen].sort().join(" ")})`)
})

await call("hr", "POST", "/demo/reset")

await scenario("12. ช่องทาง (ข) สอบแข่งขัน ตามกล่อง Flow เดิม: A25–A34 และ B38–B42 จนสั่งบรรจุ · ไม่มารายงานตัว (B41)", async () => {
  const legacy = flow.steps.filter((s) => s.legacy).map((s) => s.id)
  check(flow.steps.length === 76 && legacy.join() === "A25,A26,A27,A28,A29,A30,A31,A32,A33,A34" && ["B38", "B39", "B40", "B41", "B42"].every((b) => byId.has(b)) && links("A34").join() === "B38" && flow.steps.every((s) => !s.text.includes("<span")), "the flow file holds the fifteen boxes of the competitive exam; A34 says in its text that the flow goes on at B38")
  const no = await open("212")
  // the executive chooses (ข); the committee announces, people apply, parts ข and ค are marked
  const exam = await walk(no, { choose: once({ A06: 1 }), until: (d) => d.tokens.includes("A29") })
  let d = exam.detail
  check(boxes(exam).slice(-4).join() === "A06,A25,A27,A28" && d.channel === "exam" && d.stages.length === 6 && d.stages[2].name.includes("สอบแข่งขัน") && d.stages[2].state === "now", "(ข) at A06 leads to A25, A27, A28; the case is one of the competitive exam and its progress bar says so")
  check(d.candidates.length === 12 && d.candidates.every((c) => c.b <= 200 && c.c <= 100 && c.score === c.b + c.c && c.status === "สอบแล้ว" && c.rank === null), "twelve applicants each have a mark for part ข (of 200) and part ค (of 100)")
  const passers = d.candidates.filter((c) => c.b >= 120 && c.c >= 60)
  const a29 = d.active[0]
  check(a29.id === "A29" && a29.lane === "board" && a29.choices.length === 2 && a29.choices[0].blocked === null && a29.choices[1].blocked !== null && passers.length === 9, `box A29, 60% of both parts: ${passers.length} of 12 reach it, so "ไม่ผ่าน" cannot be taken`)
  check((await call("board", "POST", `/recruitment/cases/${no}/steps/A29/complete`, { choice: 1 })).status === 409, "the API refuses to end the case as failed while someone has passed")
  check(a29.task.title !== a29.text && a29.task.todo.length >= 2 && (await call("hr", "GET", "/recruitment/tasks")).json.some((t) => t.caseNo === no && t.step.id === "A29" && !t.mine) && (await call("board", "GET", "/recruitment/tasks")).json.some((t) => t.caseNo === no && t.mine), "the step is a task in the committee's work list, said in the system's words")
  // listed by the sum of the two parts, reported to the OCSC, and the first on the list is called
  const listed = await walk(no, { until: (d2) => d2.tokens.includes("B21") })
  d = listed.detail
  check(boxes(listed).join() === "A29,A30,A32,A33,B39,B40,B42", `the route to the appointment is A29, A30, A32, A33, B39, B40, B42 (got ${boxes(listed).join()})`)
  const all = logged(listed)
  check(all.indexOf("A32") < all.indexOf("A34") && all.indexOf("A34") < all.indexOf("B38") && all.indexOf("B38") < all.indexOf("B39") && !all.includes("A31") && !all.includes("B41") && !all.includes("A07"), "Phase A ends at A34 and Phase B begins at B38, both passed by themselves; no box of the list channel is touched")
  const ranked = d.candidates.filter((c) => c.rank !== null).sort((x, y) => x.rank - y.rank)
  check(ranked.length === 9 && ranked.every((c, i) => i === 0 || ranked[i - 1].score >= c.score) && ranked.every((c) => c.b >= 120 && c.c >= 60) && d.candidates.filter((c) => c.rank === null).every((c) => c.status === "ไม่ผ่านเกณฑ์"), "nine names are on the list in order of their marks; the three below 60% are not listed")
  const top = ranked[0]
  const b21 = d.active[0]
  check(d.currentRank === 1 && top.status === "รายงานตัวแล้ว" && b21.id === "B21" && b21.task.title.includes(top.name) && b21.task.docs[0].subject.includes("ผู้สอบแข่งขันได้") && b21.task.docs[0].body.join(" ").includes(top.name), "the first on the list reported, and the appointment order names them as one who passed the competitive exam")
  const rest = await walk(no)
  const post = await position("212")
  const p = await person(rest.detail.appointee.id)
  check(rest.detail.status === "closed" && post.occupant?.name === top.name && post.caseNo === null && p.viaCaseNo === no && p.ledger.some((e) => e.type === "บรรจุ"), `the case runs on through the three branches and closes: post 212 is held by ${top.name}`)
  const summary = (await call("hr", "GET", "/recruitment/cases")).json.find((c) => c.no === no)
  check(summary.channel === "exam" && (await call("hr", "GET", "/recruitment/cases")).json.filter((c) => c.no !== no).every((c) => c.channel === "list"), "the list of cases says which channel each one runs through")

  // the one called does not report: B40 ไม่มา → B41, where the drawing ends
  const no2 = await open("502")
  const lost = await walk(no2, { choose: once({ A06: 1, B40: 1 }) })
  const post2 = await position("502")
  check(lost.detail.status === "closed" && lost.detail.outcome?.box === "B41" && lost.detail.candidates.find((c) => c.rank === 1).status === "ไม่มารายงานตัว" && !lost.detail.appointee && !post2.occupant && post2.caseNo === null, "B40 ไม่มา → B41: the case ends there as drawn, nobody is appointed, and post 502 is free of the case")
})

await scenario("13. คำตอบของ 11 ธ.ค. 2569: คำขอถูกส่งกลับให้แก้ไข (M1B 05) · บัญชีเกษียณไม่ได้รับความเห็นชอบ (M1B 11) · ผู้กลับเข้ารับราชการใช้โปรไฟล์เดิม (M1A-PF P03, P05)", async () => {
  const now = new Date()
  const day = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
  const fiscal = Number(day.slice(0, 4)) + 543 + (Number(day.slice(5, 7)) >= 10 ? 1 : 0)
  const item = async (no, role = "hr") => (await call(role, "GET", `/profile/upkeep/${no}`)).json
  const steps = (k) => k.log.map((e) => e.step).reverse().join()
  const act = (role, no, step, fields = {}, choice = 0) => call(role, "POST", `/profile/upkeep/${no}/act`, { step, choice, fields })
  const people = (await call("hr", "GET", "/profile/people")).json
  const a = people.find((x) => !x.recordStep && x.bornAt && x.personalDone === 9)

  // ── box 05, the registrar's second way out: sent back to the owner, who sends it again through box 04
  const address = { item: "currentAddress", line: "77 ถนนพหลโยธิน", subdistrict: "สามเสนใน", district: "พญาไท", province: "กรุงเทพมหานคร", postcode: "10400", reason: "ย้ายที่อยู่", evidence: "สำเนาทะเบียนบ้าน.pdf" }
  const ed = (await call("cand", "POST", "/profile/upkeep", { kind: "edit", personId: a.id, fields: address })).json.no
  let k = await item(ed)
  check(k.task.step === "05" && k.task.choices.length === 2 && k.task.choices[1].label.includes("ส่งกลับ"), "box 05 offers the registrar two ways out: confirm, or send back")
  check((await act("hr", ed, "05", {}, 1)).status === 422 && (await act("cand", ed, "05", { note: "x" }, 1)).status === 403 && (await act("hr", ed, "05", { note: "x" }, 7)).status >= 400, "sending back needs a reason, is the registrar's alone, and there is no third way")
  const before = await person(a.id)
  check((await act("hr", ed, "05", { note: "เลขที่บ้านไม่ตรงกับสำเนาทะเบียนบ้านที่แนบ" }, 1)).status === 204, "the registrar sends the request back with a reason")
  k = await item(ed, "cand")
  check(k.status === "open" && k.task.step === "03" && k.task.lane === "cand" && k.task.canAct && k.returned === "เลขที่บ้านไม่ตรงกับสำเนาทะเบียนบ้านที่แนบ" && steps(k) === "03,04,05" && (await person(a.id)).personal.currentAddress.line === before.personal.currentAddress.line, "the request waits for its owner again (box 03) with the registrar's reason, and the record is untouched")
  check((await call("cand", "GET", "/profile/upkeep/tasks")).json.some((t) => t.caseNo === ed && t.mine && t.step.id === "M1B-03") && (await act("hr", ed, "03", address)).status === 403, "the owner finds it among their work; nobody else can send it again")
  const fixed = Object.fromEntries(k.task.fields.map((f) => [f.key, f.value]))
  check(k.task.fields.some((f) => f.key === "line" && f.value === "77 ถนนพหลโยธิน") && (await act("cand", ed, "03", { ...fixed, postcode: "1" })).status === 422, "the form holds what was asked the first time, and is checked again")
  check((await act("cand", ed, "03", { ...fixed, line: "77/2 ถนนพหลโยธิน" })).status === 204, "the owner corrects the request and sends it again")
  k = await item(ed)
  check(k.task.step === "05" && k.task.lane === "hr" && k.returned === null && steps(k) === "03,04,05,03,04" && k.change.after.includes("77/2"), "it passes box 04 again and is back with the registrar, holding the corrected value")
  check((await act("hr", ed, "05")).status === 204 && (await item(ed)).status === "done" && steps(await item(ed)) === "03,04,05,03,04,05,07,08" && (await person(a.id)).personal.currentAddress.line === "77/2 ถนนพหลโยธิน", "confirmed the second time: the record holds the corrected address, and the history keeps both rounds")

  // ── box 11, the controller's second way out: the list is not agreed to, and the round ends there
  const rt = (await call("hr", "POST", "/profile/upkeep", { kind: "retire", fields: { fiscalBe: String(fiscal + 1) } })).json.no
  check(rt === `RT${fiscal + 1}` && (await act("hr", rt, "10")).status === 204, "the registrar proposes the year's list")
  k = await item(rt, "head")
  check(k.task.step === "11" && k.task.choices.length === 2 && k.task.choices[1].label.includes("ไม่เห็นชอบ") && (await act("head", rt, "11", { meeting: "6/2570", resolvedAt: day }, 1)).status === 422 && (await act("hr", rt, "11", { meeting: "6/2570", resolvedAt: day, note: "x" }, 1)).status === 403, "box 11 offers the controller a second way out, which needs a reason and is theirs alone")
  check((await act("head", rt, "11", { meeting: "6/2570", resolvedAt: day, note: "รายชื่อไม่ครบ ขาดผู้ที่โอนมาในปีงบประมาณนี้" }, 1)).status === 204, "the controller records the meeting that did not agree to the list")
  k = await item(rt)
  check(k.status === "rejected" && k.task === null && steps(k) === "09,10,11" && k.retire.signedBy === null && k.retire.refused.startsWith("รายชื่อไม่ครบ") && k.retire.meeting === "6/2570" && (await call("hr", "GET", "/profile/upkeep/tasks")).json.every((t) => t.caseNo !== rt), "the round ends at box 11 without a signature, keeps the reason, and leaves no task")
  const again = (await call("hr", "GET", "/profile/upkeep/form/retire")).json.fiscalYears[0]
  const rt2 = await call("hr", "POST", "/profile/upkeep", { kind: "retire", fields: { fiscalBe: String(fiscal + 1) } })
  check(again.taken === null && rt2.status < 300 && rt2.json.no === `RT${fiscal + 1}-2` && (await item(rt2.json.no)).task.step === "10", `a list not agreed to does not use up its year: the registrar begins the round again (${rt2.json.no})`)

  // ── M1A-PF boxes P03 and P05: someone who left and returns keeps the profile they had
  // any post that is vacant and ready at this point of the run
  const no = await open((await call("hr", "GET", "/org/positions")).json.find((x) => x.vacancy === "ready").no)
  await walk(no, { until: (d) => d.appointee })
  const id = (await detail(no)).appointee.id
  const NID = "1101700203451"
  check((await call("hr", "POST", `/profile/records/${id}/act`, { step: "02", fields: { nationalId: NID, email: "returning@mof.example", phone: "", notify: "อีเมล" } })).status === 204, "the appointee's account is made with their national id")
  const fresh = { kind: "บรรจุกลับ", prefix: "นาย", firstName: "ทดสอบ", lastName: "กลับเข้ารับราชการ", startedAt: day, fields: { nationalId: NID, email: "returning@mof.example", phone: "", notify: "อีเมล" } }
  check((await call("hr", "POST", "/profile/records", fresh)).status === 409, "while that person is in service, their national id cannot begin a second record")
  // the qualification check fails (B25 ไม่ผ่าน → B26): the appointee is ordered out
  await walk(no, { choose: once({ B25: 1 }) })
  const gone = await person(id)
  check(gone.status === "ออกจากราชการ", "the appointee is out of service")
  const back = await call("hr", "POST", "/profile/records", fresh)
  const linked = await person(id)
  check(back.status < 300 && back.json.id === id && (await call("hr", "GET", "/profile/people")).json.filter((x) => x.id === id).length === 1, "the same national id now begins a record on the profile that person already had: no second person is made")
  check(linked.status === "รับราชการ" && linked.name === "นายทดสอบ กลับเข้ารับราชการ" && linked.ledger.length === gone.ledger.length + 1 && gone.ledger.every((e) => linked.ledger.some((x) => x.text === e.text)) && linked.ledger.some((e) => e.text.includes("โปรไฟล์เดิม")), "the person is in service again under the name on the new order, and the history they had is all still there")
  const r = (await call("hr", "GET", `/profile/records/${id}`)).json
  check(r.task.step === "03" && r.account.status === "invited", "the new record waits for its owner at box 03, with the account they had, invited again")
})

await call("hr", "POST", "/demo/reset")

await scenario("14. กำหนดเวลาของขั้นตอน (M3B กล่อง B34: ≥5 วัน · ≥3 วันทำการ · ≤5 วันทำการ · ≥5 วัน) · สอบแข่งขันที่ไม่มีผู้ผ่านเกณฑ์ (A29 ไม่ผ่าน → A31)", async () => {
  const now = new Date()
  const day = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
  const plus = (from, n) => new Date(new Date(`${from}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10)
  const addWork = (from, n) => {
    let d = from
    for (let left = n; left > 0; ) {
      d = plus(d, 1)
      const wd = new Date(`${d}T00:00:00Z`).getUTCDay()
      if (wd !== 0 && wd !== 6) left -= 1
    }
    return d
  }
  const step = (role, no, box, fields, choice = null) => call(role, "POST", `/recruitment/cases/${no}/steps/${box}/complete`, { choice, fields })
  const ready = async () => (await call("hr", "GET", "/org/positions")).json.find((p) => p.vacancy === "ready").no
  const tasksOf = async (role) => (await call(role, "GET", "/recruitment/tasks")).json

  // ── what the box asks for, as the SA wrote it
  const b34 = byId.get("B34")
  check(b34.lk === "sys" && b34.text.includes("แจ้งเตือนกำหนดเวลา (≥5 วัน · ≥3 วันทำการ · ≤5 วันทำการ · ≥5 วัน)") && byId.get("B02").text.includes("ไม่น้อยกว่า 5 วัน") && byId.get("B03").text.includes("≥ 3 วันทำการ") && byId.get("B07").text.includes("ภายใน 5 วันทำการ") && byId.get("B12").text.includes("ไม่น้อยกว่า 5 วัน"), "box B34 asks the system to remind of four time limits, and boxes B02, B03, B07 and B12 state them")

  // ── the demo opens with one step past its limit: the first case announced its list and has not sent it on (B07)
  const seeded = await detail("R001")
  const late = seeded.active[0]
  check(seeded.tokens.join() === "B07" && late.due?.kind === "due" && late.due.state === "late" && late.due.left <= -1 && late.due.left >= -4 && late.due.date < day && late.due.text.startsWith("เกินกำหนด") && late.due.basis.includes("ภายใน 5 วันทำการนับแต่วันประกาศขึ้นบัญชี"), `the seeded case R001 waits at B07 past its five working days (${late.due?.text})`)
  const hrTasks = await tasksOf("hr")
  const lateTask = hrTasks.find((t) => t.caseNo === "R001")
  check(lateTask?.mine && lateTask.due?.state === "late" && lateTask.due.text === late.due.text && hrTasks.filter((t) => t.due?.state === "late").length === 1 && hrTasks.some((t) => t.due === null), "the task list of สบค. carries that limit, says it is late, and says nothing of a step that has no limit")
  check((await tasksOf("owner")).find((t) => t.caseNo === "R001")?.due?.state === "late" && !(await tasksOf("owner")).find((t) => t.caseNo === "R001").mine, "another role sees the same late step among the work it waits on")

  // ── B02 (≥5 วัน) and B03 (≥3 วันทำการ): the dates of the notice
  const no = await open(await ready())
  let d = (await walk(no, { until: (x) => x.tokens.includes("B02") })).detail
  const b02 = d.active[0]
  check(b02.id === "B02" && b02.due === null && b02.task.fields.map((f) => f.key).join() === "sentAt,applyFrom,applyTo", "box B02 asks for the day the notice went out and the period of applications; it has no limit of its own to wait for")
  const soon = await step("hr", no, "B02", { sentAt: day, applyFrom: plus(day, 4), applyTo: plus(day, 11) })
  check(soon.status === 422 && soon.json.code === "date_rule" && soon.json.title.includes("อย่างน้อย 5 วัน"), `applications that open 4 days after the notice are refused (${soon.json.title})`)
  // from a Friday to the next Monday there are two working days
  const fri = [5, 6, 7, 8, 9, 10, 11].map((n) => plus(day, n)).find((x) => new Date(`${x}T00:00:00Z`).getUTCDay() === 5)
  const short = await step("hr", no, "B02", { sentAt: day, applyFrom: fri, applyTo: plus(fri, 3) })
  check(short.status === 422 && short.json.title.includes("ไม่น้อยกว่า 3 วันทำการ") && (await detail(no)).tokens.join() === "B02", `a period of two working days is refused, and the case has not moved (${short.json.title})`)
  check((await step("hr", no, "B02", { sentAt: day, applyFrom: plus(day, 7), applyTo: plus(day, 11) })).status === 204, "the dates the form opens with are accepted")
  d = await detail(no)
  const b03 = d.active[0]
  check(b03.id === "B03" && b03.due?.kind === "due" && b03.due.date === plus(day, 11) && b03.due.state === "ok" && b03.due.left === 11 && (await tasksOf("cand")).find((t) => t.caseNo === no)?.due?.date === plus(day, 11), "box B03: the applicant's task carries the last day of applications the notice gave")
  check(d.log.find((e) => e.box === "B02").data.some((x) => x.label === "วันสุดท้ายของการรับสมัคร"), "the period is kept in the history of the case")

  // ── B07 (≤5 วันทำการ): due five working days after the list is announced
  d = (await walk(no, { until: (x) => x.tokens.includes("B07") })).detail
  const b07 = d.active[0]
  check(b07.id === "B07" && b07.due?.date === addWork(day, 5) && b07.due.state === "ok" && b07.due.left === 5 && b07.due.text.includes("เหลือ 5 วันทำการ"), `box B07 is due on ${addWork(day, 5)}, five working days after the list was announced today (${b07.due?.text})`)

  // ── B12 (≥5 วัน): the call letter, and the day to report that B13 and B14 then look to
  d = (await walk(no, { until: (x) => x.tokens.includes("B12") })).detail
  const early = await step("hr", no, "B12", { sentAt: day, reportAt: plus(day, 3) })
  check(early.status === 422 && early.json.code === "date_rule" && early.json.title.includes("วันรายงานตัว") && early.json.title.includes("อย่างน้อย 5 วัน"), `a day to report 3 days after the call letter is refused (${early.json.title})`)
  check((await step("hr", no, "B12", { sentAt: day, reportAt: plus(day, 7) })).status === 204, "seven days ahead is accepted")
  d = await detail(no)
  check(d.active[0].id === "B13" && d.active[0].due?.kind === "event" && d.active[0].due.date === plus(day, 7) && d.active[0].due.text.includes("อีก 7 วัน"), "box B13 shows the day to report the letter set")
  check((await step("hr", no, "B13", undefined, 0)).status === 204 && (await detail(no)).active[0].due?.date === plus(day, 7), "and so does box B14, done on that day")

  // ── the competitive exam: the limits its boxes state, then the route on which nobody passes
  const ex = await open(await ready())
  d = (await walk(ex, { choose: once({ A06: 1 }), until: (x) => x.tokens.includes("A25") })).detail
  const a25 = await step("board", ex, "A25", { orderNo: "สป.กค. ที่ 1/2569", announceAt: day, applyFrom: plus(day, 2), applyTo: plus(day, 30) })
  check(a25.status === 422 && a25.json.title.includes("อย่างน้อย 5 วันทำการ"), `box A25: applications that open 2 days after the announcement are refused (${a25.json.title})`)
  const a25b = await step("board", ex, "A25", { announceAt: day, applyFrom: plus(day, 8), applyTo: plus(day, 14) })
  check(a25b.status === 422 && a25b.json.title.includes("ไม่น้อยกว่า 15 วันทำการ"), `and a period of a week is refused (${a25b.json.title})`)
  check((await step("board", ex, "A25", { announceAt: day, applyFrom: plus(day, 8), applyTo: plus(day, 30) })).status === 204 && (await detail(ex)).active[0].due?.date === plus(day, 30), "accepted with the form's own dates; the applicants' step A27 then carries the last day of applications")
  d = (await walk(ex, { until: (x) => x.tokens.includes("A28") })).detail
  const a28 = d.active[0]
  const sets = a28.task.fields.find((f) => f.key === "marks")
  check(a28.id === "A28" && sets?.kind === "select" && sets.options.length === 2 && !/จำลอง|ต้นแบบ/.test(sets.label + sets.hint) && sets.sample === sets.options[0], "box A28: the board picks which set of marks is recorded, and the field speaks of the marks, not of the prototype")
  check((await step("board", ex, "A28", { marks: sets.options[1] })).status === 204, "the board records the set in which nobody passes")
  d = await detail(ex)
  const a29 = d.active[0]
  check(d.candidates.length === 12 && d.candidates.every((c) => c.score === c.b + c.c && !(c.b >= 120 && c.c >= 60)) && d.candidates.some((c) => c.b >= 120) && d.candidates.some((c) => c.c >= 60), "twelve applicants have marks, some reach the mark of one part, nobody that of both")
  check(a29.id === "A29" && a29.choices[0].blocked === "ไม่มีผู้ผ่านเกณฑ์" && a29.choices[1].blocked === null && a29.task.todo.some((t) => t.includes(" 0 คน")), "box A29 now allows only ไม่ผ่าน, and its task says nobody reached the mark")
  check((await step("board", ex, "A29", undefined, 0)).status === 409, "the API refuses to pass a case in which nobody passed")
  const exPost = d.position.no
  check((await step("hr", ex, "A29", undefined, 1)).status === 403 && (await step("board", ex, "A29", undefined, 1)).status === 204, "only the committee ends it")
  d = await detail(ex)
  const expected = expectedAfter("A29", 1, ["A29"])
  check(d.status === "closed" && d.tokens.length === 0 && sameSet(d.tokens, expected) && d.outcome?.box === "A31" && d.outcome.text === byId.get("A31").text && d.outcome.note.includes("พร้อมสรรหา"), "A29 ไม่ผ่าน → A31: the case ends there as drawn, and says in plain words what that means")
  check(d.stages[2].state === "done" && d.stages.slice(3).every((x) => x.state === "todo"), "the progress bar stops at the exam: the stage of the list was never reached")
  const passedBoxes = d.log.map((e) => e.box)
  check(d.candidates.every((c) => c.status === "ไม่ผ่านเกณฑ์" && c.rank === null) && !d.appointee && ["A30", "A32", "A33", "A34", "B38", "B39"].every((b) => !passedBoxes.includes(b)), "nobody is listed or called, and no box after the pass mark was reached")
  const freed = await position(exPost)
  check(freed.vacancy === "ready" && freed.caseNo === null && !freed.occupant && (await tasksOf("hr")).every((t) => t.caseNo !== ex), `post ${exPost} is ready to be recruited for again, and the case leaves no task behind`)

  // ── an exam that people pass: the report to the OCSC is due in five working days, and registered post needs ten days
  const ok = await open(await ready())
  d = (await walk(ok, { choose: once({ A06: 1 }), until: (x) => x.tokens.includes("A30") })).detail
  check((await step("hr", ok, "A30", { listedAt: day, expiresAt: plus(day, 730) })).status === 204, "the list is announced today")
  d = await detail(ok)
  const a32 = d.active.find((x) => x.id === "A32")
  check(a32?.due?.kind === "due" && a32.due.date === addWork(day, 5) && a32.due.basis.includes("ภายใน 5 วันทำการนับแต่วันประกาศขึ้นบัญชี"), `box A32 is due on ${addWork(day, 5)}`)
  d = (await walk(ok, { until: (x) => x.tokens.includes("B39") && !x.tokens.includes("A32") })).detail
  const reg = await step("hr", ok, "B39", { by: "ไปรษณีย์ลงทะเบียน", sentAt: day, reportAt: plus(day, 7) })
  check(reg.status === 422 && reg.json.title.includes("อย่างน้อย 10 วัน"), `box B39: by registered post the day to report must be 10 days off (${reg.json.title})`)
  check((await step("hr", ok, "B39", { by: "EMS", sentAt: day, reportAt: plus(day, 7) })).status === 204 && (await detail(ok)).active.find((x) => x.id === "B40")?.due?.date === plus(day, 7), "by EMS seven days is accepted, and box B40 shows the day to report")
})

// Every kind of work of each system: someone may start it and another may not, it walks to its end by the roles that own
// its steps (each refusing a role once), leaves no task behind, and no screen names the SA. Scenarios 15 and 17.
const ALL_ROLES = [...ROLES, "emp"]
/** A day `n` days from today, by the clock in Bangkok, as the API counts it. */
const fromToday = (n) => new Date(Date.now() + 7 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10)
/** The days a rule reads: when a resignation is to take effect (30 days off or more), and until when it is held back (90 days past that at the most). */
const DAYS = { วันขอลาออก: 45, ยับยั้งถึงวันที่: 60 }
/** What the walk answers a field with: something its kind takes. */
const answerTo = (f) => (f.key in DAYS ? fromToday(DAYS[f.key]) : f.kind === "date" ? "2026-12-21" : f.kind === "period" ? "2026-12-21/2026-12-22" : f.kind === "number" ? "1" : f.kind === "select" ? f.value || f.options[0] : "ทดสอบ")
const leaksOf = (x) => JSON.stringify({ ...x, source: undefined }).match(/SANHA|\[เสนอ\]|\bSA\b/g) ?? []
async function walkEvery(SYSTEMS) {
  const ALL = ALL_ROLES
  const leaks = leaksOf
  for (const sys of SYSTEMS) {
    const views = Object.fromEntries(await Promise.all(ALL.map(async (r) => [r, (await call(r, "GET", `/work/${sys}`)).json])))
    check(views.hr.items.length > 0 && views.hr.kinds.length > 0 && leaks(views.hr).length === 0, `${sys}: the page lists its demo work and kinds, in this system's words`)
    for (const kind of views.hr.kinds) {
      const starter = ALL.find((r) => views[r].kinds.find((k) => k.key === kind.key)?.canStart)
      const outsider = ALL.find((r) => !views[r].kinds.find((k) => k.key === kind.key)?.canStart)
      check(!!starter, `${sys}/${kind.key}: some role may start it`)
      if (!starter) continue
      const form = (await call(starter, "GET", `/work/${sys}/form/${kind.key}`)).json
      const personId = kind.subject === "person" ? form.people[0]?.id : undefined
      if (starter === "emp") check(form.people.length === 1, `${sys}/${kind.key}: a civil servant starts work about themself only`)
      check((await call(outsider, "POST", `/work/${sys}`, { kind: kind.key, personId })).status === 403, `${sys}/${kind.key}: ${outsider} may not start it`)
      const values = Object.fromEntries([...(form.about ? [form.about] : []), ...(form.first?.fields ?? [])].map((f) => [f.key, answerTo(f)]))
      const made = await call(starter, "POST", `/work/${sys}`, { kind: kind.key, personId, values, choice: form.first?.choices[0] })
      check(made.status === 201 && /^[A-Z]{2}\d{3}$/.test(made.json?.no ?? ""), `${sys}/${kind.key}: started by ${starter} (${made.status})`)
      if (made.status !== 201) continue
      const no = made.json.no
      const visits = {}
      let d = (await call("hr", "GET", `/work/${sys}/${no}`)).json
      let acts = 0
      let refusedOnce = false
      for (; d.status === "open" && acts < 300; acts += 1) {
        const t = d.tasks[0]
        check(ALL.includes(t.lane), `${sys}/${no} ${t.box}: waits for a role (${t.lane})`)
        if (!refusedOnce) {
          const other = ALL.find((r) => r !== t.lane)
          check((await call(other, "POST", `/work/${sys}/${no}/act`, { box: t.box, choice: t.choices[0] })).status === 403, `${sys}/${no} ${t.box}: ${other} may not do ${t.lane}'s step`)
          refusedOnce = true
        }
        visits[t.box] = (visits[t.box] ?? 0) + 1
        // a choice changes on each visit, so a loop back (ส่งกลับแก้ไข) is walked once and then left
        const choice = t.choices.length ? t.choices[(visits[t.box] - 1) % t.choices.length] : undefined
        const vals = Object.fromEntries(t.fields.map((f) => [f.key, answerTo(f)]))
        const r = await call(t.lane, "POST", `/work/${sys}/${no}/act`, { box: t.box, choice, values: vals })
        if (r.status !== 204) {
          check(false, `${sys}/${no} ${t.box}: ${t.lane} acts (${r.status} ${r.json?.title ?? ""})`)
          break
        }
        d = (await call("hr", "GET", `/work/${sys}/${no}`)).json
      }
      check(d.status === "done" && d.tasks.length === 0 && d.ended && leaks(d).length === 0, `${sys}/${kind.key} ${no}: walked to its end in ${acts} steps (${d.ended ?? d.waiting.map((w) => w.box).join(",")})`)
      check((await call("hr", "POST", `/work/${sys}/${no}/act`, { box: d.log.at(-1)?.box ?? "x" })).status === 422, `${sys}/${no}: a finished piece of work takes no more steps`)
      const feed = (await call("hr", "GET", "/work/tasks")).json
      check(feed.every((x) => x.caseNo !== no), `${sys}/${no}: leaves no task behind`)
    }
  }
}

/**
 * One piece of work walked to its end, or until `stop` waits: each step by the role whose page says it is theirs, its
 * fields as the form opens unless `over` says otherwise, its way out by `choose` or the first that goes on.
 */
async function finish(sys, no, { choose = {}, over = {}, stop } = {}) {
  let d
  for (let i = 0; i < 60; i += 1) {
    let acted = false
    for (const role of ALL_ROLES) {
      d = (await call(role, "GET", `/work/${sys}/${no}`)).json
      if (!d || d.status === "done") return d
      const t = d.tasks.find((x) => x.mine)
      if (stop && d.waiting.some((w) => w.box === stop)) return d
      if (!t) continue
      const choice = t.choices.length ? (choose[t.box] ?? t.choices.find((c) => !/^ไม่|ส่งกลับ|ปรับลด|แก้ไข/.test(c)) ?? t.choices[0]) : undefined
      const values = Object.fromEntries(t.fields.filter((f) => f.kind !== "auto").map((f) => [f.key, over[f.key] ?? (f.value || answerTo(f))]))
      const r = await call(role, "POST", `/work/${sys}/${no}/act`, { box: t.box, choice, values })
      check(r.status === 204, `${sys}/${no} ${t.box}: ${role} acts (${r.status} ${r.json?.title ?? ""})`)
      if (r.status !== 204) return d
      acted = true
      break
    }
    if (!acted) {
      check(false, `${sys}/${no}: nobody can take ${d?.waiting.map((w) => w.box)}`)
      return d
    }
  }
  return d
}

await scenario("15. เจ็ดระบบใหม่ (21 ธ.ค. 2569): พัฒนาบุคลากร · ทดลองปฏิบัติหน้าที่ราชการ · HiPPS · บริหารวงเงินฯ · วินัย · ร้องทุกข์ · อุทธรณ์ เดินทุกประเภทงานจนจบ", async () => {
  // ประเมินการปฏิบัติราชการ has its own pages since 21 Dec 2026 (scenario 16); its probation stays in this engine
  const SYSTEMS = ["develop", "probation", "hipps", "pay", "discipline", "grievance", "appeal"]
  // the screens never name the SA's own systems or the SA (poc/CLAUDE.md rule 5); file names in `source` are not shown
  const leaks = leaksOf
  await walkEvery(SYSTEMS)
  const feed = (await call("emp", "GET", "/work/tasks")).json
  check(feed.some((t) => t.mine) && feed.every((t) => t.href.startsWith("/work/") && leaks(t).length === 0), "the civil servant has steps waiting in the feed, each opening its work page")
  check((await call("hr", "GET", "/work/nothing")).status === 404 && (await call("hr", "GET", "/work/pay/XX999")).status === 404, "an unknown system or piece of work is a 404")
  // the side menu's third level (the SA's sheet "Side Bar", 21 Dec 2026): a system's parts narrow its list
  for (const sys of ["develop", "pay", "discipline"]) {
    const all = (await call("hr", "GET", `/work/${sys}`)).json
    for (const part of all.parts) {
      const one = (await call("hr", "GET", `/work/${sys}?part=${part.key}`)).json
      check(one.part?.key === part.key && one.items.length === part.count && one.items.length > 0 && one.items.every((i) => all.items.some((x) => x.no === i.no)), `${sys} › ${part.name}: lists ${part.count} of its work, and the demo has some`)
    }
  }
  check((await call("hr", "GET", "/work/pay?part=nothing")).status === 404, "an unknown part is a 404")
  const own = (await call("emp", "GET", "/work/tasks")).json.filter((t) => t.mine)
  const about = await Promise.all(own.map(async (t) => (await call("emp", "GET", t.href.replace(/^\/work/, "/work"))).json.person))
  check(own.length > 0 && about.every((p) => p === null || p.id === "p05"), "the civil servant's own steps are about their own person, or about no one in particular [mock]")
})

await scenario("16. ประเมินการปฏิบัติราชการ (21 ธ.ค. 2569): ตั้งรอบ → ตั้งตัวชี้วัด → ตั้งสมรรถนะ → สร้างใบประเมิน → ใบของหนึ่งคนจนจบ แล้วขั้นของรอบ KPI-17…20", async () => {
  await call("hr", "POST", "/demo/reset")
  const leaks = (x) => JSON.stringify(x).match(/SANHA|\bSA\b/g) ?? []
  const list = (await call("hr", "GET", "/perf")).json
  check(list.canCreate && list.rounds.some((x) => x.no === "PR2569-2") && list.rounds.some((x) => x.no === "PR2570-1"), "the demo has round 2/2569 and round 1/2570, and สบค. may set up a new one")
  const base = (await call("hr", "GET", "/perf/PR2570-1")).json
  check(base.board.units.length === 8 && base.board.kpis.length === 5 && base.board.columns.length === 4 && leaks(base).length === 0, `the board of 1/2570 shows 8 units, 5 indicators and 4 columns of forms (${base.board.units.length}, ${base.board.kpis.length}, ${base.board.columns.length})`)
  // KPI-01, with KPI R2 and R4
  const round = { fiscalYear: 2570, round: 2, kpiShare: 70, mins: [90, 80, 70, 60] }
  check((await call("board", "POST", "/perf", round)).status === 403, "only สบค. sets up a round")
  check((await call("hr", "POST", "/perf", { ...round, kpiShare: 60 })).json?.code === "share_rule", "R2: the result of work weighs 70 or more")
  check((await call("hr", "POST", "/perf", { ...round, mins: [90, 80, 70, 55] })).json?.code === "levels_rule", "R4: พอใช้ starts at 60 or higher")
  const made = await call("hr", "POST", "/perf", round)
  check(made.json?.no === "PR2570-2", `สบค. sets up round 2/2570 (${made.status} ${made.json?.no})`)
  const no = made.json.no
  let r = (await call("hr", "GET", `/perf/${no}`)).json
  check(r.kpis.length === 5 && r.kpis.every((k) => k.from >= "2027-04-01" && k.to <= "2027-09-30"), "the new round carries the indicators of the last one, each inside its own dates")
  // KPI-02
  const units = base.units.filter((u) => u.inRound).map((u) => u.id)
  const kpis = r.kpis.map(({ group, name, target, criteria, weight, unit, from, to }) => ({ group, name, target, criteria, weight, unit, from, to }))
  check((await call("hr", "POST", `/perf/${no}/kpis`, { units, kpis: [{ ...kpis[0], from: "2027-09-01", to: "2027-05-01" }, ...kpis.slice(1)] })).json?.code === "kpi_period", "an indicator cannot end before it starts")
  // KPI and CMP are two flows with no order between them: the competencies first, and the forms only once both are set
  const comps = r.competencies.map(({ kind, name, behavior }) => ({ kind, name, behavior }))
  check((await call("hr", "POST", `/perf/${no}/competencies`, { scale: r.scale, competencies: comps, expected: r.expected })).status === 204, "สบค. may set the competencies before the indicators")
  check((await call("hr", "POST", `/perf/${no}/forms`)).json?.code === "setup_first", "no form is made while the indicators are still to be set")
  check((await call("div", "POST", `/perf/${no}/kpis`, { units, kpis })).status === 403, "a division cannot set the indicators")
  check((await call("hr", "POST", `/perf/${no}/kpis`, { units, kpis })).status === 204, `สบค. saves 5 indicators passed down to ${units.length} units`)
  // CMP-01 and CMP-02, with CMP R2
  check((await call("hr", "POST", `/perf/${no}/competencies`, { scale: r.scale, competencies: comps.filter((c) => c.kind !== r.competencies[0].kind), expected: r.expected })).json?.code === "core_required", "CMP R2: no round without a core competency")
  check((await call("hr", "POST", `/perf/${no}/competencies`, { scale: r.scale, competencies: comps, expected: r.expected })).status === 204, "สบค. saves the competencies and the levels expected")
  // OM01, KPI-03, CMP-03
  const preview = (await call("hr", "GET", `/perf/${no}/import`)).json
  const forms = (await call("hr", "POST", `/perf/${no}/forms`)).json
  check(forms?.forms > 0 && forms.forms === preview.people?.length, `the import lists the people and a form is made for each (${forms?.forms} of ${preview.people?.length})`)
  r = (await call("hr", "GET", `/perf/${no}`)).json
  check(Object.values(r.setup).every(Boolean) && r.board.columns[0].cards.length > 0, "every set-up step is done and the forms wait for their agreement")
  // one person's form, KPI-04 to KPI-16
  const fno = `${no}-p05`
  const form = async () => (await call("emp", "GET", `/perf/forms/${fno}`)).json
  const act = (role, body) => call(role, "POST", `/perf/forms/${fno}/act`, body)
  let f = await form()
  check(f.waiting.map((w) => w.boxes[0]).join() === "KPI-04", `p05's form waits for the evaluator to assign work (${f.waiting.map((w) => w.boxes[0])})`)
  check((await act("emp", { step: "assign", kpiIds: [f.choices[0].id] })).status === 403, "the person cannot assign their own work")
  check((await act("div", { step: "assign", kpiIds: f.choices.slice(0, 3).map((k) => k.id), note: "งานของฝ่าย" })).status === 204, "the evaluator assigns three indicators")
  f = await form()
  const rows = (ws) => f.rows.map((x, i) => ({ name: x.name, target: x.target, weight: ws[i] }))
  check((await act("emp", { step: "agree", rows: rows([30, 30, 30]), choice: "ถูกต้อง" })).json?.code === "weight_rule", "R3: weights that add up to 90 are refused")
  check((await act("emp", { step: "agree", rows: rows([40, 30, 30]), choice: "ถูกต้อง" })).status === 204, "the person sends an agreement weighing 100")
  check((await act("div", { step: "approve", choice: "ไม่เห็นชอบ" })).json?.code === "reason_required", "sending an agreement back needs a reason")
  check((await act("div", { step: "approve", choice: "ไม่เห็นชอบ", note: "เป้าหมายต่ำไป" })).status === 204 && (await form()).returned?.reason === "เป้าหมายต่ำไป", "the evaluator sends it back with a reason the person sees")
  f = await form()
  check((await act("emp", { step: "agree", rows: rows([50, 25, 25]) })).status === 204 && (await act("div", { step: "approve", choice: "เห็นชอบ" })).status === 204, "the person corrects it and the evaluator agrees")
  f = await form()
  check(f.waiting.map((w) => w.boxes[0]).join() === "KPI-07", "agreed, the form waits for a progress report")
  check((await act("emp", { step: "progress", rows: f.rows.map(() => ({ progress: "ครึ่งทาง", pct: 50 })) })).status === 204 && (await act("div", { step: "follow", choice: "ไม่เปลี่ยน" })).status === 204, "the person reports 50 percent and the evaluator follows it up")
  f = await form()
  check(f.waitEnd && f.waiting.length === 0, "the form waits for the end of the round")
  const k = f.rows[0].kpiId
  const detail = (await call("div", "GET", `/perf/${no}/kpi/${k}`)).json
  check(detail.people.some((x) => x.personId === "p05" && x.pct === 50) && detail.units.length > 0, "the indicator's page lists p05 at 50 percent")
  check((await call("div", "POST", `/perf/${no}/act`, { step: "close" })).status === 403, "only สบค. opens the end-of-round forms early [mock]")
  check((await call("hr", "POST", `/perf/${no}/act`, { step: "close" })).status === 204, "KPI-09 opens the end-of-round forms")
  check((await call("hr", "POST", `/perf/${no}/act`, { step: "close" })).status === 422, "they open once")
  f = await form()
  check(f.waiting.flatMap((w) => w.boxes).sort().join() === "CMP-06,KPI-10", `the person reports and rates themself, on one card (${f.waiting.flatMap((w) => w.boxes)})`)
  check((await act("emp", { step: "report", rows: f.rows.map(() => ({ result: "ได้ตามเป้า", pct: 100 })), comps: f.comps.map(() => ({ self: 3 })) })).status === 204, "the person reports the results")
  f = await form()
  const evaluate = { step: "evaluate", rows: f.rows.map(() => ({ score: 4 })), comps: f.comps.map((c) => ({ level: c.expected })), idp: "อบรมการวิเคราะห์ข้อมูล" }
  check((await act("div", { ...evaluate, idp: "" })).json?.code === "idp_required", "no evaluation without a development plan")
  check((await act("div", evaluate)).status === 204, "the evaluator scores the work and the competencies")
  f = await form()
  check(f.total === 86 && f.level === "ดีมาก", `KPI-12: 80 × 0.7 + 100 × 0.3 = 86, ดีมาก (${f.total} ${f.level})`)
  check((await act("div", { step: "notify" })).status === 204 && (await act("emp", { step: "ack", choice: "ไม่ลงชื่อ", review: "ขอทบทวนคะแนนตัวชี้วัดแรก" })).status === 204, "the result is told and the person does not sign")
  check((await act("div", { step: "witness" })).json?.code === "witness_required", "R5: an unsigned result needs a witness")
  check((await act("div", { step: "witness", witness: "นางสาวพยาน ทดสอบ" })).status === 204, "a witness signs")
  check((await act("head", { step: "confirm" })).json?.code === "reason_required", "a review asked for is answered before agreeing")
  check((await act("head", { step: "confirm", note: "คงผลเดิม" })).status === 204 && (await form()).status === "done", "the head agrees and the form is through")
  check((await call("board", "POST", `/perf/${no}/act`, { step: "screen" })).status === 422, "the committee waits until every form is through")
  const tasks = (await call("emp", "GET", "/perf/tasks")).json
  check(tasks.every((t) => t.href.startsWith("/perf/") && leaks(t).length === 0), "the evaluation's steps in the feed open its own pages")
  // KPI-17 to KPI-20 on round 2/2569, whose forms are all through
  const old = "PR2569-2"
  check((await call("head", "POST", `/perf/${old}/act`, { step: "approve" })).json?.code === "screen_first", "R6: the Permanent Secretary sees the results only after the committee")
  check((await call("div", "POST", `/perf/${old}/act`, { step: "screen" })).status === 403, "only the committee screens")
  for (const [role, step] of [["board", "screen"], ["head", "approve"], ["hr", "file"], ["div", "announce"]]) check((await call(role, "POST", `/perf/${old}/act`, { step, note: "" })).status === 204, `${old}: ${role} does ${step}`)
  const done = (await call("hr", "GET", `/perf/${old}`)).json
  check(done.stage === "done" && done.results?.best.length > 0 && done.board.columns[3].cards.length === 8, `round 2/2569 is through, with ${done.results?.best.length} names announced`)
})

await scenario("17. หกระบบจาก flow ของ 21 ธ.ค. 2569: ระบบบันทึกเวลา · การลา · เส้นทางความก้าวหน้าทางอาชีพ · รับรองคุณวุฒิ · เครื่องราชอิสริยาภรณ์ · การออกจากราชการ เดินทุกประเภทงานจนจบ และภาพรวมของแต่ละระบบ", async () => {
  await call("hr", "POST", "/demo/reset")
  const SYSTEMS = ["time", "leave", "career", "qual", "decor", "exit"]
  for (const sys of SYSTEMS) {
    const seeded = (await call("hr", "GET", `/work/${sys}`)).json
    check(seeded.items.length > 0, `${sys}: the reset seeds its demo work`)
    // the overview above the list: every role sees one, in this system's words, and its figures are numbers
    for (const role of ALL_ROLES) {
      const r = await call(role, "GET", `/boards/${sys}`)
      const text = JSON.stringify(r.json ?? {})
      check(r.status === 200 && r.json.blocks.length >= 2 && !/undefined|NaN|SANHA|\bSA\b/.test(text), `${sys}: ${role} sees an overview of ${r.json?.blocks?.length ?? 0} blocks`)
    }
  }
  check((await call("hr", "GET", "/boards/nothing")).status === 404, "an unknown system has no overview")
  // one person's month beside the time and leave pages (the lead's reference of 22 Dec 2026): สบค.'s roster lists
  // everyone and each row opens the person; the panel's figures add up to its days; the civil servant opens only
  // their own month, a director only their division's people
  const roster = (await call("hr", "GET", "/boards/time")).json.blocks.map((b) => b.block).find((b) => b.kind === "roster")
  const staffCount = (await call("hr", "GET", "/profile/people")).json?.filter?.((p) => p.status !== "left")?.length
  check(roster && roster.rows.length > 200 && roster.rows.every((r) => r.href === `/work/time?person=${r.person.id}`), `time: สบค.'s roster lists everyone, each opening the person (${roster?.rows.length} rows${staffCount ? ` of ${staffCount} people` : ""})`)
  const month = await call("hr", "GET", "/boards/time/person/p05")
  const m = month.json
  const workdays = m?.days?.filter((d) => d.code !== "HD") ?? []
  check(month.status === 200 && m.figures.length === 6 && m.days[0].date > m.days.at(-1).date, "time: a person's month has six figures and its days newest first")
  check(Number(m?.figures?.[1]?.value) === workdays.filter((d) => d.code === "PL").length && m.figures.slice(0, 5).every((f) => /จากเดือนก่อน|เท่ากับเดือนก่อน/.test(f.delta?.text ?? "")), "time: the month's late days are counted from its days, each figure against the month before")
  check(m?.at?.total === roster?.rows.length && roster.rows[m.at.index - 1]?.person.id === "p05" && (m.at.next === null || roster.rows[m.at.index].person.id === m.at.next), `time: the panel's arrows step through the roster's order (${m?.at?.index} of ${m?.at?.total})`)
  check(m?.fixes?.some((f) => f.no === "TM001") && m.start?.href === "/work/time/new/proxy?person=p05", "time: the panel names the open request to correct the time and offers สบค. to file one on the person's behalf")
  const prev = (await call("hr", "GET", `/boards/time/person/p05?month=${m.month.prev}`)).json
  check(prev?.month?.key === m.month.prev && prev.month.next === m.month.key && prev.now === undefined, `time: the month before (${prev?.month?.label}) opens whole`)
  // the month view: every day of the month, the days ahead unstamped, holidays by name, the work about a day on it
  const monthLength = new Date(Date.UTC(Number(m.month.key.slice(0, 4)), Number(m.month.key.slice(5, 7)), 0)).getUTCDate()
  check(m.days.length === monthLength && m.days.filter((d) => d.date > m.today).every((d) => d.in === null && d.out === null && ["FUT", "HD", "PH"].includes(d.code)) && [...m.days, ...prev.days].filter((d) => d.code === "PH").every((d) => d.name.startsWith("วัน")), `time: the month has all its ${monthLength} days, those after today unstamped, public holidays by name (${[...m.days, ...prev.days].filter((d) => d.code === "PH").map((d) => d.name).join(", ") || "none in these two months"})`)
  const tmDays = [...m.days, ...prev.days].filter((d) => d.mark?.href === "/work/time/TM001")
  check(tmDays.length === 1 && ["MI", "MO"].includes(tmDays[0].code), `time: the open request to correct the time sits on one day with a stamp missing (${tmDays[0]?.date})`)
  const leaveDays = m.days.filter((d) => d.mark?.href.startsWith("/work/leave/"))
  check(leaveDays.every((d) => d.code === "FUT" && d.date > m.today), `time: leave still waiting sits on working days ahead (${leaveDays.length})`)
  check((await call("emp", "GET", "/boards/time/person/p05")).json?.self === true, "time: the civil servant opens their own month")
  check((await call("emp", "GET", `/boards/time/person/${roster.rows.find((r) => r.person.id !== "p05").person.id}`)).status === 404, "time: the civil servant cannot open another person's month")
  const div = (await call("div", "GET", "/boards/time")).json.blocks.map((b) => b.block).find((b) => b.kind === "roster")
  const outside = roster.rows.find((r) => !div.rows.some((d) => d.person.id === r.person.id))
  check(div.rows.length < roster.rows.length && (await call("div", "GET", `/boards/time/person/${outside.person.id}`)).status === 404, `time: a director opens only their division's people (${div.rows.length})`)
  const leaveRows = (await call("hr", "GET", "/boards/leave")).json.blocks.flatMap((b) => b.block.rows ?? []).filter((r) => r.href)
  check(leaveRows.length > 0 && leaveRows.every((r) => r.href.startsWith("/work/leave?person=")), `leave: the people on the leave overview open their month (${leaveRows.length} rows)`)
  // the civil servant's own overview is about their own person (p05) [mock]
  const mine = JSON.stringify((await call("emp", "GET", "/boards/exit")).json)
  check(mine.includes("30 ก.ย. 2571"), "the civil servant's overview gives their own day of retirement (p05: born 17 May 2511)")
  // a kind's count on a part's page is the system's, so a request sent on is still counted where it was started
  const record = (await call("emp", "GET", "/work/time?part=record")).json
  const fix = record.kinds.find((k) => k.key === "fix")
  const all = (await call("emp", "GET", "/work/time")).json
  check(fix && fix.open === all.items.filter((i) => i.kind === "fix" && i.status === "open").length && fix.open > 0, `the time-fix card on บันทึกเวลา counts every request under way (${fix?.open})`)
  for (const sys of ["time", "leave", "decor"]) {
    const whole = (await call("hr", "GET", `/work/${sys}`)).json
    for (const part of whole.parts) {
      const one = (await call("hr", "GET", `/work/${sys}?part=${part.key}`)).json
      check(one.part?.key === part.key && one.items.length === part.count && one.items.length > 0, `${sys} › ${part.name}: lists ${part.count} of its work, and the demo has some`)
    }
  }
  // the career overview after the lead's reference of 22 Dec 2026: the owner's next post with the three checks of box
  // A05 and one button to their request, whose paper says the same time served; สบค. starts from a person's own row
  const openings = async (role) => (await call(role, "GET", "/boards/career")).json.blocks[0].block
  const nextPost = (await openings("emp")).rows[0]
  check(nextPost.asks.length === 3 && nextPost.action?.main && nextPost.action.href === "/work/career/CP001", `career: the civil servant's next post is ${nextPost.title}, with one button to their request`)
  const sheet = (await call("emp", "GET", "/work/career/CP001")).json.tasks[0].docs.find((d) => d.label === "แบบตรวจสอบคุณสมบัติ")
  check(nextPost.asks[0].has.endsWith(sheet.table.rows[1][2]) && nextPost.asks[2].has === sheet.table.rows[0][2], `career: the paper says the time served and the degree the overview does (${sheet.table.rows[1][2]})`)
  const able = (await openings("hr")).rows
  const toStart = able.filter((r) => r.action?.href.startsWith("/work/career/new/promote?person="))
  const choices = new Set((await call("hr", "GET", "/work/career/form/promote")).json.people.map((p) => p.id))
  check(toStart.length > 0 && toStart.every((r) => r.tab === "ready" && choices.has(r.id)) && able.find((r) => r.id === "p05").action.label === "ดูคำขอ", `career: สบค. starts from the row of each who qualifies (${toStart.length}), and p05's opens the request under way`)
  check((await openings("div")).rows.every((r) => !r.action || r.action.href === "/work/career/CP001"), "career: a director is offered no start")
  // the steps after the SA's prototype of 23 Dec 2026: the system checks by the criteria set, the request is passed point by point
  const cp = async (no) => (await call("hr", "GET", `/work/career/${no}`)).json
  const does = (role, no, box, values, choice) => call(role, "POST", `/work/career/${no}/act`, { box, values, choice })
  const given = (t) => Object.fromEntries(t.fields.filter((f) => f.kind !== "auto").map((f) => [f.key, f.value]))
  let req = await cp("CP001")
  check(req.waiting[0].box === "A07" && req.log.find((e) => e.box === "A05")?.auto && req.stages.length === 5, "career: the three sides are checked by the system, and the request waits for its owner")
  const ask = given(req.tasks[0])
  const evaluated = (await call("emp", "GET", "/perf/forms/PR2569-2-p05")).json.level
  check(req.tasks[0].career.rounds[0].result === evaluated, `career: the newest round is the evaluation's own result (${evaluated})`)
  const locked = req.tasks[0].career.paths.find((x) => !x.ok).to
  check((await does("emp", "CP001", "A07", { ...ask, ตำแหน่งที่ขอ: locked })).status === 422 && (await does("emp", "CP001", "A07", { ...ask, เอกสารผลงาน: "" })).status === 422, "career: a post not open to them, or a paper missing, is refused")
  check((await does("emp", "CP001", "A07", ask)).status === 204, "career: the owner sends the request")
  req = await cp("CP001")
  const points = given(req.tasks[0])
  const [onward, back] = req.tasks[0].choices
  const failed = { ...points, [Object.keys(points)[2]]: "ไม่ผ่าน" }
  check((await does("hr", "CP001", "A08", failed, onward)).status === 422 && (await does("hr", "CP001", "A08", failed, back)).status === 422, "career: a point that fails cannot go on, nor go back without what to correct")
  check((await does("hr", "CP001", "A08", { ...failed, รายละเอียดที่ต้องแก้ไข: "แนบหลักฐาน" }, back)).status === 204 && (await cp("CP001")).tasks[0].career.returned === "แนบหลักฐาน", "career: sent back, the owner reads what to correct")
  await does("emp", "CP001", "A07", ask)
  await does("hr", "CP001", "A08", points, onward)
  check((await does("board", "CP001", "A09", {}, "ไม่เห็นชอบ")).status === 422 && (await does("board", "CP001", "A09", {}, "เห็นชอบ")).status === 204, "career: a refusal asks for its reason; agreed, the order is made")
  req = await cp("CP001")
  check(req.status === "done" && req.outcome.tone === "ok" && req.outcome.title.endsWith(ask.ตำแหน่งที่ขอ) && req.papers.some((x) => x.docs.some((d) => d.body.join(" ").includes(ask.ตำแหน่งที่ขอ))), `career: ${req.outcome.title}, on the page and on the order`)
  // the order changes the chart and the record (24 Dec 2026): the same post, one level up
  const raised = (await call("hr", "GET", "/org/positions")).json.find((p) => p.occupant?.id === "p05")
  check(raised.no === "211" && raised.fullTitle === ask.ตำแหน่งที่ขอ && (await person("p05")).ledger[0].type === "เลื่อนระดับ", `career: the chart and the record say so too (post ${raised.no}, ${raised.fullTitle})`)
  await call("hr", "POST", "/demo/reset")
  const strict = (await call("hr", "POST", "/work/career", { kind: "promote", personId: "p05", values: { ผลการประเมินไม่ต่ำกว่าระดับ: "ดีมาก", จำนวนรอบติดต่อกัน: "3 รอบ" } })).json.no
  await does("hr", strict, "A02", {})
  req = await cp(strict)
  check(req.waiting[0].box === "A06" && req.tasks[0].career.gaps.length === 1 && (await does("emp", strict, "A06", {})).status === 204 && (await cp(strict)).outcome.tone === "warn", `career: by three rounds the same person lacks one side (${req.tasks[0].career?.gaps[0]}), is told so, and the request ends there`)
  // the leave form offers the kinds the spec lists as a dropdown
  const sick = (await call("emp", "GET", "/work/leave/form/sick")).json
  const type = sick.first?.fields.find((f) => f.label === "ประเภทการลา")
  check(type?.kind === "select" && type.options.join() === "ลาป่วย,ลากิจส่วนตัว,ลาพักผ่อน", "the sick-leave form chooses among ลาป่วย, ลากิจส่วนตัว and ลาพักผ่อน")
  // each kind asks for its own only and the system counts the days (24 Dec 2026)
  const labels = async (kind) => (await call("emp", "GET", `/work/leave/form/${kind}`)).json.first?.fields.map((f) => f.label) ?? []
  const [forBirth, forWife] = await Promise.all(["maternity", "paternity"].map(labels))
  check(forBirth.length > 0 && !forBirth.some((l) => /ภริยา|คู่สมรส/.test(l)) && forWife.some((l) => l === "วันที่ภริยาคลอด"), `leave: a maternity leave asks nothing about a wife (${forBirth.join(", ")})`)
  const key = (label) => sick.first.fields.find((f) => f.label === label).key
  // three days of one week, two weeks off or more, with no public holiday of a fixed date in them
  const FIXED = ["01-01", "04-06", "04-13", "04-14", "04-15", "05-01", "05-04", "06-03", "07-28", "08-12", "10-13", "10-23", "12-05", "12-10", "12-31"]
  const monday = Array.from({ length: 60 }, (_, i) => 14 + i).find((n) => new Date(`${fromToday(n)}T00:00:00Z`).getUTCDay() === 1 && [0, 1, 2].every((k) => !FIXED.includes(fromToday(n + k).slice(5))))
  const leave = (values) => call("emp", "POST", "/work/leave", { kind: "sick", personId: "p05", values })
  const vacation = { [key("ประเภทการลา")]: "ลาพักผ่อน" }
  const past = await leave({ ...vacation, [key("วันลา")]: `${fromToday(-3)}/${fromToday(-1)}` })
  check(past.status === 422 && past.json.code === "leave_days", `leave: a vacation in the past is refused (${past.json?.title})`)
  const long = await leave({ ...vacation, [key("วันลา")]: `${fromToday(monday)}/${fromToday(monday + 88)}` })
  check(long.status === 422 && long.json.code === "leave_days", `leave: a vacation over the year's right is refused (${long.json?.title})`)
  const three = await leave({ ...vacation, [key("วันลา")]: `${fromToday(monday)}/${fromToday(monday + 2)}` })
  const asked = (await call("div", "GET", `/work/leave/${three.json.no}`)).json
  const counted = JSON.stringify(asked.log.map((e) => e.values))
  check(three.status === 201 && counted.includes("3 วันทำการ") && /ลาพักผ่อนเหลือ [\d.]+ จาก [\d.]+ วันทำการ/.test(counted), "leave: three working days are counted by the system, with what is left of the year")
  check(asked.tasks[0].docs.some((d) => d.body.join(" ").includes("มีกำหนด 3 วัน")), "leave: the paper the superior reads says the same days")
  const halfDay = await leave({ ...vacation, [key("วันลา")]: `${fromToday(monday)}/${fromToday(monday)}`, [key("ช่วงเวลา")]: "ครึ่งวันเช้า" })
  check(halfDay.status === 201 && JSON.stringify((await call("emp", "GET", `/work/leave/${halfDay.json.no}`)).json.log.map((e) => e.values)).includes("0.5 วันทำการ"), "leave: half a day counts as half a day")
  await walkEvery(SYSTEMS)
})

await scenario("18. สองระบบจาก flow ของ 22 ธ.ค. 2569 (รุ่นที่ SA ปรับบ่ายวันเดียวกัน): บริหารกำลังคน (M9A 1.2.0) · การโอนย้าย (M10A 1.2.0) งานตัวอย่าง ภาพรวม แผนที่ถูกปรับลดแล้วอนุมัติ การรับโอนที่เลือกได้ทางเดียว การย้ายภายในกรมที่ไม่อนุมัติ และเดินทุกประเภทงานจนจบ", async () => {
  await call("hr", "POST", "/demo/reset")
  const items = async (sys) => (await call("hr", "GET", `/work/${sys}`)).json.items
  const at = (it) => it?.waiting.map((w) => `${w.box}:${w.lane}`).join()
  const waitsAt = async (sys, kind) => {
    const it = (await items(sys)).find((i) => i.kind === kind)
    return { no: it?.no, at: at(it) }
  }
  const waitingOf = async (sys, no) => at((await items(sys)).find((i) => i.no === no))
  // the year's plan waits at the executive's approval (W07), a second request for posts at สบค.'s plan (W04)
  const plans = (await items("workforce")).filter((i) => i.kind === "plan")
  check(plans.map(at).sort().join(" ") === "W04:hr W07:head", `workforce/plan: the reset seeds two requests for posts, at W04 and W07 (${plans.map(at)})`)
  const seeded = { "relocate/request": "T02:hr", "relocate/named": "T08:div", "relocate/incoming": "T12:head" }
  for (const [key, want] of Object.entries(seeded)) {
    const [sys, kind] = key.split("/")
    const w = await waitsAt(sys, kind)
    check(w.at === want, `${key}: the reset seeds ${w.no} waiting at ${want} (${w.at})`)
  }
  // the overview: บริหารกำลังคน for สบค. and the executive, การโอนย้าย for every role
  for (const [sys, roles] of [["workforce", ["hr", "head"]], ["relocate", ALL_ROLES]])
    for (const role of roles) {
      const r = await call(role, "GET", `/boards/${sys}`)
      const text = JSON.stringify(r.json ?? {})
      check(r.status === 200 && r.json.blocks.length >= 3 && !/undefined|NaN|SANHA|\bSA\b/.test(text), `${sys}: ${role} sees an overview of ${r.json?.blocks?.length ?? 0} blocks`)
    }
  // the workforce's figures are the chart's: held and vacant make up the posts, and the vacant are ready, recruiting or blocked
  const wfBlocks = (await call("hr", "GET", "/boards/workforce")).json.blocks.map((b) => b.block)
  const wf = wfBlocks[0]
  const v = (label) => Number(wf.items.find((i) => i.label === label)?.value.replace(/,/g, ""))
  check(v("มีผู้ครอง") + v("ตำแหน่งว่าง") === v("ตำแหน่งตามกรอบ") && v("ว่างพร้อมสรรหา") + v("อยู่ระหว่างสรรหา") + v("ยังสรรหาไม่ได้") === v("ตำแหน่งว่าง") && v("ตำแหน่งว่าง") > 0, `the workforce adds up: ${v("มีผู้ครอง")} held + ${v("ตำแหน่งว่าง")} vacant = ${v("ตำแหน่งตามกรอบ")} posts`)
  const wfSteps = wfBlocks.find((b) => b.kind === "steps")
  check(wfSteps?.items.find((i) => i.state === "now")?.label === "อนุมัติกรอบอัตรากำลัง", `the overview follows the plan furthest on, waiting for approval (${wfSteps?.subtitle})`)

  const actOn = async (sys, no, role, box, choice) => {
    const t = (await call("hr", "GET", `/work/${sys}/${no}`)).json.tasks.find((x) => x.box === box)
    const values = Object.fromEntries((t?.fields ?? []).map((f) => [f.key, f.kind === "date" ? "2026-12-21" : f.kind === "number" ? "1" : f.kind === "select" ? f.options[0] : "ทดสอบ"]))
    return (await call(role, "POST", `/work/${sys}/${no}/act`, { box, choice, values })).status
  }
  // a plan the executive cuts back goes round to the plan again (W07 ปรับลด → W04), then is approved and handed to recruitment
  const plan = plans.find((i) => at(i) === "W07:head").no
  const w07 = (await call("head", "GET", `/work/workforce/${plan}`)).json.tasks[0]
  check(w07?.choices.join() === "อนุมัติ,ปรับลด" && w07.docs.some((d) => d.label === "คำสั่งตามแผนอัตรากำลัง" && !d.signed) && w07.docs.some((d) => d.label === "บันทึกเสนอแผนอัตรากำลัง"), `W07 shows the plan's memo and the order still unsigned, and asks to approve or cut back (${w07?.choices})`)
  check((await actOn("workforce", plan, "hr", "W07", "อนุมัติ")) === 403, "only the executive approves the frame")
  check((await actOn("workforce", plan, "head", "W07", "ปรับลด")) === 204 && (await waitingOf("workforce", plan)) === "W04:hr", "cut back, the plan returns to สบค. (W04)")
  for (const box of ["W04", "W05", "W06"]) check((await actOn("workforce", plan, "hr", box)) === 204, `สบค. does ${box} again`)
  check((await waitingOf("workforce", plan)) === "W07:head" && (await actOn("workforce", plan, "head", "W07", "อนุมัติ")) === 204 && (await waitingOf("workforce", plan)) === "W08:hr", "approved, the frame goes to recruitment (W08)")
  check((await actOn("workforce", plan, "hr", "W08")) === 204 && (await actOn("workforce", plan, "hr", "W09")) === 204, "recruitment takes the frame in and hands the posts on (W08, W09)")
  const planDone = (await call("hr", "GET", `/work/workforce/${plan}`)).json
  check(planDone.status === "done" && planDone.papers.some((p) => p.docs.some((d) => d.label === "คำสั่งตามแผนอัตรากำลัง" && d.signed && d.annex?.rows.length)), `the plan ends with the post filled (${planDone.ended}), its order signed with its list`)

  // a transfer in is opened by สบค. (T01B) and can only go the way of taking in: its form offers that one way, and the API refuses another
  const inForm = (await call("hr", "GET", "/work/relocate/form/incoming")).json
  check(inForm.first?.box === "T01B" && inForm.first.choices.join() === "การโอน (ภายนอกกรม)", `the transfer in starts at T01B and offers the transfer only (${inForm.first?.choices})`)
  check((await call("hr", "POST", "/work/relocate", { kind: "incoming", values: {}, choice: "การย้าย (ภายในกรม)" })).status === 422, "a transfer in may not be sent down the move within the department")
  const made = await call("hr", "POST", "/work/relocate", { kind: "incoming", values: {}, choice: "การโอน (ภายนอกกรม)" })
  const t03 = made.status === 201 ? (await call("hr", "GET", `/work/relocate/${made.json.no}`)).json.tasks[0] : null
  check(t03?.box === "T03" && t03.choices.join() === "รับโอนเข้ากรม", `then T03 offers the taking-in only (${t03?.choices})`)
  check(made.status === 201 && (await actOn("relocate", made.json.no, "hr", "T03", "รับโอนเข้ากรม")) === 204 && (await actOn("relocate", made.json.no, "hr", "T04")) === 204 && (await waitingOf("relocate", made.json.no)) === "T05:hr", "after the post and the qualifications, สบค. writes for the consent (T05)")
  const t05 = (await call("hr", "GET", `/work/relocate/${made.json.no}`)).json.tasks[0]
  check(t05?.docs.some((d) => d.label === "หนังสือขอรับโอน" && d.body.join(" ").includes("เก้าสิบวัน")), "T05 drafts the letter asking the other agency's consent, within its ninety days")
  // the letter asking for one of the office's people reaches the director with it (T08)
  const named = await waitsAt("relocate", "named")
  const t08 = (await call("div", "GET", `/work/relocate/${named.no}`)).json.tasks[0]
  check(t08?.box === "T08" && t08.docs.some((d) => d.label === "หนังสือขอตัวจากส่วนราชการอื่น" && d.stamp), "the director sees the other agency's letter, stamped as received, when agreeing to let the person go (T08)")

  // the civil servant's own request, then the move within the department that the executive does not approve
  const mine = () => call("emp", "GET", "/boards/relocate").then((r) => r.json.blocks[0].block)
  const form = (await call("emp", "GET", "/work/relocate/form/request")).json
  check((await mine()).value === "ยังไม่มีคำขอ", "the civil servant with no request is told so")
  const own = (await call("emp", "POST", "/work/relocate", { kind: "request", personId: "p05", values: Object.fromEntries(form.first.fields.map((f) => [f.key, f.value || answerTo(f)])) })).json
  const ownAt = () => waitingOf("relocate", own.no)
  check((await mine()).value === "สบค. จำแนกประเภท", "the civil servant's overview shows their request waiting for สบค. to sort it")
  const act = (role, box, choice) => actOn("relocate", own.no, role, box, choice)
  const t02 = (await call("hr", "GET", `/work/relocate/${own.no}`)).json.tasks[0]
  check(t02?.choices.join() === "การโอน (ภายนอกกรม),การย้าย (ภายในกรม)", `T02 asks สบค. to choose a transfer or a move (${t02?.choices})`)
  check((await act("hr", "T02", "การย้าย (ภายในกรม)")) === 204 && (await ownAt()) === "T09:hr", "a move goes to the check of vacant posts within the department (T09)")
  check((await act("hr", "T09")) === 204 && (await ownAt()) === "T11:hr", "the system checks the record and the evaluations by itself (T10) and the order is drafted (T11)")
  check((await act("hr", "T11")) === 204 && (await ownAt()) === "T12:head", "the draft goes to the executive (T12)")
  check((await act("div", "T12", "ไม่อนุมัติ")) === 403, "only the executive approves a move")
  check((await act("head", "T12", "ไม่อนุมัติ")) === 204, "the executive does not approve it")
  const ended = (await call("hr", "GET", `/work/relocate/${own.no}`)).json
  const spot = await mine()
  check(ended.status === "done" && spot.value === "ไม่อนุมัติ" && spot.facts.some((f) => f.value === "ย้ายภายในกรม"), `the request ends there, and the civil servant sees a move not approved (${ended.ended})`)
  await walkEvery(["workforce", "relocate"])
})

// ── what the SA team asked for on 22 Dec 2569 ──────────────────────────────────────────────────────

await scenario("19. ข้อเสนอของทีม SA 22 ธ.ค. 2569: งานสรรหาที่เริ่มจากหน้าคัดเลือกจากบัญชี เริ่มที่ขั้นตอนที่ 3 (ระบบผ่านขั้นตอนที่ 1–2 ให้ มีงบประมาณ และเลือกช่องทาง (ก))", async () => {
  const ready = (await call("hr", "GET", "/org/positions")).json.filter((p) => p.vacancy === "ready")
  const post = ready[0]?.no
  check(Boolean(post), `there is a vacant post ready to recruit (${post})`)
  check((await call("cand", "POST", "/recruitment/cases", { positionNo: post, channel: "list" })).status === 403, "a candidate still cannot start one")
  check((await call("hr", "POST", "/recruitment/cases", { positionNo: post, channel: "exam" })).status === 400, "no other channel is passed this way")
  const made = await call("hr", "POST", "/recruitment/cases", { positionNo: post, channel: "list" })
  check(made.status === 201 || made.status === 200, `สบค. starts a case of channel (ก) for post ${post} (got ${made.status})`)
  const d = await detail(made.json.no)
  const passed = d.log.map((e) => `${e.box}${e.choice ? `:${e.choice}` : ""}`).reverse()
  check(d.tokens.join() === "A07", `the case waits at A07, the search for a list (waits at ${d.tokens})`)
  check(["A01", "A02", "A03:มี", "A05", "A06:(ก)"].every((b) => passed.includes(b)), `stages 1 and 2 are passed, with a budget and channel (ก) (${passed.join(" ")})`)
  check(d.log.find((e) => e.box === "A03")?.data?.length > 0 && d.log.find((e) => e.box === "A01")?.data?.length > 0, "each passed step keeps its form's values, so the history and the papers read as a real case")
  const run = await walk(made.json.no)
  check(run.detail.status === "closed" && (await position(post)).occupant, "and it runs to its end: the post is held")
})

// ── ค่าล่วงเวลา: the SA's flows M4.3A–C of 22 Dec 2569 ────────────────────────────────────────────────

await scenario("20. ค่าล่วงเวลา (M4.3A–C, 22 ธ.ค. 2569): งานตัวอย่างของทุกบทบาท ภาพรวม คำขอเร่งด่วนจนรายงานผลและนับชั่วโมงตามระเบียบ คำขอที่ไม่อนุมัติ การเดินทางไปราชการ หลักฐานเบิกจ่ายที่ยอดตรงกับภาพรวม และเดินทุกประเภทงานจนจบ", async () => {
  await call("hr", "POST", "/demo/reset")
  const list = async () => (await call("hr", "GET", "/work/overtime")).json.items
  const at = (await list()).map((i) => `${i.kind}@${i.waiting.map((w) => `${w.box}:${w.lane}`).join() || i.status}`)
  for (const want of ["request@B09:emp", "request@B06:head", "request@B11:div", "travel@B18:emp", "claim@C11:hr", "setup@done"])
    check(at.includes(want), `the reset seeds ${want} (${at.join(" ")})`)
  for (const role of ALL_ROLES) {
    const r = await call(role, "GET", "/boards/overtime")
    const text = JSON.stringify(r.json ?? {})
    check(r.status === 200 && r.json.blocks.length >= 3 && !/undefined|NaN|SANHA|\bSA\b/.test(text), `overtime: ${role} sees an overview of ${r.json?.blocks?.length ?? 0} blocks`)
  }
  const money = (x) => Number(String(x).replace(/[^\d]/g, ""))
  // the civil servant's month: the sum on top is the sum of the lines counted below
  const mine = (await call("emp", "GET", "/boards/overtime")).json.blocks.map((b) => b.block)
  const [stats, lines, trend] = ["stats", "list", "trend"].map((k) => mine.find((b) => b.kind === k))
  const counted = lines.rows.filter((r) => r.tag?.tone === "ok").reduce((a, r) => a + money(r.tag.text), 0)
  check(money(stats.items[0].value) === counted && counted > 0, `the civil servant's month adds up: ${stats.items[0].value} baht = the lines counted (${counted})`)
  check(trend.months.length === 12 && trend.months.find((m) => m.now)?.value === counted && money(trend.value) === trend.months.reduce((a, m) => a + (m.value ?? 0), 0), `the civil servant's year adds its months, this month the same ${counted} baht (${trend.value})`)
  // every role sees a line to look at, and each button opens a page of the system or the budget's
  for (const role of ALL_ROLES) {
    const al = (await call(role, "GET", "/boards/overtime")).json.blocks?.map((b) => b.block).find((b) => b.kind === "alerts")
    check(al && al.rows.every((r) => !r.action || /^\/work\/(overtime|pay)(\/|$)/.test(r.action.href)), `overtime: ${role}'s lines to look at open the system's own pages (${al?.rows.length ?? 0} lines)`)
  }
  const headAlerts = (await call("head", "GET", "/boards/overtime")).json.blocks.map((b) => b.block).find((b) => b.kind === "alerts")
  const b06 = (await list()).find((i) => i.kind === "request" && i.waiting.some((w) => w.box === "B06"))
  check(headAlerts.rows.some((r) => r.action?.href === `/work/overtime/${b06?.no}`), `the executive's line opens the request waiting at B06 (${b06?.no})`)
  // สบค.'s evidence of the month comes to the money the overview shows
  const claim = (await list()).find((i) => i.kind === "claim")
  const memo = (await call("hr", "GET", `/work/overtime/${claim.no}`)).json.tasks[0]?.docs.find((d) => d.annex)
  const figure = (await call("hr", "GET", "/boards/overtime")).json.blocks.map((b) => b.block).find((b) => b.kind === "stats").items.find((i) => i.label.startsWith("เงินตอบแทน"))
  check(memo && money(memo.annex.rows.at(-1)[5]) === money(figure.value), `the evidence for payment adds up to the overview's money (${memo?.annex.rows.at(-1)[5]} / ${figure?.value})`)

  // บริหารวงเงินและค่าตอบแทน shows the same month of overtime, person by person, beside each salary (22 Dec 2026)
  const payOf = async (role) => (await call(role, "GET", "/boards/pay")).json.blocks.map((b) => b.block)
  const pay = await payOf("hr")
  const grid = pay.find((b) => b.kind === "payroll")
  const now = grid?.months.findIndex((m) => m.now)
  const otNow = grid ? Object.values(grid.pay).reduce((a, cells) => a + (cells[now]?.ot ?? 0), 0) : -1
  check(grid && grid.pickable && grid.people.length === Object.keys(grid.pay).length && grid.months.at(-1).now, "the pay overview lists everyone to pick from, month by month up to this one")
  const owing = grid?.people.filter((p) => p.owed) ?? []
  check(owing.length >= 1 && owing.length <= 3 && grid.people.slice(0, owing.length).every((p) => p.owed) && owing.every((p) => p.owed.total === p.owed.amount * p.owed.months), `whoever is owed pay comes first, a month's times the months (${owing.map((p) => `${p.owed.since} ${p.owed.total}`).join(" · ")})`)
  check(otNow === money(figure.value), `the pay overview's overtime this month is the overtime overview's (${otNow} / ${figure?.value})`)
  const salaries = grid ? Object.values(grid.pay).reduce((a, cells) => a + cells[now].salary, 0) : -1
  check(money(pay.find((b) => b.kind === "stats").items[0].value) === salaries, "the salaries on top are the rows' salaries")
  check(pay.find((b) => b.kind === "alerts").rows.every((r) => !r.action || /^\/work\/(pay|overtime)(\/|$)/.test(r.action.href)), "every button of the pay overview opens the system's pages")
  const ownPay = (await payOf("emp")).find((b) => b.kind === "payroll")
  check(ownPay && !ownPay.pickable && ownPay.people.length === 1 && ownPay.people[0].id === "p05", "the civil servant sees their own year only")

  // a request made after office hours had begun (B03 ไม่ → B04), approved, worked, certified and reported in time
  const fill = (fields, wants = {}) =>
    Object.fromEntries(fields.map((f) => [f.key, Object.entries(wants).find(([k]) => f.key.includes(k))?.[1] ?? (f.kind === "date" ? "2026-12-23" : f.kind === "number" ? "1" : f.kind === "select" ? f.options[0] : "ทดสอบ")]))
  const form = (await call("div", "GET", "/work/overtime/form/request")).json
  const personId = form.people.find((p) => p.id === "p05")?.id ?? form.people[0]?.id
  const b03 = form.first.checks.find((c) => c.box === "B03")
  const urgent = b03?.options.find((o) => o.includes("เร่งด่วน"))
  const wants = { "ช่วงเวลา": "16.30–19.30 น.", "ประเภท": "วันทำการ", "วันที่ปฏิบัติงาน": "2026-12-23", "สถานที่": "ในที่ตั้งสำนักงาน" }
  const made = await call("div", "POST", "/work/overtime", { kind: "request", personId, values: fill(form.first.fields, wants), checks: { B03: urgent } })
  check(made.status === 201 && Boolean(urgent), `หัวหน้างาน asks for approval after the fact, as urgent work (${made.status}, ${urgent})`)
  const no = made.json.no
  const task = async () => (await call("hr", "GET", `/work/overtime/${no}`)).json
  const step = async (role, box, extra = {}) => {
    const t = (await task()).tasks.find((x) => x.box === box)
    return (await call(role, "POST", `/work/overtime/${no}/act`, { box, values: fill(t?.fields ?? []), ...extra })).status
  }
  const waits = async () => (await task()).waiting.map((w) => `${w.box}:${w.lane}`).join()
  check((await waits()) === "B04:div", `it waits for the reason it could not be asked before (B04: ${await waits()})`)
  check((await step("div", "B04")) === 204 && (await waits()) === "B06:head", "the system tells the approver (B05), who has it next (B06)")
  const asked = (await task()).tasks[0].docs.find((d) => d.label.startsWith("บันทึกขออนุมัติ"))
  check(asked?.urgency === "ด่วน" && asked.table.rows.length >= 2 && asked.boxes[0].signed === false, "the approver reads the request as an urgent memo with the names, the order box still blank")
  check((await step("div", "B06", { choice: "อนุมัติ" })) === 403, "only the approver approves")
  check((await step("head", "B06", { choice: "อนุมัติ" })) === 204 && (await waits()) === "B09:emp", "approved, the worker works and stamps in and out (B09)")
  check((await step("emp", "B09")) === 204 && (await waits()) === "B10:emp", "then a co-worker certifies the work (B10)")
  check((await step("emp", "B10")) === 204 && (await waits()) === "B11:div", "then หัวหน้างาน reports to the approver (B11)")
  const report = (await task()).tasks[0].docs.find((d) => d.label.startsWith("บันทึกรายงานผล"))
  check(report?.table.rows[0].slice(3).join() === "2,100", `the report counts 16.30–19.30 with the stamp out at 19.15 as 2 hours, 100 baht (${report?.table.rows[0].slice(3)})`)
  check((await step("div", "B11", { checks: { B12: "ใช่" } })) === 204 && (await task()).status === "done", `reported within 15 days, the work ends (${(await task()).ended})`)

  // a request the approver turns down ends at once (B06 ไม่อนุมัติ → B07)
  const second = await call("div", "POST", "/work/overtime", { kind: "request", personId, values: fill(form.first.fields, wants), checks: { B03: b03?.options.find((o) => !o.includes("เร่งด่วน")) } })
  const no2 = second.json?.no
  const w2 = (await call("hr", "GET", `/work/overtime/${no2}`)).json
  check(w2.waiting.map((w) => w.box).join() === "B06", `asked in time, it goes straight to the approver (${w2.waiting.map((w) => w.box)})`)
  check((await call("head", "POST", `/work/overtime/${no2}/act`, { box: "B06", choice: "ไม่อนุมัติ", values: {} })).status === 204 && (await call("hr", "GET", `/work/overtime/${no2}`)).json.status === "done", "not approved, the request ends (B07)")

  // a trip on duty approved for overtime beforehand (B16 ใช่ → B17)
  const tf = (await call("emp", "GET", "/work/overtime/form/travel")).json
  const trip = await call("emp", "POST", "/work/overtime", { kind: "travel", personId: tf.people[0]?.id, values: fill(tf.first.fields), checks: { B16: "ใช่" } })
  const tw = (await call("hr", "GET", `/work/overtime/${trip.json?.no}`)).json
  check(trip.status === 201 && tw.status === "done", `overtime approved before the trip keeps its right, and the check ends there (${tw.ended})`)

  await walkEvery(["overtime"])
})

// ── the SA team's round of 22-12-2569, Module บุคลากร: the skill gap an IDP is made from (M4A A07–A09) ──────────

await scenario("21. ช่องว่างสมรรถนะสำหรับแผนพัฒนา (M4A A07–A09, 22 ธ.ค. 2569): ระดับที่ผู้ประเมินให้เทียบระดับที่คาดหวัง หลักสูตรที่แนะนำ และสิทธิ์การเปิดดู", async () => {
  await call("hr", "POST", "/demo/reset")
  const people = ((await call("hr", "GET", "/profile/people")).json ?? []).slice(0, 60)
  const gaps = []
  for (const p of people) {
    const r = await call("hr", "GET", `/perf/gap/${p.id}`)
    if (r.status === 200) gaps.push(r.json)
  }
  const assessed = gaps.filter((g) => g.source)
  check(assessed.length > 0 && assessed.some((g) => g.skills.some((s) => s.gap > 0)), `people with an assessed form have their gap worked out (${assessed.length} of ${gaps.length}, ${assessed.filter((g) => g.skills.some((s) => s.gap > 0)).length} with a gap)`)
  for (const g of assessed) {
    const wrong = g.skills.filter((s) => s.gap !== Math.max(s.target - s.level, 0))
    const short = g.skills.filter((s) => s.gap > 0).map((s) => s.name)
    check(!wrong.length && g.courses.every((c) => short.includes(c.skill)) && short.every((n) => g.courses.some((c) => c.skill === n)), `${g.person.name}: gap = expected − evaluator's level (never their own), a course for each gap and none for the rest (${short.join(", ") || "no gap"})`)
  }
  check((await call("emp", "GET", "/perf/gap/p05")).status === 200, "the civil servant opens their own skill gap")
  const other = people.find((p) => p.id !== "p05")
  check((await call("emp", "GET", `/perf/gap/${other?.id}`)).status === 403 && (await call("ocsc", "GET", "/perf/gap/p05")).status === 403, "the civil servant cannot open another's, nor a partner from outside anyone's")
  // the profile's "+ เพิ่มแผนพัฒนา": สบค. starts an IDP about the person, and it reaches the plan (A10) with the gap beside it
  const target = assessed.find((g) => g.skills.some((s) => s.gap > 0))
  const form = (await call("hr", "GET", "/work/develop/form/idp")).json
  check(form.people.some((p) => p.id === target.person.id), `สบค. may start an IDP for ${target.person.name}`)
  // the plan is chosen, not typed: what is short comes first and is ticked, and no course that has begun is offered
  for (const g of gaps) {
    // short for the post held now, else what the next level asks more of
    const short = g.skills.filter((s) => s.gap > 0).map((s) => s.name)
    const lead = short.length ? short : g.plan.skills.filter((s) => s.next).map((s) => s.name)
    const first = g.plan.skills.slice(0, lead.length).map((s) => s.name)
    const runs = g.plan.skills.flatMap((s) => s.courses).flatMap((c) => c.runs)
    check(first.every((n) => lead.includes(n)) && g.plan.picked.length === Math.min(lead.length, 2) && g.plan.picked.every((n) => lead.includes(n)), `${g.person.name}: what is to build stands first, two at the most ticked (${g.plan.picked.join(", ") || "none"})`)
    check(runs.length > 0 && runs.every((x) => x.from >= g.plan.from && x.from <= x.to && x.to <= g.plan.to), `${g.person.name}: every run offered starts after today and ends within the fiscal year`)
  }
  const mine = (await call("emp", "GET", "/perf/gap/p05")).json.plan
  const skill = mine.skills[0]
  const course = skill.courses[0]
  const plan = { สมรรถนะ: skill.name, รูปแบบการพัฒนา: course.way, หลักสูตร: course.title, สถาบัน: course.by, ชั่วโมง: String(course.hours), ระยะเวลา: `${course.runs[0].from}/${course.runs[0].to}`, ค่าใช้จ่าย: String(course.cost), เป้าหมาย: "ทดสอบ", ผลลัพธ์: "ทดสอบ", กิจกรรม: "ทดสอบ" }
  const startWith = (values) => call("emp", "POST", "/work/develop", { kind: "idp", personId: "p05", values })
  const today = new Date(Date.parse(mine.from) - 864e5).toISOString().slice(0, 10)
  for (const [code, change] of [["plan_many", { สมรรถนะ: "ก · ข · ค" }], ["plan_days", { ระยะเวลา: `${mine.from}/${Number(mine.to.slice(0, 4))}-10-01` }], ["course_begun", { ระยะเวลา: `${today}/${mine.to}` }]]) check((await startWith({ ...plan, ...change })).json?.code === code, `an IDP is refused with ${code}`)
  const bare = await startWith({})
  check(bare.status === 201 && (await call("emp", "POST", `/work/develop/${bare.json.no}/act`, { box: "A10", values: {} })).json?.code === "plan_empty", "an IDP may be opened empty and is not sent on empty (plan_empty)")
  const own = await startWith(plan)
  const at = async (role) => (await call(role, "GET", `/work/develop/${own.json.no}`)).json
  check(own.status === 201 && (await at("div")).waiting[0].box === "A11", "a plan chosen on the first form goes straight to the superior (A11)")
  for (const [role, box, choice] of [["div", "A11", "เห็นชอบ"], ["hr", "A13"], ["head", "A14"]]) check((await call(role, "POST", `/work/develop/${own.json.no}/act`, { box, choice, values: {} })).status === 204, `${box} by ${role}`)
  const ask = (await at("emp")).tasks[0]
  check(ask.box === "A16" && ask.fields.some((f) => f.value.includes(course.title.replace(/^หลักสูตร/, ""))), "the request to attend (A16) opens with the plan's course")
  for (const [role, box, choice] of [["emp", "A16"], ["hr", "A17", "ผ่าน"]]) await call(role, "POST", `/work/develop/${own.json.no}/act`, { box, choice, values: {} })
  check((await at("head")).tasks[0].checks.every((c) => c.box !== "A20"), "the plan's way answers A20, which nobody is asked again")
  await call("head", "POST", `/work/develop/${own.json.no}/act`, { box: "A18", values: {} })
  const done = await at("emp")
  check(done.waiting[0].box === "A24" && JSON.stringify(done.papers).includes(course.title.replace(/^หลักสูตร/, "")), "the training goes by the plan's channel to A24, and the order names its course")
})

await scenario("22. ใครเห็นข้อมูลอะไร (ชีท Side Bar, 22 ธ.ค. 2569): กองเห็นภาพรวมของกองตัวเอง ข้าราชการเห็นงานของตัวเอง ผู้สมัครไม่เห็นผู้สมัครคนอื่น", async () => {
  await call("hr", "POST", "/demo/reset")
  const [office, own] = await Promise.all(["hr", "div"].map(async (r) => (await call(r, "GET", "/insight/dashboard")).json))
  check(office.scope === null && own.scope.units.length > 0 && own.people < office.people && own.posts < office.posts && own.retiring.every((p) => own.scope.units.includes(p.unitName)), `a director's overview is of ${own.scope?.name} (${own.people} of ${office.people} people)`)
  check(own.byType.reduce((s, t) => s + t.posts, 0) === own.posts && own.vacancy.ready + own.vacancy.recruiting + own.vacancy.blocked === own.vacant, "the director's figures add up to their own division")
  const exams = (await call("hr", "GET", "/recruitment/exams")).json.exams
  for (const e of exams) {
    const [all, mine] = await Promise.all(["hr", "cand"].map(async (r) => (await call(r, "GET", `/recruitment/exams/${e.no}`)).json))
    check(!all.own && mine.own && mine.list.length <= 1 && mine.appointee === null && mine.events.length === 0 && mine.list.every((a) => all.list.some((x) => x.no === a.no)), `${e.no}: the applicant is given their own application only (1 of ${all.list.length})`)
  }
  const special = (await call("cand", "GET", "/recruitment/special")).json
  check(special.own && special.scholars.length === 0 && special.expert.passed.length === 1 && special.expert.passed[0].scores.length === 0, "the special selection gives the applicant their own application, with no marks and no scholar")
  const cases = (await call("hr", "GET", "/recruitment/cases")).json
  for (const role of ["owner", "cand"]) {
    const listed = (await call(role, "GET", "/recruitment/cases")).json.map((c) => c.no)
    const detail = await Promise.all(cases.map(async (c) => (await call("hr", "GET", `/recruitment/cases/${c.no}`)).json))
    const tasks = (await call(role, "GET", "/recruitment/tasks")).json.filter((t) => t.mine).map((t) => t.caseNo)
    const came = detail.filter((c) => c.log.some((l) => l.by === role) || tasks.includes(c.no)).map((c) => c.no)
    check(came.length === listed.length && came.every((no) => listed.includes(no)), `${role}: the list holds only the cases that came to them (${listed.length} of ${cases.length})`)
  }
  for (const sys of ["discipline", "relocate", "leave", "time", "exit", "overtime"]) {
    const [all, mine] = await Promise.all(["hr", "emp"].map(async (r) => (await call(r, "GET", `/work/${sys}`)).json.items))
    check(mine.every((i) => !i.person || i.person.id === "p05") && all.filter((i) => i.person?.id === "p05").every((i) => mine.some((m) => m.no === i.no)), `${sys}: the civil servant's list is of their own work (${mine.length} of ${all.length})`)
  }
})

// ── the round of 24 Dec 2026, from the meetings of 14–22 Dec 2569 ────────────────────────────────────────────────────

await scenario("23. ข้อค้างจากการประชุม 16 ธ.ค. 2569 ในงานสรรหาจากบัญชี: หนังสือที่ระบบเขียนให้ (A01) · ทางเลือกที่บอกว่าไปไหนต่อ (A03, A06) · เลือกบัญชี (A08–A15) · เกณฑ์และคะแนน (A22, B05) · ตรวจสิทธิ 2 จุด (B10, B16)", async () => {
  const act = (role, no, box, choice = null, fields = undefined) => call(role, "POST", `/recruitment/cases/${no}/steps/${box}/complete`, { choice, ...(fields ? { fields } : {}) })
  const at = async (no, box, plan) => (await walk(no, { choose: plan ? once(plan) : undefined, until: (x) => x.tokens.includes(box) })).detail
  const refused = (r, code) => r.status === 422 && r.json.code === code

  // A01: the letter and the report exist before the case does, one pair for each cause, with the number and the day left open
  const form = (await call("div", "GET", "/recruitment/start-form/212")).json
  const causes = form.fields.find((f) => f.key === "cause").options
  check(form.papers.length === causes.length && form.papers.every((p) => causes.includes(p.cause) && p.docs.length === 2 && p.docs[0].no.includes("{memoNo}") && p.docs[0].date.includes("{memoDate}")), "A01: the system writes the notice and the report for every cause, leaving the number and the day to the form")
  const made = await call("div", "POST", "/recruitment/cases", { positionNo: "212", fields: { cause: causes[2], memoNo: "กค 0207/55", memoDate: "2026-12-21" } })
  const no = made.json.no

  // A03 and A06: facts, and ways out that say where they lead
  let d = await at(no, "A03")
  let s = d.active[0]
  check(s.facts.some((f) => f.value === causes[2]) && s.facts.some((f) => f.value.includes("กค 0207/55")), "A03 shows what the unit reported")
  check(s.choices.length === 2 && s.choices.every((c) => c.title && c.next) && s.choices[0].fields.some((f) => f.key === "budget") && !s.choices[1].fields.length, "A03: both ways out say what they lead to, and only a post with a budget is asked for its source")
  await act("hr", no, "A03", 0, { budget: "งบบุคลากร ปีงบประมาณ 2570" })
  d = await at(no, "A06")
  s = d.active[0]
  check(s.facts.some((f) => f.value === "งบบุคลากร ปีงบประมาณ 2570") && s.choices.length === 4 && s.choices.filter((c) => !c.blocked).map((c) => c.index).join() === "0,1" && s.choices.slice(2).every((c) => c.blocked.includes("เมนู")), "A06: the budget's source is there, two channels are open, the other two name the menu they are under")

  // A08–A09: the system says what it found; an answer against it owes a reason; the list is chosen among the usable
  d = await at(no, "A08", { A06: 0 })
  check(d.active[0].finding?.propose === 0 && d.lists.length === 4 && d.lists.every((l) => l.points.length === 6) && d.lists.filter((l) => l.usable).length === 2 && d.lists.filter((l) => !l.usable).every((l) => l.why), "A08: four lists by six points each, two usable, the others say why not")
  check(refused(await act("hr", no, "A08", 1, {}), "reason_required"), "A08: saying none was found, against the system, owes a reason")
  await act("hr", no, "A08", 0, {})
  const [first, second, expired] = d.lists.map((l) => l.agency)
  check(refused(await act("hr", no, "A09", null, { list: expired }), "list_unusable") && refused(await act("hr", no, "A09", null, { list: "กรมที่ไม่มีบัญชี" }), "list_unknown"), "A09: an expired list and an unknown one are refused")
  check((await act("hr", no, "A09", null, { list: second })).status === 204 && (await detail(no)).listIdx === 1, "A09: the list chosen in the table is the one in use")
  await at(no, "A14")
  await act("owner", no, "A14", 1)
  d = await detail(no)
  check(d.active[0].id === "A15" && d.active[0].finding.propose === 0 && d.lists[1].refused, "A14 → A15: the owner says no, and the system finds that another list is left")
  await act("hr", no, "A15", 0)
  d = await at(no, "A09")
  check(d.lists[1].refused && !d.lists[1].usable && d.lists.find((l) => l.best)?.agency === first && refused(await act("hr", no, "A09", null, { list: second }), "list_unusable"), "the refused list is not offered again")
  await act("hr", no, "A09", null, { list: first })

  // A22 → B05 → B06: the board's own criteria mark and rank the applicants
  d = await at(no, "A22")
  check(refused(await act("board", no, "A22", null, { criteria: "ความรู้:50|บุคลิกภาพ:40", pass: "60" }), "criteria_rule") && refused(await act("board", no, "A22", null, { criteria: "ความรู้:60|บุคลิกภาพ:40", pass: "0" }), "criteria_rule"), "A22: criteria that do not add up to 100, or a pass mark of nothing, are refused")
  check((await act("board", no, "A22", null, { method: "สัมภาษณ์", criteria: "ความรู้:60|บุคลิกภาพ:40", pass: "70" })).status === 204, "A22: the board's own criteria are kept")
  d = await at(no, "B05")
  const sheet = d.active[0].sheet
  check(sheet.pass === 70 && sheet.criteria.map((c) => `${c.name} ${c.full}`).join() === "ความรู้ 60,บุคลิกภาพ 40" && sheet.rows.length === 9 && sheet.rows.every((r) => r.marks.length === 2 && r.marks.every((m, i) => m <= sheet.criteria[i].full)), "B05: the sheet has the board's criteria and opens with a mark for every applicant")
  const marks = Object.fromEntries(sheet.rows.map((r, i) => [`m${r.no}`, `${60 - i * 3},${40 - i * 2}`]))
  check(refused(await act("board", no, "B05", null, { ...marks, m1: "61,40" }), "marks_rule") && refused(await act("board", no, "B05", null, { m1: "60,40" }), "marks_rule"), "B05: a mark over the criterion's full one, and a sheet half filled, are refused")
  check((await act("board", no, "B05", null, { ...marks, m1: "36,34", m9: "60,39" })).status === 204, "B05: the marks given are kept")
  await act("hr", no, "B06")
  d = await detail(no)
  const ranked = d.candidates.filter((c) => c.rank).sort((a, b) => a.rank - b.rank)
  check(ranked[0].no === 9 && ranked.every((c, i) => c.score >= 70 && (!i || c.score <= ranked[i - 1].score)) && d.candidates.filter((c) => c.score !== null && c.score < 70).every((c) => c.rank === null) && ranked.at(-1).no === 7, "B06: ranked by those marks, nobody under the pass mark among them")

  // B10 and B16: five conditions before the call, six on the day; whoever has lost the right has the cause on record
  d = await at(no, "B10")
  s = d.active[0]
  check(s.finding.lines.length === 5 && s.finding.lines.every((l) => l.ok) && s.finding.propose === 0, "B10: the first check compares five conditions")
  check(refused(await act("owner", no, "B10", 1, {}), "reason_required"), "B10: saying the right is lost, against the system, owes the cause")
  const cause = s.choices[1].fields[0].options[2]
  check((await act("owner", no, "B10", 1, { cause })).status === 204 && (await detail(no)).log[0].data.some((x) => x.value === cause), "B10: with a cause it is recorded")
  const run = await walk(no, { until: (x) => x.tokens.includes("B16") })
  s = run.detail.active[0]
  check(s.finding.lines.length === 6 && s.finding.lines[0].label.includes("รายงานตัว"), "B16: the second check compares six, the reporting itself among them")
  const calls = run.detail.log.filter((e) => e.box === "B10").map((e) => e.title)
  check(new Set(calls).size === calls.length && ranked.slice(0, calls.length).every((c) => calls.some((t) => t.includes(c.name))), "the history names the person each check was about, not the one called now")
  check((await act("hr", no, "A03", 0)).json.code === "step_not_waiting", "a step already taken is refused as such")
  const end = await walk(no, {})
  check(end.detail.status === "closed" && end.detail.appointee, "and the case runs to its end with someone appointed")
  check(end.detail.outcome.note.includes("ผ่านการทดลองปฏิบัติหน้าที่ราชการแล้ว") && !/Phase|Module|→/.test(end.detail.outcome.note), "a closed case says in plain words what it came to, whichever branch closed last")

  // nobody reaches the pass mark: nothing to check, nothing to ask, and the choice of a channel says why it is back
  const none = await open("225")
  await at(none, "A22")
  await act("board", none, "A22", null, { criteria: "ความรู้:100", pass: "100" })
  d = await at(none, "B10")
  s = d.active[0]
  check(d.candidates.every((c) => c.rank === null) && s.choices[0].blocked && !s.choices[1].fields.length && s.finding.propose === 1, "nobody passed: B10 has one answer left and asks no cause")
  d = await at(none, "A05")
  check(d.active[0].facts.some((f) => f.value.includes("ไม่มีผู้ผ่านเกณฑ์")), "back at A05, the step says how the last round ended")
})

await scenario("24. เรื่องที่จบแล้วเปลี่ยนผังและทะเบียนประวัติ (24 ธ.ค. 2569): รับโอน ย้ายสับเปลี่ยน โอนออก ลาออก · ตำแหน่งที่กันไว้ให้การโอนย้าย · วันขอลาออกและการยับยั้ง", async () => {
  const again = () => call("hr", "POST", "/demo/reset")
  const posts = async () => (await call("hr", "GET", "/org/positions")).json
  const held = async () => (await posts()).filter((p) => p.occupant).length
  const seatOf = async (id) => (await posts()).find((p) => p.occupant?.id === id)
  const lastLine = async (id) => (await person(id)).ledger[0]
  const theirs = async (sys, kind) => (await call("hr", "GET", `/work/${sys}`)).json.items.find((i) => i.kind === kind)

  // ── a transfer in: the post is shown beside the work, kept once approved, and filled at the end
  await again()
  const before = await held()
  const inn = await theirs("relocate", "incoming")
  const shown = (await call("hr", "GET", `/work/relocate/${inn.no}`)).json.seat
  check(inn.post === "225" && shown?.no === "225" && shown.open && shown.unit === "ฝ่ายบัญชี", `the list and the page of ${inn.no} name the post it is for (${shown?.no}, ${shown?.title})`)
  await finish("relocate", inn.no, { stop: "T13" })
  const kept = await position("225")
  check(kept.heldFor === inn.no && kept.vacancy === "blocked" && kept.blockKind === "move" && !kept.occupant, "once approved, the post is kept for the person who is coming")
  const [toRecruit, toFund] = await Promise.all([call("div", "POST", "/recruitment/cases", { positionNo: "225" }), call("hr", "POST", "/org/positions/225/fund")])
  check(toRecruit.status === 409 && toRecruit.json.title.includes(inn.no) && toFund.status === 409 && toFund.json.code === "post_kept", `a post kept cannot be recruited for or opened (${toFund.json?.title})`)
  const came = await finish("relocate", inn.no)
  const newcomer = came.outcome.links?.find((l) => l.href.startsWith("/people/"))?.href.split("/").pop()
  check(came.status === "done" && (await seatOf(newcomer))?.no === "225" && (await position("225")).heldFor === null && (await held()) === before + 1, `the newcomer holds post 225, and the office has one person more (${before} → ${before + 1})`)
  check((await lastLine(newcomer)).type === "รับโอน" && (await person(newcomer)).status === "รับราชการ", "their record begins with the transfer in")

  // ── a post put up for recruitment meanwhile cannot be approved for a transfer
  await again()
  const late = (await call("hr", "POST", "/work/relocate", { kind: "incoming", values: {}, choice: "การโอน (ภายนอกกรม)" })).json.no
  await finish("relocate", late, { stop: "T04" })
  const pick = (await call("hr", "GET", `/work/relocate/${late}`)).json.tasks[0].fields.find((f) => f.empty)
  const wanted = pick.options.find((o) => !o.includes("225"))
  await finish("relocate", late, { stop: "T12", over: { [pick.key]: wanted } })
  const no = /เลขที่ (\S+)/.exec(wanted)[1]
  check((await call("div", "POST", "/recruitment/cases", { positionNo: no })).status === 201 && (await call("head", "POST", `/work/relocate/${late}/act`, { box: "T12", choice: "อนุมัติ" })).json?.code === "post_taken", `post ${no} went to recruitment first, so the transfer to it is refused (post_taken)`)

  // ── a move within the office: two people change places
  await again()
  const request = async (values = {}) => {
    const f = (await call("emp", "GET", "/work/relocate/form/request")).json.first.fields
    return (await call("emp", "POST", "/work/relocate", { kind: "request", personId: "p05", values: Object.fromEntries(f.map((x) => [x.key, values[x.key] ?? (x.value || answerTo(x))])) })).json.no
  }
  const old = await seatOf("p05")
  const swapped = await finish("relocate", await request(), { choose: { T02: "การย้าย (ภายในกรม)" } })
  const now = await seatOf("p05")
  const other = (await position(old.no)).occupant
  check(swapped.status === "done" && now.no !== old.no && now.fullTitle === old.fullTitle && other && other.id !== "p05" && (await held()) === before, `a swap: p05 goes from post ${old.no} to ${now.no}, its holder comes to ${old.no}, and nobody is lost`)
  check((await lastLine("p05")).type === "ย้าย" && (await lastLine(other.id)).type === "ย้าย", "both records have the move")

  // ── a transfer out: the post is vacant and ready, the person starts nothing new here
  await again()
  const wish = (await call("emp", "GET", "/work/relocate/form/request")).json.first.fields.find((f) => f.options.includes("โอนไปส่วนราชการอื่น"))
  const out = await finish("relocate", await request({ [wish.key]: "โอนไปส่วนราชการอื่น" }), { choose: { T02: "การโอน (ภายนอกกรม)", T03: "ส่งโอนออกนอกกรม" } })
  const gone = await person("p05")
  const left = await position(old.no)
  check(out.status === "done" && gone.status === "โอนไปส่วนราชการอื่น" && !left.occupant && left.vacancy === "ready" && (await held()) === before - 1, `a transfer out leaves post ${old.no} vacant and ready to recruit for`)
  const more = await call("hr", "POST", "/work/exit", { kind: "sick", personId: "p05", values: {} })
  check(more.status === 409 && more.json.code === "person_left" && !(await call("hr", "GET", "/work/leave/form/sick")).json.people.some((p) => p.id === "p05"), `nothing new is started about someone gone (${more.json?.title})`)
  const boards = await Promise.all(["time", "leave", "career", "pay", "overtime", "relocate", "exit"].map(async (sys) => [sys, await call("emp", "GET", `/boards/${sys}`)]))
  check(boards.every(([, r]) => r.status === 200 && JSON.stringify(r.json).includes("โอนไปส่วนราชการอื่น") && !/undefined|NaN/.test(JSON.stringify(r.json))), "their own pages say so and still open")

  // ── a resignation: the day asked for, held back within its limit, and the end
  await again()
  const f = (await call("emp", "GET", "/work/exit/form/resign")).json.first.fields
  const [DAY, SOON] = ["วันขอลาออก", "เหตุผลเมื่อยื่นน้อยกว่า 30 วัน"]
  const resign = (day, soon = "") => call("emp", "POST", "/work/exit", { kind: "resign", personId: "p05", values: { ...Object.fromEntries(f.map((x) => [x.key, x.value || answerTo(x)])), [DAY]: day, [SOON]: soon } })
  const [yesterday, hasty] = [await resign(fromToday(-1)), await resign(fromToday(10))]
  check(yesterday.json?.code === "exit_day" && hasty.json?.code === "exit_notice", `a resignation is not for a day past, and says why within 30 days (${hasty.json?.title})`)
  const asked = fromToday(60)
  const ex = (await resign(asked)).json.no
  await finish("exit", ex, { choose: { A04: "ระบุ", A09: "ยับยั้ง" }, stop: "A10" })
  const [until, why] = ["ยับยั้งถึงวันที่", "เหตุผลที่ยับยั้ง"]
  const hold = (day) => call("head", "POST", `/work/exit/${ex}/act`, { box: "A10", values: { [until]: day, [why]: "ต้องส่งมอบงานโครงการสำคัญ" } })
  check((await hold(fromToday(160))).json?.code === "hold_limit" && (await hold(fromToday(100))).status === 204, "it may be held back, for 90 days past the day asked at the most")
  const end = await finish("exit", ex, { choose: { A14: "ไม่ถอน", F07: "ไม่อุทธรณ์" } })
  check(end.status === "done" && (await person("p05")).status === "ออกจากราชการ" && !(await position(old.no)).occupant && (await lastLine("p05")).type === "ออกจากราชการ", `the person has left and post ${old.no} is vacant (${end.outcome.title})`)

  // ── an officer writes down a letter sent on paper: a day where the letter names one, none where it does not
  await again()
  const paper = await theirs("exit", "resign")
  check(paper.person.id !== "p05", `the resignation seeded is another person's (${paper.person.name})`)
  await finish("exit", paper.no, { choose: { A04: "ไม่ระบุ" }, stop: "A06" })
  const note = (await call("hr", "GET", `/work/exit/${paper.no}`)).json.tasks.find((t) => t.box === "A06")
  const told = note?.fields.find((x) => x.options.length)
  const write = (way, day) => call("hr", "POST", `/work/exit/${paper.no}/act`, { box: "A06", choice: note.choices[0], values: { ...Object.fromEntries(note.fields.filter((x) => x.kind !== "auto").map((x) => [x.key, x.value || answerTo(x)])), [told.key]: told.options[way], [DAY]: day } })
  check(note?.mine && (await write(0, "")).json?.code === "exit_day" && (await write(1, asked)).json?.code === "exit_day" && (await write(0, asked)).status === 204, "สบค. records the letter for its owner, with a day only where it names one")
})

await scenario("25. ข้อเท็จจริงเดียวกันอ่านได้ตรงกันทุกหน้า (24 ธ.ค. 2569): รอบเลื่อนเงินเดือนกับคำสั่ง · ชื่อแผนอัตรากำลัง · งานตัวอย่างของแต่ละคน · ก้าวต่อไปกับหน้าความก้าวหน้า · ทักษะ · วันนี้ใครขาด ลา มาสาย · ไม่มีรหัสของผังบนจอ", async () => {
  await call("hr", "POST", "/demo/reset")
  const get = async (role, path) => (await call(role, "GET", path)).json
  const blocks = async (role, sys) => (await get(role, `/boards/${sys}`)).blocks.map((b) => b.block)

  // the round of raises: who may have one on the overview, and how many the order names
  const round = (await get("hr", "/work/pay")).items.find((i) => i.waiting.some((w) => w.box === "A15"))
  const captions = (await blocks("hr", "pay")).find((b) => b.kind === "steps").items.map((i) => i.caption ?? "")
  const [all, may, not] = [captions[0], ...captions[1].split(" · ")].map((t) => Number(/\d+/.exec(t)[0]))
  const order = (await get("hr", `/work/pay/${round.no}`)).tasks.flatMap((t) => t.docs).find((d) => d.label === "คำสั่งเลื่อนเงินเดือน")
  check(may + not === all && order.body.join(" ").includes(`จำนวน ${may} ราย`) && order.annex.rows.at(-1).join(" ").includes(`รวม ${may} ราย`), `pay: ${may} of ${all} people may be raised, ${not} not, and the order names ${may}`)

  // two plans of one year are told apart by their names; the form asks for a year, a division and a kind of staff from lists
  const plans = (await get("hr", "/work/workforce")).items.map((i) => i.title)
  check(new Set(plans).size === plans.length && plans.every((t) => /ปีงบประมาณ 25\d\d/.test(t)), `workforce: ${plans.join(" / ")}`)
  const w01 = (await get("hr", "/work/workforce/form/plan")).first.fields
  check(w01.length === 3 && w01.every((x) => x.kind === "select" && x.options.length > 1), "workforce: a plan is set up from three lists")

  // the demo's work is spread over the office: the demo's own person apart, nobody has two matters under way
  const SYSTEMS = ["develop", "probation", "hipps", "pay", "discipline", "grievance", "appeal", "time", "leave", "career", "qual", "decor", "exit", "workforce", "relocate", "overtime"]
  const lists = await Promise.all(SYSTEMS.map(async (sys) => [sys, (await get("hr", `/work/${sys}`)).items]))
  const about = lists.flatMap(([, items]) => items).filter((i) => i.person).map((i) => i.person.id)
  const twice = about.filter((id, i) => id !== "p05" && about.indexOf(id) !== i)
  check(twice.length === 0 && about.filter((id) => id === "p05").length < about.length / 2, `the demo's work is about ${new Set(about).size} people, ${about.filter((id) => id === "p05").length} of ${about.length} matters about its own person`)

  // no code of the flow's drawing in what a screen says; the law's own numbers stay
  const CODE = /(?<![A-Za-z.])(?:Module|Phase|BitFlow)|(?<![A-Za-z])M\d+(?:\.\d+)?[A-Z]?(?![A-Za-z0-9])|\((?:[A-Z]{1,3}-?\d{1,2}[a-z]?)\)|\(\s*\)/
  const words = lists.flatMap(([, items]) => items.flatMap((i) => [i.title, i.stage, ...i.waiting.map((w) => w.title)]))
  const forms = await Promise.all(lists.flatMap(([sys]) => views(sys)))
  function views(sys) {
    return ALL_ROLES.map(async (role) => {
      const kinds = (await get(role, `/work/${sys}`)).kinds.filter((k) => k.canStart)
      return Promise.all(kinds.map((k) => get(role, `/work/${sys}/form/${k.key}`)))
    })
  }
  const steps = await Promise.all(lists.flatMap(([sys, items]) => items.map((i) => get("hr", `/work/${sys}/${i.no}`))))
  const say = (t) => (t ? [t.title, t.purpose, t.send, ...t.choices, ...t.fields.flatMap((x) => [x.label, x.hint])] : [])
  const read = [...words, ...forms.flat().flatMap((x) => [x.kind.verb, x.kind.hint, ...say(x.first)]), ...steps.flatMap((d) => [...d.tasks.flatMap(say), ...d.log.map((e) => e.title)])].filter(Boolean)
  const odd = [...new Set(read.filter((t) => CODE.test(t)))]
  check(read.length > 500 && odd.length === 0, `${read.length} headlines, sentences, buttons and names of fields hold no code of the drawing (${odd.slice(0, 3).join(" | ") || "none"})`)

  // what is ahead of a person reads the same on their profile and on the career page, and the plan it leads to is chosen from the same skills
  const rows = (await blocks("hr", "career"))[0].rows
  const some = rows.filter((_, i) => i % 9 === 0)
  const ahead = await Promise.all(some.map((r) => get("hr", `/boards/career/person/${r.id}`)))
  check(some.every((r, i) => ahead[i]?.next?.level === r.group && ahead[i].sides.filter((x) => x.ok).length === r.asks.filter((x) => x.ok).length && ahead[i].action?.href === r.action?.href), `career: ${some.length} of ${rows.length} rows say the same as the person's own profile`)
  const [mine, plan] = [await get("emp", "/boards/career/person/p05"), (await get("emp", "/perf/gap/p05")).plan]
  const short = mine.skills.rows.filter((x) => x.has < x.need).map((x) => x.name)
  check(short.length > 0 && plan.ahead === mine.skills.level && plan.skills.filter((x) => x.next).map((x) => x.name).join() === short.join() && plan.picked.join() === short.slice(0, 2).join(), `the plan opens with what the profile says is still to build for ระดับ${plan.ahead}: ${short.join(", ")}`)
  const division = new Set((await blocks("div", "career"))[0].rows.map((r) => r.id))
  const outsider = rows.find((r) => !division.has(r.id)).id
  check((await call("emp", "GET", `/boards/career/person/${outsider}`)).status === 404 && (await call("div", "GET", `/boards/career/person/${outsider}`)).status === 404, "career: a civil servant opens their own only, a director their division's")

  // searching by skill: a few buttons, a page of people and the full count
  const [talent, whole] = [await get("hr", "/insight/talent?limit=24"), await get("hr", "/insight/talent")]
  const buttons = talent.skillCounts.filter((x) => x.button)
  check(talent.hits.length === 24 && talent.total === whole.hits.length && buttons.length > 0 && buttons.length <= 10, `talent: ${buttons.length} buttons, the first 24 of ${talent.total} people`)

  // who is away today and what was paid last, on the executive's page as on the pages they come from
  const [today, board] = [await get("hr", "/boards/time/today"), (await blocks("hr", "time"))[0]]
  const figure = (label) => Number(board.items?.find((i) => i.label === label)?.value ?? 0)
  const group = (label) => today.groups.find((g) => g.label.includes(label))?.rows.length ?? 0
  check(today.off || (group("มาสาย") === figure("มาสายวันนี้") && group("ยังไม่ลงเวลา") === figure("ยังไม่ลงเวลาเข้า") && today.came === figure("ลงเวลาเข้าแล้ว")), `today: ${group("มาสาย")} late and ${group("ยังไม่ลงเวลา")} not stamped in on both pages`)
  const paid = await get("hr", "/boards/pay/last")
  const salaries = (await blocks("hr", "pay"))[0].items.find((i) => i.label.startsWith("เงินเดือนรวม")).value
  check(paid.parts.reduce((n, p) => n + p.amount, 0) === paid.total && paid.parts[0].amount.toLocaleString("en-US") === salaries, `paid last: ${paid.month}, its parts add up and the salaries are the pay page's (${salaries})`)

  // each system in stages: every matter stands in one of them, and a role sees names of its own people only
  for (const sys of ["hipps", "discipline", "develop", "grievance", "appeal"]) {
    const [office, division, own] = (await Promise.all(["hr", "div", "emp"].map((r) => blocks(r, sys)))).map((b) => b.find((x) => x.kind === "stages"))
    const items = lists.find(([x]) => x === sys)[1].filter((i) => i.status === "open" && i.person)
    const count = (b) => b.items.reduce((n, i) => n + i.count, 0)
    check(office.items.length === 3 && count(office) === items.length && count(division) <= count(office), `${sys}: ${items.length} matters under way stand in its three stages (${office.items.map((i) => i.count).join(" + ")})`)
    check(own.items.flatMap((i) => i.rows).every((r) => r.person?.id === "p05"), `${sys}: the civil servant reads no name but their own`)
  }
  // a paper is signed by the person who holds the post in the chart
  const [secretary, deputy] = (await Promise.all(["1", "2"].map(position))).map((p) => p.occupant.name)
  const letter = (await get("hr", `/work/exit/${lists.find(([x]) => x === "exit")[1].find((i) => i.kind === "resign").no}`)).tasks.flatMap((t) => t.docs).flatMap((d) => d.boxes ?? [])
  await walk("R002", { until: (x) => x.tokens.includes("A12") })
  const asking = (await detail("R002")).active[0].task.docs.find((d) => d.form === "letter")
  check(letter.some((b) => b.signer === "ปลัดกระทรวงการคลัง" && b.signerName === secretary) && asking.signer.startsWith("รองปลัดกระทรวงการคลัง") && asking.signerName === deputy, `papers are signed by who holds the post in the chart (${secretary}, ${deputy})`)
  // who retires within two years: as many names as the figures say, whole in the address of the full list
  const exit = await blocks("hr", "exit")
  const due = exit[0].items.filter((i) => i.label.startsWith("เกษียณอายุราชการ")).reduce((n, i) => n + Number(i.value), 0)
  const people = exit.find((b) => b.kind === "people")
  check(people.rows.length === due, `exit: ${due} people retire within two years, each by name`)
})

await scenario("26. เสนอคนเข้าตำแหน่งได้ตั้งแต่ 50% · เรื่องที่ร้องเรียนเลือกจากรายการและเอกสารพูดเรื่องนั้น (24 ธ.ค. 2569)", async () => {
  await call("hr", "POST", "/demo/reset")
  const board = (await call("hr", "GET", "/insight/matching?position=502")).json
  const [low, fit] = [board.candidates.find((c) => c.score < 50), board.candidates.find((c) => c.score >= 50)]
  const nominate = (c) => call("hr", "POST", "/insight/matching/nominations", { positionNo: "502", key: c.key })
  const refused = await nominate(low)
  check(refused.status === 422 && refused.json.code === "match_too_low" && low.tier === "weak", `${low.name} fits the post by ${low.score}% and may not be offered it (${refused.json?.title})`)
  check([200, 201, 204].includes((await nominate(fit)).status), `${fit.name}, by ${fit.score}%, may`)

  const form = (await call("div", "GET", "/work/discipline/form/case")).json
  const accuse = (subject) => call("div", "POST", "/work/discipline", { kind: "case", personId: "s040", values: subject ? { [form.about.key]: subject } : {} })
  check(form.about.options.length > 5 && (await accuse()).json?.code === "about_required" && (await accuse("เรื่องที่ไม่มีในรายการ")).json?.code === "about_required", `a complaint says what it is about, from the list of ${form.about.options.length}`)
  // the superior's report of the same person says what each of two complaints is about
  const report = async (subject) => {
    const no = (await accuse(subject)).json.no
    await finish("discipline", no, { stop: "A05" })
    const d = (await call("div", "GET", `/work/discipline/${no}`)).json
    return { about: d.about, text: d.tasks.flatMap((t) => t.docs).flatMap((x) => x.body).join(" ") }
  }
  const [orders, late] = [await report("ไม่ปฏิบัติตามคำสั่งผู้บังคับบัญชา"), await report("ไม่มาปฏิบัติราชการโดยไม่ยื่นใบลา")]
  check(orders.about === "ไม่ปฏิบัติตามคำสั่งผู้บังคับบัญชา" && orders.text.includes("หนังสือสั่งการ") && !late.text.includes("หนังสือสั่งการ") && late.text.includes("บันทึกเวลาปฏิบัติราชการ"), `the page and its report are about ${orders.about}, and another complaint's about ${late.about}`)
})

const reset = await call("hr", "POST", "/demo/reset")
console.log(`\ndemo data reset: ${reset.status === 204 ? "done" : `failed (${reset.status})`}`)
check((await call("hr", "GET", "/profile/upkeep")).json.length === 0, "a reset clears the upkeep items too")
check((await call("hr", "GET", "/work/grievance")).json.items.length === 1, "a reset seeds the seven systems' demo work again")
console.log(`${failed ? `${failed} CHECK(S) FAILED` : "ALL CHECKS PASSED"} · ${checks} checks`)
process.exit(failed ? 1 : 0)
