import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import { CourseCover } from "@/components/lms/bits";
import { LI } from "@/components/lms/icons";
import { lessonsLabel, stepsLabel } from "@/components/lms/labels";
import { AssignPanel, UpdatesSender } from "@/components/lms/staff/Assign";
import { Analytics, ClassPicker, ProgressGrid } from "@/components/lms/staff/Progress";
import ReviewQueue from "@/components/lms/staff/Review";
import type { RoomData } from "@/components/lms/staff/room";
import ActiveTab from "@/components/lms/ActiveTab";
import { LinkTabs } from "@/components/ui";
import { getLang, schoolCtx } from "@/lib/ctx";
import { teacherName } from "@/lib/data";
import { tr, type L } from "@/lib/i18n";
import { courseAuthors, courseCard, findCourse, lmsSeed, outlineOf } from "@/lib/lms/server";
import { staffCourseData, teacherClasses } from "@/lib/lms/staff";
import { getSchool } from "@/schools";

type P = Promise<{ school: string; course: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { school: slug, course: id } = await params;
  const school = getSchool(slug);
  const c = school ? findCourse(school, id) : undefined;
  return { title: c ? tr(await getLang(), c.title) : undefined };
}

const TABS = ["progress", "review", "analytics", "assign", "updates"] as const;
type Tab = (typeof TABS)[number];

export default async function StaffCourse({ params, searchParams }: { params: P; searchParams: SP }) {
  const p = await params;
  const { school, lang, base, data } = await schoolCtx(params);
  const course = findCourse(school, p.course);
  if (!course) notFound();
  const t = (s: L) => tr(lang, s);
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined));
  const tab: Tab = (TABS as readonly string[]).includes(one("tab") ?? "") ? (one("tab") as Tab) : "progress";
  const cls = one("class") ?? null;
  const me = data.classGroup.homeroomTeacherId;
  const name = teacherName(data, me);
  const seed = lmsSeed(school, data);
  const classes = teacherClasses(data, me);
  const sd = staffCourseData(school.slug, course, classes, seed.assignments, data, lang, name);
  const card = courseCard(course, data);
  const roomData: RoomData = {
    card,
    courseCode: course.code,
    outline: outlineOf(course.modules),
    classes,
    states: sd.states,
    seedReviews: sd.reviews,
    hits: sd.hits,
    open: course.modules.flatMap((m) => m.lessons).flatMap((l) => l.blocks.flatMap((b) => (b.kind === "open" ? [{ id: b.id, title: b.title, lesson: l.title, lessonId: l.id, maxScore: b.maxScore, criteria: b.criteria }] : []))),
    teacherName: name,
  };
  const author = courseAuthors(course, data).some((a) => a.id === me);
  const root = `${base}/staff/courses/${course.id}`;
  const label: Record<Tab, L> = {
    progress: { ru: "Прогресс класса", uz: "Sinf natijasi" },
    review: { ru: "Проверка ответов", uz: "Javoblarni tekshirish" },
    analytics: { ru: "Аналитика", uz: "Tahlil" },
    assign: { ru: "Назначить классу", uz: "Sinfga biriktirish" },
    updates: { ru: "Обновления", uz: "Yangilanishlar" },
  };

  return (
    <>
      <Link href={`${base}/staff/courses`} className="mb-4 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ChevronLeft size={17} />
        {t({ ru: "Все курсы", uz: "Barcha kurslar" })}
      </Link>

      <section className="card mb-5 flex flex-col overflow-hidden sm:flex-row">
        <CourseCover card={card} className="h-20 sm:h-auto sm:w-40 sm:flex-none" />
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap gap-1.5">
              {card.subject && <span className="chip bg-surface-2 text-ink-2">{t(card.subject.name)}</span>}
              <span className="chip bg-surface-2 text-ink-2">{t({ ru: `Версия ${card.version}`, uz: `${card.version}-versiya` })}</span>
              {author && <span className="chip bg-pri-soft text-pri-text">{t({ ru: "Я автор", uz: "Men muallifman" })}</span>}
              {course.visibility === "invite" && (
                <span className="chip bg-acc-soft font-mono text-acc-text" title={t({ ru: "Код приглашения для учеников", uz: "O'quvchilar uchun taklif kodi" })}>
                  <LI.Key size={12} />
                  {course.inviteCode}
                </span>
              )}
            </div>
            <h1 className="h-display text-[24px] leading-tight sm:text-[28px]">{t(course.title)}</h1>
            <p className="mt-1 text-[13.5px] text-muted">
              {lessonsLabel(lang, card.lessons)} · {stepsLabel(lang, card.steps)} · {t({ ru: `проходной балл ${course.passPct}%`, uz: `o'tish bali ${course.passPct}%` })}
            </p>
          </div>
          <div className="flex flex-none gap-2">
            <Link href={`${root}/edit`} className="btn btn-pri">
              <I.Pencil size={17} />
              {t({ ru: "Редактор", uz: "Muharrir" })}
            </Link>
            <Link href={`${root}/preview`} className="btn btn-sec">
              <I.Eye size={17} />
              {t({ ru: "Предпросмотр", uz: "Ko'rib chiqish" })}
            </Link>
          </div>
        </div>
      </section>

      <LinkTabs items={TABS.map((k) => ({ href: `${root}?tab=${k}${cls && (k === "progress" || k === "analytics") ? `&class=${cls}` : ""}`, label: t(label[k]), on: k === tab }))} />

      <ActiveTab tab={tab} />
      {(tab === "progress" || tab === "analytics") && <ClassPicker data={roomData} current={cls} tab={tab} />}
      {tab === "progress" && <ProgressGrid data={roomData} wanted={cls} />}
      {tab === "analytics" && <Analytics data={roomData} wanted={cls} />}
      {tab === "review" && <ReviewQueue data={roomData} filter={one("filter") === "done" ? "done" : "pending"} />}
      {tab === "assign" && <AssignPanel data={roomData} />}
      {tab === "updates" && <UpdatesSender data={roomData} />}
    </>
  );
}
