"use client";

import type { Excuse } from "@/lib/data/helpers";

// ЗАГОТОВКА (делает раздел ученика): справки ученика или родителя — список со статусами, новая справка
// (тип, даты, уроки, пояснение, файл), переписка с классным руководителем, отмена.
// Данные — useDemoCollection(DEMO_KEYS.excuses, seed): классный руководитель видит то же самое.
export default function ExcuseCenter({ seed }: { studentId: string; by: "student" | "parent"; seed: Excuse[] }) {
  return <ul>{seed.map((e) => <li key={e.id}>{e.details}</li>)}</ul>;
}
