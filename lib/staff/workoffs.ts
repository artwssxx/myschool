import { addDays } from "@/lib/data/helpers";
import type { ISODate, WorkOff } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";

// Отработки за пропуск урока: шаблоны заданий учителя (до 20, один по умолчанию) и создание
// отработок с листа урока. Отработки — общая коллекция DEMO_KEYS.workOffs (ученик видит у себя).

export interface WorkOffTemplate {
  id: string;
  title: L;
  text: L;
  isDefault?: boolean;
}

export const MAX_TEMPLATES = 20;

export const DEFAULT_TEMPLATES: WorkOffTemplate[] = [
  {
    id: "tpl-topic",
    title: { ru: "Разобрать тему", uz: "Mavzuni o'rganish" },
    text: { ru: "Разобрать тему пропущенного урока по учебнику и решить задачи из параграфа", uz: "Qoldirilgan dars mavzusini darslikdan o'rganib, paragrafdagi masalalarni yechish" },
    isDefault: true,
  },
  {
    id: "tpl-notes",
    title: { ru: "Конспект и вопросы", uz: "Konspekt va savollar" },
    text: { ru: "Сделать конспект темы и ответить на вопросы в конце параграфа", uz: "Mavzu bo'yicha konspekt yozish va paragraf oxiridagi savollarga javob berish" },
  },
  {
    id: "tpl-test",
    title: { ru: "Самостоятельная работа", uz: "Mustaqil ish" },
    text: { ru: "Выполнить самостоятельную работу по теме после уроков", uz: "Darsdan keyin mavzu bo'yicha mustaqil ishni bajarish" },
  },
];

/** Шаблон по умолчанию (первый, если отмеченного нет). */
export function defaultTemplate(list: WorkOffTemplate[]): WorkOffTemplate | undefined {
  return list.find((t) => t.isDefault) ?? list[0];
}

/** Ровно один шаблон по умолчанию (если шаблоны есть). */
function normalize(list: WorkOffTemplate[]): WorkOffTemplate[] {
  if (!list.length) return list;
  const def = list.find((t) => t.isDefault)?.id ?? list[0].id;
  return list.map((t) => ({ ...t, isDefault: t.id === def || undefined }));
}

export type TemplateError = "limit" | "empty";

export function addTemplate(list: WorkOffTemplate[], t: WorkOffTemplate): WorkOffTemplate[] | TemplateError {
  if (list.length >= MAX_TEMPLATES) return "limit";
  if (!t.title.ru.trim() || !t.text.ru.trim()) return "empty";
  const next = t.isDefault ? list.map((x) => ({ ...x, isDefault: undefined })) : list;
  return normalize([...next, t]);
}

export function updateTemplate(list: WorkOffTemplate[], id: string, patch: Partial<Omit<WorkOffTemplate, "id">>): WorkOffTemplate[] | TemplateError {
  const t = list.find((x) => x.id === id);
  if (!t) return list;
  const merged = { ...t, ...patch };
  if (!merged.title.ru.trim() || !merged.text.ru.trim()) return "empty";
  const next = list.map((x) => (x.id === id ? merged : patch.isDefault ? { ...x, isDefault: undefined } : x));
  return normalize(next);
}

export function removeTemplate(list: WorkOffTemplate[], id: string): WorkOffTemplate[] {
  return normalize(list.filter((t) => t.id !== id));
}

export function setDefaultTemplate(list: WorkOffTemplate[], id: string): WorkOffTemplate[] {
  if (!list.some((t) => t.id === id)) return list;
  return list.map((t) => ({ ...t, isDefault: t.id === id || undefined }));
}

/** Текст, введённый учителем, одинаков на обоих языках. */
export function plainL(text: string): L {
  const t = text.trim();
  return { ru: t, uz: t };
}

/** Задание отработки: текст шаблона + дополнение учителя. */
export function composeTask(tpl: WorkOffTemplate | undefined, extra: string): L {
  const e = extra.trim();
  if (!tpl) return plainL(e);
  if (!e) return tpl.text;
  return { ru: `${tpl.text.ru}. ${e}`, uz: `${tpl.text.uz}. ${e}` };
}

/** Срок по умолчанию: следующий урок предмета, но не раньше чем через 2 дня; иначе — через неделю. */
export function defaultWorkOffDue(lessonDate: ISODate, nextLessonDate: ISODate | null, today: ISODate): ISODate {
  const min = addDays(today > lessonDate ? today : lessonDate, 2);
  if (nextLessonDate && nextLessonDate >= min) return nextLessonDate;
  return addDays(lessonDate, 7) >= min ? addDays(lessonDate, 7) : min;
}

export type SaveMode = "each" | "common" | "none";

export interface WorkOffDraft {
  templateId: string;
  extra: string;
  due: ISODate;
}

/**
 * Отработки для отсутствующих на уроке: каждому своё задание, одно общее или без отработки.
 * Уже созданные отработки за этот урок не дублируются (id — по ученику и уроку).
 */
export function buildWorkOffs(inp: {
  mode: SaveMode;
  lesson: { date: ISODate; period: number; subjectId: string; teacherId: string };
  absent: string[];
  drafts: Record<string, WorkOffDraft>;
  common: WorkOffDraft;
  templates: WorkOffTemplate[];
  existing: WorkOff[];
}): WorkOff[] {
  if (inp.mode === "none") return [];
  const has = new Set(inp.existing.map((w) => w.id));
  const out: WorkOff[] = [];
  for (const studentId of inp.absent) {
    const id = workOffId(studentId, inp.lesson.date, inp.lesson.period);
    if (has.has(id)) continue;
    const d = inp.mode === "common" ? inp.common : (inp.drafts[studentId] ?? inp.common);
    const task = composeTask(
      inp.templates.find((t) => t.id === d.templateId),
      d.extra,
    );
    if (!task.ru) continue;
    out.push({
      id,
      studentId,
      subjectId: inp.lesson.subjectId,
      teacherId: inp.lesson.teacherId,
      date: inp.lesson.date,
      period: inp.lesson.period,
      reason: "absent",
      task,
      due: d.due,
      status: "open",
    });
  }
  return out;
}

export function workOffId(studentId: string, date: ISODate, period: number): string {
  return `wo-${studentId}-${date}-${period}`;
}

/** Открытые и выполненные: открытые — по сроку, выполненные — сначала недавние. */
export function splitWorkOffs(list: WorkOff[], today: ISODate): { open: WorkOff[]; overdue: number; done: WorkOff[] } {
  const open = list.filter((w) => w.status === "open").sort((a, b) => a.due.localeCompare(b.due));
  const done = list.filter((w) => w.status === "done").sort((a, b) => (b.doneAt ?? b.due).localeCompare(a.doneAt ?? a.due));
  return { open, overdue: open.filter((w) => w.due < today).length, done };
}
