import type { Metadata } from "next";
import TimetableEditor, { type TimetableView } from "@/components/admin/TimetableEditor";
import { PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { classOrder, dirOf } from "@/lib/admin/dir";
import { mondayOf, one, type SearchParams } from "@/lib/admin/format";
import { curriculum, isSchoolDay } from "@/lib/admin/timetable";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { addDays, weekdayOf } from "@/lib/data/helpers";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Расписание", uz: "Dars jadvali" }) };
}

const VIEWS: TimetableView[] = ["class", "teacher", "room", "vacant"];

export default async function AdminTimetable({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data, school, ad } = await adminCtx(params);
  const sp = await searchParams;
  let focus = data.today;
  for (let i = 0; i < 30 && !isSchoolDay(focus, school.weekDays); i++) focus = addDays(focus, 1);
  const from = mondayOf(focus);
  const view = VIEWS.includes(one(sp.view) as TimetableView) ? (one(sp.view) as TimetableView) : "class";
  const classes = [...ad.classes].sort(classOrder);
  const gradeSubjects: Record<number, string[]> = {};
  for (const g of new Set(classes.map((c) => c.grade))) gradeSubjects[g] = curriculum(data, g).map((x) => x.subjectId);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Расписание", uz: "Dars jadvali" })}</PageTitle>
      <TimetableEditor
        key={JSON.stringify(sp)}
        lessons={ad.tt.lessons}
        rooms={ad.tt.rooms}
        bells={data.bells}
        weekDays={school.weekDays}
        dir={dirOf(data, ad)}
        staff={data.staff}
        classIds={classes.map((c) => c.id)}
        gradeSubjects={gradeSubjects}
        mainClassId={data.classGroup.id}
        week={{ from, to: addDays(from, school.weekDays - 1), prevFrom: addDays(from, -7), prevTo: addDays(from, school.weekDays - 8) }}
        today={Math.min(school.weekDays - 1, weekdayOf(focus))}
        initial={{ view, id: one(sp.id) ?? (view === "class" ? data.classGroup.id : ""), day: one(sp.day) ?? "" }}
      />
    </>
  );
}
