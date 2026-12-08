"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { afterAnswer, answer, buildQueue, dayKey, fmtInterval, newState, nextCard, preview, shuffled, type StudyQueue } from "@/lib/flashcards/srs";
import type { Deck, FlashCard, FlashSeed, Rating } from "@/lib/flashcards/types";
import { plural, type L } from "@/lib/i18n";
import { Count } from "./FlashHome";
import { useFlash, useNow } from "./useFlash";

const RATINGS: { r: Rating; label: L; cls: string }[] = [
  { r: 1, label: { ru: "Снова", uz: "Yana" }, cls: "bg-bad-soft text-bad" },
  { r: 2, label: { ru: "Трудно", uz: "Qiyin" }, cls: "bg-warn-soft text-warn" },
  { r: 3, label: { ru: "Хорошо", uz: "Yaxshi" }, cls: "bg-good-soft text-good" },
  { r: 4, label: { ru: "Легко", uz: "Oson" }, cls: "bg-pri-soft text-pri-text" },
];

/** Лицевая и оборотная сторона карточки. */
function CardFace({ card, revealed }: { card: FlashCard; revealed: boolean }) {
  const t = useT();
  return (
    <div className="card flex min-h-[44dvh] flex-col items-center justify-center gap-5 px-5 py-8 text-center sm:min-h-[360px] sm:px-10" aria-live="polite">
      <div className="max-w-full whitespace-pre-wrap break-words text-[22px] font-bold leading-snug text-ink sm:text-[26px]">{card.front}</div>
      {revealed ? (
        <>
          <div className="h-px w-full max-w-[420px] bg-line-2" aria-hidden="true" />
          <div className="max-w-full whitespace-pre-wrap break-words text-[17px] leading-relaxed text-ink-2 sm:text-[19px]">{card.back}</div>
        </>
      ) : (
        <div className="text-[13px] font-semibold text-muted">{t({ ru: "Вспомните ответ", uz: "Javobni eslang" })}</div>
      )}
    </div>
  );
}

