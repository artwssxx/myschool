import type { SchoolTheme } from "@/lib/schools/types";

// Бренд самого продукта my.school (лендинг). Тема для движка тем — синяя шариковая ручка,
// бирюза изразцов, PT Serif и Golos; остальное оформление лендинга — components/landing/landing.css.
export const PRODUCT = {
  name: "my.school",
  slug: "myschool",
  /** Адрес UniHelper — туда ведёт раздел «Поступление» в стиле школы. */
  unihelperUrl: (process.env.NEXT_PUBLIC_UNIHELPER_URL || "https://unihelper.net").replace(/\/$/, ""),
  /** Корневой домен для поддоменов школ: <slug>.<rootDomain>. */
  rootDomain: process.env.NEXT_PUBLIC_ROOT_DOMAIN || "myschool.uz",
};

/**
 * Вход в раздел поступления UniHelper в оформлении школы. ?school= понимает и та версия UniHelper,
 * где режима школы ещё нет (откроется обычный кабинет), и новая (оформление школы).
 */
export function admissionUrl(slug: string): string {
  return `${PRODUCT.unihelperUrl}/dashboard?school=${encodeURIComponent(slug)}`;
}

export const PRODUCT_THEME: SchoolTheme = {
  primary: "#2340a0",
  accent: "#13807f",
  neutral: "warm",
  scheme: "light",
  headingFont: "ptserif",
  bodyFont: "golos",
  radius: "sharp",
  style: "classic",
  pattern: "grid",
  logo: { mark: "chip", initials: "m" },
};

/** Имя Telegram-бота платформы (без @), задаётся в NEXT_PUBLIC_TELEGRAM_BOT. */
export const TELEGRAM_BOT = (process.env.NEXT_PUBLIC_TELEGRAM_BOT || "").replace(/^@/, "");

/** Ссылка на бота с параметром /start (null — бот ещё не подключён). */
export function telegramStartLink(payload: string): string | null {
  if (!TELEGRAM_BOT) return null;
  return `https://t.me/${TELEGRAM_BOT}?start=${encodeURIComponent(payload)}`;
}
