import type { SkillGapDto } from "@mofhr/contracts"

/**
 * [mock] The courses the system recommends for a competency (the SA's M4A A09, "จับคู่หลักสูตร/กิจกรรม (TNA)"): no
 * catalogue of courses has reached us, so two a competency, by the names of the evaluation's defaults, and two for any
 * other. The providers are the usual ones of a civil servant's training; the titles and hours are ours.
 */
type Course = SkillGapDto["courses"][number]
const C = (title: string, provider: string, mode: string, hours: number) => ({ title, provider, mode, hours })

const BY_NAME: { match: RegExp; courses: Omit<Course, "skill">[] }[] = [
  { match: /มุ่งผลสัมฤทธิ์/, courses: [C("การบริหารผลสัมฤทธิ์และการตั้งเป้าหมายงาน (OKR/KPI)", "สำนักงาน ก.พ.", "ห้องเรียน", 12), C("เครื่องมือปรับปรุงงานแบบลีน สำหรับภาครัฐ", "e-Learning OCSC", "ออนไลน์", 6)] },
  { match: /บริการ/, courses: [C("การให้บริการประชาชนอย่างมืออาชีพ", "e-Learning OCSC", "ออนไลน์", 6), C("การออกแบบบริการภาครัฐโดยยึดผู้รับบริการเป็นศูนย์กลาง", "สถาบันพัฒนาข้าราชการฝ่ายการคลัง", "ห้องเรียน", 12)] },
  { match: /เชี่ยวชาญ|งานอาชีพ/, courses: [C("หลักสูตรเฉพาะสายงานตามมาตรฐานกำหนดตำแหน่ง", "สถาบันพัฒนาข้าราชการฝ่ายการคลัง", "ห้องเรียน", 18), C("ทักษะดิจิทัลสำหรับข้าราชการ ระดับกลาง", "สถาบันพัฒนาบุคลากรภาครัฐด้านดิจิทัล", "ออนไลน์", 9)] },
  { match: /ถูกต้องชอบธรรม|จริยธรรม/, courses: [C("ประมวลจริยธรรมข้าราชการพลเรือนและการป้องกันผลประโยชน์ทับซ้อน", "e-Learning OCSC", "ออนไลน์", 3), C("วินัยข้าราชการและกรณีศึกษา", "สำนักงาน ก.พ.", "ห้องเรียน", 6)] },
  { match: /ทีม/, courses: [C("การทำงานเป็นทีมและการสื่อสารในองค์กร", "สถาบันพัฒนาข้าราชการฝ่ายการคลัง", "ห้องเรียน", 12), C("ฝึกปฏิบัติงานร่วมกับหน่วยงานอื่น (Job Rotation)", "สป.กค.", "เรียนรู้จากการปฏิบัติงาน", 30)] },
  { match: /วิเคราะห์/, courses: [C("การคิดเชิงวิเคราะห์และการแก้ปัญหาอย่างเป็นระบบ", "สำนักงาน ก.พ.", "ห้องเรียน", 12), C("การวิเคราะห์ข้อมูลด้วย Excel และ Power BI สำหรับงานราชการ", "สถาบันพัฒนาบุคลากรภาครัฐด้านดิจิทัล", "ออนไลน์", 12)] },
]
const ANY: Omit<Course, "skill">[] = [C("หลักสูตรพัฒนาสมรรถนะตามแผนพัฒนารายบุคคล", "สถาบันพัฒนาข้าราชการฝ่ายการคลัง", "ห้องเรียน", 12), C("การสอนงานโดยผู้บังคับบัญชา (Coaching)", "สป.กค.", "เรียนรู้จากการปฏิบัติงาน", 10)]

/** Whether a title is one of the courses above, whose runs the plan of an IDP takes from here (`develop/`). */
export const isCourse = (title: string): boolean => [...BY_NAME.flatMap((x) => x.courses), ...ANY].some((c) => c.title === title)

/** The courses recommended for one competency. */
export function coursesFor(skill: string): Course[] {
  return (BY_NAME.find((x) => x.match.test(skill))?.courses ?? ANY).map((c) => ({ skill, ...c }))
}
