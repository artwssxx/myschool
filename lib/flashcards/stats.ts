import { addDays } from "@/lib/data/helpers";
import type { DayLog, StudyLog } from "./types";

// Журнал занятий: запись ответа, тепловая карта и серия дней подряд.

export function emptyDay(): DayLog {
  return { reviews: 0, newCards: 0, ms: 0, decks: {} };
}

/** Записать ответ в журнал (чистая функция). wasNew — карточка показана впервые. */
export function logAnswer(log: StudyLog, date: string, deckId: string, wasNew: boolean, ms: number): StudyLog {
  const d = log[date] ?? emptyDay();
  const deck = d.decks[deckId] ?? { n: 0, r: 0 };
  const next: DayLog = {
    reviews: d.reviews + 1,
    newCards: d.newCards + (wasNew ? 1 : 0),
    ms: d.ms + Math.max(0, Math.min(ms, 5 * 60_000)),
    decks: { ...d.decks, [deckId]: wasNew ? { ...deck, n: deck.n + 1 } : { ...deck, r: deck.r + 1 } },
  };
  return { ...log, [date]: next };
}

export interface StreakStats {
  /** Дней подряд до сегодня включительно (если сегодня ещё не занимались — до вчера). */
  current: number;
  longest: number;
  daysLearned: number;
  total: number;
  /** Среднее число ответов в день за дни с занятиями. */
  avg: number;
  studiedToday: boolean;
}

export function streakStats(log: StudyLog, today: string): StreakStats {
  const days = Object.keys(log)
    .filter((d) => d <= today && (log[d]?.reviews ?? 0) > 0)
    .sort();
  const set = new Set(days);
  const studiedToday = set.has(today);
  let current = 0;
  for (let d = studiedToday ? today : addDays(today, -1); set.has(d); d = addDays(d, -1)) current++;
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  const total = days.reduce((s, d) => s + log[d].reviews, 0);
  return { current, longest, daysLearned: days.length, total, avg: days.length ? Math.round(total / days.length) : 0, studiedToday };
}

/** Тепловая карта: weeks недель по 7 дней (пн…вс), последняя — текущая. null — дни после сегодня. */
export function heatmap(log: StudyLog, today: string, weeks: number): ({ date: string; count: number } | null)[][] {
  const [y, m, d] = today.split("-").map(Number);
  const wd = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  const start = addDays(today, -wd - (weeks - 1) * 7);
  const out: ({ date: string; count: number } | null)[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: ({ date: string; count: number } | null)[] = [];
    for (let i = 0; i < 7; i++) {
      const date = addDays(start, w * 7 + i);
      col.push(date > today ? null : { date, count: log[date]?.reviews ?? 0 });
    }
    out.push(col);
  }
  return out;
}

/** Уровень клетки 0–4 по числу ответов. */
export function heatLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count < 10) return 1;
  if (count < 30) return 2;
  if (count < 60) return 3;
  return 4;
}
