"use client";

import { useCallback, useMemo } from "react";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { RunTest } from "@/lib/lms/code";
import type { Answer, CourseCard, Outline, PublicLesson, QuizResult } from "@/lib/lms/types";
import { JoinCode } from "./Catalog";
import { LI } from "./icons";
import { useLms } from "./LmsProvider";
import Player, { type PlayerApi } from "./Player";

// Плеер ученика: прогресс — в демо-хранилище (lms.progress), ответы проверяет сервер
// (POST /api/lms/check), вариант перемешивания — по id ученика.

async function post<T>(body: unknown): Promise<T> {
  const res = await fetch("/api/lms/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`check ${res.status}`);
  return (await res.json()) as T;
}

export default function StudentPlayer({ card, outline, lesson, initialStep }: { card: CourseCard; outline: Outline; lesson: PublicLesson; initialStep: number }) {
  const t = useT();
  const { school, base } = useSchool();
  const lms = useLms();
  const courseId = card.id;
  const studentId = lms.seed.studentId;

  const grade = useCallback(
    (blockId: string, answers: Record<string, Answer>, attempt: number) =>
      post<QuizResult>({ action: "quiz", slug: school.slug, courseId, blockId, variant: studentId, attempt, answers }),
    [school.slug, courseId, studentId],
  );
  const loadTests = useCallback(async (blockId: string) => (await post<{ tests: RunTest[] }>({ action: "code", slug: school.slug, courseId, blockId })).tests, [school.slug, courseId]);

  const { setStep, setLast, reviewOf, myAssignment, contentLang, setContentLang, ready } = lms;
  const assignment = myAssignment(courseId);
  const api = useMemo<PlayerApi>(
    () => ({
      ready,
      state: lms.courseState(courseId),
      reviewOf: reviewOf(courseId),
      setStep: (blockId, patch) => setStep(courseId, blockId, patch),
      setLast: (l, s) => setLast(courseId, l, s),
      grade,
      loadTests,
      contentLang,
      setContentLang,
      due: assignment?.due,
      today: lms.seed.today,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, lms.progress, courseId, reviewOf, setStep, setLast, grade, loadTests, contentLang, setContentLang, assignment, lms.seed.today],
  );

  const root = `${base}/app/courses/${courseId}`;
  const locked =
    card.visibility === "invite" && ready && !lms.isEnrolled(courseId) ? (
      <div className="card card-pad flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-acc-soft text-acc-text">
            <LI.Key size={20} />
          </span>
          <div>
            <h2 className="text-[17px] font-extrabold text-ink">{t({ ru: "Курс по приглашению", uz: "Taklif bo'yicha kurs" })}</h2>
            <p className="text-[14.5px] text-ink-2">{t({ ru: "Введите код, который дал учитель, — и уроки откроются.", uz: "O'qituvchi bergan kodni kiriting — darslar ochiladi." })}</p>
          </div>
        </div>
        <JoinCode cards={[card]} base={base} compact />
      </div>
    ) : undefined;

  return (
    <Player
      card={card}
      outline={outline}
      lesson={lesson}
      initialStep={initialStep}
      api={api}
      courseHref={root}
      lessonHref={(id, step) => `${root}/${id}${step ? `?step=${step}` : ""}`}
      locked={locked}
    />
  );
}
