import type { SchoolTheme } from "@/lib/schools/types";
import { alpha, ensureContrast, inkOn, luminance, mix } from "./color";
import { FONT_VARS } from "./fonts";

// Движок тем: из нескольких полей SchoolTheme строит все CSS-переменные интерфейса.
// Компоненты используют только эти переменные (через классы Tailwind из app/globals.css),
// поэтому любая школа меняет облик целиком, не трогая код страниц.

type Scheme = "light" | "dark";

const NEUTRALS = {
  cool: {
    light: { bg: "#f3f5fa", bg2: "#e9edf5", surface: "#ffffff", surface2: "#f6f8fc", text: "#0f172a", text2: "#334155", muted: "#64748b", lineRgb: "#0f172a" },
    dark: { bg: "#0a0f1d", bg2: "#0f1628", surface: "#121a2d", surface2: "#172036", text: "#e9edf7", text2: "#c4cbdb", muted: "#8f9ab3", lineRgb: "#ffffff" },
  },
  warm: {
    light: { bg: "#f8f5ef", bg2: "#f0eadf", surface: "#fffdf8", surface2: "#f8f3ea", text: "#1f1a14", text2: "#4a4036", muted: "#7a6e60", lineRgb: "#3c2814" },
    dark: { bg: "#14110d", bg2: "#1b1712", surface: "#1e1a15", surface2: "#26211a", text: "#f3ede4", text2: "#d6cdbf", muted: "#a2968a", lineRgb: "#ffffff" },
  },
  neutral: {
    light: { bg: "#f4f4f5", bg2: "#e9e9ec", surface: "#ffffff", surface2: "#f7f7f8", text: "#111113", text2: "#3f3f46", muted: "#71717a", lineRgb: "#111113" },
    dark: { bg: "#050506", bg2: "#0c0c0e", surface: "#111113", surface2: "#18181b", text: "#f4f4f5", text2: "#d4d4d8", muted: "#9b9ba5", lineRgb: "#ffffff" },
  },
} as const;

const RADII = {
  sharp: { card: "6px", btn: "6px", chip: "4px", field: "6px" },
  soft: { card: "16px", btn: "12px", chip: "8px", field: "12px" },
  round: { card: "26px", btn: "999px", chip: "999px", field: "16px" },
} as const;

export type ThemeVars = Record<`--${string}`, string>;

export function themeVars(theme: SchoolTheme, scheme: Scheme): ThemeVars {
  const n = NEUTRALS[theme.neutral][scheme];
  const dark = scheme === "dark";
  const r = RADII[theme.radius];

  // Бренд-цвета: в тёмной теме чуть светлее, чтобы не «проваливались».
  const pri = dark && luminance(theme.primary) < 0.12 ? mix(theme.primary, "#ffffff", 0.28) : theme.primary;
  const acc = dark && luminance(theme.accent) < 0.12 ? mix(theme.accent, "#ffffff", 0.25) : theme.accent;

  const vars: ThemeVars = {
    "--bg": n.bg,
    "--bg-2": n.bg2,
    "--surface": n.surface,
    "--surface-2": n.surface2,
    "--line": alpha(n.lineRgb, dark ? 0.09 : 0.1),
    "--line-2": alpha(n.lineRgb, dark ? 0.16 : 0.18),
    "--text": n.text,
    "--text-2": n.text2,
    "--muted": n.muted,

    "--pri": pri,
    "--pri-ink": inkOn(pri),
    "--pri-soft": mix(n.surface, pri, dark ? 0.2 : 0.1),
    "--pri-soft-2": mix(n.surface, pri, dark ? 0.32 : 0.2),
    "--pri-text": ensureContrast(pri, n.surface, 4.5),
    "--acc": acc,
    "--acc-ink": inkOn(acc),
    "--acc-soft": mix(n.surface, acc, dark ? 0.2 : 0.13),
    "--acc-text": ensureContrast(acc, n.surface, 4.5),

    "--good": dark ? "#5fd08b" : "#15803d",
    "--good-soft": dark ? "rgba(95, 208, 139, 0.14)" : "#e3f5e9",
    "--warn": dark ? "#f5c04e" : "#a16207",
    "--warn-soft": dark ? "rgba(245, 192, 78, 0.14)" : "#fdf3d8",
    "--bad": dark ? "#ff8a7d" : "#b42318",
    "--bad-soft": dark ? "rgba(255, 138, 125, 0.14)" : "#fdecea",

    "--r-card": r.card,
    "--r-btn": r.btn,
    "--r-chip": r.chip,
    "--r-field": r.field,

    "--ff-head": `var(${FONT_VARS[theme.headingFont]}), system-ui, sans-serif`,
    "--ff-body": `var(${FONT_VARS[theme.bodyFont]}), system-ui, sans-serif`,
    "--grad": `linear-gradient(135deg, ${pri}, ${mix(pri, acc, 0.55)})`,
  };

  // Карточки и меню зависят от характера.
  if (theme.style === "classic") {
    const side = dark ? mix(n.bg, pri, 0.22) : luminance(pri) > 0.45 ? mix(pri, "#000000", 0.55) : pri;
    const sideInk = inkOn(side);
    Object.assign(vars, {
      "--card-border": `1px solid ${vars["--line"]}`,
      "--card-shadow": dark ? "none" : "0 1px 2px rgba(15, 23, 42, 0.04)",
      "--side-bg": side,
      "--side-text": sideInk,
      "--side-muted": alpha(sideInk, 0.62),
      "--side-active-bg": alpha(sideInk, 0.14),
      "--side-active-text": sideInk,
      "--side-border": "none",
      "--head-weight": "700",
      "--head-tracking": "-0.01em",
    });
  } else if (theme.style === "modern") {
    Object.assign(vars, {
      "--card-border": `1px solid ${vars["--line"]}`,
      "--card-shadow": "none",
      "--side-bg": n.surface,
      "--side-text": n.text2,
      "--side-muted": n.muted,
      "--side-active-bg": n.text,
      "--side-active-text": n.surface,
      "--side-border": `1px solid ${vars["--line"]}`,
      "--head-weight": "800",
      "--head-tracking": "-0.03em",
    });
  } else {
    Object.assign(vars, {
      "--card-border": dark ? `1px solid ${vars["--line"]}` : "1px solid transparent",
      "--card-shadow": dark ? "none" : `0 10px 30px ${alpha(pri, 0.08)}, 0 2px 6px rgba(15, 23, 42, 0.04)`,
      "--side-bg": n.surface,
      "--side-text": n.text2,
      "--side-muted": n.muted,
      "--side-active-bg": vars["--pri-soft"],
      "--side-active-text": vars["--pri-text"],
      "--side-border": "none",
      "--head-weight": "800",
      "--head-tracking": "-0.02em",
    });
  }
  return vars;
}

/** CSS-блок для школы: переменные на обёртке [data-school] с переключением темы через data-scheme. */
export function themeCss(slug: string, theme: SchoolTheme): string {
  const block = (vars: ThemeVars) =>
    Object.entries(vars)
      .map(([k, v]) => `${k}:${v}`)
      .join(";");
  const sel = `[data-school="${slug}"]`;
  return `${sel}[data-scheme="light"]{${block(themeVars(theme, "light"))};color-scheme:light}${sel}[data-scheme="dark"]{${block(themeVars(theme, "dark"))};color-scheme:dark}`;
}

/** Переменные в виде style-объекта React (для превью тем на лендинге). */
export function themeStyle(theme: SchoolTheme, scheme: Scheme): React.CSSProperties {
  return themeVars(theme, scheme) as unknown as React.CSSProperties;
}
