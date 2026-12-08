import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import Editor from "@/components/lms/staff/Editor";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx } from "@/lib/ctx";
import { teacherName } from "@/lib/data";
import { tr, type L } from "@/lib/i18n";
import { courseVersion, findCourse } from "@/lib/lms/server";

type P = Promise<{ school: string; course: string }>;

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Редактор курса", uz: "Kurs muharriri" }) };
}

// Редактор курса учителя. Полный курс (с ответами) уходит только сюда — в кабинет автора.
export default async function EditCourse({ params }: { params: P }) {
  const p = await params;
  const { school, lang, base, data } = await schoolCtx(params);
  const course = findCourse(school, p.course);
  if (!course) notFound();
  const t = (s: L) => tr(lang, s);
  return (
    <>
      <Link href={`${base}/staff/courses/${course.id}`} className="mb-3 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ChevronLeft size={17} />
        {t({ ru: "Кабинет курса", uz: "Kurs kabineti" })}
      </Link>
      <PageTitle>{t(course.title)}</PageTitle>
      <Editor course={course} baseVersion={courseVersion(course)} teacherName={teacherName(data, data.classGroup.homeroomTeacherId)} />
    </>
  );
}
