import { addDays, lessonsOn, type AttendanceRecord, type AttendanceStatus, type Lesson, type SchoolData } from "@/lib/data/helpers";

// Посещаемость демо-ученика: в данных лежат только отметки «не был / уважительная / опоздал»,
// всё остальное — «присутствовал». Уроки, которые уже прошли, считаем по расписанию.

export type HeldLesson = Lesson & { date: string };

export interface AttCounts {
  held: number;
  absent: number;
  excused: number;
  late: number;
}

export interface AttSummary extends AttCounts {
  /** Доля посещённых уроков (опоздание — посещение); null — уроков ещё не было. */
  rate: number | null;
  bySubject: Map<string, AttCounts>;
  byDate: Map<string, AttCounts>;
  /** Отметки ученика по прошедшим урокам, по порядку. */
  records: AttendanceRecord[];
}

const zero = (): AttCounts => ({ held: 0, absent: 0, excused: 0, late: 0 });

export function rateOf(c: AttCounts): number | null {
  return c.held ? (c.held - c.absent - c.excused) / c.held : null;
}

/** Уроки класса с from по to включительно; сегодня — только начавшиеся к nowHM. */
export function heldLessons(data: SchoolData, from: string, to: string, nowHM?: string): HeldLesson[] {
  const out: HeldLesson[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    for (const l of lessonsOn(data, d)) {
      if (d === data.today && nowHM && l.start > nowHM) continue;
      out.push({ ...l, date: d });
    }
  }
  return out;
}

export function attendanceSummary(data: SchoolData, from: string, to: string, nowHM?: string): AttSummary {
  const held = heldLessons(data, from, to, nowHM);
  const key = (date: string, period: number) => `${date}:${period}`;
  const heldKeys = new Set(held.map((l) => key(l.date, l.period)));
  const records = data.attendance
    .filter((r) => r.studentId === data.me.id && heldKeys.has(key(r.date, r.period)))
    .sort((a, b) => a.date.localeCompare(b.date) || a.period - b.period);

  const total = zero();
  const bySubject = new Map<string, AttCounts>();
  const byDate = new Map<string, AttCounts>();
  const bump = <K>(m: Map<K, AttCounts>, k: K) => {
    let c = m.get(k);
    if (!c) m.set(k, (c = zero()));
    return c;
  };
  for (const l of held) {
    total.held++;
    bump(bySubject, l.subjectId).held++;
    bump(byDate, l.date).held++;
  }
  for (const r of records) {
    const s: Exclude<AttendanceStatus, "present"> | null = r.status === "present" ? null : r.status;
    if (!s) continue;
    total[s]++;
    bump(bySubject, r.subjectId)[s]++;
    bump(byDate, r.date)[s]++;
  }
  return { ...total, rate: rateOf(total), bySubject, byDate, records };
}
