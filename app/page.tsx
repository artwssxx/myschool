import type { Metadata } from "next";
import Admission from "@/components/landing/Admission";
import Asks from "@/components/landing/Asks";
import { Contact, Footer } from "@/components/landing/Contact";
import Faq from "@/components/landing/Faq";
import Header from "@/components/landing/Header";
import Hero from "@/components/landing/Hero";
import { Panjara } from "@/components/landing/kit";
import { Launch, Security } from "@/components/landing/Launch";
import Modules from "@/components/landing/Modules";
import { buildAsks, buildClassBoard, buildJournal, buildParentWeek, buildPreview } from "@/components/landing/preview-data";
import Story from "@/components/landing/Story";
import Themes from "@/components/landing/Themes";
import ThemeScope from "@/components/school/ThemeScope";
import { getSchoolData } from "@/lib/data";
import { PRODUCT, PRODUCT_THEME } from "@/lib/brand";
import { getLang } from "@/lib/ctx";
import { SCHOOLS } from "@/schools";
import "@/components/landing/landing.css";

export const metadata: Metadata = {
  title: { absolute: "my.school — цифровая школа в стиле вашей школы" },
  description:
    "Платформа для школ Ташкента: кабинет ученика, журнал учителя, родители, бот в Telegram и поступление в вузы через UniHelper — в цветах, шрифтах и с логотипом вашей школы. Пилот для первых школ — бесплатно.",
  openGraph: {
    title: "my.school — цифровая школа в стиле вашей школы",
    description: "Кабинет ученика, журнал учителя и поступление в вузы — в фирменном стиле каждой школы Ташкента.",
    type: "website",
    locale: "ru_RU",
  },
};

export default async function Landing() {
  const lang = await getLang();
  const previews = SCHOOLS.map((s) => buildPreview(s, lang));
  // Витрины ролей и поступления — в классическом стиле первой демо-школы с поступлением.
  const showcase = SCHOOLS.find((s) => s.admission.enabled) ?? SCHOOLS[0];
  const showcasePreview = previews.find((p) => p.slug === showcase.slug) ?? previews[0];
  const today = getSchoolData(showcase).today;
  const [y, m, d] = today.split("-");

  return (
    <ThemeScope slug={PRODUCT.slug} theme={PRODUCT_THEME}>
      <div className="ms-land">
        <style>{`html{scroll-behavior:smooth}`}</style>
        <Header lang={lang} />
        <main>
          <Hero lang={lang} previews={previews} today={today} />
          <Story lang={lang} />
          <Panjara />
          <Themes lang={lang} schools={previews} />
          <Modules
            lang={lang}
            school={showcasePreview}
            journal={buildJournal(showcase, lang)}
            week={buildParentWeek(showcase, lang)}
            classes={buildClassBoard(showcase, lang)}
          />
          <Asks lang={lang} asks={buildAsks(showcase, lang)} appName={showcase.appName} />
          <Admission lang={lang} school={showcasePreview} />
          <Launch lang={lang} />
          <Security lang={lang} />
          <Faq lang={lang} />
          <Contact lang={lang} date={`${d}.${m}.${y}`} />
        </main>
        <Footer lang={lang} schools={previews} />
      </div>
    </ThemeScope>
  );
}
