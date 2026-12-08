"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay, type L } from "@/lib/i18n";
import { courseStats, dueStatus, lessonStats, nextDue, openStatus, resumeTarget } from "@/lib/lms/progress";
import type { CourseCard, Outline } from "@/lib/lms/types";
import { Bar, DueChip, KindIcon, LessonMark, Ring } from "./bits";
import { JoinCode } from "./Catalog";
import { LI } from "./icons";
import { KIND, lessonsLabel, minutesLabel, num, pointsLabel } from "./labels";
import { useLms } from "./LmsProvider";

// Части страницы курса, зависящие от прогресса ученика (демо-хранилище браузера).

function useCourse(card: CourseCard, outline: Outline) {
  const lms = useLms();
  const cs = lms.courseState(card.id);
  const reviewOf = lms.reviewOf(card.id);
  const stats = courseStats(outline, cs, card.passPct, reviewOf);
  const a = lms.myAssignment(card.id);
  return { lms, cs, reviewOf, stats, a, enrolled: lms.isEnrolled(card.id) };
}

/** Прогресс и главная кнопка в шапке курса. */
export function CourseActions({ card, outline, base, certHref }: { card: CourseCard; outline: Outline; base: string; certHref: string }) {
  const { lang } = useSchool();
  const t = useT();
  const { lms, cs, reviewOf, stats, a, enrolled } = useCourse(card, outline);
  const root = `${base}/app/courses/${card.id}`;
  const go = resumeTarget(outline, cs, reviewOf);
  const play = go ? `${root}/${go.lesson}?step=${go.step}` : root;
  const nd = nextDue(outline, cs, a?.due, lms.seed.today, reviewOf);

  if (!enrolled && card.visibility === "invite")
    return (
      <div className="flex flex-col gap-3">
        <p className="flex items-start gap-2 text-[14.5px] text-ink-2">
          <span className="mt-0.5 text-muted"><I.Lock size={17} /></span>
          {t({ ru: "Курс открыт по коду приглашения. Попросите код у учителя.", uz: "Kurs taklif kodi bilan ochiladi. Kodni o'qituvchidan so'rang." })}
        </p>
        <JoinCode cards={lms.seed.cards} base={base} compact />
      </div>
    );

  if (!enrolled)
    return (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          className="btn btn-pri w-full sm:w-auto"
          onClick={() => {
            lms.enroll(card.id);
          }}
        >
          <I.Plus size={18} />
          {t({ ru: "Записаться на курс", uz: "Kursga yozilish" })}
        </button>
        <span className="text-[13.5px] text-muted">{t({ ru: "Бесплатно, для учеников школы", uz: "Bepul, maktab o'quvchilari uchun" })}</span>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Ring pct={stats.pct} size={68} label={t({ ru: `Пройдено ${stats.pct}%`, uz: `${stats.pct}% o'tildi` })} />
        <div className="min-w-0 text-[14px] text-ink-2">
          <div className="font-bold text-ink">
            {t({ ru: `${stats.lessonsDone} из ${stats.lessons} уроков`, uz: `${stats.lessons} ta darsdan ${stats.lessonsDone} tasi` })}
          </div>
          <div>
            {t({ ru: "Баллы", uz: "Ballar" })}: <b className="tabular-nums text-ink">{num(stats.points)}</b> / {num(stats.maxPoints)}
          </div>
          {stats.pending > 0 && <div className="text-warn">{t({ ru: `На проверке у учителя: ${stats.pending}`, uz: `O'qituvchi tekshiruvida: ${stats.pending}` })}</div>}
        </div>
      </div>
      {nd && (
        <div className="flex flex-wrap items-center gap-2 text-[14px]">
          <DueChip lang={lang} status={nd.status} due={nd.due} />
          <span className="min-w-0 text-ink-2">{t(nd.lesson.title)}</span>
          {nd.overdue > 1 && <span className="text-[13px] font-semibold text-bad">{t({ ru: `просрочено уроков: ${nd.overdue}`, uz: `muddati o'tgan darslar: ${nd.overdue}` })}</span>}
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        {stats.certificate ? (
          <Link href={certHref} className="btn btn-pri w-full sm:w-auto">
            <I.Award size={18} />
            {t({ ru: "Мой сертификат", uz: "Mening sertifikatim" })}
          </Link>
        ) : (
          <Link href={play} className="btn btn-pri w-full sm:w-auto">
            <I.Play size={18} />
            {stats.stepsDone ? t({ ru: "Продолжить", uz: "Davom etish" }) : t({ ru: "Начать курс", uz: "Kursni boshlash" })}
          </Link>
        )}
        {stats.certificate && (
          <Link href={`${root}?tab=syllabus`} className="btn btn-sec w-full sm:w-auto">
            {t({ ru: "Программа", uz: "Dastur" })}
          </Link>
        )}
      </div>
    </div>
  );
}

/** Программа курса с прогрессом и сроками. */
export function Syllabus({ card, outline, base }: { card: CourseCard; outline: Outline; base: string }) {
  const { lang } = useSchool();
  const t = useT();
  const { lms, cs, reviewOf, a, enrolled } = useCourse(card, outline);
  const locked = !enrolled && card.visibility === "invite";
  let n = 0;
  return (
    <div className="flex flex-col gap-4">
      {outline.map((m, mi) => {
        const done = m.lessons.filter((l) => lessonStats(l, cs, reviewOf).complete).length;
        return (
          <section key={m.id} className="card overflow-hidden">
            <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-3 sm:px-5">
              <h3 className="text-[16px] font-extrabold text-ink">
                <span className="text-muted">{t({ ru: `Модуль ${mi + 1}.`, uz: `${mi + 1}-modul.` })}</span> {t(m.title)}
              </h3>
              <span className="text-[13px] font-semibold text-muted">
                {enrolled ? `${done}/${m.lessons.length} · ` : ""}
                {lessonsLabel(lang, m.lessons.length)}
              </span>
            </header>
            <ol className="divide-y divide-line">
              {m.lessons.map((l) => {
                n++;
                const ls = lessonStats(l, cs, reviewOf);
                const due = a?.due[l.id];
                const st = dueStatus(ls.complete, due, lms.seed.today);
                const pts = l.steps.reduce((s, x) => s + x.points, 0);
                const body = (
                  <>
                    <LessonMark complete={ls.complete} started={ls.started} overdue={st === "overdue"} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-bold text-ink">
                        <span className="mr-1 tabular-nums text-muted">{n}.</span>
                        {t(l.title)}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                        <span className="flex items-center gap-1" aria-label={l.steps.map((s) => t(KIND[s.kind])).join(", ")}>
                          {l.steps.map((s) => (
                            <span key={s.id} className={cs?.steps[s.id]?.done ? "text-good" : ""}>
                              <KindIcon kind={s.kind} size={15} />
                            </span>
                          ))}
                        </span>
                        <span>{minutesLabel(lang, l.minutes)}</span>
                        {pts > 0 && <span>{pointsLabel(lang, pts)}</span>}
                        {enrolled && ls.started && !ls.complete && <span className="font-semibold text-pri-text">{`${ls.done}/${ls.total}`}</span>}
                      </div>
                    </div>
                    <div className="flex flex-none items-center gap-2">
                      {due && <DueChip lang={lang} status={st} due={due} compact />}
                      {locked ? <span className="text-muted"><I.Lock size={17} /></span> : <span className="hidden text-muted sm:inline"><I.ChevronRight size={18} /></span>}
                    </div>
                  </>
                );
                return (
                  <li key={l.id}>
                    {locked ? (
                      <div className="flex items-center gap-3 px-4 py-3.5 opacity-80 sm:px-5">{body}</div>
                    ) : (
                      <Link href={`${base}/app/courses/${card.id}/${l.id}`} className="flex min-h-[60px] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2 sm:px-5">
                        {body}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

/** Вкладка «Прогресс и баллы». */
export function ProgressPanel({ card, outline, base, certHref, openTitles }: { card: CourseCard; outline: Outline; base: string; certHref: string; openTitles: Record<string, L> }) {
  const { lang } = useSchool();
  const t = useT();
  const { lms, cs, reviewOf, stats, a, enrolled } = useCourse(card, outline);
  if (!enrolled)
    return <div className="card card-pad text-[15px] text-muted">{t({ ru: "Запишитесь на курс, чтобы видеть свой прогресс.", uz: "O'z natijangizni ko'rish uchun kursga yoziling." })}</div>;
  const lessons = outline.flatMap((m) => m.lessons);
  const opens = lessons.flatMap((l) => l.steps.filter((s) => s.kind === "open").map((s) => ({ lesson: l, step: s })));

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { v: `${stats.pct}%`, l: { ru: "курса пройдено", uz: "kurs o'tildi" } },
          { v: `${num(stats.points)} / ${num(stats.maxPoints)}`, l: { ru: "баллов", uz: "ball" } },
          { v: `${stats.lessonsDone} / ${stats.lessons}`, l: { ru: "уроков", uz: "dars" } },
          { v: `${stats.gradedPct}%`, l: { ru: "верных ответов", uz: "to'g'ri javoblar" } },
        ].map((x, i) => (
          <div key={i} className="card px-4 py-3">
            <div className="h-display text-[24px] tabular-nums text-ink">{x.v}</div>
            <div className="text-[13px] font-semibold text-muted">{t(x.l)}</div>
          </div>
        ))}
      </div>

      <section className={`card card-pad flex flex-col gap-3 sm:flex-row sm:items-center ${stats.certificate ? "bg-good-soft" : ""}`}>
        <span className={`flex h-12 w-12 flex-none items-center justify-center rounded-full ${stats.certificate ? "bg-good text-surface" : "bg-surface-2 text-muted"}`}>
          <LI.Medal size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[16px] font-extrabold text-ink">
            {stats.certificate ? t({ ru: "Сертификат получен", uz: "Sertifikat olindi" }) : t({ ru: "Сертификат", uz: "Sertifikat" })}
          </div>
          <p className="text-[14px] text-ink-2">
            {stats.certificate
              ? t({ ru: "Его можно распечатать или отправить ссылкой — подлинность проверяется по QR-коду.", uz: "Uni chop etish yoki havola orqali yuborish mumkin — haqiqiyligi QR-kod orqali tekshiriladi." })
              : stats.complete
                ? t({ ru: `Все уроки пройдены, но верных ответов меньше ${card.passPct}%. Пересдайте тесты, где остались попытки.`, uz: `Barcha darslar o'tildi, lekin to'g'ri javoblar ${card.passPct}% dan kam. Urinishlar qolgan testlarni qayta topshiring.` })
                : t({ ru: `Выдаётся, когда пройдены все уроки и набрано не меньше ${card.passPct}% баллов.`, uz: `Barcha darslar o'tilganda va kamida ${card.passPct}% ball to'planganda beriladi.` })}
          </p>
        </div>
        {stats.certificate && (
          <Link href={certHref} className="btn btn-pri w-full sm:w-auto">
            <I.Award size={18} />
            {t({ ru: "Открыть", uz: "Ochish" })}
          </Link>
        )}
      </section>

      <section className="card overflow-hidden">
        <h3 className="border-b border-line px-4 py-3 text-[15px] font-extrabold text-ink sm:px-5">{t({ ru: "По урокам", uz: "Darslar bo'yicha" })}</h3>
        <ul className="divide-y divide-line">
          {lessons.map((l) => {
            const ls = lessonStats(l, cs, reviewOf);
            const max = l.steps.reduce((s, x) => s + x.points, 0);
            const got = l.steps.reduce((s, x) => {
              if (x.kind === "open") {
                const r = reviewOf(x.id);
                return s + (openStatus(cs?.steps[x.id], r) === "accepted" && r ? r.score : 0);
              }
              return s + (cs?.steps[x.id]?.score ?? 0);
            }, 0);
            const due = a?.due[l.id];
            return (
              <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
                <Link href={`${base}/app/courses/${card.id}/${l.id}`} className="min-w-0 flex-1 basis-56 text-[14.5px] font-semibold text-ink hover:underline">
                  {t(l.title)}
                </Link>
                <div className="flex w-full items-center gap-3 sm:w-56">
                  <Bar pct={(ls.done / Math.max(1, ls.total)) * 100} tone={ls.complete ? "good" : "pri"} className="flex-1" />
                  <span className="w-10 text-right text-[13px] tabular-nums text-muted">{`${ls.done}/${ls.total}`}</span>
                </div>
                <span className="w-24 text-[13.5px] tabular-nums text-ink-2">{max ? `${num(got)} / ${num(max)}` : "—"}</span>
                {due && <DueChip lang={lang} status={dueStatus(ls.complete, due, lms.seed.today)} due={due} compact />}
              </li>
            );
          })}
        </ul>
      </section>

      {opens.length > 0 && (
        <section className="card overflow-hidden">
          <h3 className="border-b border-line px-4 py-3 text-[15px] font-extrabold text-ink sm:px-5">{t({ ru: "Задания с проверкой учителя", uz: "O'qituvchi tekshiradigan topshiriqlar" })}</h3>
          <ul className="divide-y divide-line">
            {opens.map(({ lesson, step }) => {
              const r = reviewOf(step.id);
              const os = openStatus(cs?.steps[step.id], r);
              const chip = {
                none: { cls: "bg-surface-2 text-ink-2", text: t({ ru: "Не отправлено", uz: "Yuborilmagan" }) },
                pending: { cls: "bg-warn-soft text-warn", text: t({ ru: "На проверке", uz: "Tekshiruvda" }) },
                accepted: { cls: "bg-good-soft text-good", text: t({ ru: `Принято: ${r?.score ?? 0} из ${r?.max ?? step.points}`, uz: `Qabul qilindi: ${r?.max ?? step.points} dan ${r?.score ?? 0}` }) },
                revise: { cls: "bg-bad-soft text-bad", text: t({ ru: "На доработку", uz: "Qayta ishlash kerak" }) },
              }[os];
              const idx = lesson.steps.findIndex((s) => s.id === step.id);
              return (
                <li key={step.id} className="px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`${base}/app/courses/${card.id}/${lesson.id}?step=${idx}`} className="min-w-0 flex-1 text-[14.5px] font-semibold text-ink hover:underline">
                      {t(openTitles[step.id] ?? lesson.title)}
                    </Link>
                    <span className={`chip ${chip.cls}`}>{chip.text}</span>
                  </div>
                  {r && os !== "pending" && r.comment && <p className="mt-1.5 text-[14px] text-ink-2">«{r.comment}»</p>}
                  {r && os !== "pending" && <p className="mt-0.5 text-[12.5px] text-muted">{fmtDay(lang, r.at.slice(0, 10))}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

/** Вкладка «Обновления»: сообщения учителя и новые версии курса. */
export function UpdatesPanel({ courseId, changelog }: { courseId: string; changelog: { version: number; date: string; note: L }[] }) {
  const { lang } = useSchool();
  const t = useT();
  const lms = useLms();
  const items = [
    ...lms.broadcasts.filter((b) => b.courseId === courseId).map((b) => ({ key: b.id, date: b.at.slice(0, 10), sort: b.at, kind: b.version ? ("version" as const) : ("message" as const), title: t(b.title), body: t(b.body), by: b.by })),
    ...changelog.map((c) => ({ key: `v${c.version}`, date: c.date, sort: `${c.date}T00:00:00.000Z`, kind: "version" as const, title: t({ ru: `Версия ${c.version}`, uz: `${c.version}-versiya` }), body: t(c.note), by: "" })),
  ].sort((a, b) => b.sort.localeCompare(a.sort));
  if (!items.length) return <div className="card card-pad text-[15px] text-muted">{t({ ru: "Обновлений пока нет.", uz: "Hozircha yangilanishlar yo'q." })}</div>;
  return (
    <ol className="flex flex-col gap-3">
      {items.map((x) => (
        <li key={x.key} className="card card-pad flex gap-3">
          <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-full ${x.kind === "message" ? "bg-pri-soft text-pri-text" : "bg-surface-2 text-muted"}`}>
            {x.kind === "message" ? <I.Megaphone size={18} /> : <I.History size={18} />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h3 className="text-[15.5px] font-bold text-ink">{x.title}</h3>
              <span className="text-[12.5px] text-muted">{fmtDay(lang, x.date)}</span>
            </div>
            <p className="mt-1 whitespace-pre-line text-[14.5px] text-ink-2">{x.body}</p>
            {x.by && <p className="mt-1.5 text-[12.5px] font-semibold text-muted">{x.by}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
