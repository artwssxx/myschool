import type { L } from "@/lib/i18n";
import type { SchoolData, Subject } from "@/lib/data/types";
import type { AdminData } from "./school";

// Компактный справочник имён для клиентских компонентов: классы, сотрудники, предметы.

export interface Dir {
  classes: Record<string, { name: L; grade: number }>;
  staff: Record<string, string>;
  subjects: Record<string, Pick<Subject, "name" | "short" | "color" | "icon">>;
}

export function dirOf(data: SchoolData, ad?: AdminData): Dir {
  const classes: Dir["classes"] = {};
  for (const c of ad?.classes ?? data.classes) classes[c.id] = { name: c.name, grade: c.grade };
  const staff: Dir["staff"] = {};
  for (const s of data.staff) staff[s.id] = s.name;
  const subjects: Dir["subjects"] = {};
  for (const s of data.subjects) subjects[s.id] = { name: s.name, short: s.short, color: s.color, icon: s.icon };
  return { classes, staff, subjects };
}

/** Классы по порядку: параллель, затем буква. */
export function classOrder(a: { id: string; grade: number; name?: L }, b: { id: string; grade: number; name?: L }): number {
  if (a.grade !== b.grade) return a.grade - b.grade;
  if (a.name && b.name) return a.name.ru.localeCompare(b.name.ru, "ru", { numeric: true });
  return a.id.localeCompare(b.id, "en", { numeric: true });
}
