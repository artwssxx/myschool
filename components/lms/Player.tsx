"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { L, Lang } from "@/lib/i18n";
import type { RunTest } from "@/lib/lms/code";
import { courseStats, dueStatus, isStepDone, lessonStats, type ReviewOf } from "@/lib/lms/progress";
import type { Answer, CourseCard, CourseState, Outline, PublicBlock, PublicLesson, QuizResult, StepState } from "@/lib/lms/types";
import { Bar, DueChip, KindIcon, LessonMark } from "./bits";
import CodeStep from "./CodeStep";
import { LI } from "./icons";
import { KIND, minutesLabel, num } from "./labels";
import QuizStep from "./QuizStep";
import { CardsStep, OpenStep, TextStep, VideoStep } from "./steps";

// Плеер урока: программа курса сбоку (на телефоне — шторка), шаги урока, «Далее»,
// переключатель языка контента. Хранилище и проверку ответов даёт обёртка
// (StudentPlayer — ученик, PreviewPlayer — предпросмотр учителя).

export interface PlayerApi {
  ready: boolean;
  state: CourseState | undefined;
  reviewOf: ReviewOf;
  setStep: (blockId: string, patch: Partial<StepState>) => void;
  setLast?: (lesson: string, step: number) => void;
  grade: (blockId: string, answers: Record<string, Answer>, attempt: number) => Promise<QuizResult>;
  loadTests: (blockId: string) => Promise<RunTest[]>;
  contentLang: Lang;
  setContentLang: (l: Lang) => void;
  /** Сроки по урокам (назначение классу). */
  due?: Record<string, string>;
  today: string;
}

