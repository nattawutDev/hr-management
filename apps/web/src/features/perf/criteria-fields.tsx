import { PERF_LEVEL_NAMES, type PerfCriteriaDto } from "@mofhr/contracts"
import { INPUT } from "./round-nav"
import { DateField } from "@/shared/ui/date-field"
import { Select } from "@/shared/ui/select"

/**
 * KPI-01's inputs: the round, the share of the result of work (70 or more, the rest competencies) and the lowest score
 * of each level (five levels, พอใช้ from 60). The periods of the agreement and of the evaluation once a round exists.
 */
export function CriteriaFields({ fiscalYear, round, c, fixedRound, withDates, disabled = false }: { fiscalYear: number; round: number; c: PerfCriteriaDto; fixedRound: boolean; withDates: boolean; disabled?: boolean }) {
  return (
    <div className="flex flex-col gap-5">
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="text-ink-2 mb-2 text-[14px] font-semibold">รอบการประเมิน</legend>
        <label className="flex flex-col gap-1.5 text-[13.5px]">
          <span className="text-ink-2 font-medium">ปีงบประมาณ (พ.ศ.)</span>
          <input name="fiscalYear" type="number" defaultValue={fiscalYear} readOnly={fixedRound} disabled={disabled} className={INPUT} />
        </label>
        <label className="flex flex-col gap-1.5 text-[13.5px]">
          <span className="text-ink-2 font-medium">รอบที่</span>
          {fixedRound ? (
            <>
              <input type="hidden" name="round" value={round} />
              <input value={round === 1 ? "รอบที่ 1 (1 ต.ค. – 31 มี.ค.)" : "รอบที่ 2 (1 เม.ย. – 30 ก.ย.)"} readOnly disabled className={INPUT} />
            </>
          ) : (
            <Select name="round" defaultValue={String(round)} disabled={disabled} options={[{ value: "1", label: "รอบที่ 1 (1 ต.ค. – 31 มี.ค.)" }, { value: "2", label: "รอบที่ 2 (1 เม.ย. – 30 ก.ย.)" }]} label="รอบที่" className={INPUT} />
          )}
          <span className="text-muted text-xs">ระบบกำหนดวันเริ่มและวันสิ้นสุดของรอบให้ตามรอบที่เลือก</span>
        </label>
      </fieldset>

      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="text-ink-2 mb-2 text-[14px] font-semibold">สัดส่วนคะแนน</legend>
        <label className="flex flex-col gap-1.5 text-[13.5px]">
          <span className="text-ink-2 font-medium">ผลสัมฤทธิ์ของงาน (ร้อยละ)</span>
          <input name="kpiShare" type="number" min={70} max={95} defaultValue={c.kpiShare} disabled={disabled} className={INPUT} />
          <span className="text-muted text-xs">ไม่น้อยกว่าร้อยละ 70 ส่วนที่เหลือเป็นคะแนนสมรรถนะ</span>
        </label>
        <div className="flex flex-col gap-1.5 text-[13.5px]">
          <span className="text-ink-2 font-medium">สมรรถนะ (ร้อยละ)</span>
          <span className="bg-surface-muted text-ink-2 rounded-control px-3 py-2">100 ลบสัดส่วนผลสัมฤทธิ์ (ตอนนี้ {100 - c.kpiShare})</span>
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-ink-2 mb-2 text-[14px] font-semibold">ระดับผลการประเมิน (คะแนนต่ำสุดของแต่ละระดับ)</legend>
        <div className="grid gap-3 sm:grid-cols-5">
          {PERF_LEVEL_NAMES.map((name, i) => (
            <label key={name} className="flex flex-col gap-1.5 text-[13.5px]">
              <span className="text-ink-2 font-medium">{name}</span>
              {i < 4 ? <input name={`m${i}`} type="number" min={0} max={100} defaultValue={c.levels[i]?.min} disabled={disabled} className={INPUT} /> : <span className="bg-surface-muted text-ink-2 rounded-control px-3 py-2">ต่ำกว่าพอใช้</span>}
            </label>
          ))}
        </div>
        <p className="text-muted mt-1.5 text-xs">5 ระดับ เรียงจากสูงไปต่ำ คะแนนต่ำสุดของระดับพอใช้ต้องไม่ต่ำกว่า 60</p>
      </fieldset>

      {withDates ? (
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="text-ink-2 mb-2 text-[14px] font-semibold">ช่วงเวลา</legend>
          {(
            [
              ["agreeFrom", "เริ่มทำข้อตกลง", c.agreeFrom],
              ["agreeTo", "ทำข้อตกลงได้ถึง", c.agreeTo],
              ["evalFrom", "เปิดแบบประเมินสิ้นรอบ", c.evalFrom],
              ["evalTo", "ประเมินได้ถึง", c.evalTo],
            ] as const
          ).map(([name, label, value]) => (
            <label key={name} className="flex flex-col gap-1.5 text-[13.5px]">
              <span className="text-ink-2 font-medium">{label}</span>
              <DateField name={name} defaultValue={value} disabled={disabled} label={label} className={INPUT} />
            </label>
          ))}
        </fieldset>
      ) : null}
    </div>
  )
}
