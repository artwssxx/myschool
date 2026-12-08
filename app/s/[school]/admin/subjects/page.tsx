import type { Metadata } from "next";
import SubjectsBoard, { type SubjectRow } from "@/components/admin/SubjectsBoard";
import { PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { subjectHours } from "@/lib/admin/timetable";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Предметы", uz: "Fanlar" }) };
}

// Языки и информатика по умолчанию делятся на группы.
const SPLIT = new Set(["english", "p_english", "informatics", "programming", "robotics"]);

export default async function AdminSubjects({ params }: { params: SchoolParams }) {
  const { lang, data, school, ad } = await adminCtx(params);
  const grades = [...school.grades].sort((a, b) => a - b);
  const classesOf = (g: number) => ad.classes.filter((c) => c.grade === g).map((c) => c.id);
  const rows: SubjectRow[] = data.subjects.map((s) => {
    const plan: Record<number, number> = {};
    const fact: Record<number, number> = {};
    for (const g of grades) {
      plan[g] = subjectHours(data, s.id, g);
      const ids = classesOf(g);
      const n = ad.tt.lessons.filter((l) => l.subjectId === s.id && ids.includes(l.classId)).length;
      fact[g] = ids.length ? Math.round(n / ids.length) : 0;
    }
    return { id: s.id, name: s.name, short: s.short, color: s.color, plan, fact, teachers: data.staff.filter((x) => x.subjectIds.includes(s.id)).length, split: SPLIT.has(s.id) };
  });
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Предметы и учебный план", uz: "Fanlar va o'quv reja" })}</PageTitle>
      <SubjectsBoard subjects={rows} grades={grades} />
    </>
  );
}
