import { average, quarterGrade } from "@/lib/data/helpers";
import type { Mark, SchoolData } from "@/lib/data/types";
import { clamp, rand01, round2 } from "./rng";
import { avgByGrade, type AdminData, type StudentRow } from "./school";
import { curriculum, type TimetableSchool } from "./timetable";

// Успеваемость всей школы: распределение оценок, средние по классам и предметам, динамика по
// четвертям. Класс демо-ученика — по настоящим оценкам, остальные — по сводным цифрам.

export type MarkValue = 2 | 3 | 4 | 5;
export type Distribution = Record<MarkValue, number>;

/** Вероятности оценок 2–5 вокруг среднего (дискретная «колоколообразная» модель). */
export function markProbs(avg: number, spread = 0.75): Distribution {
  const w = ([2, 3, 4, 5] as MarkValue[]).map((v) => Math.exp(-((v - avg) ** 2) / (2 * spread * spread)));
  const s = w.reduce((a, b) => a + b, 0);
  return { 2: w[0] / s, 3: w[1] / s, 4: w[2] / s, 5: w[3] / s };
}

/** Оценок у ученика за урок в среднем (как в журнале демо-класса). */
const MARKS_PER_LESSON = 0.17;

function quarterMarks(data: SchoolData, ad: AdminData): Mark[] {
  return data.marks.filter((m) => m.date >= ad.quarter.start && m.date <= ad.quarter.end);
}

/** Распределение оценок за текущую четверть: по школе или по одному классу. */
export function marksDistribution(data: SchoolData, ad: AdminData, classId?: string): Distribution {
  const d: Distribution = { 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const s of ad.students) {
    if (classId && s.classId !== classId) continue;
    if (s.detailed) continue;
    const n = s.lessons * MARKS_PER_LESSON;
    const p = markProbs(s.avg ?? 4);
    for (const v of [2, 3, 4, 5] as MarkValue[]) d[v] += n * p[v];
  }
  if (!classId || classId === data.classGroup.id) for (const m of quarterMarks(data, ad)) d[m.value]++;
  for (const v of [2, 3, 4, 5] as MarkValue[]) d[v] = Math.round(d[v]);
  return d;
}

/** Средний балл класса по предмету за четверть. */
export function classSubjectAvg(slug: string, data: SchoolData, ad: AdminData, classId: string, subjectId: string): number | null {
  if (classId === data.classGroup.id) return average(quarterMarks(data, ad).filter((m) => m.subjectId === subjectId));
  const c = ad.classes.find((x) => x.id === classId);
  if (!c || c.avg == null) return null;
  const bias = (rand01(`${slug}:sbias:${subjectId}`) - 0.5) * 0.45;
  const noise = (rand01(`${slug}:subj:${classId}:${subjectId}`) - 0.5) * 0.5;
  return round2(clamp(c.avg + bias + noise, 2.6, 4.95));
}

/** Средние по предметам по всей школе (взвешено по числу учеников). */
export function avgBySubject(data: SchoolData, school: TimetableSchool, ad: AdminData): { subjectId: string; avg: number | null }[] {
  return data.subjects.map((s) => {
    let sum = 0;
    let w = 0;
    for (const c of ad.classes) {
      if (!curriculum(data, c.grade).some((x) => x.subjectId === s.id)) continue;
      const v = classSubjectAvg(school.slug, data, ad, c.id, s.id);
      if (v == null) continue;
      sum += v * c.size;
      w += c.size;
    }
    return { subjectId: s.id, avg: w ? round2(sum / w) : null };
  });
}

/** Динамика по четвертям для каждой параллели: средний балл в прошедших и текущей четверти. */
export function quarterDynamics(data: SchoolData, school: TimetableSchool, ad: AdminData): { grade: number; values: (number | null)[] }[] {
  const cur = ad.quarter.n;
  const grades = avgByGrade(ad.classes);
  const main = data.classGroup;
  return grades.map((g) => ({
    grade: g.grade,
    values: data.quarters.map((q) => {
      if (q.n > cur || g.avg == null) return null;
      if (q.n === cur) return g.avg;
      if (g.grade === main.grade) {
        const mainQ = average(data.marks.filter((m) => m.quarter === q.n));
        const mainCur = average(data.marks.filter((m) => m.quarter === cur));
        if (mainQ != null && mainCur != null) return round2(clamp(g.avg + (mainQ - mainCur), 2.5, 5));
      }
      return round2(clamp(g.avg + (rand01(`${school.slug}:dyn:${g.grade}:${q.n}`) - 0.4) * 0.24, 2.5, 5));
    }),
  }));
}

export interface SubjectResult {
  subjectId: string;
  avg: number | null;
  /** Четвертная по среднему. */
  grade: number | null;
  marks: number;
  twos: number;
  /** Последние оценки (только у класса демо-ученика). */
  recent: Mark[];
}

/** Оценки ученика по предметам за четверть. */
export function studentSubjects(slug: string, data: SchoolData, ad: AdminData, st: StudentRow): SubjectResult[] {
  const plan = curriculum(data, st.grade);
  if (st.detailed) {
    const qm = quarterMarks(data, ad).filter((m) => m.studentId === st.id);
    return plan.map(({ subjectId }) => {
      const ms = qm.filter((m) => m.subjectId === subjectId).sort((a, b) => b.date.localeCompare(a.date));
      const avg = average(ms);
      return { subjectId, avg, grade: quarterGrade(avg), marks: ms.length, twos: ms.filter((m) => m.value === 2).length, recent: ms.slice(0, 8) };
    });
  }
  return plan.map(({ subjectId, hours }) => {
    const base = st.avg ?? 4;
    const avg = round2(clamp(base + (rand01(`${slug}:ss:${st.id}:${subjectId}`) - 0.5) * 0.9, 2.3, 5));
    const marks = Math.max(1, Math.round((st.lessons / Math.max(1, plan.reduce((a, x) => a + x.hours, 0))) * hours * MARKS_PER_LESSON * 1.2));
    const twos = avg < 3 ? 2 : avg < 3.5 ? 1 : 0;
    return { subjectId, avg, grade: quarterGrade(avg), marks, twos, recent: [] };
  });
}
