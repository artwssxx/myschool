import type { Metadata } from "next";
import Link from "next/link";
import { Reader } from "@/components/library/student/Reader";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { getLibrary } from "@/lib/library/catalog";
import { getText } from "@/lib/library/texts";

type Params = Promise<{ school: string; id: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { school, lang, data } = await schoolCtx(params as unknown as SchoolParams);
  const id = decodeURIComponent((await params).id);
  const e = getLibrary(school, data).editions.find((x) => x.id === id);
  return { title: e ? `${e.title} — ${tr(lang, { ru: "читалка", uz: "o'qish" })}` : tr(lang, { ru: "Библиотека", uz: "Kutubxona" }) };
}

// Читалка: текст издания отдаёт сервер, оформление и сохранение места — на клиенте.
export default async function ReadPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { school, lang, base, data } = await schoolCtx(params as unknown as SchoolParams);
  const id = decodeURIComponent((await params).id);
  const sp = await searchParams;
  const e = getLibrary(school, data).editions.find((x) => x.id === id);
  const text = e?.textId ? getText(e.textId) : null;
  if (!e || !text) {
    return (
      <div className="card card-pad max-w-xl">
        <h2 className="mb-1 text-[17px] font-bold">{tr(lang, { ru: "Электронной версии нет", uz: "Elektron nusxasi yo'q" })}</h2>
        <p className="mb-4 text-[14.5px] text-ink-2">
          {tr(lang, {
            ru: "У этого издания нет текста для чтения онлайн. Если это загруженный учителем файл, его можно открыть на странице издания.",
            uz: "Bu nashrning onlayn o'qish uchun matni yo'q. Agar bu o'qituvchi yuklagan fayl bo'lsa, uni nashr sahifasida ochish mumkin.",
          })}
        </p>
        <Link href={e ? `${base}/app/library/book/${encodeURIComponent(id)}` : `${base}/app/library/catalog`} className="btn btn-sec">
          {e ? tr(lang, { ru: "К изданию", uz: "Nashrga" }) : tr(lang, { ru: "В каталог", uz: "Katalogga" })}
        </Link>
      </div>
    );
  }
  const start = [sp.p, sp.c].find((v): v is string => typeof v === "string" && /^c\d+(-\d+)?$/.test(v));
  return <Reader edition={{ id: e.id, title: e.title, authors: e.authors }} text={text} startChapter={start} />;
}
