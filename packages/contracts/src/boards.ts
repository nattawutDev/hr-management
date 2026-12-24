import type { LaneKey } from "./index"

/**
 * The figures shown above the list of a system of the work engine, for the six systems built on 21 Dec 2026 night
 * (the lead: "เน้น UX ที่ดี เพื่อใช้งาน present เป็นหลัก"). A board is a few blocks of a small set of kinds, so the API
 * says what to show and the web draws every kind one way. What the blocks count is partly the system's own work and
 * partly invented (time stamps, leave taken, eligibility): the API marks which in its code.
 */
export type BoardTone = "ok" | "warn" | "danger" | "info" | "neutral"

export interface BoardPersonDto {
  id: string
  name: string
  photo: string | null
  /** The post and unit, in one line. */
  title: string
}

export interface BoardFigureDto {
  label: string
  value: string
  unit?: string
  caption?: string
  tone?: BoardTone
  tip?: string
  /** Against the month before, worded and coloured by the API ("▲ 2 จากเดือนก่อน"); the lead's reference of 22 Dec 2026. */
  delta?: { text: string; tone: BoardTone }
  /** Where what is counted is dealt with, under the value: a page, or a list of this very board ("#ready"). */
  link?: { label: string; href: string }
}

/** A bar of `bars`; with `href` its row opens the page behind it. */
export interface BoardBarDto {
  label: string
  value: number
  caption?: string
  tone?: BoardTone
  href?: string
}

/**
 * A row of `list`. `note` is a line of its own in full ink (why a post is closed). `action` is a button at the row's end
 * when it moves the work on (`main`), else a link under the row's words.
 */
export interface BoardListRowDto {
  person?: BoardPersonDto
  title: string
  sub: string
  note?: string
  tag?: { text: string; tone: BoardTone }
  href?: string
  action?: { label: string; href: string; main?: boolean }
}

/**
 * A day of one person's time: minutes after midnight, null where nothing was stamped. `code` is the time system's
 * result (P, PL, PE, MI, MO, LV, OD, NOW, WAIT), HD a weekend, PH a public holiday (its name in `name`), FUT a working
 * day still ahead.
 */
export interface BoardDayDto {
  date: string
  code: string
  name: string
  tone: BoardTone
  in: number | null
  out: number | null
  /** How the time was stamped, or why there is none. */
  note: string
  /** What the day came to, as a chip at its end ("สาย 17 นาที", "อนุญาตแล้ว"). */
  tag?: { text: string; tone: BoardTone }
  /** A piece of work about the day: a request to correct its time, a leave request waiting for it. */
  mark?: { text: string; tone: BoardTone; href: string }
}

/** A cell of a row of people; `pill` draws it as a chip, else as text in the tone. */
export interface BoardCellDto {
  text: string
  tone?: BoardTone
  tip?: string
  pill?: boolean
}

