import type { Lang } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";
import { themeVars } from "@/lib/theme/engine";
import type { SwOptions } from "./sw-source";

// Настройки PWA школы: какие страницы доступны без сети, подписи, цвета манифеста и офлайн-страницы.

export type Device = "android" | "ios" | "desktop";
export const DEVICES: Device[] = ["android", "ios", "desktop"];

export type PwaRole = "student" | "parent" | "teacher";
export const PWA_ROLES: PwaRole[] = ["student", "parent", "teacher"];
export const PWA_ROOT: Record<PwaRole, string> = { student: "app", parent: "parent", teacher: "staff" };

/** Страницы, которые сохраняются для офлайна (путь от адреса школы) и их подписи. */
export function offlinePages(lang: Lang): Record<string, string> {
  const ru = lang === "ru";
  return {
    app: ru ? "Сегодня" : "Bugun",
    "app/timetable": ru ? "Расписание" : "Dars jadvali",
    "app/homework": ru ? "Домашние задания" : "Uy vazifalari",
    "app/marks": ru ? "Оценки" : "Baholar",
    "app/flashcards": ru ? "Карточки" : "Kartochkalar",
    parent: ru ? "Обзор родителя" : "Ota-ona: umumiy",
    "parent/timetable": ru ? "Расписание (родитель)" : "Dars jadvali (ota-ona)",
    "parent/homework": ru ? "Домашка (родитель)" : "Uy vazifalari (ota-ona)",
    "parent/marks": ru ? "Оценки (родитель)" : "Baholar (ota-ona)",
    staff: ru ? "Уроки учителя" : "O'qituvchi darslari",
    event: ru ? "Билет на событие" : "Tadbir chiptasi",
  };
}

export function themeColors(school: SchoolConfig) {
  const v = themeVars(school.theme, school.theme.scheme);
  return { bg: v["--bg"], surface: v["--surface"], text: v["--text"], muted: v["--muted"], pri: v["--pri"], priInk: v["--pri-ink"], line: v["--line-2"] };
}

export function swOptions(school: SchoolConfig, lang: Lang, version: string): SwOptions {
  const ru = lang === "ru";
  const labels = offlinePages(lang);
  return {
    version,
    offlinePaths: Object.keys(labels).filter((k) => k !== "event"),
    precache: ["app"],
    labels,
    appName: school.appName,
    lang,
    months: ru ? ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"] : ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"],
    colors: themeColors(school),
    text: {
      title: ru ? "Нет подключения к интернету" : "Internetga ulanish yo'q",
      body: ru ? "Откройте страницу, которая уже сохранена на телефоне, или попробуйте ещё раз, когда появится сеть." : "Telefonda saqlangan sahifani oching yoki internet paydo bo'lganda qayta urinib ko'ring.",
      saved: ru ? "Сохранённые страницы" : "Saqlangan sahifalar",
      none: ru ? "Сохранённых страниц пока нет: откройте расписание или домашку, когда будет интернет." : "Hozircha saqlangan sahifalar yo'q: internet bo'lganda jadval yoki uy vazifasini oching.",
      retry: ru ? "Обновить" : "Yangilash",
      updated: ru ? "сохранено" : "saqlangan",
    },
  };
}
