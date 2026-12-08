import type { Metadata } from "next";
import HomeworkBoard from "@/components/staff/HomeworkBoard";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { mainHomework, otherHomework, teacherSubmissions } from "@/lib/staff/records";
import { meId, taughtClasses, teacherWeek } from "@/lib/staff/schedule";
import { staffDict, studentIndex } from "@/lib/staff/view";

// Домашние задания учителя: список по моим классам и предметам (?class=, ?filter=all|review),
// проверка сданных работ (?hw=<id>): оценка, возврат с комментарием, ИИ-проверка, «Принимать работы».

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Домашние задания", uz: "Uy vazifalari" }) };
}

type Search = Promise<{ class?: string; filter?: string; hw?: string }>;

export default async function StaffHomework({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, data } = await schoolCtx(params);
  const sp = await searchParams;
  const me = meId(data);
  const classes = taughtClasses(data, me);
  const cls = classes.find((c) => c.id === sp.class)?.id ?? null;
  const names: Record<string, string> = {};
  for (const [id, v] of Object.entries(studentIndex(data))) names[id] = v.name;

  return (
    <>
      <PageTitle>{tr(lang, { ru: "Домашние задания", uz: "Uy vazifalari" })}</PageTitle>
      <HomeworkBoard
        dict={staffDict(data)}
        classes={classes.map((c) => ({ id: c.id, name: c.name, grade: c.grade, students: c.students.map((s) => s.id), subjectIds: c.subjectIds }))}
        slots={teacherWeek(data, me).map((s) => ({ weekday: s.weekday, period: s.period, classId: s.classId, subjectId: s.subjectId }))}
        hwMain={mainHomework(data, me)}
        hwOther={otherHomework(data, me)}
        subsSeed={teacherSubmissions(data, me)}
        names={names}
        filter={sp.filter === "review" ? "review" : "all"}
        classFilter={cls}
        selected={sp.hw ?? null}
      />
    </>
  );
}
