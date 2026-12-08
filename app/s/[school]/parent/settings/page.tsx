import type { Metadata } from "next";
import { ParentChildren, ParentNotify } from "@/components/parent/ParentSettings";
import ConnectTelegram from "@/components/telegram/ConnectTelegram";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Настройки", uz: "Sozlamalar" }) };
}

// Настройки родителя: Telegram, какие уведомления присылать, дети в кабинете.
export default async function ParentSettingsPage({ params }: { params: SchoolParams }) {
  const { lang, data } = await schoolCtx(params);
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  const kids = data.parent.childIds
    .map((id) => {
      const cls = data.classes.find((c) => c.students.some((s) => s.id === id)) ?? data.classGroup;
      const s = cls.students.find((x) => x.id === id) ?? data.me;
      return { id, name: `${s.firstName} ${s.lastName}`, sub: `${tr(lang, cls.name)} · ${tr(lang, data.classGroup.id === cls.id ? { ru: "классный руководитель", uz: "sinf rahbari" } : { ru: "класс", uz: "sinf" })} ${data.staff.find((x) => x.id === cls.homeroomTeacherId)?.name ?? ""}`.trim() };
    });
  return (
    <div className="max-w-[860px]">
      <PageTitle>{t({ ru: "Настройки", uz: "Sozlamalar" })}</PageTitle>
      <div className="flex flex-col gap-4">
        <section className="card card-pad">
          <h2 className="mb-1 text-[16px] font-bold text-ink">{t({ ru: "Профиль", uz: "Profil" })}</h2>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-[14.5px] sm:grid-cols-[auto_minmax(0,1fr)]">
            <dt className="text-muted">{t({ ru: "Родитель", uz: "Ota-ona" })}</dt>
            <dd className="font-semibold text-ink">{data.parent.name}</dd>
            <dt className="text-muted">{t({ ru: "Телефон", uz: "Telefon" })}</dt>
            <dd className="text-ink">{data.parent.phone}</dd>
          </dl>
          <p className="mt-2 text-[13px] text-muted">{t({ ru: "Имя и телефон меняет классный руководитель или администрация школы.", uz: "Ism va telefonni sinf rahbari yoki maktab ma'muriyati o'zgartiradi." })}</p>
        </section>
        <ConnectTelegram role="parent" />
        <ParentNotify />
        <ParentChildren kids={kids} />
      </div>
    </div>
  );
}
