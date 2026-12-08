import type { Metadata } from "next";
import ExamsBoard from "@/components/admin/ExamsBoard";
import { PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { classOrder, dirOf } from "@/lib/admin/dir";
import { schoolExams } from "@/lib/admin/exams";
import { one, type SearchParams } from "@/lib/admin/format";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Контрольные", uz: "Nazorat ishlari" }) };
}

export default async function AdminExams({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data, sch, ad } = await adminCtx(params);
  const sp = await searchParams;
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Контрольные работы", uz: "Nazorat ishlari" })}</PageTitle>
      <ExamsBoard
        key={JSON.stringify(sp)}
        seed={schoolExams(data, sch, ad)}
        dir={dirOf(data, ad)}
        classIds={[...ad.classes].sort(classOrder).map((c) => c.id)}
        bells={data.bells}
        today={data.today}
        initial={{ class: one(sp.class) ?? "", subject: one(sp.subject) ?? "", when: one(sp.when) ?? "", status: one(sp.status) ?? "" }}
      />
    </>
  );
}
