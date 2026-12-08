import { notFound } from "next/navigation";
import { LibraryProvider } from "@/components/library/LibraryProvider";
import { LibNav } from "@/components/library/student/LibNav";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { libSeed } from "@/lib/library/seed";

// Библиотека ученика: фонд школы (бумажные книги с выдачей и бронью) и электронные материалы.
// Провайдер держит демо-правки (выдачи, брони, полка, заметки) — общие с кабинетом библиотекаря.
export default async function StudentLibraryLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { school, lang, data } = await schoolCtx(params);
  if (!school.modules.includes("library")) notFound();
  const seed = libSeed(school, data, "student");
  return (
    <LibraryProvider seed={seed}>
      <h1 className="h-display mb-4 text-[28px] sm:text-[34px]">{tr(lang, { ru: "Библиотека", uz: "Kutubxona" })}</h1>
      <LibNav />
      {children}
    </LibraryProvider>
  );
}
