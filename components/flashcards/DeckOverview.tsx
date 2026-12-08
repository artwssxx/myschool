"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { DAY, dayBounds, fmtInterval } from "@/lib/flashcards/srs";
import type { CardState, FlashSeed } from "@/lib/flashcards/types";
import { plural } from "@/lib/i18n";
import { ShareDialog } from "./Dialogs";
import { Count, SOURCE_LABEL } from "./FlashHome";
import Sheet from "./Sheet";
import { NotFoundDeck } from "./Study";
import { useFlash, useNow } from "./useFlash";

function StateChip({ s, now }: { s: CardState | undefined; now: number }) {
  const t = useT();
  const { lang } = useSchool();
  if (!s || s.phase === "new") return <span className="chip bg-pri-soft text-pri-text">{t({ ru: "новая", uz: "yangi" })}</span>;
  if (s.phase !== "review") return <span className="chip bg-bad-soft text-bad">{t({ ru: "изучаю", uz: "o'rganilmoqda" })}</span>;
  if (s.due < dayBounds(now).end) return <span className="chip bg-good-soft text-good">{t({ ru: "сегодня", uz: "bugun" })}</span>;
  return <span className="chip bg-surface-2 text-ink-2">{t({ ru: `через ${fmtInterval(Math.max(DAY, s.due - now), lang)}`, uz: `${fmtInterval(Math.max(DAY, s.due - now), lang)} dan keyin` })}</span>;
}

