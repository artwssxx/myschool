import type { Metadata } from "next";
import SettingsEditor from "@/components/admin/SettingsEditor";
import { NAV } from "@/components/app/nav";
import { PageTitle } from "@/components/ui";
import { one, type SearchParams } from "@/lib/admin/format";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr, type L } from "@/lib/i18n";
import { ALL_MODULES, type ModuleKey } from "@/lib/schools/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Настройки школы", uz: "Maktab sozlamalari" }) };
}

export default async function AdminSettings({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang } = await schoolCtx(params);
  const sp = await searchParams;
  const labels = new Map<ModuleKey, L>();
  for (const g of NAV.student.groups) for (const it of g.items) if (it.module && !labels.has(it.module)) labels.set(it.module, it.label);
  const modules = ALL_MODULES.map((key) => ({ key, label: labels.get(key) ?? { ru: key, uz: key } }));
  const tab = one(sp.tab);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Настройки школы", uz: "Maktab sozlamalari" })}</PageTitle>
      <SettingsEditor key={tab ?? ""} config={school} modules={modules} initialTab={tab === "modules" || tab === "theme" ? tab : "profile"} />
    </>
  );
}
