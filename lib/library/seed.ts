import "server-only";
import type { SchoolData } from "@/lib/data/types";
import type { SchoolConfig } from "@/lib/schools/types";
import { getLibrary } from "./catalog";
import type { Collection, Edition, Highlight, Hold, Loan, ProgressMap, Reader, ReadingList, SearchMiss, ShelfMap, StatsSeed, Suggestion } from "./types";

// Начальные данные библиотеки для клиентских компонентов (поверх них — демо-правки lib.*).

export interface LibSeed {
  role: "student" | "librarian";
  today: string;
  prefix: string;
  schoolName: string;
  editions: Edition[];
  collections: Collection[];
  loans: Loan[];
  holds: Hold[];
  lists: ReadingList[];
  suggestions: Suggestion[];
  searches: SearchMiss[];
  subjects: { id: string; name: { ru: string; uz: string }; color: string; icon: SchoolData["subjects"][number]["icon"] }[];
  classes: { id: string; name: { ru: string; uz: string }; grade: number; students: number; curator: string }[];
  grades: number[];
  quarter: number;
  me: { readerId: string; classId: string; grade: number; card: string; name: string };
  /** Читатели: у библиотекаря — вся школа, у ученика — только он сам. */
  readers: Reader[];
  reading: { progress: ProgressMap; notes: Highlight[]; shelf: ShelfMap };
  librarian: { id: string; name: string };
  stats?: StatsSeed;
}

export function libSeed(school: SchoolConfig, data: SchoolData, role: "student" | "librarian"): LibSeed {
  const w = getLibrary(school, data);
  const librarian = data.staff.find((s) => s.id === data.people.librarianId)!;
  const meReader = w.readers.find((r) => r.id === w.me.readerId)!;
  const staffName = (id: string) => data.staff.find((s) => s.id === id)?.name ?? "";
  return {
    role,
    today: data.today,
    prefix: w.prefix,
    schoolName: school.shortName,
    editions: w.editions,
    collections: w.collections,
    // Ученику не нужны чужие возвраты — только открытые выдачи (для наличия) и своя история.
    loans: role === "librarian" ? w.loans : w.loans.filter((l) => (!l.returned && !l.lost) || l.readerId === w.me.readerId),
    holds: w.holds,
    lists: w.lists,
    suggestions: role === "librarian" ? w.suggestions : w.suggestions.filter((s) => s.fromId === w.me.readerId),
    searches: w.searches,
    subjects: data.subjects.map((s) => ({ id: s.id, name: s.name, color: s.color, icon: s.icon })),
    classes: data.classes.map((c) => ({ id: c.id, name: c.name, grade: c.grade, students: c.students.length, curator: staffName(c.homeroomTeacherId) })),
    grades: school.grades,
    quarter: data.currentQuarter,
    me: w.me,
    readers: role === "librarian" ? w.readers : [meReader],
    reading: w.reading,
    librarian: { id: librarian.id, name: librarian.name },
    stats: role === "librarian" ? w.stats : undefined,
  };
}
