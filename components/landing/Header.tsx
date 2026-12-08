import { I } from "@/components/icons";
import { LangSwitch } from "@/components/school/Toggles";
import { PRODUCT, PRODUCT_THEME } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { Container, Mark } from "./kit";

export const NAV: { href: string; label: L }[] = [
  { href: "#themes", label: { ru: "Дизайн школы", uz: "Maktab dizayni" } },
  { href: "#modules", label: { ru: "Возможности", uz: "Imkoniyatlar" } },
  { href: "#admission", label: { ru: "Поступление", uz: "Oliygohga kirish" } },
  { href: "#launch", label: { ru: "Запуск", uz: "Ishga tushirish" } },
  { href: "#faq", label: { ru: "Вопросы", uz: "Savollar" } },
];

export function Wordmark({ size = 34 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <Mark theme={PRODUCT_THEME} size={size} />
      <span className="font-head text-[17px] font-extrabold tracking-[-0.03em] sm:text-[18px]">
        my<span className="text-acc">.</span>school
      </span>
    </span>
  );
}

export default function Header({ lang }: { lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-3">
        <a href="#top" className="flex-none" aria-label={PRODUCT.name}>
          <Wordmark size={32} />
        </a>
        <nav className="hidden items-center gap-1 lg:flex" aria-label={t({ ru: "Разделы страницы", uz: "Sahifa bo'limlari" })}>
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="rounded-btn px-3 py-2 text-[14.5px] font-semibold text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink">
              {t(n.label)}
            </a>
          ))}
        </nav>
        <div className="flex flex-none items-center gap-2">
          <LangSwitch lang={lang} />
          <a href="#contact" className="btn btn-pri px-3.5 sm:px-4">
            <span className="sm:hidden">{t({ ru: "Заявка", uz: "Ariza" })}</span>
            <span className="hidden sm:inline">{t({ ru: "Подключить школу", uz: "Maktabni ulash" })}</span>
            <I.ArrowRight size={16} className="hidden sm:block" />
          </a>
        </div>
      </Container>
    </header>
  );
}