export default function DeckOverview({ seed, deckId }: { seed: FlashSeed; deckId: string }) {
  const t = useT();
  const { base } = useSchool();
  const router = useRouter();
  const flash = useFlash(seed);
  const now = useNow(seed.now);
  const [share, setShare] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const deck = flash.find(deckId);
  if (!deck) return <NotFoundDeck ready={flash.ready} />;

  const path = `${base}/app/flashcards/${deck.id}`;
  const c = flash.countsFor(deck, now);
  const todo = c.fresh + c.learning + c.review;
  const isReady = deck.source === "ready";

  const editCopy = () => {
    // Копия с теми же карточками: прогресс сохраняется, готовая колода прячется.
    const copy = flash.createDeck({ title: deck.title, description: deck.description, subjectId: deck.subjectId, source: "own", cards: deck.cards }, seed.today);
    flash.setHidden((h) => ({ ...h, [deck.id]: true }));
    router.push(`${base}/app/flashcards/${copy.id}/edit`);
  };
  const remove = () => {
    flash.removeDeck(deck.id);
    router.push(`${base}/app/flashcards`);
  };

  return (
    <>
      <Link href={`${base}/app/flashcards`} className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ArrowLeft size={17} />
        {t({ ru: "Все колоды", uz: "Barcha to'plamlar" })}
      </Link>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="h-display text-[28px] break-words sm:text-[34px]">{deck.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-muted">
            <span className="chip bg-surface-2 text-ink-2">{t(SOURCE_LABEL[deck.source])}</span>
            {t({ ru: `${deck.cards.length} ${plural(deck.cards.length, "карточка", "карточки", "карточек")}`, uz: `${deck.cards.length} ta kartochka` })}
          </div>
          {deck.description && <p className="mt-2 max-w-[70ch] text-[14px] text-ink-2">{deck.description}</p>}
        </div>
      </div>

      <section className="card card-pad mb-4">
        <div className="text-[13px] font-bold text-muted">{t({ ru: "Карточки на сегодня", uz: "Bugungi kartochkalar" })}</div>
        <div className="mt-2 grid grid-cols-3 gap-3 sm:max-w-[420px]">
          {[
            { n: c.fresh, tone: "new" as const, l: t({ ru: "Новые", uz: "Yangi" }) },
            { n: c.learning, tone: "learn" as const, l: t({ ru: "Изучаю", uz: "O'rganish" }) },
            { n: c.review, tone: "due" as const, l: t({ ru: "Повторить", uz: "Takrorlash" }) },
          ].map((x) => (
            <div key={x.tone}>
              <div className="h-display text-[30px]">
                <Count n={x.n} tone={x.tone} />
              </div>
              <div className="text-[12.5px] font-semibold text-muted">{x.l}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {todo > 0 ? (
            <Link href={`${path}/study`} className="btn btn-pri">
              <I.Play size={17} />
              {t({ ru: "Учить", uz: "O'rganish" })}
            </Link>
          ) : (
            <div className="flex items-center gap-2 text-[14px] font-semibold text-good">
              <I.CheckCircle size={18} />
              {deck.cards.length ? t({ ru: "На сегодня всё. Возвращайтесь завтра.", uz: "Bugun uchun hammasi. Ertaga qayting." }) : t({ ru: "В колоде пока нет карточек.", uz: "To'plamda hozircha kartochkalar yo'q." })}
            </div>
          )}
          {deck.cards.length > 0 && (
            <Link href={`${path}/study?mode=practice`} className="btn btn-sec">
              <I.Repeat size={17} />
              {t({ ru: "Практика", uz: "Mashq" })}
            </Link>
          )}
        </div>
      </section>

      <div className="mb-4 flex flex-wrap gap-2">
        {isReady ? (
          <button type="button" className="btn btn-sec" onClick={editCopy}>
            <I.Pencil size={16} />
            {t({ ru: "Редактировать копию", uz: "Nusxani tahrirlash" })}
          </button>
        ) : (
          <Link href={`${path}/edit`} className="btn btn-sec">
            <I.Pencil size={16} />
            {t({ ru: "Редактировать карточки", uz: "Kartochkalarni tahrirlash" })}
          </Link>
        )}
        <button type="button" className="btn btn-sec" onClick={() => setShare(true)} disabled={!deck.cards.length}>
          <I.Send size={16} />
          {t({ ru: "Поделиться", uz: "Ulashish" })}
        </button>
        <button type="button" className="btn btn-ghost text-bad" onClick={() => setConfirm(true)}>
          <I.Trash size={16} />
          {isReady ? t({ ru: "Скрыть", uz: "Yashirish" }) : t({ ru: "Удалить", uz: "O'chirish" })}
        </button>
      </div>
      {isReady && (
        <p className="mb-4 -mt-1 text-[12.5px] text-muted">
          {t({ ru: "Готовую колоду собирает школа. Копию можно менять — прогресс по карточкам сохранится.", uz: "Tayyor to'plamni maktab yig'adi. Nusxani o'zgartirish mumkin — kartochkalar bo'yicha natijalar saqlanadi." })}
        </p>
      )}

      {deck.cards.length > 0 && (
        <section className="card overflow-hidden">
          <h2 className="border-b border-line px-5 py-3 text-[14px] font-bold text-ink-2">{t({ ru: "Карточки", uz: "Kartochkalar" })}</h2>
          <ul className="divide-y divide-line">
            {deck.cards.map((card) => (
              <li key={card.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 px-4 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] sm:px-5">
                <div className="min-w-0 text-[14.5px] font-semibold text-ink sm:truncate">{card.front}</div>
                <div className="col-span-2 row-start-2 min-w-0 text-[13.5px] text-ink-2 sm:col-span-1 sm:row-start-1 sm:col-start-2 sm:truncate">{card.back}</div>
                <div className="col-start-2 row-start-1 sm:col-start-3">
                  <StateChip s={flash.progress[card.id]} now={now} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ShareDialog open={share} onClose={() => setShare(false)} deck={deck} />
      <Sheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title={isReady ? t({ ru: "Скрыть колоду?", uz: "To'plam yashirilsinmi?" }) : t({ ru: "Удалить колоду?", uz: "To'plam o'chirilsinmi?" })}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button type="button" className="btn btn-pri" onClick={remove}>
              {isReady ? t({ ru: "Скрыть", uz: "Yashirish" }) : t({ ru: "Удалить", uz: "O'chirish" })}
            </button>
          </>
        }
      >
        <p className="text-[14.5px] text-ink-2">
          {isReady
            ? t({ ru: "Колода пропадёт из списка. Вернуть её можно в настройках карточек.", uz: "To'plam ro'yxatdan yo'qoladi. Uni kartochkalar sozlamalarida qaytarish mumkin." })
            : t({ ru: `«${deck.title}» и её карточки будут удалены с этого устройства.`, uz: `«${deck.title}» va uning kartochkalari shu qurilmadan o'chiriladi.` })}
        </p>
      </Sheet>
    </>
  );
}
