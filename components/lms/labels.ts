import { fmtDay, plural, type L, type Lang } from "@/lib/i18n";
import type { BlockKind, Level, QuestionType, ShowAnswers } from "@/lib/lms/types";

// Подписи раздела «Курсы» на двух языках.

export const LEVEL: Record<Level, L> = {
  beginner: { ru: "Начальный уровень", uz: "Boshlang'ich daraja" },
  intermediate: { ru: "Средний уровень", uz: "O'rta daraja" },
  advanced: { ru: "Продвинутый уровень", uz: "Yuqori daraja" },
};

export const KIND: Record<BlockKind, L> = {
  text: { ru: "Текст", uz: "Matn" },
  video: { ru: "Видео", uz: "Video" },
  quiz: { ru: "Тест", uz: "Test" },
  open: { ru: "Задание учителю", uz: "O'qituvchiga topshiriq" },
  cards: { ru: "Карточки", uz: "Kartochkalar" },
  code: { ru: "Задача с кодом", uz: "Kodli masala" },
};

export const QTYPE: Record<QuestionType, L> = {
  single: { ru: "Один ответ", uz: "Bitta javob" },
  multiple: { ru: "Несколько ответов", uz: "Bir nechta javob" },
  text: { ru: "Ввод текста", uz: "Matn kiritish" },
  number: { ru: "Число", uz: "Son" },
  order: { ru: "Упорядочить", uz: "Tartiblash" },
  match: { ru: "Сопоставить", uz: "Moslashtirish" },
  blanks: { ru: "Пропуски в тексте", uz: "Matndagi bo'sh joylar" },
};

export const SHOW_ANSWERS: Record<ShowAnswers, L> = {
  never: { ru: "Не показывать", uz: "Ko'rsatmaslik" },
  always: { ru: "Сразу после попытки", uz: "Urinishdan so'ng darhol" },
  passed: { ru: "После прохождения", uz: "O'tgandan keyin" },
  end: { ru: "После прохождения или последней попытки", uz: "O'tgandan yoki oxirgi urinishdan keyin" },
};

export function lessonsLabel(lang: Lang, n: number): string {
  return lang === "uz" ? `${n} ta dars` : `${n} ${plural(n, "урок", "урока", "уроков")}`;
}
export function stepsLabel(lang: Lang, n: number): string {
  return lang === "uz" ? `${n} ta qadam` : `${n} ${plural(n, "шаг", "шага", "шагов")}`;
}
export function pointsLabel(lang: Lang, n: number): string {
  const s = String(n).replace(".", ",");
  return lang === "uz" ? `${s} ball` : `${s} ${Number.isInteger(n) ? plural(n, "балл", "балла", "баллов") : "балла"}`;
}
export function minutesLabel(lang: Lang, n: number): string {
  return lang === "uz" ? `${n} daq` : `${n} мин`;
}
export function gradesLabel(lang: Lang, grades: number[]): string {
  const a = Math.min(...grades);
  const b = Math.max(...grades);
  const r = a === b ? `${a}` : `${a}–${b}`;
  return lang === "uz" ? `${r}-sinflar` : `${r} ${a === b ? "класс" : "классы"}`;
}
export function workloadLabel(lang: Lang, hours: number, weeks: number): string {
  return lang === "uz" ? `haftasiga ${hours} soat · ${weeks} hafta` : `${hours} ч в неделю · ${weeks} ${plural(weeks, "неделя", "недели", "недель")}`;
}
export function studentsLabel(lang: Lang, n: number): string {
  return lang === "uz" ? `${n} ta o'quvchi` : `${n} ${plural(n, "ученик", "ученика", "учеников")}`;
}
/** «1,5» для дробных баллов. */
export function num(n: number): string {
  return String(Math.round(n * 10) / 10).replace(".", ",");
}

/** Дата с годом для документов: «8 декабря 2026 г.» / «2026-yil 8-dekabr». */
export function docDate(lang: Lang, iso: string): string {
  const y = iso.slice(0, 4);
  return lang === "uz" ? `${y}-yil ${fmtDay(lang, iso)}` : `${fmtDay(lang, iso)} ${y} г.`;
}
