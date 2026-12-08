import type { SchoolConfig } from "@/lib/schools/types";
import chinor from "./chinor";
import kelajak from "./kelajak";
import quyosh from "./quyosh";

// Реестр школ. Новая школа = новый файл schools/<slug>.ts + строка здесь (см. CLAUDE.md, «Новая школа»).
export const SCHOOLS: SchoolConfig[] = [chinor, kelajak, quyosh];

export function getSchool(slug: string): SchoolConfig | undefined {
  return SCHOOLS.find((s) => s.slug === slug);
}

/** Школа по своему домену (для middleware). */
export function schoolByDomain(host: string): SchoolConfig | undefined {
  const h = host.toLowerCase().replace(/:\d+$/, "");
  return SCHOOLS.find((s) => s.domains?.some((d) => d.toLowerCase() === h));
}
