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
  | { kind: "people"; title: string; subtitle?: string; columns: string[]; rows: { person: BoardPersonDto; cells: { text: string; tone?: BoardTone; tip?: string }[]; progress?: { pct: number; label: string; tone: BoardTone }; href?: string }[]; foot?: string }
  /**
   * Everyone the role looks after, searched, filtered and sorted in the browser (the list kit of 22 Dec 2026); a row
   * opens the person (`href`). `cells` follow `columns`; `facets` are what `filters` pick by; `sort` by column key.
   */
  | { kind: "roster"; title: string; subtitle?: string; columns: { key: string; label: string; sort?: boolean }[]; rows: { person: BoardPersonDto; href: string; cells: BoardCellDto[]; facets: Record<string, string>; sort: Record<string, number | string> }[]; filters: { key: string; label: string; order?: string[] }[]; search: string; unit: string }
  /** One person's days as bars on the hours of a day; `now` is the present minute when the last day is today. */
  /** Newest day first; `lunch` is drawn as a break in the bar; `more` links to the whole month and the months before. */
  | { kind: "days"; title: string; subtitle?: string; axis: { from: number; to: number }; round: { from: number; to: number }; lunch: { from: number; to: number }; days: BoardDayDto[]; legend: { code: string; name: string; tone: BoardTone }[]; now?: number; today: string; more?: { label: string; href: string } }
  | { kind: "bars"; title: string; subtitle?: string; unit: string; items: { label: string; value: number; caption?: string; tone?: BoardTone }[] }
  | { kind: "list"; title: string; subtitle?: string; rows: { person?: BoardPersonDto; title: string; sub: string; tag?: { text: string; tone: BoardTone }; href?: string }[]; empty: string }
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
   * People to pick as cards, by unit, and each one picked as a row of the fiscal year's months, salary and overtime
   * (the lead's reference of 22 Dec 2026 for บริหารวงเงินและค่าตอบแทน, a staff picker above a resource grid). `pay` is
   * keyed by the person's id, a value a month, null for a month ahead; `picked` are the rows shown first.
   */
  | { kind: "payroll"; title: string; subtitle?: string; units: { id: string; name: string; count: number }[]; people: (BoardPersonDto & { post: string; unitId: string })[]; picked: string[]; pickable: boolean; months: { label: string; full: string; now?: boolean }[]; pay: Record<string, ({ salary: number; ot: number } | null)[]> }
  /**
   * A card at the left that stays, and one opening a row at its right: a large name, a line of facts, what it asks with
   * a tick on what is met, one button (the lead's reference of 22 Dec 2026 for เส้นทางความก้าวหน้าทางอาชีพ, a careers page).
   * A row is a post the person can move up to, or a person who can move up. `about.groups` (the levels to aim at) and
   * `tabs` narrow the rows in the browser; with neither the list shows whole.
   */
  | { kind: "openings"; title: string; subtitle?: string; about: { label: string; text?: string; person?: BoardPersonDto & { post: string; unit: string }; facts?: { label: string; value: string }[]; action?: { label: string; href: string }; groups?: { key: string; label: string; hint: string }[] }; tabs?: { key: string; label: string }[]; search?: string; unit?: string; rows: BoardOpeningDto[]; empty: string }
  | { kind: "alerts"; title: string; rows: { tone: BoardTone; text: string; strong?: string; action?: { label: string; href: string } }[]; empty: string }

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