export type BoardBlock =
  /** One thing that matters most now, large, with a few facts and one action. */
  | { kind: "spot"; eyebrow: string; title: string; value: string; unit?: string; caption: string; tone: BoardTone; facts: { label: string; value: string }[]; action?: { label: string; href: string } }
  | { kind: "figures"; title?: string; items: BoardFigureDto[] }
  /** Amounts against a limit (days of leave, years in a level). */
  | { kind: "meters"; title: string; subtitle?: string; items: { label: string; used: number; total: number; unit: string; caption: string; tone: BoardTone }[] }
  /** A path walked in order: what is done, where it is now, what comes next; a value per step makes it a funnel. */
  | { kind: "steps"; title: string; subtitle?: string; items: { label: string; caption?: string; value?: string; state: "done" | "now" | "next" }[] }
  /** `first`: how many rows show before the reader asks for the rest. */
  | { kind: "people"; title: string; subtitle?: string; columns: string[]; rows: { person: BoardPersonDto; cells: { text: string; tone?: BoardTone; tip?: string }[]; progress?: { pct: number; label: string; tone: BoardTone }; href?: string }[]; first?: number; foot?: string }
  /**
   * Everyone the role looks after, searched, filtered and sorted in the browser (the list kit of 22 Dec 2026); a row
   * opens the person (`href`). `cells` follow `columns`; `facets` are what `filters` pick by; `sort` by column key.
   */
  | { kind: "roster"; title: string; subtitle?: string; columns: { key: string; label: string; sort?: boolean }[]; rows: { person: BoardPersonDto; href: string; cells: BoardCellDto[]; facets: Record<string, string>; sort: Record<string, number | string> }[]; filters: { key: string; label: string; order?: string[] }[]; search: string; unit: string }
  /** One person's days as bars on the hours of a day; `now` is the present minute when the last day is today. */
  /** Newest day first; `lunch` is drawn as a break in the bar; `more` links to the whole month and the months before. */
  | { kind: "days"; title: string; subtitle?: string; axis: { from: number; to: number }; round: { from: number; to: number }; lunch: { from: number; to: number }; days: BoardDayDto[]; legend: { code: string; name: string; tone: BoardTone }[]; now?: number; today: string; more?: { label: string; href: string } }
  /** `then` is a second, smaller chart of the same unit under the first, on the same card. */
  | { kind: "bars"; title: string; subtitle?: string; unit: string; items: BoardBarDto[]; then?: { title: string; subtitle?: string; items: BoardBarDto[] } }
  /** `anchor` lets a figure lead to the list (`#ready`); `first`, how many rows show before the reader asks for the rest. */
  | { kind: "list"; title: string; subtitle?: string; anchor?: string; rows: BoardListRowDto[]; first?: number; unit?: string; empty: string }
  /**
   * Figures as cards of their own, each with an icon and its change against the month before as a chip (the lead's
   * reference of 22 Dec 2026 for ค่าล่วงเวลา, a workforce-cost overview).
   */
  | { kind: "stats"; items: (BoardFigureDto & { icon: BoardIcon })[] }
  /**
   * An amount month by month across a year, against each month's limit when there is one: the limit a light bar, the
   * amount a dark one inside it, this month's name in bold, the months ahead the limit only. `value` and `limit` head it
   * ("1,234,500" / "1,500,000"); `tip` says a month in words.
   */
  | { kind: "trend"; title: string; subtitle?: string; value: string; limit?: string; unit: string; caption?: string; months: { label: string; value: number | null; limit?: number; now?: boolean; tip: string }[]; legend: { value: string; limit?: string } }
  /** What the role should look at, a line each: a dot in its tone, the line with `strong` in bold, a button to it. */
  /**
   * People to pick as cards, by unit, and each one picked as the fiscal year's months so far: what they were paid and
   * what it is made of (the lead's reference of 22 Dec 2026 for บริหารวงเงินและค่าตอบแทน, a staff picker above a resource
   * grid; opened by salary, overtime and the rest since 24 Dec). `pay` is keyed by the person's id, a value a month.
   * Nobody is picked at first; a block that is not `pickable` shows everyone in it (the civil servant's own year).
   */
  | { kind: "payroll"; title: string; subtitle?: string; year: string; units: { id: string; name: string; count: number }[]; people: BoardPayeeDto[]; pickable: boolean; months: { label: string; full: string; now?: boolean }[]; pay: Record<string, { salary: number; ot: number; other: number }[]> }
  /**
   * A card at the left that stays, and one opening a row at its right: a large name, a line of facts, what it asks with
   * a tick on what is met, one button (the lead's reference of 22 Dec 2026 for เส้นทางความก้าวหน้าทางอาชีพ, a careers page).
   * A row is a post the person can move up to, or a person who can move up. `about.groups` (the levels to aim at) and
   * `tabs` narrow the rows in the browser; with neither the list shows whole. `about.lists` says the criteria in full,
   * those the system has checked (`done`) apart from those left to people (HiPPS, 24 Dec 2026).
   */
  | { kind: "openings"; title: string; subtitle?: string; about: { label: string; text?: string; person?: BoardPersonDto & { post: string; unit: string }; facts?: { label: string; value: string }[]; action?: { label: string; href: string }; groups?: { key: string; label: string; hint: string }[]; lists?: { label: string; done: boolean; items: string[] }[] }; tabs?: { key: string; label: string }[]; search?: string; unit?: string; rows: BoardOpeningDto[]; empty: string }
  | { kind: "alerts"; title: string; rows: { tone: BoardTone; text: string; strong?: string; action?: { label: string; href: string } }[]; empty: string }
  /**
   * The stages of a path side by side, each with how many are in it and who they are (the meeting of 22 Dec 2026, of
   * HiPPS and วินัย: the first page is to say who is at which stage). `unit` counts them ("คน", "เรื่อง").
   */
  | { kind: "stages"; title: string; subtitle?: string; unit: string; items: BoardStageDto[] }

/** A stage of `stages`. */
export interface BoardStageDto {
  label: string
  /** What is done in it, in one line. */
  caption: string
  count: number
  rows: BoardStageRowDto[]
  /** Said where the rows would be when there are none: nobody is in it, or the reader is told the number only. */
  empty: string
}

/** A piece of work in a stage: whom it is about, the step it waits at and whose turn that is. */
export interface BoardStageRowDto {
  person?: BoardPersonDto
  title: string
  /** What it is about, when its kind says ("ประมาทเลินเล่อในหน้าที่ราชการ"). */
  about?: string
  step: string
  lane: LaneKey
  laneName: string
  /** The step is the reader's to do. */
  mine: boolean
  href: string
}

/** A person of `payroll`. */
export interface BoardPayeeDto extends BoardPersonDto {
  post: string
  unit: string
  /** The division the card is filed under. */
  unitId: string
  /** What the other items of their pay are ("เงินประจำตำแหน่ง"), when they have any. */
  other?: string
  /**
   * Pay that is due and not paid yet: a raise in force whose money has not come. `since` ("ต.ค. 2569") may lie before the
   * fiscal year shown; `months` counts up to this one, `amount` is a month's, `total` both together. Never part of `pay`.
   */
  owed?: { since: string; months: number; amount: number; total: number }
}

