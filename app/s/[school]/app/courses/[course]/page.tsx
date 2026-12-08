import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import { CourseCover } from "@/components/lms/bits";
import { CourseActions, ProgressPanel, Syllabus, UpdatesPanel } from "@/components/lms/CourseParts";
import { gradesLabel, LEVEL, lessonsLabel, pointsLabel, stepsLabel, workloadLabel } from "@/components/lms/labels";
import ActiveTab from "@/components/lms/ActiveTab";
import { LinkTabs } from "@/components/ui";
import { getLang, schoolCtx } from "@/lib/ctx";
import { addDays, type SchoolData } from "@/lib/data";
import { getSchool } from "@/schools";
import { fmtDay, tr, type L } from "@/lib/i18n";
import { certCode } from "@/lib/lms/progress";
import { courseAuthors, courseCard, findCourse, outlineOf } from "@/lib/lms/server";
import type { Course } from "@/lib/lms/types";
import { STAFF_ROLE_LABEL } from "@/lib/data/directory";

type P = Promise<{ school: string; course: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { school: slug, course: id } = await params;
  const school = getSchool(slug);
  const c = school ? findCourse(school, id) : undefined;
  return { title: c ? tr(await getLang(), c.title) : undefined };
}

const TABS = ["about", "syllabus", "progress", "updates"] as const;
type Tab = (typeof TABS)[number];

export default async function CoursePage({ params, searchParams }: { params: P; searchParams: SP }) {
  const p = await params;
  const { school, lang, base, data } = await schoolCtx(params);
  const course = findCourse(school, p.course);
  if (!course) notFound();
  const t = (s: L) => tr(lang, s);
  const sp = await searchParams;
  const card = courseCard(course, data);
  const outline = outlineOf(course.modules);
  const root = `${base}/app/courses/${course.id}`;
  const raw = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const tab: Tab = (TABS as readonly string[]).includes(raw ?? "") ? (raw as Tab) : "about";
  const certHref = `${base}/cert/${certCode(school.slug, course, data.me.id)}`;
  const openTitles: Record<string, L> = Object.fromEntries(
    course.modules.flatMap((m) => m.lessons).flatMap((l) => l.blocks).filter((b) => b.kind === "open").map((b) => [b.id, b.title]),
  );
  const changelog = course.changelog.map((c) => ({ version: c.version, date: addDays(data.today, -c.daysAgo), note: c.note }));

  return (
    <>
      <Link href={`${base}/app/courses`} className="mb-4 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ChevronLeft size={17} />
        {t({ ru: "Все курсы", uz: "Barcha kurslar" })}
      </Link>

      <section className="card mb-6 overflow-hidden sm:grid sm:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)]">
        <CourseCover card={card} size="lg" className="h-28 sm:h-full sm:min-h-56" />
        <div className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
          <div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {card.subject && <span className="chip bg-surface-2 text-ink-2">{t(card.subject.name)}</span>}
              <span className="chip bg-surface-2 text-ink-2">{t(LEVEL[course.level])}</span>
              {course.visibility === "invite" && (
                <span className="chip bg-acc-soft text-acc-text">
                  <I.Lock size={12} />
                  {t({ ru: "По коду приглашения", uz: "Taklif kodi bilan" })}
                </span>
              )}
            </div>
            <h1 className="h-display text-[26px] sm:text-[32px]">{t(course.title)}</h1>
            <p className="mt-2 max-w-2xl text-[15px] text-ink-2">{t(course.summary)}</p>
            <p className="mt-2 text-[13.5px] text-muted">
              {card.authors.map((a) => a.name).join(", ")} · {lessonsLabel(lang, card.lessons)} · {workloadLabel(lang, course.hoursPerWeek, course.weeks)}
            </p>
          </div>
          <CourseActions card={card} outline={outline} base={base} certHref={certHref} />
        </div>
      </section>

      <LinkTabs
        items={[
          { href: root, label: t({ ru: "О курсе", uz: "Kurs haqida" }), on: tab === "about" },
          { href: `${root}?tab=syllabus`, label: t({ ru: "Программа", uz: "Dastur" }), on: tab === "syllabus" },
          { href: `${root}?tab=progress`, label: t({ ru: "Прогресс и баллы", uz: "Natija va ballar" }), on: tab === "progress" },
          { href: `${root}?tab=updates`, label: t({ ru: "Обновления", uz: "Yangilanishlar" }), on: tab === "updates" },
        ]}
      />
      <ActiveTab tab={tab} />

      {tab === "about" && <About course={course} data={data} lang={lang} card={card} changelog={changelog} />}
      {tab === "syllabus" && <Syllabus card={card} outline={outline} base={base} />}
      {tab === "progress" && <ProgressPanel card={card} outline={outline} base={base} certHref={certHref} openTitles={openTitles} />}
      {tab === "updates" && <UpdatesPanel courseId={course.id} changelog={changelog} />}
    </>
  );
}

