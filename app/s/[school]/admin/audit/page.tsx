import type { Metadata } from "next";
import AuditLog from "@/components/admin/AuditLog";
import { DemoNote } from "@/components/admin/ui";
import { PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { one, type SearchParams } from "@/lib/admin/format";
import { auditSeed } from "@/lib/admin/seed";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Журнал действий", uz: "Harakatlar jurnali" }) };
}

export default async function AdminAudit({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data, ad, school } = await adminCtx(params);
  const sp = await searchParams;
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Журнал действий", uz: "Harakatlar jurnali" })}</PageTitle>
      <AuditLog key={JSON.stringify(sp)} seed={auditSeed(data, ad, school.slug)} initial={{ area: one(sp.area) ?? "", q: one(sp.q) ?? "", who: one(sp.who) ?? "" }} />
      <div className="mt-4">
        <DemoNote>{tr(lang, { ru: "Записи школы — демонстрационные; ваши действия в кабинете администрации добавляются сверху и хранятся в этом браузере (до 300 последних).", uz: "Maktab yozuvlari — namoyish uchun; ma'muriyat kabinetidagi harakatlaringiz yuqoriga qo'shiladi va shu brauzerda saqlanadi (oxirgi 300 tagacha)." })}</DemoNote>
      </div>
    </>
  );
}
