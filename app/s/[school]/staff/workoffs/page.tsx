import type { Metadata } from "next";
import WorkOffsBoard from "@/components/staff/WorkOffsBoard";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { teacherWorkOffs } from "@/lib/staff/records";
import { meId, taughtClasses } from "@/lib/staff/schedule";
import { staffDict, studentIndex } from "@/lib/staff/view";

// Отработки учителя: открытые и выполненные (?tab=open|done), класс (?class=). Отметить выполненной,
// вернуть в работу, изменить задание и срок, удалить. Шаблоны заданий — в настройках.

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Отработки", uz: "Qayta topshirish" }) };
}

type Search = Promise<{ tab?: string; class?: string }>;

export default async function StaffWorkOffs({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, data } = await schoolCtx(params);
  const sp = await searchParams;
  const me = meId(data);
  const classes = taughtClasses(data, me);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Отработки", uz: "Qayta topshirish" })}</PageTitle>
      <WorkOffsBoard
        dict={staffDict(data)}
        seed={teacherWorkOffs(data, me)}
        students={studentIndex(data)}
        classes={classes.map((c) => c.id)}
        tab={sp.tab === "done" ? "done" : "open"}
        classFilter={classes.some((c) => c.id === sp.class) ? sp.class! : null}
      />
    </>
  );
}
