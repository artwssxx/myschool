import { notFound } from "next/navigation";
import { LibraryProvider } from "@/components/library/LibraryProvider";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { libSeed } from "@/lib/library/seed";

// Рабочее место библиотекаря: все страницы раздела работают с одним состоянием фонда.
// Демо-правки (выдачи, возвраты, брони, издания) общие с кабинетом ученика в этом браузере.
export default async function DeskLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { school, data } = await schoolCtx(params);
  if (!school.modules.includes("library")) notFound();
  return <LibraryProvider seed={libSeed(school, data, "librarian")}>{children}</LibraryProvider>;
}