export default function Player({
  card,
  outline,
  lesson,
  initialStep,
  api,
  courseHref,
  lessonHref,
  preview,
  locked,
}: {
  card: CourseCard;
  outline: Outline;
  lesson: PublicLesson;
  initialStep: number;
  api: PlayerApi;
  courseHref: string;
  lessonHref: (lessonId: string, step?: number) => string;
  preview?: boolean;
  /** Вместо урока — блок «нужен код приглашения». */
  locked?: React.ReactNode;
}) {
  const t = useT();
  const { lang: ui } = useSchool();
  const lang = api.contentLang;
  const tc = useCallback((s: L) => s[lang] || s.ru, [lang]);
  const [step, setStepIdx] = useState(() => Math.min(Math.max(0, initialStep), Math.max(0, lesson.blocks.length - 1)));
  const [drawer, setDrawer] = useState(false);

  const flat = useMemo(() => outline.flatMap((m) => m.lessons.map((l) => ({ ...l, module: m }))), [outline]);
  const idx = flat.findIndex((l) => l.id === lesson.id);
  const here = flat[idx];
  const prevLesson = idx > 0 ? flat[idx - 1] : undefined;
  const nextLesson = idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : undefined;
  const block: PublicBlock | undefined = lesson.blocks[step];
  const cs = api.state;
  const st = block ? cs?.steps[block.id] : undefined;
  const stats = courseStats(outline, cs, card.passPct, api.reviewOf);
  const ls = here ? lessonStats(here, cs, api.reviewOf) : { done: 0, total: lesson.blocks.length, complete: false, started: false };

  // Адрес и «где остановился».
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("step") !== String(step)) {
      url.searchParams.set("step", String(step));
      window.history.replaceState(window.history.state, "", url);
    }
    if (api.ready && !locked) api.setLast?.(lesson.id, step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, lesson.id, api.ready, locked]);

  // Текст и видео засчитываются при просмотре.
  useEffect(() => {
    if (!api.ready || locked || !block) return;
    if ((block.kind === "text" || block.kind === "video") && !st?.done) api.setStep(block.id, { done: true, at: new Date().toISOString() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [block?.id, api.ready, locked]);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  const go = (i: number) => {
    setStepIdx(i);
    window.requestAnimationFrame(() => document.getElementById("lesson-top")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const due = api.due?.[lesson.id];
  const dueSt = due ? dueStatus(ls.complete, due, api.today) : "none";

  const sidebar = (
    <nav aria-label={t({ ru: "Программа курса", uz: "Kurs dasturi" })} className="flex flex-col gap-4">
      <div>
        <Link href={courseHref} className="text-[15px] font-extrabold leading-snug text-ink hover:text-pri-text">
          {tc(card.title)}
        </Link>
        <div className="mt-2 flex items-center gap-2">
          <Bar pct={stats.pct} className="flex-1" tone={stats.complete ? "good" : "pri"} label={t({ ru: "Прогресс курса", uz: "Kurs bo'yicha natija" })} />
          <span className="text-[12.5px] font-bold tabular-nums text-ink-2">{stats.pct}%</span>
        </div>
        <div className="mt-1 text-[12.5px] text-muted">
          {t({ ru: `Уроков: ${stats.lessonsDone} из ${stats.lessons} · баллов: ${num(stats.points)} из ${num(stats.maxPoints)}`, uz: `Darslar: ${stats.lessons} dan ${stats.lessonsDone} · ballar: ${num(stats.maxPoints)} dan ${num(stats.points)}` })}
        </div>
      </div>
      {outline.map((m, mi) => (
        <div key={m.id}>
          <div className="mb-1.5 text-[12px] font-bold uppercase tracking-wide text-muted">
            {t({ ru: `Модуль ${mi + 1}`, uz: `${mi + 1}-modul` })} · {tc(m.title)}
          </div>
          <ul className="flex flex-col gap-0.5">
            {m.lessons.map((l) => {
              const s = lessonStats(l, cs, api.reviewOf);
              const on = l.id === lesson.id;
              const d = api.due?.[l.id];
              const ds = d ? dueStatus(s.complete, d, api.today) : "none";
              return (
                <li key={l.id}>
                  <Link
                    href={lessonHref(l.id)}
                    onClick={() => setDrawer(false)}
                    aria-current={on ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-2.5 rounded-btn px-2.5 py-2 text-[14px] ${on ? "bg-pri-soft font-bold text-pri-text" : "text-ink hover:bg-surface-2"}`}
                  >
                    <LessonMark complete={s.complete} started={s.started} overdue={ds === "overdue"} />
                    <span className="min-w-0 flex-1 leading-snug">{tc(l.title)}</span>
                    <span className="flex-none text-[12px] tabular-nums text-muted">
                      {s.done}/{s.total}
                    </span>
                  </Link>
                  {on && ds !== "none" && ds !== "done" && (
                    <div className="pb-1 pl-10">
                      <DueChip lang={ui} status={ds} due={d} compact />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const langSwitch = (
    <div className="flex flex-none items-center gap-0.5 rounded-btn border border-line p-0.5" role="group" aria-label={t({ ru: "Язык урока", uz: "Dars tili" })}>
      {(["ru", "uz"] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => api.setContentLang(l)}
          className={`min-h-9 min-w-10 rounded-[calc(var(--r-btn)-2px)] px-2 text-[13px] font-extrabold uppercase ${lang === l ? "bg-pri text-pri-ink" : "text-ink-2 hover:bg-surface-2"}`}
        >
          {l === "ru" ? "RU" : "UZ"}
        </button>
      ))}
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-[290px_minmax(0,1fr)] lg:items-start lg:gap-6">
      <aside className="card card-pad sticky top-20 hidden max-h-[calc(100dvh-6rem)] overflow-y-auto lg:block">{sidebar}</aside>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t({ ru: "Программа курса", uz: "Kurs dasturi" })}>
          <button type="button" className="absolute inset-0 bg-bg/70 backdrop-blur-[2px]" aria-label={t({ ru: "Закрыть", uz: "Yopish" })} onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[340px] max-w-[88vw] flex-col overflow-y-auto border-r border-line bg-surface px-4 pb-8 pt-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[13px] font-bold uppercase tracking-wide text-muted">{t({ ru: "Содержание", uz: "Mundarija" })}</span>
              <button type="button" className="flex h-10 w-10 items-center justify-center rounded-btn text-ink-2 hover:bg-surface-2" onClick={() => setDrawer(false)} aria-label={t({ ru: "Закрыть", uz: "Yopish" })}>
                <I.Close size={20} />
              </button>
            </div>
            {sidebar}
          </div>
        </div>
      )}

      <div className="min-w-0">
        {preview && (
          <div className="mb-4 flex items-start gap-2.5 rounded-field bg-acc-soft px-4 py-3 text-[14px] text-acc-text">
            <span className="mt-0.5 flex-none"><I.Eye size={17} /></span>
            <span>
              <b>{t({ ru: "Предпросмотр. ", uz: "Oldindan ko'rish. " })}</b>
              {t({ ru: "Так урок увидит ученик. Ответы проверяются в браузере и нигде не сохраняются.", uz: "Dars o'quvchiga shunday ko'rinadi. Javoblar brauzerda tekshiriladi va hech qayerda saqlanmaydi." })}
            </span>
          </div>
        )}

        <div id="lesson-top" className="mb-3 flex scroll-mt-20 items-center gap-2">
          <button type="button" className="btn btn-sec min-h-10 px-3 lg:hidden" onClick={() => setDrawer(true)} aria-haspopup="dialog">
            <LI.Steps size={17} />
            {t({ ru: "Содержание", uz: "Mundarija" })}
          </button>
          <Link href={courseHref} className="hidden min-h-10 min-w-0 items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink lg:inline-flex">
            <I.ChevronLeft size={17} />
            <span className="truncate">{t({ ru: "К курсу", uz: "Kursga" })}</span>
          </Link>
          <span className="flex-1" />
          {langSwitch}
        </div>

        <header className="mb-4">
          <div className="text-[13px] font-semibold text-muted">
            {here ? `${t({ ru: `Модуль ${outline.findIndex((m) => m.id === here.module.id) + 1}`, uz: `${outline.findIndex((m) => m.id === here.module.id) + 1}-modul` })} · ${tc(here.module.title)}` : ""}
          </div>
          <h1 className="h-display mt-0.5 text-[24px] leading-tight sm:text-[30px]">{tc(lesson.title)}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="chip bg-surface-2 text-ink-2">
              <I.Clock size={13} />
              {minutesLabel(ui, lesson.minutes)}
            </span>
            <span className={`chip ${ls.complete ? "bg-good-soft text-good" : "bg-surface-2 text-ink-2"}`}>
              {ls.complete && <I.Check size={13} />}
              {t({ ru: `Шагов пройдено: ${ls.done} из ${ls.total}`, uz: `Bajarilgan qadamlar: ${ls.total} dan ${ls.done}` })}
            </span>
            {dueSt !== "none" && <DueChip lang={ui} status={dueSt} due={due} />}
          </div>
        </header>

        {locked ? (
          locked
        ) : (
          <>
            <ol className="mb-4 flex gap-1.5 overflow-x-auto pb-1" aria-label={t({ ru: "Шаги урока", uz: "Dars qadamlari" })}>
              {lesson.blocks.map((b, i) => {
                const done = here ? isStepDone(here.steps[i] ?? { id: b.id, kind: b.kind, points: 0 }, cs?.steps[b.id], api.reviewOf(b.id)) : !!cs?.steps[b.id]?.done;
                const on = i === step;
                return (
                  <li key={b.id} className="flex-none">
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-current={on ? "step" : undefined}
                      title={`${i + 1}. ${t(KIND[b.kind])}`}
                      aria-label={`${t({ ru: "Шаг", uz: "Qadam" })} ${i + 1}: ${t(KIND[b.kind])}${done ? ` (${t({ ru: "пройден", uz: "bajarilgan" })})` : ""}`}
                      className={`relative flex h-11 min-w-11 items-center justify-center gap-1 rounded-btn border-2 px-2 ${
                        on ? "border-pri bg-pri text-pri-ink" : done ? "border-good/40 bg-good-soft text-good" : "border-line bg-surface text-ink-2 hover:bg-surface-2"
                      }`}
                    >
                      <KindIcon kind={b.kind} size={17} />
                      {done && !on && (
                        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-good text-surface">
                          <I.Check size={10} />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>

            <section className="card card-pad min-w-0" aria-live="polite">
              <div className="mb-3 flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-wide text-muted">
                <KindIcon kind={block?.kind ?? "text"} size={15} />
                {t({ ru: `Шаг ${step + 1} из ${lesson.blocks.length}`, uz: `${lesson.blocks.length} dan ${step + 1}-qadam` })} · {block ? t(KIND[block.kind]) : ""}
              </div>
              {block && <StepView key={block.id} block={block} st={st} api={api} tc={tc} t={t} ui={ui} preview={preview} />}
            </section>

            {ls.complete && step === lesson.blocks.length - 1 && (
              <div className="mt-4 flex items-start gap-3 rounded-card bg-good-soft px-4 py-4">
                <span className="mt-0.5 flex-none text-good"><LI.Medal size={24} /></span>
                <div className="min-w-0">
                  <div className="text-[16px] font-extrabold text-good">{t({ ru: "Урок пройден", uz: "Dars tugatildi" })}</div>
                  <div className="text-[14px] text-ink">
                    {stats.complete
                      ? t({ ru: "Вы прошли весь курс. Сертификат — на странице курса.", uz: "Siz butun kursni tugatdingiz. Sertifikat — kurs sahifasida." })
                      : nextLesson
                        ? t({ ru: `Следующий урок: «${tc(nextLesson.title)}».`, uz: `Keyingi dars: «${tc(nextLesson.title)}».` })
                        : t({ ru: "Остались незавершённые шаги в других уроках.", uz: "Boshqa darslarda tugallanmagan qadamlar qoldi." })}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 flex items-center gap-2">
              {step > 0 ? (
                <button type="button" className="btn btn-sec min-h-12" onClick={() => go(step - 1)} aria-label={t({ ru: "Предыдущий шаг", uz: "Oldingi qadam" })}>
                  <I.ChevronLeft size={18} />
                  <span className="hidden sm:inline">{t({ ru: "Назад", uz: "Orqaga" })}</span>
                </button>
              ) : prevLesson ? (
                <Link href={lessonHref(prevLesson.id, prevLesson.steps.length - 1)} className="btn btn-sec min-h-12" aria-label={t({ ru: "Предыдущий урок", uz: "Oldingi dars" })}>
                  <I.ChevronLeft size={18} />
                  <span className="hidden sm:inline">{t({ ru: "Прошлый урок", uz: "Oldingi dars" })}</span>
                </Link>
              ) : null}
              <span className="flex-1" />
              {step < lesson.blocks.length - 1 ? (
                <button type="button" className="btn btn-pri min-h-12 flex-1 sm:flex-none" onClick={() => go(step + 1)}>
                  {t({ ru: "Далее", uz: "Keyingisi" })}
                  <I.ChevronRight size={18} />
                </button>
              ) : nextLesson ? (
                <Link href={lessonHref(nextLesson.id, 0)} className="btn btn-pri min-h-12 flex-1 sm:flex-none">
                  {t({ ru: "Следующий урок", uz: "Keyingi dars" })}
                  <I.ChevronRight size={18} />
                </Link>
              ) : (
                <Link href={courseHref + (preview ? "" : "?tab=progress")} className="btn btn-pri min-h-12 flex-1 sm:flex-none">
                  {t({ ru: "Завершить и вернуться к курсу", uz: "Yakunlash va kursga qaytish" })}
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function StepView({ block, st, api, tc, t, ui, preview }: { block: PublicBlock; st?: StepState; api: PlayerApi; tc: (s: L) => string; t: (s: L) => string; ui: Lang; preview?: boolean }) {
  const save = (p: Partial<StepState>) => api.setStep(block.id, p);
  switch (block.kind) {
    case "text":
      return <TextStep block={block} tc={tc} />;
    case "video":
      return <VideoStep block={block} tc={tc} t={t} />;
    case "quiz":
      return <QuizStep block={block} st={st} tc={tc} t={t} onGrade={(a, n) => api.grade(block.id, a, n)} onSave={save} preview={preview} />;
    case "open":
      return <OpenStep block={block} st={st} review={api.reviewOf(block.id)} tc={tc} t={t} lang={ui} onSave={save} preview={preview} />;
    case "cards":
      return <CardsStep block={block} st={st} tc={tc} t={t} onSave={save} />;
    case "code":
      return <CodeStep block={block} st={st} tc={tc} t={t} onSave={save} loadTests={() => api.loadTests(block.id)} preview={preview} />;
  }
}
