import { VACANCY_LABEL, type VacancyState } from "@mofhr/contracts"

// The three states of a vacant post, in the colours the whole page uses for them. In a module of its own, not a
// "use client" one: a server page that imports a constant from a client module gets a reference, not the value.
export const VACANCY_TONE: Record<VacancyState, { dot: string; chip: string; label: string; hint: string }> = {
  ready: { dot: "bg-warn-dot", chip: "bg-warn-bg text-warn", label: VACANCY_LABEL.ready, hint: "ว่าง มีงบประมาณ ยังไม่มีการสรรหา เริ่มสรรหาได้" },
  recruiting: { dot: "bg-primary", chip: "bg-info-bg text-primary", label: VACANCY_LABEL.recruiting, hint: "มีงานสรรหา การสอบ หรือการคัดเลือกเดินอยู่" },
  blocked: { dot: "bg-faint", chip: "bg-surface-muted text-ink-2", label: VACANCY_LABEL.blocked, hint: "ไม่มีงบประมาณจ้าง อยู่ระหว่างขอเปลี่ยนตำแหน่ง กันไว้ให้การโอนย้าย หรือยุบเลิกแล้ว" },
}
export const VACANCY_STATES: VacancyState[] = ["ready", "recruiting", "blocked"]
