import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StudentPlayer from "@/components/lms/StudentPlayer";
import { getLang, schoolCtx } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { courseCard, findCourse, outlineOf, publicLessonFor } from "@/lib/lms/server";
import { getSchool } from "@/schools";

type P = Promise<{ school: string; course: string; lesson: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { school: slug, course: id, lesson: lessonId } = await params;
  const school = getSchool(slug);
  const c = school ? findCourse(school, id) : undefined;
  const l = c?.modules.flatMap((m) => m.lessons).find((x) => x.id === lessonId);
  const lang = await getLang();
  return { title: c && l ? `${tr(lang, l.title)} · ${tr(lang, c.title)}` : undefined };
}

export default async function LessonPage({ params, searchParams }: { params: P; searchParams: SP }) {
  const p = await params;
  const { school, data } = await schoolCtx(params);
  const course = findCourse(school, p.course);
  if (!course) notFound();
  // В браузер уходит только публичная версия урока: без ответов, с перемешиванием под ученика.
  const lesson = publicLessonFor(course, p.lesson, data.me.id);
  if (!lesson) notFound();
  const sp = await searchParams;
  const raw = Number(Array.isArray(sp.step) ? sp.step[0] : sp.step);
  const step = Number.isInteger(raw) && raw >= 0 && raw < lesson.blocks.length ? raw : 0;
  return <StudentPlayer card={courseCard(course, data)} outline={outlineOf(course.modules)} lesson={lesson} initialStep={step} />;
}
