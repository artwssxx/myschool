import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HomeworkBoard from "@/components/student/HomeworkBoard";
import { isISODate, mondayOf, one, type SearchParams } from "@/components/student/format";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { addDays, lessonsOn, nextSchoolDay } from "@/lib/data";
import { tr } from "@/lib/i18n";
import { HW_TABS, type HwTab } from "@/lib/student/homework";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Домашние задания", uz: "Uy vazifalari" }) };
}

export default async function HomeworkPage({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("homework")) notFound();
  const sp = await searchParams;
  const today = data.today;
  const rawTab = one(sp.tab);
  // Старый адрес ?tab=past — это «сделано и просрочено»: ведём в «Ближайшие», где просроченные сверху.
  const tab: HwTab = (HW_TABS as string[]).includes(rawTab ?? "") ? (rawTab as HwTab) : "upcoming";

  // Полоса недели: учебные дни недели выбранного дня (по умолчанию — сегодня или ближайший учебный).
  const dayRaw = one(sp.day);
  const day = isISODate(dayRaw) ? dayRaw : lessonsOn(data, today).length ? today : nextSchoolDay(data, today);
  const mon = mondayOf(day);
  const week = Array.from({ length: school.weekDays }, (_, i) => addDays(mon, i));

  const me = data.me.id;
  const teachers = Object.fromEntries(data.staff.map((s) => [s.id, s.name]));

  return (
    <>
      <PageTitle>{tr(lang, { ru: "Домашние задания", uz: "Uy vazifalari" })}</PageTitle>
      <HomeworkBoard
        homework={data.homework.filter((h) => h.assigned <= today)}
        workOffs={school.modules.includes("workoffs") ? data.workOffs.filter((w) => w.studentId === me) : []}
        submissions={data.submissions.filter((s) => s.studentId === me)}
        subjects={data.subjects}
        teachers={teachers}
        studentId={me}
        classId={data.classGroup.id}
        today={today}
        tab={tab}
        day={week.includes(day) ? day : week[0]}
        week={week}
        path={`${base}/app/homework`}
        workoffsHref={school.modules.includes("workoffs") ? `${base}/app/workoffs` : undefined}
      />
    </>
  );
}
