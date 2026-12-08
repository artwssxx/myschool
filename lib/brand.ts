import type { SchoolTheme } from "@/lib/schools/types";

// Бренд самого продукта my.school (лендинг). Оформлен тем же движком тем, что и школы:
// бирюза ташкентских куполов и шафран — цвета изразцов.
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
  primary: "#0e8a8c",
  accent: "#f2a33a",
  neutral: "warm",
  scheme: "light",
  headingFont: "unbounded",
  bodyFont: "manrope",
  radius: "soft",
  style: "modern",
  pattern: "girih",
  logo: { mark: "hex", initials: "m" },
};
