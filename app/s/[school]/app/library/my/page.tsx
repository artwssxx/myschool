import type { Metadata } from "next";
import QrCode from "@/components/QrCode";
import { MyLibrary, type MyTab } from "@/components/library/student/MyLibrary";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { getLibrary } from "@/lib/library/catalog";

const MY_TABS: MyTab[] = ["loans", "shelf", "notes", "history"];
type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const { lang } = await schoolCtx(params);
  return { title: tr(lang, { ru: "Моя библиотека", uz: "Mening kutubxonam" }) };
}

// «Моя библиотека»: билет с QR-кодом, на руках и брони, полка, заметки, история. Вкладка — в адресе (?tab=).
export default async function MyLibraryPage({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { school, lang, data } = await schoolCtx(params);
  const sp = await searchParams;
  const tab = (MY_TABS as string[]).includes(String(sp.tab)) ? (sp.tab as MyTab) : "loans";
  const { me } = getLibrary(school, data);
  return <MyLibrary tab={tab} qr={<QrCode value={me.card} size={88} label={tr(lang, { ru: `Читательский билет ${me.card}`, uz: `Kitobxon chiptasi ${me.card}` })} />} />;
}