/** Нижняя панель: «Показать ответ» или четыре оценки. Клавиши: пробел, 1–4. */
function Controls({ revealed, onReveal, onRate, hints }: { revealed: boolean; onReveal: () => void; onRate: (r: Rating) => void; hints?: Record<Rating, string> }) {
  const t = useT();
  const kbd = "hidden rounded-[4px] border border-current/30 px-1 text-[11px] font-bold leading-4 opacity-70 sm:inline";
  return (
    <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-10 -mx-1 mt-4 bg-bg/95 px-1 py-2 backdrop-blur-sm lg:bottom-0">
      {revealed ? (
        <div className="grid grid-cols-4 gap-2" role="group" aria-label={t({ ru: "Насколько хорошо вы знали ответ?", uz: "Javobni qanchalik yaxshi bildingiz?" })}>
          {RATINGS.map((x) => (
            <button key={x.r} type="button" onClick={() => onRate(x.r)} className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-btn px-1 ${x.cls} hover:opacity-90`}>
              <span className="flex items-center gap-1.5 text-[15px] font-bold">
                <span className={kbd}>{x.r}</span>
                {t(x.label)}
              </span>
              {hints && <span className="text-[12px] font-semibold tabular-nums opacity-80">{hints[x.r]}</span>}
            </button>
          ))}
        </div>
      ) : (
        <button type="button" onClick={onReveal} className="btn btn-pri min-h-[60px] w-full text-[16px]">
          {t({ ru: "Показать ответ", uz: "Javobni ko'rsatish" })}
          <span className="hidden rounded-[4px] border border-current/40 px-1.5 text-[11px] leading-4 opacity-80 sm:inline">{t({ ru: "пробел", uz: "probel" })}</span>
        </button>
      )}
    </div>
  );
}

function useKeys(revealed: boolean, onReveal: () => void, onRate: (r: Rating) => void, active: boolean) {
  const ref = useRef({ revealed, onReveal, onRate, active });
  ref.current = { revealed, onReveal, onRate, active };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = ref.current;
      if (!s.active || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === " " || e.key === "Enter") {
        if (el?.tagName === "BUTTON" && e.key === "Enter") return;
        e.preventDefault();
        if (s.revealed) s.onRate(3);
        else s.onReveal();
      } else if (s.revealed && ["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        s.onRate(Number(e.key) as Rating);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-pri transition-[width]" style={{ width: `${pct}%` }} />
    </div>
  );
}

/**
 * Дополнительная практика: все карточки вперемешку, расписание не меняется.
 * «Снова» возвращает карточку через три, «Трудно» — в конец.
 */
export function PracticeSession({ cards, title, backHref, backLabel, onCopy }: { cards: FlashCard[]; title: string; backHref?: string; backLabel?: string; onCopy?: React.ReactNode }) {
  const t = useT();
  const [order, setOrder] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [answered, setAnswered] = useState(0);
  const [round, setRound] = useState(0);
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  useEffect(() => {
    setOrder(shuffled(cards.map((c) => c.id), Date.now() % 100000));
    setAnswered(0);
    setRevealed(false);
  }, [cards, round]);
  const current = order.length ? byId.get(order[0]) : undefined;
  const rate = useCallback(
    (r: Rating) => {
      setOrder((o) => {
        const [head, ...rest] = o;
        if (r === 1) return [...rest.slice(0, 3), head, ...rest.slice(3)];
        if (r === 2) return [...rest, head];
        return rest;
      });
      setAnswered((n) => n + 1);
      setRevealed(false);
    },
    [],
  );
  useKeys(revealed, () => setRevealed(true), rate, !!current);
  const left = order.length;

  return (
    <div className="mx-auto max-w-[720px]">
      <div className="mb-3 flex items-center gap-3">
        {backHref && (
          <Link href={backHref} className="btn btn-ghost -ml-2 px-2" aria-label={backLabel}>
            <I.ArrowLeft size={18} />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] font-bold text-ink">{title}</div>
          <div className="text-[13px] text-muted">
            {t({ ru: `Дополнительная практика: осталось ${left}. Ответы не меняют расписание.`, uz: `Qo'shimcha mashq: ${left} ta qoldi. Javoblar jadvalni o'zgartirmaydi.` })}
          </div>
        </div>
      </div>
      <div className="mb-4">
        <ProgressBar done={cards.length - left} total={cards.length} />
      </div>
      {current ? (
        <>
          <CardFace card={current} revealed={revealed} />
          <Controls revealed={revealed} onReveal={() => setRevealed(true)} onRate={rate} />
        </>
      ) : order.length === 0 && answered > 0 ? (
        <div className="card card-pad flex flex-col items-start gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-btn bg-good-soft text-good">
            <I.CheckCircle size={22} />
          </span>
          <div className="text-[18px] font-bold text-ink">{t({ ru: "Круг пройден", uz: "Aylana tugadi" })}</div>
          <div className="text-[14px] text-ink-2">{t({ ru: `Ответов: ${answered}.`, uz: `Javoblar: ${answered}.` })}</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-pri" onClick={() => setRound((r) => r + 1)}>
              <I.Repeat size={17} />
              {t({ ru: "Ещё круг", uz: "Yana bir aylana" })}
            </button>
            {onCopy}
            {backHref && (
              <Link href={backHref} className="btn btn-sec">
                {backLabel}
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="card min-h-[44dvh] sm:min-h-[360px]" />
      )}
    </div>
  );
}

/** Занятие по расписанию: изучаемые, повторения и новые в пределах дневных лимитов. */
function SrsSession({ deck, flash, seedNow }: { deck: Deck; flash: ReturnType<typeof useFlash>; seedNow: number }) {
  const t = useT();
  const { lang, base } = useSchool();
  const [q, setQ] = useState<StudyQueue | null>(null);
  const [cur, setCur] = useState<{ id: string; shown: number } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [answered, setAnswered] = useState(0);
  const [total, setTotal] = useState(0);
  const [wait, setWait] = useState<number | null>(null);
  const now = useNow(seedNow, 15_000);
  const byId = useMemo(() => new Map(deck.cards.map((c) => [c.id, c])), [deck.cards]);
  const deckHref = `${base}/app/flashcards/${deck.id}`;

  const pick = useCallback((queue: StudyQueue) => {
    const n = nextCard(queue, Date.now());
    if ("from" in n) {
      setCur({ id: n.id, shown: Date.now() });
      setWait(null);
    } else {
      setCur(null);
      setWait(n.wait);
    }
    setRevealed(false);
  }, []);

  // Очередь строим один раз, когда демо-хранилище прочитано.
  useEffect(() => {
    if (!flash.ready || q) return;
    const nowMs = Date.now();
    const queue = buildQueue(deck.cards, flash.progress, nowMs, flash.limitsFor(deck.id, nowMs), flash.settings.shuffle, Number(dayKey(nowMs).replace(/-/g, "")));
    setQ(queue);
    setTotal(queue.queue.length + queue.learning.length);
    pick(queue);
  }, [flash.ready, q, deck, flash.progress, flash.limitsFor, flash.settings.shuffle, flash, pick]);

  // Если ждём карточку в изучении, проверяем снова по таймеру.
  useEffect(() => {
    if (q && !cur && wait != null) pick(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);

  const state = cur ? flash.progress[cur.id] ?? newState() : null;
  const hints = useMemo(() => {
    if (!state) return undefined;
    const p = preview(state, now);
    return { 1: fmtInterval(p[1], lang), 2: fmtInterval(p[2], lang), 3: fmtInterval(p[3], lang), 4: fmtInterval(p[4], lang) } as Record<Rating, string>;
  }, [state, now, lang]);

  const rate = useCallback(
    (r: Rating) => {
      if (!cur || !q) return;
      const nowMs = Date.now();
      const prev = flash.progress[cur.id] ?? newState();
      const next = answer(prev, r, nowMs);
      flash.record(deck.id, cur.id, next, prev.phase === "new", nowMs - cur.shown, nowMs);
      const nq = afterAnswer(q, cur.id, next, nowMs);
      setQ(nq);
      setAnswered((n) => n + 1);
      pick(nq);
    },
    [cur, q, flash, deck.id, pick],
  );
  useKeys(revealed, () => setRevealed(true), rate, !!cur);

  const counts = q
    ? {
        fresh: q.queue.filter((x) => x.kind === "new").length,
        learning: q.learning.length,
        review: q.queue.filter((x) => x.kind === "review").length,
      }
    : flash.countsFor(deck, now);
  const card = cur ? byId.get(cur.id) : undefined;
  const left = counts.fresh + counts.learning + counts.review;

  return (
    <div className="mx-auto max-w-[720px]">
      <div className="mb-3 flex items-center gap-3">
        <Link href={deckHref} className="btn btn-ghost -ml-2 px-2" aria-label={t({ ru: "К колоде", uz: "To'plamga" })}>
          <I.ArrowLeft size={18} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] font-bold text-ink">{deck.title}</div>
          <div className="flex flex-wrap gap-x-3 text-[13px] text-muted">
            <span>
              {t({ ru: "Новые", uz: "Yangi" })} <Count n={counts.fresh} tone="new" />
            </span>
            <span>
              {t({ ru: "Изучаю", uz: "O'rganish" })} <Count n={counts.learning} tone="learn" />
            </span>
            <span>
              {t({ ru: "Повторить", uz: "Takrorlash" })} <Count n={counts.review} tone="due" />
            </span>
          </div>
        </div>
        <Link href={`${deckHref}/edit`} className="btn btn-ghost px-3 text-[14px]">
          <I.Pencil size={16} />
          <span className="hidden sm:inline">{t({ ru: "Изменить", uz: "Tahrirlash" })}</span>
        </Link>
      </div>
      <div className="mb-4">
        <ProgressBar done={answered} total={Math.max(total, answered + left)} />
      </div>

      {card ? (
        <>
          <CardFace card={card} revealed={revealed} />
          <Controls revealed={revealed} onReveal={() => setRevealed(true)} onRate={rate} hints={hints} />
          <p className="mt-2 hidden text-center text-[12.5px] text-muted sm:block">
            {t({ ru: "Пробел — показать ответ или «Хорошо», 1–4 — оценка.", uz: "Probel — javobni ko'rsatish yoki «Yaxshi», 1–4 — baho." })}
          </p>
        </>
      ) : q ? (
        <div className="card card-pad flex flex-col items-start gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-btn bg-good-soft text-good">
            <I.Trophy size={22} />
          </span>
          <div className="text-[18px] font-bold text-ink">{t({ ru: "Поздравляем! На сегодня колода пройдена.", uz: "Tabriklaymiz! Bugun uchun to'plam tugadi." })}</div>
          {answered > 0 && (
            <div className="text-[14px] text-ink-2">
              {lang === "ru" ? `Вы ответили на ${answered} ${plural(answered, "карточку", "карточки", "карточек")}.` : `Siz ${answered} ta kartochkaga javob berdingiz.`}
            </div>
          )}
          {wait != null && (
            <div className="text-[14px] text-ink-2">
              {t({ ru: `Карточки в изучении вернутся через ${fmtInterval(wait, "ru")}.`, uz: `O'rganilayotgan kartochkalar ${fmtInterval(wait, "uz")} dan keyin qaytadi.` })}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Link href={`${deckHref}/study?mode=practice`} className="btn btn-pri">
              <I.Repeat size={17} />
              {t({ ru: "Дополнительная практика", uz: "Qo'shimcha mashq" })}
            </Link>
            <Link href={deckHref} className="btn btn-sec">
              {t({ ru: "К колоде", uz: "To'plamga" })}
            </Link>
          </div>
          <p className="text-[12.5px] text-muted">{t({ ru: "Практика — круг по всем карточкам; расписание и лимиты не меняются.", uz: "Mashq — barcha kartochkalar bo'yicha aylana; jadval va limitlar o'zgarmaydi." })}</p>
        </div>
      ) : (
        <div className="card min-h-[44dvh] sm:min-h-[360px]" />
      )}
    </div>
  );
}

/** Страница занятия в кабинете: по расписанию или дополнительная практика. */
export default function StudyDeck({ seed, deckId, practice }: { seed: FlashSeed; deckId: string; practice: boolean }) {
  const t = useT();
  const { base } = useSchool();
  const flash = useFlash(seed);
  const deck = flash.find(deckId);
  if (!deck) return <NotFoundDeck ready={flash.ready} />;
  if (!deck.cards.length)
    return (
      <div className="card card-pad text-[15px] text-ink-2">
        {t({ ru: "В колоде пока нет карточек.", uz: "To'plamda hozircha kartochkalar yo'q." })}{" "}
        <Link className="font-bold text-pri-text underline" href={`${base}/app/flashcards/${deck.id}/edit`}>
          {t({ ru: "Добавить", uz: "Qo'shish" })}
        </Link>
      </div>
    );
  if (practice) return <PracticeSession cards={deck.cards} title={deck.title} backHref={`${base}/app/flashcards/${deck.id}`} backLabel={t({ ru: "К колоде", uz: "To'plamga" })} />;
  return <SrsSession deck={deck} flash={flash} seedNow={seed.now} />;
}

export function NotFoundDeck({ ready }: { ready: boolean }) {
  const t = useT();
  const { base } = useSchool();
  if (!ready) return <div className="card min-h-[200px]" />;
  return (
    <div className="card card-pad flex flex-col items-start gap-3">
      <div className="text-[16px] font-bold text-ink">{t({ ru: "Колода не найдена", uz: "To'plam topilmadi" })}</div>
      <p className="text-[14px] text-ink-2">{t({ ru: "Возможно, её удалили на этом устройстве.", uz: "Ehtimol, u shu qurilmada o'chirilgan." })}</p>
      <Link href={`${base}/app/flashcards`} className="btn btn-sec">
        {t({ ru: "Все колоды", uz: "Barcha to'plamlar" })}
      </Link>
    </div>
  );
}
