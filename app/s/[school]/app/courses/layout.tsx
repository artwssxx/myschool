import { notFound } from "next/navigation";
import { LmsProvider } from "@/components/lms/LmsProvider";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { lmsSeed } from "@/lib/lms/server";

// Курсы ученика: состояние (прогресс, записи, сроки, оценки) — в демо-хранилище браузера.
export default async function CoursesLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { school, data } = await schoolCtx(params);
  if (!school.modules.includes("courses")) notFound();
  return <LmsProvider seed={lmsSeed(school, data)}>{children}</LmsProvider>;
}
