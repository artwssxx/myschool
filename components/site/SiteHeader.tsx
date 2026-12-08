import Link from "next/link";
import Logo from "@/components/school/Logo";
import { LangSwitch, SchemeToggle } from "@/components/school/Toggles";
import { tr, type Lang } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";
import { FOR_TEACHERS, loginLabel } from "./parts";

/** Шапка публичной страницы: знак, якоря секций, язык, тема, вход. */
export default function SiteHeader({ school, lang, base, anchors }: { school: SchoolConfig; lang: Lang; base: string; anchors: { id: string; label: string }[] }) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <a href="#top" className="flex min-w-0 items-center gap-2.5">
            <Logo school={school} size={34} />
            <span className="truncate font-head text-[17px] font-bold">{school.shortName}</span>
          </a>
          <nav className="ml-3 hidden items-center lg:flex" aria-label={tr(lang, { ru: "Разделы страницы", uz: "Sahifa bo'limlari" })}>
            {anchors.map((a) => (
              <a key={a.id} href={`#${a.id}`} className="whitespace-nowrap rounded-btn px-2.5 py-2 text-[14px] font-semibold text-ink-2 hover:bg-surface-2 hover:text-ink">
                {a.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex flex-none items-center gap-2">
            <LangSwitch lang={lang} />
            <SchemeToggle slug={school.slug} />
            <Link href={`${base}/login?as=teacher`} className="btn btn-ghost hidden xl:inline-flex">
              {tr(lang, FOR_TEACHERS)}
            </Link>
            <Link href={`${base}/login`} className="btn btn-pri hidden sm:inline-flex">
              {tr(lang, loginLabel(school))}
            </Link>
          </div>
        </div>
      </header>
      <nav className="tabs-row border-b border-line px-3 py-1.5 lg:hidden" aria-label={tr(lang, { ru: "Разделы страницы", uz: "Sahifa bo'limlari" })}>
        {anchors.map((a) => (
          <a key={a.id} href={`#${a.id}`} className="tab">
            {a.label}
          </a>
        ))}
      </nav>
    </>
  );
}
