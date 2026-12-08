import type { Metadata } from "next";
import ExcusesDesk from "@/components/staff/ExcusesDesk";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { fullName } from "@/lib/staff/format";

// Справки класса (классный руководитель): на рассмотрении / решённые (?tab=pending|resolved);
// одобрить, отклонить, отозвать с комментарием, переписка; «Освободить ученика» (?release=<id>
// открывает форму с выбранным учеником). Данные — DEMO_KEYS.excuses поверх data.excuses.

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Справки", uz: "Arizalar" }) };
}

type Search = Promise<{ tab?: string; release?: string }>;

export default async function StaffExcuses({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, data } = await schoolCtx(params);
  const sp = await searchParams;
  const students = data.classGroup.students;
  return (
    <>
      <PageTitle>
        {tr(lang, { ru: "Справки", uz: "Arizalar" })} · {tr(lang, data.classGroup.name)}
      </PageTitle>
      <ExcusesDesk
        seed={data.excuses}
        students={students.map((s) => ({ id: s.id, name: fullName(s) }))}
        today={data.today}
        periods={data.bells.length}
        tab={sp.tab === "resolved" ? "resolved" : "pending"}
        release={students.some((s) => s.id === sp.release) ? sp.release! : null}
      />
    </>
  );
}
