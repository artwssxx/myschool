import type { Metadata } from "next";
import WorkoffsReport from "@/components/admin/WorkoffsReport";
import { PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { dirOf } from "@/lib/admin/dir";
import { one, type SearchParams } from "@/lib/admin/format";
import { schoolWorkOffs } from "@/lib/admin/seed";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Отработки", uz: "Qayta topshirish" }) };
}

export default async function AdminWorkoffs({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data, sch, ad, root } = await adminCtx(params);
  const sp = await searchParams;
  const others = schoolWorkOffs(sch.slug, data, ad);
  const ids = new Set([...data.workOffs, ...others].map((w) => w.studentId));
  const students = Object.fromEntries(ad.students.filter((s) => ids.has(s.id)).map((s) => [s.id, { name: `${s.lastName} ${s.firstName}`, classId: s.classId }]));
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Отработки", uz: "Qayta topshirish" })}</PageTitle>
      <WorkoffsReport key={JSON.stringify(sp)} mainSeed={data.workOffs} others={others} students={students} dir={dirOf(data, ad)} today={data.today} root={root} initial={{ by: one(sp.by) ?? "" }} />
    </>
  );
}
