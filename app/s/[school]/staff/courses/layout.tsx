import { notFound } from "next/navigation";
import { LmsProvider } from "@/components/lms/LmsProvider";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { lmsSeed } from "@/lib/lms/server";

// Курсы в кабинете учителя: назначения, оценки открытых ответов, сообщения и черновики
// хранятся в том же демо-хранилище, что и у ученика (ключи lms.*), — роли видят правки друг друга.
export default async function StaffCoursesLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { school, data } = await schoolCtx(params);
  if (!school.modules.includes("courses")) notFound();
  return <LmsProvider seed={lmsSeed(school, data)}>{children}</LmsProvider>;
}
