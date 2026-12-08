import { demoLessonChanges } from "@/lib/staff/schedule";
import type { LessonChange, SchoolData } from "@/lib/data/types";
import type { AdminData } from "./school";
import { changesSeed } from "./seed";

// Seed общей коллекции DEMO_KEYS.lessonChanges для администрации: прошлые замены школы
// и те же демо-замены, что видит учитель (коллекция хранит только правки поверх seed,
// поэтому seed у ролей должен совпадать по составу, иначе роли увидят разное).
export function adminChangesSeed(data: SchoolData, ad: AdminData, weekDays: number): LessonChange[] {
  const own = changesSeed(data, ad, weekDays);
  const staff = demoLessonChanges(data).filter((c) => !own.some((o) => o.id === c.id));
  return [...own, ...staff].sort((a, b) => a.date.localeCompare(b.date) || a.period - b.period);
}