function About({ course, data, lang, card, changelog }: { course: Course; data: SchoolData; lang: "ru" | "uz"; card: ReturnType<typeof courseCard>; changelog: { version: number; date: string; note: L }[] }) {
  const t = (s: L) => tr(lang, s);
  const authors = courseAuthors(course, data);
  const latest = changelog[changelog.length - 1];
  const facts: [L, string][] = [
    [{ ru: "Уровень", uz: "Daraja" }, t(LEVEL[course.level])],
    [{ ru: "Для кого", uz: "Kim uchun" }, gradesLabel(lang, course.grades)],
    [{ ru: "Нагрузка", uz: "Yuklama" }, workloadLabel(lang, course.hoursPerWeek, course.weeks)],
    [{ ru: "Язык", uz: "Til" }, course.id === "ielts-reading" ? t({ ru: "Русский и узбекский, тексты на английском", uz: "O'zbek va rus, matnlar ingliz tilida" }) : t({ ru: "Русский и узбекский", uz: "O'zbek va rus" })],
    [{ ru: "Объём", uz: "Hajm" }, `${lessonsLabel(lang, card.lessons)} · ${stepsLabel(lang, card.steps)} · ${pointsLabel(lang, card.points)}`],
    [{ ru: "Сертификат", uz: "Sertifikat" }, t({ ru: `от ${course.passPct}% баллов, с QR-кодом`, uz: `${course.passPct}% balldan, QR-kod bilan` })],
    [{ ru: "Версия", uz: "Versiya" }, latest ? `${latest.version} · ${fmtDay(lang, latest.date)}` : "1"],
  ];
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-5">
        <section className="card card-pad">
          <h2 className="mb-3 text-[17px] font-extrabold text-ink">{t({ ru: "Чему вы научитесь", uz: "Nimalarni o'rganasiz" })}</h2>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {course.outcomes.map((o, i) => (
              <li key={i} className="flex gap-2.5 text-[15px] text-ink-2">
                <span className="mt-0.5 flex-none text-good"><I.CheckCircle size={18} /></span>
                {t(o)}
              </li>
            ))}
          </ul>
        </section>
        <section className="card card-pad">
          <h2 className="mb-2 text-[17px] font-extrabold text-ink">{t({ ru: "Для кого курс", uz: "Kurs kimlar uchun" })}</h2>
          <p className="text-[15px] text-ink-2">{t(course.audience)}</p>
          <h3 className="mb-2 mt-4 text-[15px] font-bold text-ink">{t({ ru: "Что нужно знать заранее", uz: "Oldindan nimani bilish kerak" })}</h3>
          <ul className="list-disc pl-5 text-[15px] text-ink-2 marker:text-muted">
            {course.requirements.map((r, i) => (
              <li key={i}>{t(r)}</li>
            ))}
          </ul>
        </section>
        <section className="card card-pad">
          <h2 className="mb-3 text-[17px] font-extrabold text-ink">{t({ ru: "Программа коротко", uz: "Qisqacha dastur" })}</h2>
          <ol className="flex flex-col gap-2">
            {course.modules.map((m, i) => (
              <li key={m.id} className="flex gap-3 text-[15px]">
                <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-pri-soft text-[13px] font-extrabold text-pri-text">{i + 1}</span>
                <span className="min-w-0 pt-0.5 text-ink-2">
                  <b className="text-ink">{t(m.title)}</b> · {m.lessons.map((l) => t(l.title)).join(", ")}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <section className="card card-pad">
          <h2 className="mb-2 text-[15px] font-extrabold text-ink">{t({ ru: "О курсе", uz: "Kurs haqida" })}</h2>
          <dl className="divide-y divide-line text-[14px]">
            {facts.map(([k, v], i) => (
              <div key={i} className="flex justify-between gap-3 py-2">
                <dt className="flex-none text-muted">{t(k)}</dt>
                <dd className="text-right font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="card card-pad">
          <h2 className="mb-3 text-[15px] font-extrabold text-ink">{t({ ru: "Авторы", uz: "Mualliflar" })}</h2>
          <ul className="flex flex-col gap-3">
            {authors.map((a) => {
              const subj = a.subjectIds.map((id) => data.subjects.find((s) => s.id === id)).filter(Boolean).map((s) => t(s!.name));
              const role = a.roles.includes("course_author") ? t(STAFF_ROLE_LABEL.course_author) : a.roles.includes("curator") && a.id === data.classGroup.homeroomTeacherId ? t(STAFF_ROLE_LABEL.curator) : t(STAFF_ROLE_LABEL.teacher);
              return (
                <li key={a.id} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-pri-soft text-[13px] font-extrabold text-pri-text">
                    {a.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[14.5px] font-bold text-ink">{a.name}</div>
                    <div className="truncate text-[13px] text-muted">{[role, ...subj].join(" · ")}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
