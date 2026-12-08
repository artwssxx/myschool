import type { L } from "@/lib/i18n";
import type { Mark } from "@/lib/data/helpers";

// Контрольные ученика: прошедшие (по оценкам класса за контрольные), группировка по месяцам,
// темы с прошлой контрольной (из тем уроков) — для страницы подготовки.

export interface PastControl {
  subjectId: string;
  date: string;
  /** Номер контрольной по предмету с начала года. */
  n: number;
  /** Моя оценка (если писал). */
  myMark?: number;
}

/** Прошедшие контрольные класса: уникальные (предмет, дата) из оценок за контрольные. */
export function pastControls(marks: Mark[], studentId: string, today: string): PastControl[] {
  const keys = new Map<string, PastControl>();
  for (const m of marks) {
    if (m.kind !== "control" || m.date > today) continue;
    const k = `${m.subjectId}|${m.date}`;
    let c = keys.get(k);
    if (!c) keys.set(k, (c = { subjectId: m.subjectId, date: m.date, n: 0 }));
    if (m.studentId === studentId) c.myMark = m.value;
  }
  const list = [...keys.values()].sort((a, b) => a.date.localeCompare(b.date) || a.subjectId.localeCompare(b.subjectId));
  const count = new Map<string, number>();
  for (const c of list) {
    const n = (count.get(c.subjectId) ?? 0) + 1;
    count.set(c.subjectId, n);
    c.n = n;
  }
  return list.reverse();
}

/** Дата прошлой контрольной по предмету до date (или null). */
export function previousControlDate(marks: Mark[], subjectId: string, date: string): string | null {
  let best: string | null = null;
  for (const m of marks) if (m.kind === "control" && m.subjectId === subjectId && m.date < date && (!best || m.date > best)) best = m.date;
  return best;
}

/** Темы уроков предмета после from (не включая) и до to (не включая), по порядку, без повторов. */
export function topicsBetween(marks: Mark[], subjectId: string, from: string | null, to: string): { topic: L; first: string; last: string }[] {
  const out = new Map<string, { topic: L; first: string; last: string }>();
  const list = marks.filter((m) => m.subjectId === subjectId && m.topic && (!from || m.date > from) && m.date < to).sort((a, b) => a.date.localeCompare(b.date));
  for (const m of list) {
    const k = m.topic!.ru;
    const cur = out.get(k);
    if (cur) cur.last = m.date;
    else out.set(k, { topic: m.topic!, first: m.date, last: m.date });
  }
  return [...out.values()];
}

/** Группы по месяцам «YYYY-MM» в исходном порядке. */
export function byMonth<T extends { date: string }>(items: T[]): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const it of items) {
    const k = it.date.slice(0, 7);
    const list = m.get(k);
    if (list) list.push(it);
    else m.set(k, [it]);
  }
  return [...m];
}
