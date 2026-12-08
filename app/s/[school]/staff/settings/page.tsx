import type { Metadata } from "next";
import { I } from "@/components/icons";
import { LangSwitch, SchemeToggle } from "@/components/school/Toggles";
import { TeacherContacts, TeacherNotify, TemplatesEditor } from "@/components/staff/TeacherSettings";
import ConnectTelegram from "@/components/telegram/ConnectTelegram";
import { CardHead, PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr, type L } from "@/lib/i18n";
import { meId } from "@/lib/staff/schedule";

// Настройки учителя: язык и тема, Telegram, уведомления, публичные контакты для учеников и родителей,
// шаблоны отработок (#templates). Демо-значения — в браузере (settings.teacher, staff.workoff.templates).

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Настройки", uz: "Sozlamalar" }) };
}

export default async function StaffSettings({ params }: { params: SchoolParams }) {
  const { school, lang, data } = await schoolCtx(params);
  const t = (s: L) => tr(lang, s);
  const me = data.staff.find((s) => s.id === meId(data));

  return (
    <>
      <PageTitle>{t({ ru: "Настройки", uz: "Sozlamalar" })}</PageTitle>
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="grid gap-4">
          <section className="card card-pad">
            <CardHead icon={I.Palette} title={t({ ru: "Язык и оформление", uz: "Til va ko'rinish" })} />
            <div className="flex flex-wrap items-center gap-3">
              <LangSwitch lang={lang} />
              <SchemeToggle slug={school.slug} />
            </div>
            <p className="mt-2 text-[13px] text-muted">{t({ ru: "То же, что переключатели в шапке. Выбор сохраняется на этом устройстве.", uz: "Sarlavhadagi tugmalar bilan bir xil. Tanlov shu qurilmada saqlanadi." })}</p>
          </section>

          <section className="card card-pad">
            <CardHead icon={I.Telegram} title="Telegram" />
            <p className="mb-3 text-[14px] text-muted">{t({ ru: "Бот присылает напоминания об отметке посещаемости, новые справки и сводку пропусков класса.", uz: "Bot davomatni belgilash eslatmalari, yangi arizalar va sinf davomati xulosasini yuboradi." })}</p>
            <ConnectTelegram role="teacher" />
          </section>

          <TeacherNotify />
        </div>
        <div className="grid gap-4">
          <TeacherContacts defaultPhone={me?.phone ?? ""} />
          <TemplatesEditor />
        </div>
      </div>
    </>
  );
}
