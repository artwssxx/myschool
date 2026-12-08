"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { useSchool } from "@/components/school/SchoolProvider";
import { useDemoCollection, useDemoState } from "@/lib/demo-store";
import type { Lang } from "@/lib/i18n";
import { assignmentFor, reviewKey, type ReviewOf } from "@/lib/lms/progress";
import type { Assignment, Broadcast, CourseState, LmsSeed, ProgressMap, Review, StepState } from "@/lib/lms/types";

// Состояние курсов в демо-хранилище браузера (ключи lms.*). Один провайдер на кабинет ученика
// и кабинет учителя: учитель видит ответы демо-ученика, ученик — оценки и сообщения учителя.

export const LMS_KEYS = {
  /** ProgressMap демо-ученика. */
  progress: "lms.progress",
  /** Record<courseId, ISO-время>: курсы, на которые ученик записался сам (или по коду). */
  enrolled: "lms.enrolled",
  /** Assignment — назначения курсов классам со сроками (изменения поверх демо-данных). */
  assign: "lms.assign",
  /** Broadcast — сообщения учителя и новые версии курса. */
  updates: "lms.updates",
  /** Record<reviewKey, Review> — оценки учителя за открытые ответы. */
  reviews: "lms.reviews",
  /** Язык контента в плеере. */
  contentLang: "lms.contentLang",
  /** Черновик курса в редакторе: lms.draft.<courseId>. */
  draft: (courseId: string) => `lms.draft.${courseId}`,
  /** Опубликованные версии из редактора: lms.versions.<courseId>. */
  versions: (courseId: string) => `lms.versions.${courseId}`,
} as const;

const EMPTY_ENROLLED: Record<string, string> = {};
const EMPTY_REVIEWS: Record<string, Review> = {};

interface LmsCtx {
  seed: LmsSeed;
  ready: boolean;
  progress: ProgressMap;
  courseState: (courseId: string) => CourseState | undefined;
  setStep: (courseId: string, blockId: string, patch: Partial<StepState> | ((prev: StepState | undefined) => StepState)) => void;
  setLast: (courseId: string, lesson: string, step: number) => void;
  enrolled: Record<string, string>;
  enroll: (courseId: string) => void;
  isEnrolled: (courseId: string) => boolean;
  assignments: Assignment[];
  addAssignment: (a: Assignment) => void;
  removeAssignment: (id: string) => void;
  /** Назначение курса классу демо-ученика. */
  myAssignment: (courseId: string) => Assignment | undefined;
  broadcasts: Broadcast[];
  addBroadcast: (b: Broadcast) => void;
  reviews: Record<string, Review>;
  setReview: (key: string, r: Review) => void;
  /** Оценки открытых ответов ученика по курсу (по умолчанию — демо-ученика). */
  reviewOf: (courseId: string, studentId?: string) => ReviewOf;
  contentLang: Lang;
  setContentLang: (l: Lang) => void;
}

const Ctx = createContext<LmsCtx | null>(null);

export function LmsProvider({ seed, children }: { seed: LmsSeed; children: React.ReactNode }) {
  const { lang } = useSchool();
  const [progress, setProgress, ready] = useDemoState<ProgressMap>(LMS_KEYS.progress, seed.progress);
  const [enrolled, setEnrolled] = useDemoState<Record<string, string>>(LMS_KEYS.enrolled, EMPTY_ENROLLED);
  const assign = useDemoCollection<Assignment>(LMS_KEYS.assign, seed.assignments);
  const updates = useDemoCollection<Broadcast>(LMS_KEYS.updates, seed.broadcasts);
  const [reviews, setReviews] = useDemoState<Record<string, Review>>(LMS_KEYS.reviews, EMPTY_REVIEWS);
  const [contentLangRaw, setContentLang] = useDemoState<Lang | "">(LMS_KEYS.contentLang, "");
  const contentLang: Lang = contentLangRaw || lang;

  const setStep = useCallback<LmsCtx["setStep"]>(
    (courseId, blockId, patch) =>
      setProgress((p) => {
        const cs: CourseState = p[courseId] ?? { steps: {} };
        const prev = cs.steps[blockId];
        const next: StepState = typeof patch === "function" ? patch(prev) : { ...(prev ?? { done: false, at: new Date().toISOString() }), ...patch };
        return { ...p, [courseId]: { ...cs, startedAt: cs.startedAt ?? new Date().toISOString().slice(0, 10), steps: { ...cs.steps, [blockId]: next } } };
      }),
    [setProgress],
  );
  const setLast = useCallback(
    (courseId: string, lesson: string, step: number) =>
      setProgress((p) => {
        const cs: CourseState = p[courseId] ?? { steps: {} };
        if (cs.last?.lesson === lesson && cs.last.step === step) return p;
        return { ...p, [courseId]: { ...cs, last: { lesson, step } } };
      }),
    [setProgress],
  );
  const myAssignment = useCallback((courseId: string) => assignmentFor(assign.items, courseId, seed.classId), [assign.items, seed.classId]);
  const isEnrolled = useCallback((courseId: string) => !!enrolled[courseId] || !!myAssignment(courseId) || !!progress[courseId], [enrolled, myAssignment, progress]);
  const enroll = useCallback((courseId: string) => setEnrolled((e) => (e[courseId] ? e : { ...e, [courseId]: new Date().toISOString() })), [setEnrolled]);
  const setReview = useCallback((key: string, r: Review) => setReviews((x) => ({ ...x, [key]: r })), [setReviews]);
  const reviewOf = useCallback((courseId: string, studentId = seed.studentId): ReviewOf => (blockId) => reviews[reviewKey(courseId, blockId, studentId)], [reviews, seed.studentId]);

  const value = useMemo<LmsCtx>(
    () => ({
      seed,
      ready,
      progress,
      courseState: (id) => progress[id],
      setStep,
      setLast,
      enrolled,
      enroll,
      isEnrolled,
      assignments: assign.items,
      addAssignment: assign.add,
      removeAssignment: assign.remove,
      myAssignment,
      broadcasts: updates.items,
      addBroadcast: updates.add,
      reviews,
      setReview,
      reviewOf,
      contentLang,
      setContentLang: (l: Lang) => setContentLang(l),
    }),
    [seed, ready, progress, setStep, setLast, enrolled, enroll, isEnrolled, assign.items, assign.add, assign.remove, myAssignment, updates.items, updates.add, reviews, setReview, reviewOf, contentLang, setContentLang],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLms(): LmsCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLms outside LmsProvider");
  return v;
}

/** Есть ли провайдер (плеер в предпросмотре учителя работает и без него). */
export function useLmsOptional(): LmsCtx | null {
  return useContext(Ctx);
}
