import type { Metadata } from "next";
import ExamsBoard from "@/components/staff/ExamsBoard";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { examsSeed } from "@/lib/staff/exams";
import { meId, taughtClasses, teacherWeek } from "@/lib/staff/schedule";
import { staffDict } from "@/lib/staff/view";

// Контрольные по моим классам: добавить (предмет, вид, дата, урок, кабинет, тема, заметка), изменить,
// отменить. Класс (?class=) и период (?tab=upcoming|past) — в адресе. Хранение — ключ «staff.exams».

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Контрольные", uz: "Nazorat ishlari" }) };
}

type Search = Promise<{ class?: string; tab?: string }>;

export default async function StaffExams({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, data } = await schoolCtx(params);
  const sp = await searchParams;
  const me = meId(data);
  const classes = taughtClasses(data, me);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Контрольные", uz: "Nazorat ishlari" })}</PageTitle>
      <ExamsBoard
        dict={staffDict(data)}
        seed={examsSeed(data, me)}
        classes={classes.map((c) => ({ id: c.id, subjectIds: c.subjectIds }))}
        slots={teacherWeek(data, me).map((s) => ({ weekday: s.weekday, period: s.period, classId: s.classId, subjectId: s.subjectId, room: s.room }))}
        classFilter={classes.some((c) => c.id === sp.class) ? sp.class! : null}
        tab={sp.tab === "past" ? "past" : "upcoming"}
      />
    </>
  );
}
