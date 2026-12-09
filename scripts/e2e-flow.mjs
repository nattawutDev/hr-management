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
  check(!post.occupant && post.caseNo === null, "post 422 is vacant again and free for a new case")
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
  check(hub.totals.vacant === hub.vacancies.length && hub.totals.recruiting + hub.totals.idle === hub.totals.vacant, "the hub's figures add up to its table of vacant posts")
  check(hub.vacancies.every((v) => (v.channel === null) === (v.ref === null)) && !hub.vacancies.some((v) => ["202", "402", "502"].includes(v.position.no)), "posts filled through the channels have left the hub's table")
})

const reset = await call("hr", "POST", "/demo/reset")
console.log(`\ndemo data reset: ${reset.status === 204 ? "done" : `failed (${reset.status})`}`)
console.log(`${failed ? `${failed} CHECK(S) FAILED` : "ALL CHECKS PASSED"} · ${checks} checks`)
process.exit(failed ? 1 : 0)
