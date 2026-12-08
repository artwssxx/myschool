import { addDays, type Homework, type WorkOff } from "@/lib/data/helpers";

// Домашние задания и отработки ученика: разбивка по вкладкам («Ближайшие», «Позже», «Сделано»),
// точки на полосе недели, группировка по предметам. Чистые функции — покрыты тестом.

/** Вкладки страницы заданий (по умолчанию — «Ближайшие»). */
export type HwTab = "upcoming" | "dates" | "later" | "done" | "subjects";
export const HW_TABS: HwTab[] = ["upcoming", "dates", "later", "done", "subjects"];

/** Отметки «сделано» ученика (DEMO_KEYS.homeworkDone) перекрывают статус из данных. */
export type DoneMap = Record<string, boolean>;

export function isDone(h: Homework, done: DoneMap): boolean {
  return done[h.id] ?? h.done;
}

/** Задания, которые ученик уже видит (заданные не позже сегодняшнего дня). */
export function visibleHomework(list: Homework[], today: string): Homework[] {
  return list.filter((h) => h.assigned <= today);
}

export function isOverdueWorkOff(w: WorkOff, today: string): boolean {
  return w.status === "open" && w.due < today;
}

/** Отработки: открытые (сначала просроченные, затем по сроку) и выполненные (новые сверху). */
export function splitWorkOffs(list: WorkOff[], today: string): { open: WorkOff[]; done: WorkOff[] } {
  const open = list
    .filter((w) => w.status === "open")
    .sort((a, b) => Number(isOverdueWorkOff(b, today)) - Number(isOverdueWorkOff(a, today)) || a.due.localeCompare(b.due) || a.id.localeCompare(b.id));
  const done = list.filter((w) => w.status === "done").sort((a, b) => (b.doneAt ?? b.due).localeCompare(a.doneAt ?? a.due) || a.id.localeCompare(b.id));
  return { open, done };
}

export interface HomeworkBuckets {
  /** Не сделано, срок прошёл. */
  overdue: Homework[];
  /** Открытые отработки — идут первыми в «Ближайших». */
  workOffs: WorkOff[];
  /** Не сделано, срок — в ближайшие horizon дней (включая сегодня). */
  upcoming: Homework[];
  /** Не сделано, срок позже. */
  later: Homework[];
  /** Сделано (новые сроки сверху). */
  done: Homework[];
}

export function homeworkBuckets(input: { homework: Homework[]; workOffs: WorkOff[]; today: string; done: DoneMap; horizon?: number; subjectOrder?: string[] }): HomeworkBuckets {
  const { today, done } = input;
  const horizonEnd = addDays(today, input.horizon ?? 7);
  const order = new Map((input.subjectOrder ?? []).map((id, i) => [id, i]));
  const bySubject = (a: Homework, b: Homework) => (order.get(a.subjectId) ?? 99) - (order.get(b.subjectId) ?? 99) || a.id.localeCompare(b.id);
  const asc = (a: Homework, b: Homework) => a.due.localeCompare(b.due) || bySubject(a, b);
  const visible = visibleHomework(input.homework, today);
  const open = visible.filter((h) => !isDone(h, done));
  return {
    overdue: open.filter((h) => h.due < today).sort(asc),
    workOffs: splitWorkOffs(input.workOffs, today).open,
    upcoming: open.filter((h) => h.due >= today && h.due < horizonEnd).sort(asc),
    later: open.filter((h) => h.due >= horizonEnd).sort(asc),
    done: visible.filter((h) => isDone(h, done)).sort((a, b) => b.due.localeCompare(a.due) || bySubject(a, b)),
  };
}

export interface DayDots {
  /** Заданий со сроком в этот день. */
  total: number;
  done: number;
  /** Отработок со сроком в этот день. */
  workOffs: number;
}

/** Точки на полосе недели: сколько заданий и отработок со сроком в каждый день. */
export function weekDots(days: string[], homework: Homework[], workOffs: WorkOff[], today: string, done: DoneMap): Map<string, DayDots> {
  const out = new Map<string, DayDots>(days.map((d) => [d, { total: 0, done: 0, workOffs: 0 }]));
  for (const h of visibleHomework(homework, today)) {
    const c = out.get(h.due);
    if (!c) continue;
    c.total++;
    if (isDone(h, done)) c.done++;
  }
  for (const w of workOffs) {
    const c = out.get(w.due);
    if (c && w.status === "open") c.workOffs++;
  }
  return out;
}

/** Задания по предметам: несделанные — по сроку, затем сделанные. Предметы без заданий не попадают. */
export function homeworkBySubject(homework: Homework[], today: string, done: DoneMap, subjectOrder: string[]): { subjectId: string; open: Homework[]; done: Homework[] }[] {
  const visible = visibleHomework(homework, today);
  return subjectOrder
    .map((subjectId) => {
      const list = visible.filter((h) => h.subjectId === subjectId);
      return {
        subjectId,
        open: list.filter((h) => !isDone(h, done)).sort((a, b) => a.due.localeCompare(b.due)),
        done: list.filter((h) => isDone(h, done)).sort((a, b) => b.due.localeCompare(a.due)),
      };
    })
    .filter((g) => g.open.length || g.done.length);
}