/** A row of `openings`. */
export interface BoardOpeningDto {
  id: string
  /** Whom the row is about; none when the row is a post. */
  person?: BoardPersonDto
  title: string
  tag?: { text: string; tone: BoardTone }
  /** Short facts on one line, a dot between them. */
  meta: string[]
  /** What the level asks, and what the person has for it (`has`); `ok` when it is met. */
  asks: { text: string; has?: string; ok: boolean }[]
  /** The row's one button; `main` when it moves the work on, plain when it only opens it. */
  action?: { label: string; href: string; main?: boolean }
  /** Said in the button's place when there is nothing to press. */
  note?: string
  group?: string
  tab?: string
}

/** The icon of a card of `stats`, by what it counts. */
export type BoardIcon = "money" | "clock" | "people" | "alert" | "calendar" | "check"

/** `size` is how many of the board's three columns a block takes on a wide screen. */
export interface BoardDto {
  blocks: { size: 1 | 2 | 3; block: BoardBlock }[]
}

/**
 * One person's month of time and leave, opened beside the time or leave page from a row of people (the lead's reference
 * of 22 Dec 2026, an attendance screen whose list opens a person in a side panel: their figures against the month
 * before, then each day as a bar of its parts). `GET /boards/time/person/:id?month=2026-12`.
 */
export interface PersonMonthDto {
  person: BoardPersonDto & { post: string; unit: string }
  /** Where the person is in the list the role looks after (the order of today's roster), and the people either side. */
  at: { index: number; total: number; prev: string | null; next: string | null }
  /** `key` is "2026-12"; `prev` and `next` are the months that may be opened, null at either end. */
  month: { key: string; label: string; prev: string | null; next: string | null; upTo: string }
  figures: BoardFigureDto[]
  axis: { from: number; to: number }
  round: { from: number; to: number }
  lunch: { from: number; to: number }
  /** Every day of the month, newest first: days off included, the days after today without a stamp. */
  days: BoardDayDto[]
  now?: number
  /** Today in Bangkok, "2026-12-22". */
  today: string
  legend: { code: string; name: string; tone: BoardTone }[]
  /** Requests to correct this person's time that are still open. */
  fixes: { no: string; title: string; href: string }[]
  /** The work the role may start about this person here ("ยื่นแก้ไขเวลาแทน" for สบค., "ขอแก้ไขเวลา" for the owner). */
  start: { label: string; href: string } | null
  /** Whether the person is the one asking (the civil servant's own month). */
  self: boolean
}

/**
 * What is ahead of one person, the part "ก้าวต่อไป" of their profile (the meeting of 16 Dec 2026: the profile told only
 * the past). What it says of the post, the sides and the request is the career page's, worked out by the same functions.
 * `GET /boards/career/person/:id`.
 */
export interface CareerAheadDto {
  /** The levels of the person's line, lowest first; empty for a post filled by selection (อำนวยการ, บริหาร). */
  ladder: { level: string; at: "done" | "now" | "next" | "later" }[]
  /** The post one level up, and how many the office has and has vacant; null at the top. */
  next: { level: string; post: string; posts: string[] } | null
  tag: { text: string; tone: BoardTone } | null
  /** What the level asks, what the person has for it, and, of what is not met, what is still wanting (`lacks`). */
  sides: { text: string; has: string; ok: boolean; lacks?: string }[]
  /** The stage of the request under way, what is waited for, or why nothing is ahead. */
  note: string | null
  /** The career page's button for this person; `main` when it moves the work on. */
  action: { label: string; href: string; main?: boolean } | null
  /**
   * The competencies as the evaluator last levelled them, against what `level` asks: the level ahead, or their own when
   * nothing is. Null when no evaluation has levelled them all yet, or the role may not read them.
   */
  skills: { level: string; round: string; rows: { name: string; has: number; need: number }[] } | null
}

/**
 * Who is absent, on leave or late today, for a card of the executive dashboard (the meeting of 21 Dec 2026): the figures
 * and the people of the time page. `GET /boards/time/today`.
 */
export interface AwayTodayDto {
  /** A weekend or a public holiday: nobody is expected in. */
  off: boolean
  people: number
  /** Stamped in so far, the late ones too. */
  came: number
  /** Away on duty: neither in nor missing. */
  duty: number
  /** `note` is how late, or which leave; `unit` is the person's own. */
  groups: { key: "absent" | "leave" | "late"; label: string; rows: { person: BoardPersonDto; unit: string; note: string }[] }[]
}

/** What was paid last, for a card of the executive dashboard, added up from the pay page. `GET /boards/pay/last`. */
export interface LastPaidDto {
  /** "พฤศจิกายน 2569" */
  month: string
  people: number
  total: number
  /** What it was made of. */
  parts: { label: string; amount: number }[]
  /** The month before it, when the fiscal year has one. */
  before: { month: string; total: number } | null
  /** Raises in force whose money has not come, up to this month; null when nobody is owed. */
  owed: { people: number; amount: number } | null
}
