import { I } from "@/components/icons";
import type { NotificationKind } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";

// Иконки и подписи видов уведомлений (общие для колокольчика и страницы уведомлений).

type Icon = (p: { size?: number }) => React.ReactNode;

export const KIND_ICON: Record<NotificationKind, Icon> = {
  mark: I.Chart,
  homework: I.Pencil,
  absence: I.CheckCircle,
  announcement: I.Megaphone,
  library: I.Library,
  course: I.Board,
  excuse: I.FileText,
  workoff: I.Repeat,
  control: I.Target,
  message: I.Mail,
  lesson_change: I.Swap,
};

export const KIND_LABEL: Record<NotificationKind, L> = {
  mark: { ru: "Оценка", uz: "Baho" },
  homework: { ru: "Домашнее задание", uz: "Uy vazifasi" },
  absence: { ru: "Посещаемость", uz: "Davomat" },
  announcement: { ru: "Объявление", uz: "E'lon" },
  library: { ru: "Библиотека", uz: "Kutubxona" },
  course: { ru: "Курс", uz: "Kurs" },
  excuse: { ru: "Справка", uz: "Ariza" },
  workoff: { ru: "Отработка", uz: "Qayta topshirish" },
  control: { ru: "Контрольная", uz: "Nazorat ishi" },
  message: { ru: "Письмо", uz: "Xat" },
  lesson_change: { ru: "Замена урока", uz: "Dars almashtirildi" },
};

/** Тон значка вида: оценки и задания — бренд, пропуски — предупреждение. */
export const KIND_TONE: Record<NotificationKind, string> = {
  mark: "bg-pri-soft text-pri-text",
  homework: "bg-acc-soft text-acc-text",
  control: "bg-warn-soft text-warn",
  workoff: "bg-warn-soft text-warn",
  absence: "bg-bad-soft text-bad",
  excuse: "bg-surface-2 text-ink-2",
  announcement: "bg-acc-soft text-acc-text",
  lesson_change: "bg-warn-soft text-warn",
  library: "bg-good-soft text-good",
  course: "bg-pri-soft text-pri-text",
  message: "bg-pri-soft text-pri-text",
};

/** «14:30», «Вчера, 14:30», «5 дек, 14:30» — без зависимостей от сервера. */
export function whenLabel(lang: "ru" | "uz", today: string, date: string, time: string, fmtShort: (iso: string) => string): string {
  if (date === today) return time;
  const d = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / 86_400_000);
  if (d === 1) return `${lang === "uz" ? "Kecha" : "Вчера"}, ${time}`;
  return `${fmtShort(date)}, ${time}`;
}
