import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ParentHomework from "@/components/parent/ParentHomework";
import { one, type SearchParams } from "@/components/student/format";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Домашние задания", uz: "Uy vazifalari" }) };
}

// Домашние задания ребёнка (только просмотр) и отработки. ?tab=past — прошедшие.
export default async function ParentHomeworkPage({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, data } = await schoolCtx(params);
  if (!school.modules.includes("homework")) notFound();
  const sp = await searchParams;
  const me = data.me.id;
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Домашние задания", uz: "Uy vazifalari" })}</PageTitle>
      <ParentHomework
        homework={data.homework}
        submissions={data.submissions.filter((s) => s.studentId === me)}
        workOffs={school.modules.includes("workoffs") ? data.workOffs.filter((w) => w.studentId === me) : []}
        subjects={data.subjects}
        teachers={Object.fromEntries(data.staff.map((s) => [s.id, s.name]))}
        studentId={me}
        classId={data.classGroup.id}
        today={data.today}
        tab={one(sp.tab) === "past" ? "past" : "upcoming"}
      />
    </>
  );
}
