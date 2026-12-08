import type { FontKey, SchoolTheme } from "@/lib/schools/types";

// Редактор оформления: проверка значений и готовый фрагмент theme для schools/<slug>.ts.

export const FONT_KEYS: FontKey[] = ["manrope", "inter", "montserrat", "playfair", "ptserif", "nunito", "rubik", "unbounded", "golos", "jetbrains"];
export const RADII: SchoolTheme["radius"][] = ["sharp", "soft", "round"];
export const STYLES: SchoolTheme["style"][] = ["classic", "modern", "playful"];
export const PATTERNS: SchoolTheme["pattern"][] = ["none", "grid", "dots", "waves", "girih"];
export const NEUTRALS: SchoolTheme["neutral"][] = ["cool", "warm", "neutral"];
export const SCHEMES: SchoolTheme["scheme"][] = ["light", "dark"];

export function isHex(v: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(v);
}

/** «#ABC» → «#aabbcc»; без решётки — добавит; иначе null. */
export function normHex(v: string): string | null {
  let s = v.trim().toLowerCase();
  if (!s.startsWith("#")) s = `#${s}`;
  if (/^#[0-9a-f]{3}$/.test(s)) s = `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  return isHex(s) ? s : null;
}

/** Тема с исправленными значениями: неверные поля берутся из base. */
export function sanitizeTheme(t: Partial<SchoolTheme>, base: SchoolTheme): SchoolTheme {
  const oneOf = <T,>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
  const initials = typeof t.logo?.initials === "string" ? t.logo.initials.trim().slice(0, 3) : "";
  return {
    primary: (typeof t.primary === "string" && normHex(t.primary)) || base.primary,
    accent: (typeof t.accent === "string" && normHex(t.accent)) || base.accent,
    neutral: oneOf(t.neutral, NEUTRALS, base.neutral),
    scheme: oneOf(t.scheme, SCHEMES, base.scheme),
    headingFont: oneOf(t.headingFont, FONT_KEYS, base.headingFont),
    bodyFont: oneOf(t.bodyFont, FONT_KEYS, base.bodyFont),
    radius: oneOf(t.radius, RADII, base.radius),
    style: oneOf(t.style, STYLES, base.style),
    pattern: oneOf(t.pattern, PATTERNS, base.pattern),
    logo: { ...base.logo, ...(t.logo ?? {}), initials: initials || base.logo.initials },
  };
}

/** Поля, которые отличаются от исходной темы. */
export function themeDiff(a: SchoolTheme, b: SchoolTheme): (keyof SchoolTheme)[] {
  return (Object.keys(a) as (keyof SchoolTheme)[]).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
}

/** Фрагмент для schools/<slug>.ts — заменяет блок theme целиком. */
export function themeSnippet(t: SchoolTheme): string {
  const q = (v: string) => JSON.stringify(v);
  const logo = [`mark: ${q(t.logo.mark)}`, `initials: ${q(t.logo.initials)}`, ...(t.logo.image ? [`image: ${q(t.logo.image)}`] : [])].join(", ");
  return [
    "  theme: {",
    `    primary: ${q(t.primary)},`,
    `    accent: ${q(t.accent)},`,
    `    neutral: ${q(t.neutral)},`,
    `    scheme: ${q(t.scheme)},`,
    `    headingFont: ${q(t.headingFont)},`,
    `    bodyFont: ${q(t.bodyFont)},`,
    `    radius: ${q(t.radius)},`,
    `    style: ${q(t.style)},`,
    `    pattern: ${q(t.pattern)},`,
    `    logo: { ${logo} },`,
    "  },",
  ].join("\n");
}
