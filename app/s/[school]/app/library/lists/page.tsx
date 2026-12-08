import type { Metadata } from "next";
import { StudentLists } from "@/components/library/student/Lists";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const { lang } = await schoolCtx(params);
  return { title: tr(lang, { ru: "Списки чтения", uz: "O'qish ro'yxatlari" }) };
}

// Списки чтения от учителей и библиотекаря для класса ученика.
export default function ListsPage() {
  return <StudentLists />;
}
