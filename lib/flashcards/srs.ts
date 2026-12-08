import type { Lang } from "@/lib/i18n";
import type { CardState, FlashCard, Rating } from "./types";

// Интервальное повторение: вариант SM-2 в духе Anki.
// Новая карточка проходит шаги изучения (1 и 10 минут), затем «выпускается» на повторение
// с интервалом 1 день («Хорошо») или 4 дня («Легко»). Дальше интервал умножается на
// коэффициент лёгкости (старт 2,5): «Трудно» — ×1,2 и лёгкость −0,15, «Хорошо» — ×лёгкость,
// «Легко» — ×лёгкость×1,3 и лёгкость +0,15. «Снова» на повторении — забывание: лёгкость −0,2,
// шаг переучивания 10 минут и интервал 1 день. Всё детерминировано (без случайного разброса).

export const MIN = 60_000;
export const DAY = 86_400_000;
export const LEARN_STEPS = [1, 10]; // минуты
export const RELEARN_STEPS = [10];
export const GRADUATING_IVL = 1; // дни
export const EASY_IVL = 4;
export const START_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MAX_IVL = 3650;
export const HARD_FACTOR = 1.2;
export const EASY_BONUS = 1.3;
/** Если больше ничего нет, карточки в изучении показываем на 20 минут раньше срока. */
export const LEARN_AHEAD = 20 * MIN;

const TZ_OFFSET = 5 * 3600 * 1000; // Ташкент, UTC+5 без перехода на летнее время

export function newState(): CardState {
  return { phase: "new", due: 0, ivl: 0, ease: START_EASE, reps: 0, lapses: 0, step: 0 };
}

/** Начало и конец суток по Ташкенту, в которые попадает момент now. */
export function dayBounds(now: number): { start: number; end: number } {
  const start = Math.floor((now + TZ_OFFSET) / DAY) * DAY - TZ_OFFSET;
  return { start, end: start + DAY };
}

/** Дата YYYY-MM-DD по Ташкенту. */
export function dayKey(now: number): string {
  return new Date(now + TZ_OFFSET).toISOString().slice(0, 10);
}

/** Полночь по Ташкенту для даты YYYY-MM-DD, мс. */
export function dayStart(iso: string): number {
  return Date.parse(`${iso}T00:00:00Z`) - TZ_OFFSET;
}

function stepDelay(steps: number[], step: number, rating: Rating): number {
  if (rating === 2) {
    // «Трудно»: на первом шаге — среднее первых двух шагов, дальше — повтор текущего шага.
    if (step === 0 && steps.length > 1) return ((steps[0] + steps[1]) / 2) * MIN;
    return steps[Math.min(step, steps.length - 1)] * MIN;
  }
  return steps[Math.min(step, steps.length - 1)] * MIN;
}

const clampIvl = (d: number) => Math.min(MAX_IVL, Math.max(1, Math.round(d)));

