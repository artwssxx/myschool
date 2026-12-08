import type { Metadata } from "next";
import StaffCatalog, { type StaffCourseItem } from "@/components/lms/staff/StaffCatalog";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { teacherName } from "@/lib/data";
import { tr, type L } from "@/lib/i18n";
import { courseAuthors, courseCard, coursesFor, lmsSeed } from "@/lib/lms/server";
import { courseSummary, isMine, staffCourseData, teacherClasses } from "@/lib/lms/staff";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Курсы", uz: "Kurslar" }) };
}

export default async function StaffCourses({ params }: { params: SchoolParams }) {
  const { school, lang, data } = await schoolCtx(params);
  const me = data.classGroup.homeroomTeacherId;
  const seed = lmsSeed(school, data);
  const classes = teacherClasses(data, me);
  const items: StaffCourseItem[] = coursesFor(school).map((c) => {
    const sum = courseSummary(c, staffCourseData(school.slug, c, classes, seed.assignments, data, lang, teacherName(data, me)));
    const author = courseAuthors(c, data).some((a) => a.id === me);
    return { card: courseCard(c, data), mine: isMine(c, data, me, seed.assignments), author, inviteCode: c.visibility === "invite" && author ? c.inviteCode : undefined, ...sum };
  });
  const classNames: Record<string, L> = Object.fromEntries(data.classes.map((c) => [c.id, c.name]));
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Курсы", uz: "Kurslar" })}</PageTitle>
      <StaffCatalog items={items} classNames={classNames} />
    </>
  );
}
