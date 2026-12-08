"use client";

import { createContext, useContext } from "react";
import { tr, type L, type Lang } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";

type Ctx = { school: SchoolConfig; lang: Lang; base: string };
const SchoolCtx = createContext<Ctx | null>(null);

export function SchoolProvider({ value, children }: { value: Ctx; children: React.ReactNode }) {
  return <SchoolCtx.Provider value={value}>{children}</SchoolCtx.Provider>;
}

/** Школа, язык и префикс ссылок в клиентских компонентах. */
export function useSchool(): Ctx {
  const v = useContext(SchoolCtx);
  if (!v) throw new Error("useSchool outside SchoolProvider");
  return v;
}

/** Перевод строки { ru, uz } на текущий язык. */
export function useT(): (s: L) => string {
  const { lang } = useSchool();
  return (s: L) => tr(lang, s);
}