/** Ответ на карточку: новое состояние. */
export function answer(card: CardState, rating: Rating, now: number): CardState {
  const base = { ...card, reps: card.reps + 1, last: now };

  if (card.phase === "new" || card.phase === "learning") {
    const step = card.phase === "new" ? 0 : card.step;
    if (rating === 1) return { ...base, phase: "learning", step: 0, due: now + LEARN_STEPS[0] * MIN };
    if (rating === 2) return { ...base, phase: "learning", step, due: now + stepDelay(LEARN_STEPS, step, 2) };
    if (rating === 3) {
      if (step + 1 < LEARN_STEPS.length) return { ...base, phase: "learning", step: step + 1, due: now + LEARN_STEPS[step + 1] * MIN };
      return { ...base, phase: "review", step: 0, ivl: GRADUATING_IVL, due: now + GRADUATING_IVL * DAY };
    }
    return { ...base, phase: "review", step: 0, ivl: EASY_IVL, due: now + EASY_IVL * DAY };
  }

  if (card.phase === "relearning") {
    const ivl = Math.max(1, card.ivl);
    if (rating === 1) return { ...base, step: 0, due: now + RELEARN_STEPS[0] * MIN };
    if (rating === 2) return { ...base, due: now + stepDelay(RELEARN_STEPS, card.step, 2) };
    if (rating === 3) {
      if (card.step + 1 < RELEARN_STEPS.length) return { ...base, step: card.step + 1, due: now + RELEARN_STEPS[card.step + 1] * MIN };
      return { ...base, phase: "review", step: 0, ivl, due: now + ivl * DAY };
    }
    return { ...base, phase: "review", step: 0, ivl: ivl + 1, due: now + (ivl + 1) * DAY };
  }

  // Повторение.
  const ivl = Math.max(1, card.ivl);
  const late = Math.max(0, Math.floor((now - card.due) / DAY));
  if (rating === 1) {
    return { ...base, phase: "relearning", step: 0, lapses: card.lapses + 1, ease: Math.max(MIN_EASE, card.ease - 0.2), ivl: 1, due: now + RELEARN_STEPS[0] * MIN };
  }
  const hard = clampIvl(Math.max(ivl + 1, ivl * HARD_FACTOR));
  const good = clampIvl(Math.max(hard + 1, (ivl + late / 2) * card.ease));
  const easy = clampIvl(Math.max(good + 1, (ivl + late) * card.ease * EASY_BONUS));
  if (rating === 2) return { ...base, ivl: hard, ease: Math.max(MIN_EASE, card.ease - 0.15), due: now + hard * DAY };
  if (rating === 3) return { ...base, ivl: good, due: now + good * DAY };
  return { ...base, ivl: easy, ease: card.ease + 0.15, due: now + easy * DAY };
}

/** Через сколько покажем карточку после каждого ответа (мс) — подписи на кнопках. */
export function preview(card: CardState, now: number): Record<Rating, number> {
  return {
    1: answer(card, 1, now).due - now,
    2: answer(card, 2, now).due - now,
    3: answer(card, 3, now).due - now,
    4: answer(card, 4, now).due - now,
  };
}

/** «<1 мин», «10 мин», «3 ч», «4 д», «1,5 мес», «2 г». */
export function fmtInterval(ms: number, lang: Lang): string {
  const u = lang === "uz" ? { m: "daq", h: "soat", d: "kun", mo: "oy", y: "yil" } : { m: "мин", h: "ч", d: "д", mo: "мес", y: "г" };
  const num = (v: number) => (v >= 10 || Number.isInteger(v) ? String(Math.round(v)) : v.toFixed(1).replace(".", ","));
  if (ms < MIN) return `<1 ${u.m}`;
  if (ms < 60 * MIN) return `${Math.round(ms / MIN)} ${u.m}`;
  if (ms < DAY) return `${Math.round(ms / (60 * MIN))} ${u.h}`;
  const days = ms / DAY;
  if (days < 30) return `${Math.round(days)} ${u.d}`;
  if (days < 365) return `${num(Math.round((days / 30) * 10) / 10)} ${u.mo}`;
  return `${num(Math.round((days / 365) * 10) / 10)} ${u.y}`;
}

// ── Счётчики и очередь занятия ──────────────────────────────────────────────────────────

export interface Limits {
  /** Сколько ещё новых карточек можно сегодня. */
  newLeft: number;
  /** Сколько ещё повторений можно сегодня. */
  reviewLeft: number;
}

export interface DeckCounts {
  fresh: number;
  learning: number;
  review: number;
}

type Progress = Record<string, CardState | undefined>;

/** Счётчики колоды на сегодня: новые (в пределах лимита), в изучении, к повторению (в пределах лимита). */
export function deckCounts(cards: FlashCard[], progress: Progress, now: number, limits: Limits): DeckCounts {
  const { end } = dayBounds(now);
  let fresh = 0;
  let learning = 0;
  let review = 0;
  for (const c of cards) {
    const s = progress[c.id];
    if (!s || s.phase === "new") fresh++;
    else if (s.phase === "learning" || s.phase === "relearning") {
      if (s.due < end) learning++;
    } else if (s.due < end) review++;
  }
  return { fresh: Math.min(fresh, Math.max(0, limits.newLeft)), learning, review: Math.min(review, Math.max(0, limits.reviewLeft)) };
}

