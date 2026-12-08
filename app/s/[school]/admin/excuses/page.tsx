import type { Metadata } from "next";
import ExcusesBoard from "@/components/admin/ExcusesBoard";
import { PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { classOrder, dirOf } from "@/lib/admin/dir";
import { one, type SearchParams } from "@/lib/admin/format";
import { schoolExcuses } from "@/lib/admin/seed";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Справки", uz: "Arizalar" }) };
}

export default async function AdminExcuses({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data, sch, ad, root } = await adminCtx(params);
  const sp = await searchParams;
  const seed = [...data.excuses, ...schoolExcuses(sch.slug, data, ad)];
  const ids = new Set(seed.map((e) => e.studentId));
  const students = Object.fromEntries(ad.students.filter((s) => ids.has(s.id) || s.classId === data.classGroup.id).map((s) => [s.id, { name: `${s.lastName} ${s.firstName}`, classId: s.classId }]));
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Справки", uz: "Arizalar" })}</PageTitle>
      <ExcusesBoard
        key={JSON.stringify(sp)}
        seed={seed}
        students={students}
        dir={dirOf(data, ad)}
        classIds={[...ad.classes].sort(classOrder).map((c) => c.id)}
        root={root}
        initial={{ status: one(sp.status) ?? "", q: one(sp.q) ?? "", class: one(sp.class) ?? "", type: one(sp.type) ?? "" }}
      />
    </>
  );
}
