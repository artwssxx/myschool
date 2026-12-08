import type { Metadata } from "next";
import Hero, { Stats } from "@/components/site/Hero";
import SiteHeader from "@/components/site/SiteHeader";
import { AdmissionSection, CabinetSection, ContactsSection, LifeSection, SiteFooter } from "@/components/site/Sections";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { getSchool } from "@/schools";

// Публичная страница школы (chinor.myschool.uz): мини-сайт в оформлении школы для родителей и поступающих.

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const school = getSchool((await params).school);
  if (!school) return {};
  const lang = await getLang();
  return { title: { absolute: tr(lang, school.name) }, description: tr(lang, school.about) };
}

export default async function SchoolHome({ params }: { params: SchoolParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  const anchors = [
    { id: "life", label: t({ ru: "Жизнь школы", uz: "Maktab hayoti" }) },
    { id: "cabinet", label: t({ ru: "Кабинет", uz: "Kabinet" }) },
    ...(school.admission.enabled ? [{ id: "admission", label: t({ ru: "Поступление", uz: "Oliygohga kirish" }) }] : []),
    { id: "contacts", label: t({ ru: "Контакты", uz: "Aloqa" }) },
  ];
  return (
    <div id="top">
      <SiteHeader school={school} lang={lang} base={base} anchors={anchors} />
      <main>
        <Hero school={school} lang={lang} base={base} />
        <Stats school={school} lang={lang} />
        <LifeSection school={school} lang={lang} base={base} news={data.news} index={1} />
        <CabinetSection school={school} lang={lang} base={base} index={2} />
        <AdmissionSection school={school} lang={lang} base={base} />
        <ContactsSection school={school} lang={lang} index={3} />
      </main>
      <SiteFooter school={school} lang={lang} base={base} year={data.today.slice(0, 4)} />
    </div>
  );
}