/** Сколько карточек колоды уже на повторении (выучены хотя бы раз). */
export function maturedCount(cards: FlashCard[], progress: Progress): number {
  return cards.filter((c) => progress[c.id]?.phase === "review").length;
}

/** Детерминированный генератор для перемешивания. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: T[], seed: number): T[] {
  const r = seededRandom(seed);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export interface StudyQueue {
  /** Карточки в изучении со сроком (показываются, когда срок наступил). */
  learning: { id: string; due: number }[];
  /** Повторения и новые карточки — по порядку. */
  queue: { id: string; kind: "review" | "new" }[];
}

/**
 * Очередь занятия: изучаемые карточки со сроком сегодня, повторения (до лимита) и новые (до лимита),
 * новые равномерно вперемешку с повторениями. shuffle — перемешать новые (seed — номер дня).
 */
export function buildQueue(cards: FlashCard[], progress: Progress, now: number, limits: Limits, shuffle = false, seed = 1): StudyQueue {
  const { end } = dayBounds(now);
  const learning: StudyQueue["learning"] = [];
  const reviews: { id: string; due: number }[] = [];
  const fresh: string[] = [];
  for (const c of cards) {
    const s = progress[c.id];
    if (!s || s.phase === "new") fresh.push(c.id);
    else if (s.phase === "learning" || s.phase === "relearning") {
      if (s.due < end) learning.push({ id: c.id, due: s.due });
    } else if (s.due < end) reviews.push({ id: c.id, due: s.due });
  }
  learning.sort((a, b) => a.due - b.due);
  reviews.sort((a, b) => a.due - b.due);
  const rv = reviews.slice(0, Math.max(0, limits.reviewLeft)).map((x) => x.id);
  let nw = fresh.slice(0, Math.max(0, limits.newLeft));
  if (shuffle) nw = shuffled(fresh, seed).slice(0, Math.max(0, limits.newLeft));
  const queue: StudyQueue["queue"] = [];
  // Новые — равномерно между повторениями: k-я новая встаёт примерно на позицию k·total/new.
  const total = rv.length + nw.length;
  let ri = 0;
  let ni = 0;
  for (let pos = 0; ri < rv.length || ni < nw.length; pos++) {
    const wantNew = ni < nw.length && (ri >= rv.length || (pos + 1) * nw.length >= (ni + 1) * total);
    if (wantNew) queue.push({ id: nw[ni++], kind: "new" });
    else queue.push({ id: rv[ri++], kind: "review" });
  }
  return { learning, queue };
}

/**
 * Следующая карточка: сначала изучаемые, у которых наступил срок; затем очередь; если очередь пуста —
 * изучаемые с запасом LEARN_AHEAD. null — на сегодня всё (wait — через сколько мс будет следующая).
 */
export function nextCard(q: StudyQueue, now: number): { id: string; from: "learning" | "queue" } | { id: null; wait: number | null } {
  const first = q.learning[0];
  if (first && first.due <= now) return { id: first.id, from: "learning" };
  if (q.queue.length) return { id: q.queue[0].id, from: "queue" };
  if (first && first.due - now <= LEARN_AHEAD) return { id: first.id, from: "learning" };
  return { id: null, wait: first ? first.due - now : null };
}

/** Убрать показанную карточку из очереди и, если она ещё изучается сегодня, вернуть со сроком. */
export function afterAnswer(q: StudyQueue, id: string, next: CardState, now: number): StudyQueue {
  const { end } = dayBounds(now);
  const learning = q.learning.filter((x) => x.id !== id);
  const queue = q.queue.filter((x) => x.id !== id);
  if ((next.phase === "learning" || next.phase === "relearning") && next.due < end) {
    learning.push({ id, due: next.due });
    learning.sort((a, b) => a.due - b.due);
  }
  return { learning, queue };
}
