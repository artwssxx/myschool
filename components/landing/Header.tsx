import { LangSwitch } from "@/components/school/Toggles";
import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { Container, Wordmark } from "./kit";

export const NAV: { href: string; label: L }[] = [
  { href: "#themes", label: { ru: "Дизайн школы", uz: "Maktab dizayni" } },
  { href: "#modules", label: { ru: "Возможности", uz: "Imkoniyatlar" } },
  { href: "#asks", label: { ru: "Бот", uz: "Bot" } },
  { href: "#admission", label: { ru: "Поступление", uz: "Oliygohga kirish" } },
  { href: "#launch", label: { ru: "Запуск", uz: "Ishga tushirish" } },
  { href: "#faq", label: { ru: "Вопросы", uz: "Savollar" } },
];

export default function Header({ lang }: { lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--rule-2)] bg-[color-mix(in_srgb,var(--paper)_92%,transparent)] backdrop-blur-sm">
      <Container className="flex h-14 items-center justify-between gap-3 sm:h-16">
        <a href="#top" className="flex min-h-11 flex-none items-center" aria-label={PRODUCT.name}>
          <Wordmark />
        </a>
        <nav className="hidden items-center gap-0.5 xl:flex" aria-label={t({ ru: "Разделы страницы", uz: "Sahifa bo'limlari" })}>
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="px-3 py-2 text-[15px] text-[var(--ink-2)] underline-offset-[6px] transition-colors hover:text-[var(--ink)] hover:underline hover:decoration-[var(--rule-2)]"
            >
              {t(n.label)}
            </a>
          ))}
        </nav>
        <div className="flex flex-none items-center gap-2">
          <div className="ms-lang">
            <LangSwitch lang={lang} />
          </div>
          <a href="#contact" className="btn btn-pri min-h-11 px-3.5 sm:px-4">
            <span className="sm:hidden">{t({ ru: "Заявка", uz: "Ariza" })}</span>
            <span className="hidden sm:inline">{t({ ru: "Подключить школу", uz: "Maktabni ulash" })}</span>
          </a>
        </div>
      </Container>
    </header>
  );
}
