import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NotebookView, { type NbTab } from "@/components/notebooks/NotebookView";
import { getLang, schoolCtx } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { autoNotebooks } from "@/lib/notebooks/sources";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Тетрадь", uz: "Daftar" }) };
}

const TABS: NbTab[] = ["sources", "chat", "studio"];

// Тетрадь: источники, чат с номерами источников и «Студия». ?tab= — открытая вкладка на телефоне.
export default async function NotebookPage({ params, searchParams }: { params: Promise<{ school: string; id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { school, lang, data } = await schoolCtx(params);
  if (!school.modules.includes("notebooks")) notFound();
  const [{ id: raw }, sp] = await Promise.all([params, searchParams]);
  const id = decodeURIComponent(raw);
  const library = autoNotebooks(data, lang);
  const auto = id.startsWith("s-") ? (library.find((n) => n.id === id) ?? null) : null;
  if (id.startsWith("s-") && !auto) notFound();
  const tab = TABS.find((x) => x === sp.tab) ?? "chat";
  return <NotebookView key={id} id={id} auto={auto} library={library} subjects={data.subjects} today={data.today} tab={tab} />;
}
