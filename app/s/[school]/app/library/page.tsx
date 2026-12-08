import type { Metadata } from "next";
import { StudentHome } from "@/components/library/student/Home";
import { getLang } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Библиотека", uz: "Kutubxona" }) };
}

export default function LibraryHomePage() {
  return <StudentHome />;
}
