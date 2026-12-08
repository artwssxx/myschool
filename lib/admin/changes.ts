import { demoLessonChanges } from "@/lib/staff/schedule";
import type { LessonChange, SchoolData } from "@/lib/data/types";
import type { AdminData } from "./school";
import { changesSeed } from "./seed";

// Seed общей коллекции DEMO_KEYS.lessonChanges для администрации: исходные замены класса
// демо-ученика (data.lessonChanges — их видят ученик и родитель), демо-замены учителя
// (lib/staff/schedule) и прошлые замены других классов. Коллекция хранит только правки поверх
// seed, поэтому администрация берёт объединение seed всех ролей.
export function adminChangesSeed(data: SchoolData, ad: AdminData, weekDays: number): LessonChange[] {
  const out: LessonChange[] = [];
  const seen = new Set<string>();
  for (const c of [...(data.lessonChanges ?? []), ...demoLessonChanges(data), ...changesSeed(data, ad, weekDays)]) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    out.push(c);
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.period - b.period);
}
