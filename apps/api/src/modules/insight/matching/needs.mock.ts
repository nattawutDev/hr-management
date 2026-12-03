// [mock] What each line of work asks for, written for the demo. In the real system these would come from the
// position standards (มาตรฐานกำหนดตำแหน่ง) and the office's competency profiles; none of that is in the SA's files.
// Skill names reuse the words of the staff seed (profile.seed.ts) and talent.mock.ts, so the rules can compare them.

export interface Need {
  core: string[]
  plus: string[]
  /** Words that, found in a person's degree, make it fit the line of work. Stems without the final ์: degree names drop it (รัฐศาสตรบัณฑิต). */
  eduKeys: string[]
  education: string
  /** Lines of work close enough that part of the experience carries over. */
  related: string[]
}

export const NEEDS: Record<string, Need> = {
  นักทรัพยากรบุคคล: {
    core: ["บริหารงานบุคคล", "สรรหาและบรรจุ", "ทะเบียนประวัติ", "กฎหมายข้าราชการพลเรือน"],
    plus: ["วางแผนอัตรากำลัง", "ประเมินผลการปฏิบัติราชการ", "วินัยข้าราชการ"],
    eduKeys: ["รัฐประศาสน", "รัฐศาสตร", "บริหาร", "นิติ", "จิตวิทยา"],
    education: "รัฐประศาสนศาสตร์ รัฐศาสตร์ บริหาร นิติศาสตร์ หรือจิตวิทยา",
    related: ["นิติกร", "เจ้าพนักงานธุรการ"],
  },
  เจ้าพนักงานธุรการ: {
    core: ["งานสารบรรณ", "จัดเก็บเอกสาร"],
    plus: ["จัดประชุม", "บริหารงานทั่วไป", "ทะเบียนประวัติ"],
    eduKeys: ["ประกาศนียบัตร", "บัณฑิต"],
    education: "ประกาศนียบัตรวิชาชีพชั้นสูงขึ้นไป",
    related: ["นักทรัพยากรบุคคล", "นักวิชาการพัสดุ"],
  },
  นักวิชาการพัสดุ: {
    core: ["จัดซื้อจัดจ้าง", "บริหารสัญญา", "ทะเบียนพัสดุ"],
    plus: ["ตรวจรับ", "งบประมาณ", "ตรวจร่างสัญญา"],
    eduKeys: ["บัญชี", "บริหาร", "เศรษฐศาสตร", "นิติ"],
    education: "บัญชี บริหาร เศรษฐศาสตร์ หรือนิติศาสตร์",
    related: ["นิติกร", "นักวิชาการเงินและบัญชี"],
  },
  นักวิเคราะห์นโยบายและแผน: {
    core: ["วิเคราะห์นโยบาย", "วิเคราะห์ข้อมูล", "ติดตามประเมินผล"],
    plus: ["วางแผนยุทธศาสตร์", "งบประมาณ", "จัดทำรายงาน", "บริหารโครงการ"],
    eduKeys: ["เศรษฐศาสตร", "รัฐประศาสน", "รัฐศาสตร", "บริหาร"],
    education: "เศรษฐศาสตร์ รัฐประศาสนศาสตร์ รัฐศาสตร์ หรือบริหาร",
    related: [],
  },
  นักวิชาการคอมพิวเตอร์: {
    core: ["พัฒนาโปรแกรม", "ฐานข้อมูล", "ดูแลระบบ"],
    plus: ["เครือข่าย", "ความมั่นคงปลอดภัยสารสนเทศ", "วิเคราะห์ข้อมูล", "สถาปัตยกรรมระบบ"],
    eduKeys: ["คอมพิวเตอร์", "เทคโนโลยีสารสนเทศ"],
    education: "วิทยาการคอมพิวเตอร์ วิศวกรรมคอมพิวเตอร์ หรือเทคโนโลยีสารสนเทศ",
    related: [],
  },
  นิติกร: {
    core: ["กฎหมายปกครอง", "ร่างคำสั่ง", "ตรวจร่างสัญญา"],
    plus: ["วินัยข้าราชการ", "กฎหมายข้าราชการพลเรือน", "บริหารสัญญา"],
    eduKeys: ["นิติ"],
    education: "นิติศาสตร์",
    related: ["นักทรัพยากรบุคคล"],
  },
  ผู้อำนวยการ: {
    core: ["บริหารงานทั่วไป", "วางแผนยุทธศาสตร์", "บริหารโครงการ"],
    plus: ["งบประมาณ", "บริหารงานบุคคล", "ติดตามประเมินผล"],
    eduKeys: ["มหาบัณฑิต"],
    education: "ปริญญาโทขึ้นไป",
    related: [],
  },
}

/** The same line of work asks for different things in different units: "title@unit" overrides the line's list. */
export const UNIT_NEEDS: Record<string, Pick<Need, "core" | "plus">> = {
  "นักวิชาการคอมพิวเตอร์@u4a": {
    core: ["พัฒนาโปรแกรม", "ฐานข้อมูล", "วิเคราะห์ข้อมูล"],
    plus: ["สถาปัตยกรรมระบบ", "บริหารโครงการไอที", "ความมั่นคงปลอดภัยสารสนเทศ"],
  },
  "นักวิชาการคอมพิวเตอร์@u4b": {
    core: ["เครือข่าย", "ศูนย์ข้อมูล", "ดูแลระบบ"],
    plus: ["ความมั่นคงปลอดภัยสารสนเทศ", "ฐานข้อมูล", "สถาปัตยกรรมระบบ"],
  },
}
