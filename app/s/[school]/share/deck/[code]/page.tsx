import type { Metadata } from "next";
import Link from "next/link";
import CopyDeck from "@/components/flashcards/CopyDeck";
import SharedStudy from "@/components/flashcards/SharedStudy";
import { I } from "@/components/icons";
import { getLang, schoolCtx } from "@/lib/ctx";
import { readyDeckFor } from "@/lib/flashcards/ready";
import { decodeDeck, readySubject } from "@/lib/flashcards/share";
import { plural, tr, type L } from "@/lib/i18n";
import { getSchool } from "@/schools";
import { getSchoolData } from "@/lib/data";

type Params = Promise<{ school: string; code: string }>;

async function load(slug: string, code: string, lang: "ru" | "uz") {
  const school = getSchool(slug);
  if (!school) return null;
  const subjectId = readySubject(code);
  if (subjectId) {
    const data = getSchoolData(school);
    const subject = data.subjects.find((s) => s.id === subjectId);
    const deck = subject ? readyDeckFor(data, subject, lang) : null;
    return deck ? { title: deck.title, description: deck.description, cards: deck.cards.map((c) => ({ front: c.front, back: c.back })), readyId: deck.id } : null;
  }
  const d = decodeDeck(code);
  return d ? { title: d.title, description: undefined, cards: d.cards, readyId: undefined } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { school, code } = await params;
  const lang = await getLang();
  const deck = await load(school, code, lang);
  return { title: deck ? deck.title : tr(lang, { ru: "Колода карточек", uz: "Kartochkalar to'plami" }), robots: { index: false } };
}

// Колода карточек по ссылке: просмотр, учить в браузере (?mode=study), копировать к себе.
export default async function SharedDeckPage({ params, searchParams }: { params: Params; searchParams: Promise<{ mode?: string }> }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const [{ code }, sp] = await Promise.all([params, searchParams]);
  const t = (s: L) => tr(lang, s);
  const deck = await load(school.slug, code, lang);
  const here = `${base}/share/deck/${code}`;

  if (!deck)
    return (
      <div className="card card-pad mx-auto mt-6 flex max-w-[560px] flex-col items-start gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-btn bg-warn-soft text-warn">
          <I.Alert size={22} />
        </span>
        <h1 className="text-[20px] font-bold text-ink">{t({ ru: "Колода не открывается", uz: "To'plam ochilmayapti" })}</h1>
        <p className="text-[14.5px] text-ink-2">{t({ ru: "Ссылка повреждена или неполная. Попросите отправить её ещё раз.", uz: "Havola buzilgan yoki to'liq emas. Uni qayta yuborishni so'rang." })}</p>
        <Link href={`${base}/app/flashcards`} className="btn btn-sec">
          {t({ ru: "Мои карточки", uz: "Mening kartochkalarim" })}
        </Link>
      </div>
    );

  if (sp.mode === "study") return <SharedStudy title={deck.title} cards={deck.cards} backHref={here} readyId={deck.readyId} today={data.today} />;

  const n = deck.cards.length;
  return (
    <>
      <div className="mb-5">
        <div className="mb-2 flex items-center gap-2 text-[13px] font-bold text-muted">
          <I.Cards size={16} />
          {t({ ru: "Колода карточек", uz: "Kartochkalar to'plami" })} · {school.appName}
        </div>
        <h1 className="h-display text-[28px] break-words sm:text-[36px]">{deck.title}</h1>
        <div className="mt-2 text-[14px] text-muted">{t({ ru: `${n} ${plural(n, "карточка", "карточки", "карточек")}`, uz: `${n} ta kartochka` })}</div>
        {deck.description && <p className="mt-2 max-w-[70ch] text-[14.5px] text-ink-2">{deck.description}</p>}
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href={`${here}?mode=study`} className="btn btn-pri">
          <I.Play size={17} />
          {t({ ru: "Учить в браузере", uz: "Brauzerda o'rganish" })}
        </Link>
        <CopyDeck title={deck.title} cards={deck.cards} readyId={deck.readyId} today={data.today} className="btn btn-sec" />
      </div>
      <section className="card overflow-hidden">
        <ol className="divide-y divide-line">
          {deck.cards.map((c, i) => (
            <li key={i} className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 gap-y-1 px-4 py-3.5 sm:grid-cols-[28px_minmax(0,2fr)_minmax(0,3fr)] sm:px-5">
              <span className="text-[13px] font-bold tabular-nums text-muted">{i + 1}</span>
              <span className="text-[15px] font-semibold text-ink">{c.front}</span>
              <span className="col-start-2 text-[14px] text-ink-2 sm:col-start-3">{c.back}</span>
            </li>
          ))}
        </ol>
      </section>
      <p className="mt-4 text-[12.5px] text-muted">
        {t({
          ru: "«Копировать к себе» добавит колоду в раздел «Карточки» кабинета ученика на этом устройстве.",
          uz: "«O'zimga nusxalash» to'plamni shu qurilmadagi o'quvchi kabinetining «Kartochkalar» bo'limiga qo'shadi.",
        })}
      </p>
    </>
  );
}
