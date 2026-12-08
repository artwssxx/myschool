"use client";

import { useMemo } from "react";
import type { L } from "@/lib/i18n";
import { reviewKey, type ReviewOf } from "@/lib/lms/progress";
import type { HitRate, ClassOpt } from "@/lib/lms/staff";
import type { Assignment, CourseCard, CourseState, Outline, Review } from "@/lib/lms/types";
import { useLms } from "../LmsProvider";

// Общие данные кабинета курса у учителя: классы, прогресс учеников (одноклассники —
// смоделированы сервером, демо-ученик — из демо-хранилища), оценки открытых ответов.

export interface OpenInfo {
  id: string;
  title: L;
  lesson: L;
  lessonId: string;
  maxScore: number;
  criteria: L[];
}

export interface RoomData {
  card: CourseCard;
  courseCode: string;
  outline: Outline;
  classes: ClassOpt[];
  states: Record<string, Record<string, CourseState>>;
  seedReviews: Record<string, Review>;
  hits: Record<string, HitRate[]>;
  open: OpenInfo[];
  teacherName: string;
}

export function useRoom(data: RoomData, wanted?: string | null) {
  const lms = useLms();
  const courseId = data.card.id;
  const assigned: { cls: ClassOpt; a: Assignment }[] = useMemo(
    () => data.classes.flatMap((cls) => lms.assignments.filter((a) => a.courseId === courseId && a.classId === cls.id).slice(-1).map((a) => ({ cls, a }))),
    [data.classes, lms.assignments, courseId],
  );
  const current = assigned.find((x) => x.cls.id === wanted) ?? assigned.find((x) => x.cls.id === lms.seed.classId) ?? assigned[0] ?? null;
  const reviews = useMemo(() => ({ ...data.seedReviews, ...lms.reviews }), [data.seedReviews, lms.reviews]);
  const reviewOf = (studentId: string): ReviewOf => (blockId) => reviews[reviewKey(courseId, blockId, studentId)];
  const stateOf = (classId: string, studentId: string): CourseState | undefined =>
    studentId === lms.seed.studentId ? lms.courseState(courseId) : data.states[classId]?.[studentId];
  return { lms, courseId, assigned, current, reviews, reviewOf, stateOf, demoStudent: lms.seed.studentId };
}
