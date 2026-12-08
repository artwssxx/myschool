"use client";

import { useCallback, useMemo, useState } from "react";
import { useSchool } from "@/components/school/SchoolProvider";
import type { Lang } from "@/lib/i18n";
import { gradeQuiz, publicLesson } from "@/lib/lms/check";
import { outlineOf } from "@/lib/lms/progress";
import type { CourseCard, CourseState, Course, StepState } from "@/lib/lms/types";
import { useLms } from "../LmsProvider";
import Player, { type PlayerApi } from "../Player";
import { useDraft } from "./Editor";

// Предпросмотр учителя: урок из черновика, ответы проверяются в браузере (сид "preview"),
// прогресс — только в памяти страницы.

const SEED = "preview";

export default function PreviewPlayer({ course, card, lessonId, step }: { course: Course; card: CourseCard; lessonId: string | null; step: number }) {
  const { lang, base } = useSchool();
  const lms = useLms();
  const [draft] = useDraft(course);
  const [state, setState] = useState<CourseState>({ steps: {} });
  const [contentLang, setContentLang] = useState<Lang>(lang);

  const lessons = draft.modules.flatMap((m) => m.lessons);
  const lesson = lessons.find((l) => l.id === lessonId) ?? lessons[0];
  const pub = useMemo(() => (lesson ? publicLesson(lesson, SEED) : null), [lesson]);
  const outline = useMemo(() => outlineOf(draft.modules), [draft.modules]);

  const setStep = useCallback(
    (blockId: string, patch: Partial<StepState>) =>
      setState((s) => ({ ...s, steps: { ...s.steps, [blockId]: { ...(s.steps[blockId] ?? { done: false, at: new Date().toISOString() }), ...patch } } })),
    [],
  );
  const api: PlayerApi = {
    ready: true,
    state,
    reviewOf: () => undefined,
    setStep,
    grade: async (blockId, answers, attempt) => {
      const b = lesson?.blocks.find((x) => x.id === blockId);
      if (!b || b.kind !== "quiz") throw new Error("not a quiz");
      return gradeQuiz(b, answers, SEED, attempt);
    },
    loadTests: async (blockId) => {
      const b = lesson?.blocks.find((x) => x.id === blockId);
      if (!b || b.kind !== "code") throw new Error("not code");
      return b.tests;
    },
    contentLang,
    setContentLang,
    today: lms.seed.today,
  };
  if (!lesson || !pub) return null;
  const root = `${base}/staff/courses/${course.id}`;
  return (
    <Player
      key={lesson.id}
      card={{ ...card, title: draft.title, passPct: draft.passPct }}
      outline={outline}
      lesson={pub}
      initialStep={step}
      api={api}
      courseHref={`${root}/edit`}
      lessonHref={(id, s) => `${root}/preview?lesson=${id}${s ? `&step=${s}` : ""}`}
      preview
    />
  );
}
