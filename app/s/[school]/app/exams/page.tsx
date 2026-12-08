import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ExamsBoard from "@/components/student/ExamsBoard";
import { one, type SearchParams } from "@/components/student/format";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { examsSeed } from "@/lib/staff/exams";
import { pastControls } from "@/lib/student/exams";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Контрольные", uz: "Nazorat ishlari" }) };
}

export default async function ExamsPage({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("exams")) notFound();
  const sp = await searchParams;
  const subjectRaw = one(sp.subject);
  const subject = data.subjects.some((s) => s.id === subjectRaw) ? subjectRaw! : null;
  const classId = data.classGroup.id;
  // Тот же seed, что у учителя (staff.exams): правки учителей ложатся поверх по id.
  const seed = examsSeed(data).filter((e) => e.classId === classId);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Контрольные", uz: "Nazorat ishlari" })}</PageTitle>
      <ExamsBoard
        classId={classId}
        seed={seed}
        past={pastControls(data.marks, data.me.id, data.today)}
        subjects={data.subjects}
        today={data.today}
        subject={subject}
        tab={one(sp.tab) === "past" ? "past" : "upcoming"}
        path={`${base}/app/exams`}
        teachers={Object.fromEntries(data.staff.map((s) => [s.id, s.name]))}
      />
    </>
  );
}
