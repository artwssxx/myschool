import type { Metadata } from "next";
import { I } from "@/components/icons";
import StaffBrowser from "@/components/admin/StaffBrowser";
import { Tile } from "@/components/admin/ui";
import { PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { dirOf } from "@/lib/admin/dir";
import { one, type SearchParams } from "@/lib/admin/format";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { tr, type L } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Сотрудники", uz: "Xodimlar" }) };
}

export default async function AdminStaff({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data, ad, root } = await adminCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const teachers = data.staff.filter((s) => s.roles.includes("teacher"));
  const hours = teachers.map((s) => ad.staff[s.id]?.hours ?? 0);
  const avg = hours.length ? Math.round(hours.reduce((a, b) => a + b, 0) / hours.length) : 0;
  const vac = ad.tt.lessons.filter((l) => !l.teacherId).length;
  return (
    <>
      <PageTitle>{t({ ru: "Сотрудники", uz: "Xodimlar" })}</PageTitle>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={I.Users} tone="pri" value={data.staff.length} label={t({ ru: "Сотрудников", uz: "Xodimlar" })} hint={t({ ru: `из них учителей ${teachers.length}`, uz: `shundan o'qituvchilar ${teachers.length}` })} />
        <Tile icon={I.Clock} value={avg} label={t({ ru: "Часов в неделю в среднем", uz: "Haftasiga o'rtacha soat" })} hint={t({ ru: `максимум ${Math.max(...hours)}`, uz: `eng ko'pi ${Math.max(...hours)}` })} />
        <Tile icon={I.Layers} value={data.classes.length} label={t({ ru: "Классных руководителей", uz: "Sinf rahbarlari" })} hint={t({ ru: "по одному на класс", uz: "har bir sinfga bittadan" })} />
        <Tile icon={I.Alert} tone={vac ? "bad" : "good"} value={vac} label={t({ ru: "Часов без учителя", uz: "O'qituvchisiz soatlar" })} hint={t({ ru: "в неделю по расписанию", uz: "jadval bo'yicha haftasiga" })} href={`${root}/timetable?view=vacant`} />
      </div>
      <StaffBrowser key={JSON.stringify(sp)} seed={data.staff} stats={ad.staff} dir={dirOf(data, ad)} root={root} initial={{ q: one(sp.q) ?? "", role: one(sp.role) ?? "", status: one(sp.status) ?? "" }} />
    </>
  );
}
