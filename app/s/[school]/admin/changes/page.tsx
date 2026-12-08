import type { Metadata } from "next";
import ChangesBoard from "@/components/admin/ChangesBoard";
import { PageTitle } from "@/components/ui";
import { adminChangesSeed } from "@/lib/admin/changes";
import { adminCtx } from "@/lib/admin/ctx";
import { classOrder, dirOf } from "@/lib/admin/dir";
import { isISODate, one, type SearchParams } from "@/lib/admin/format";
import { isSchoolDay } from "@/lib/admin/timetable";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { addDays } from "@/lib/data/helpers";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Замены и отмены", uz: "Almashtirishlar" }) };
}

export default async function AdminChanges({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data, school, ad } = await adminCtx(params);
  const sp = await searchParams;
  let focus = data.today;
  for (let i = 0; i < 30 && !isSchoolDay(focus, school.weekDays); i++) focus = addDays(focus, 1);
  const date = one(sp.date);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Замены и отмены", uz: "Almashtirish va bekor qilish" })}</PageTitle>
      <ChangesBoard
        key={JSON.stringify(sp)}
        template={ad.tt.lessons}
        rooms={ad.tt.rooms}
        bells={data.bells}
        weekDays={school.weekDays}
        dir={dirOf(data, ad)}
        staff={data.staff}
        classIds={[...ad.classes].sort(classOrder).map((c) => c.id)}
        seed={adminChangesSeed(data, ad, school.weekDays)}
        today={data.today}
        initial={{ date: isISODate(date) ? date : focus, class: one(sp.class) ?? "", only: one(sp.only) ?? "", period: one(sp.period) ?? "" }}
      />
    </>
  );
}
