import type { L } from "@/lib/i18n";
import type { AttendanceRecord, Mark, SchoolData, Student, WorkOff } from "@/lib/data/helpers";

// Рейтинг ученика за учебный год: база + оценки − пропуски без причины − открытые отработки
// + олимпиады и кружки. Правила одинаковые для всех; другим ученикам показываем только места.

export type RatingKey = "base" | "five" | "four" | "two" | "absent" | "workoff" | "club" | "olympiad";

export interface RatingRule {
  key: RatingKey;
  points: number;
  label: L;
  hint: L;
}

export const RATING_RULES: RatingRule[] = [
  { key: "base", points: 100, label: { ru: "База", uz: "Boshlang'ich ball" }, hint: { ru: "У каждого ученика в начале года", uz: "Yil boshida har bir o'quvchiga" } },
  { key: "five", points: 2, label: { ru: "Оценка «5»", uz: "«5» baho" }, hint: { ru: "За каждую; контрольная — вдвое", uz: "Har biri uchun; nazorat ishi — ikki barobar" } },
  { key: "four", points: 1, label: { ru: "Оценка «4»", uz: "«4» baho" }, hint: { ru: "За каждую; контрольная — вдвое", uz: "Har biri uchun; nazorat ishi — ikki barobar" } },
  { key: "two", points: -2, label: { ru: "Оценка «2»", uz: "«2» baho" }, hint: { ru: "За каждую; контрольная — вдвое", uz: "Har biri uchun; nazorat ishi — ikki barobar" } },
  { key: "absent", points: -3, label: { ru: "Пропуск без причины", uz: "Sababsiz qoldirilgan dars" }, hint: { ru: "За каждый урок", uz: "Har bir dars uchun" } },
  { key: "workoff", points: -5, label: { ru: "Открытая отработка", uz: "Ochiq qayta topshirish" }, hint: { ru: "Пока не сдана; после сдачи баллы возвращаются", uz: "Topshirilmaguncha; topshirilgach ballar qaytadi" } },
  { key: "club", points: 10, label: { ru: "Кружок", uz: "To'garak" }, hint: { ru: "За каждый кружок, где вы занимаетесь", uz: "Qatnashayotgan har bir to'garak uchun" } },
  { key: "olympiad", points: 15, label: { ru: "Олимпиада или соревнование", uz: "Olimpiada yoki musobaqa" }, hint: { ru: "За участие от городского этапа", uz: "Shahar bosqichidan boshlab ishtirok uchun" } },
];

export type RatingCounts = Record<Exclude<RatingKey, "base">, number>;

export interface RatingPart {
  key: RatingKey;
  count: number;
  points: number;
}

export interface RatingScore {
  total: number;
  parts: RatingPart[];
}

export function ratingScore(c: RatingCounts): RatingScore {
  const parts: RatingPart[] = RATING_RULES.map((r) => {
    const count = r.key === "base" ? 1 : c[r.key];
    return { key: r.key, count, points: count * r.points };
  });
  return { total: parts.reduce((s, p) => s + p.points, 0), parts };
}

/** Места с общими местами при равенстве: 1, 2, 2, 4. */
export function rankPlaces<T extends { id: string; total: number }>(entries: T[]): (T & { place: number })[] {
  const sorted = [...entries].sort((a, b) => b.total - a.total || a.id.localeCompare(b.id));
  return sorted.map((e) => ({ ...e, place: 1 + sorted.filter((x) => x.total > e.total).length }));
}

/** Подсчёт по оценкам, пропускам и отработкам ученика. */
export function countsFrom(studentId: string, marks: Mark[], attendance: AttendanceRecord[], workOffs: WorkOff[], extras: { clubs: number; olympiads: number }): RatingCounts {
  const c: RatingCounts = { five: 0, four: 0, two: 0, absent: 0, workoff: 0, club: extras.clubs, olympiad: extras.olympiads };
  for (const m of marks) {
    if (m.studentId !== studentId) continue;
    const k = m.kind === "control" ? 2 : 1;
    if (m.value === 5) c.five += k;
    else if (m.value === 4) c.four += k;
    else if (m.value === 2) c.two += k;
  }
  for (const a of attendance) if (a.studentId === studentId && a.status === "absent") c.absent++;
  for (const w of workOffs) if (w.studentId === studentId && w.status === "open") c.workoff++;
  return c;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Кружки и олимпиады одноклассников в демо: детерминированно по школе и ученику. */
export function demoExtras(school: string, studentId: string): { clubs: number; olympiads: number } {
  const h = hash(`${school}:${studentId}:extras`);
  return { clubs: h % 3, olympiads: (h >>> 5) % 5 === 0 ? 1 : 0 };
}

export interface ClassRatingRow {
  student: Student;
  score: RatingScore;
  counts: RatingCounts;
  place: number;
}

/**
 * Рейтинг класса за год. myClubs — кружки самого ученика (из его данных), у остальных — demoExtras.
 */
export function classRating(data: SchoolData, school: string, overrides: { workOffs?: WorkOff[]; myClubs?: number } = {}): ClassRatingRow[] {
  const workOffs = overrides.workOffs ?? data.workOffs;
  const rows = data.classGroup.students.map((st) => {
    const ex = demoExtras(school, st.id);
    const extras = st.id === data.me.id && overrides.myClubs != null ? { ...ex, clubs: overrides.myClubs } : ex;
    const counts = countsFrom(st.id, data.marks, data.attendance, workOffs, extras);
    return { id: st.id, student: st, counts, score: ratingScore(counts), total: 0 };
  });
  for (const r of rows) r.total = r.score.total;
  return rankPlaces(rows).map(({ student, score, counts, place }) => ({ student, score, counts, place }));
}
