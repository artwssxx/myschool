import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PreviewPlayer from "@/components/lms/staff/PreviewPlayer";
import { getLang, schoolCtx } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { courseCard, findCourse } from "@/lib/lms/server";

type P = Promise<{ school: string; course: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Предпросмотр курса", uz: "Kursni ko'rib chiqish" }) };
}

// Предпросмотр урока из черновика: так его увидит ученик; проверка ответов — в браузере.
export default async function PreviewCourse({ params, searchParams }: { params: P; searchParams: SP }) {
  const p = await params;
  const { school, data } = await schoolCtx(params);
  const course = findCourse(school, p.course);
  if (!course) notFound();
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined));
  const raw = Number(one("step"));
  return <PreviewPlayer course={course} card={courseCard(course, data)} lessonId={one("lesson") ?? null} step={Number.isInteger(raw) && raw >= 0 ? raw : 0} />;
}
