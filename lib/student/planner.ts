// Планировщик оценок «что нужно для 5/4/3»: текущий средний по предмету, прогноз четвертной,
// цели и пробные оценки «а если». Чистые функции без React — их можно вызывать и в браузере
// (импорт только из "@/lib/data/helpers").

/** Пороги четвертной: 4,5+ → 5, 3,5+ → 4, 2,5+ → 3 (как quarterGrade). */
export const THRESHOLD = { 5: 4.5, 4: 3.5, 3: 2.5 } as const;
export type Target = keyof typeof THRESHOLD;
export const TARGETS: Target[] = [5, 4, 3];

/** Оценка для расчёта: контрольная весит вдвое. */
export interface PlanMark {
  value: number;
  kind: string;
}

/** Пробная оценка «а если» (не сохраняется). */
export interface TryMark {
  id: string;
  value: 2 | 3 | 4 | 5;
  kind: "lesson" | "control";
}

export interface Weighted {
  sum: number;
  w: number;
}

const weightOf = (kind: string) => (kind === "control" ? 2 : 1);
const r2 = (v: number) => Math.round(v * 100) / 100;

export function weigh(marks: PlanMark[]): Weighted {
  let sum = 0;
  let w = 0;
  for (const m of marks) {
    const k = weightOf(m.kind);
    sum += m.value * k;
    w += k;
  }
  return { sum, w };
}

/** Средний с округлением до сотых (как average); null — оценок нет. */
export function avgOf(ws: Weighted): number | null {
  return ws.w ? r2(ws.sum / ws.w) : null;
}

export function gradeOf(avg: number | null): number | null {
  if (avg == null) return null;
  if (avg >= THRESHOLD[5]) return 5;
  if (avg >= THRESHOLD[4]) return 4;
  if (avg >= THRESHOLD[3]) return 3;
  return 2;
}

/** Сколько оценок value (с весом weight) нужно добавить, чтобы средний стал ≥ threshold; null — больше cap. */
export function marksToReach(ws: Weighted, threshold: number, value = 5, weight = 1, cap = 60): number | null {
  for (let n = 0; n <= cap; n++) {
    const w = ws.w + n * weight;
    if (w && r2((ws.sum + value * weight * n) / w) >= threshold) return n;
  }
  return null;
}

/** Сколько оценок на балл ниже цели можно получить подряд и остаться на цели (запас); cap — потолок. */
export function marginFor(ws: Weighted, target: Target, cap = 20): number {
  const threshold = THRESHOLD[target];
  const value = target - 1;
  let k = 0;
  while (k < cap && r2((ws.sum + value * (k + 1)) / (ws.w + k + 1)) >= threshold) k++;
  return k;
}

export type TargetStatus = "secured" | "needs" | "unreachable" | "unknown";

export interface TargetPlan {
  target: Target;
  threshold: number;
  status: TargetStatus;
  /** needs: сколько «5» за урок нужно. */
  fives?: number;
  /** needs: сколько «5» за урок нужно, если контрольную написать на «5» (когда она впереди). */
  fivesWithControl?: number;
  /** secured: сколько оценок на балл ниже можно получить и остаться на цели. */
  margin?: number;
}

export interface SubjectPlan {
  /** Средний с учётом пробных оценок. */
  avg: number | null;
  /** Средний только по настоящим оценкам. */
  realAvg: number | null;
  /** Прогноз четвертной по среднему (с пробными оценками). */
  predicted: number | null;
  realPredicted: number | null;
  count: number;
  targets: TargetPlan[];
}

/**
 * План по предмету. slots — сколько уроков предмета ещё осталось в четверти (больше оценок за урок
 * не бывает); controlAhead — впереди есть контрольная (она весит вдвое).
 */
export function planSubject(marks: PlanMark[], tries: TryMark[] = [], opts: { slots: number; controlAhead?: boolean }): SubjectPlan {
  const real = weigh(marks);
  const all = weigh([...marks, ...tries]);
  const avg = avgOf(all);
  const realAvg = avgOf(real);
  // Пробные оценки занимают будущие уроки.
  const slots = Math.max(0, opts.slots - tries.length);
  const targets = TARGETS.map((target): TargetPlan => {
    const threshold = THRESHOLD[target];
    if (avg == null) return { target, threshold, status: "unknown" };
    if (avg >= threshold) return { target, threshold, status: "secured", margin: marginFor(all, target) };
    const fives = marksToReach(all, threshold);
    if (fives == null || fives > slots) return { target, threshold, status: "unreachable" };
    const plan: TargetPlan = { target, threshold, status: "needs", fives };
    if (opts.controlAhead && slots > 0) {
      const withControl = marksToReach({ sum: all.sum + 10, w: all.w + 2 }, threshold);
      if (withControl != null && withControl < fives && withControl + 1 <= slots) plan.fivesWithControl = withControl;
    }
    return plan;
  });
  return { avg, realAvg, predicted: gradeOf(avg), realPredicted: gradeOf(realAvg), count: marks.length + tries.length, targets };
}
