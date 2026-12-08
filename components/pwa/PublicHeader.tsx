import Link from "next/link";
import Logo from "@/components/school/Logo";
import { LangSwitch, SchemeToggle } from "@/components/school/Toggles";
import { tr, type Lang } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";

/** Шапка публичных страниц школы вне кабинета (колода по ссылке, установка приложения). */
export default function PublicHeader({ school, lang, base }: { school: SchoolConfig; lang: Lang; base: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4 sm:px-6">
        <Link href={`${base}/`} className="flex min-w-0 items-center gap-2.5">
          <Logo school={school} size={32} />
          <span className="truncate font-head text-[17px] font-bold">{school.appName}</span>
        </Link>
        <div className="ml-auto flex flex-none items-center gap-2">
          <LangSwitch lang={lang} />
          <SchemeToggle slug={school.slug} />
          <Link href={`${base}/login`} className="btn btn-pri hidden sm:inline-flex">
            {tr(lang, { ru: "Войти", uz: "Kirish" })}
          </Link>
        </div>
      </div>
    </header>
  );
}
