"use client";

import { useMemo } from "react";
import type { StaffMember } from "@/lib/data/helpers";
import { applyDiff, useDemoState, type CollectionDiff } from "@/lib/demo-store";
import { ADMIN_KEYS } from "./keys";

// Общие для нескольких страниц демо-правки администрации.

/** Сотрудник с признаками администрации. */
export type AdminStaff = StaffMember & { active?: boolean; blocked?: boolean; email?: string; resetAt?: string };

/** Правка ученика: перевод, блокировка, Telegram, сброс доступа; новые (импорт) — целиком. */
export interface StudentPatch {
  id: string;
  firstName?: string;
  lastName?: string;
  classId?: string;
  parentPhone?: string;
  birthDate?: string;
  blocked?: boolean;
  telegram?: boolean;
  resetAt?: string;
  imported?: boolean;
}

/** Класс: правки и новые классы. */
export interface ClassPatch {
  id: string;
  name?: { ru: string; uz: string };
  grade?: number;
  homeroomTeacherId?: string;
  headStudentId?: string | null;
  archived?: boolean;
  created?: boolean;
}

const EMPTY = { added: [], patches: {}, removed: [] };

/** Сотрудники с правками (добавлены, изменены, деактивированы). */
export function useStaff(seed: AdminStaff[]) {
  const [diff, , ready] = useDemoState<CollectionDiff<AdminStaff>>(ADMIN_KEYS.staff, EMPTY as CollectionDiff<AdminStaff>);
  return { items: useMemo(() => applyDiff(seed, diff), [seed, diff]), ready };
}

/** Id деактивированных сотрудников (их будущие уроки — «нужна замена»). */
export function useInactive(): Set<string> {
  const [diff] = useDemoState<CollectionDiff<AdminStaff>>(ADMIN_KEYS.staff, EMPTY as CollectionDiff<AdminStaff>);
  return useMemo(() => {
    const s = new Set<string>();
    for (const [id, p] of Object.entries(diff.patches)) if (p.active === false) s.add(id);
    for (const a of diff.added) if (a.active === false) s.add(a.id);
    return s;
  }, [diff]);
}

/** Правки учеников (по id). */
export function useStudentPatches() {
  return useDemoState<Record<string, StudentPatch>>(ADMIN_KEYS.students, {});
}

/** Правки классов (по id). */
export function useClassPatches() {
  return useDemoState<Record<string, ClassPatch>>(ADMIN_KEYS.classes, {});
}
