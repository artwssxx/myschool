import type { Metadata } from "next";
import ThemeScope from "@/components/school/ThemeScope";
import PwaRegister from "@/components/pwa/PwaRegister";
import TelegramBridge from "@/components/telegram/TelegramBridge";
import { SchoolProvider } from "@/components/school/SchoolProvider";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { getSchool } from "@/schools";
import { tr } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const school = getSchool((await params).school);
  if (!school) return {};
  return {
    title: { default: `${school.appName} — ${tr("ru", school.name)}`, template: `%s · ${school.appName}` },
    description: tr("ru", school.motto),
    icons: { icon: `/api/schools/${school.slug}/logo.svg` },
  };
}

export default async function SchoolLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { school, lang, base } = await schoolCtx(params);
  return (
    <ThemeScope slug={school.slug} theme={school.theme}>
      <SchoolProvider value={{ school, lang, base }}>
        <TelegramBridge />
        <PwaRegister />
        {children}
      </SchoolProvider>
    </ThemeScope>
  );
}
