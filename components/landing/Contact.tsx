import Link from "next/link";
import { I } from "@/components/icons";
import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { NAV, Wordmark } from "./Header";
import { Container } from "./kit";
import LeadForm from "./LeadForm";
import type { PreviewSchool } from "./preview-data";

/* ------------------------------------------------------------------ */
/* Заявка — бирюзовая полоса                                           */
/* ------------------------------------------------------------------ */

export function Contact({ lang }: { lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  const next: L[] = [
    { ru: "Ответим в Telegram или по телефону", uz: "Telegram yoki telefon orqali javob beramiz" },
    { ru: "Покажем демо в цветах вашей школы", uz: "Maktabingiz ranglarida demo ko'rsatamiz" },
    { ru: "Ни к чему не обязывает", uz: "Hech narsaga majburlamaydi" },
  ];
  return (
    <section id="contact" className="relative scroll-mt-16 overflow-hidden bg-pri text-pri-ink">
      <div className="pointer-events-none absolute inset-0 opacity-[0.13]" style={{ "--pri": "var(--pri-ink)" } as React.CSSProperties} aria-hidden="true">
        <div className="pat-girih absolute inset-0" />
      </div>
      <Container className="relative grid gap-10 py-20 sm:py-24 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-16">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 text-[12.5px] font-extrabold uppercase tracking-[0.14em]">
            <span className="h-2 w-2 flex-none rotate-45 bg-acc" aria-hidden="true" />
            {t({ ru: "Пилот для первых школ — бесплатно", uz: "Birinchi maktablar uchun pilot — bepul" })}
          </div>
          <h2 className="h-display mt-5 text-balance text-[32px] leading-[1.06] sm:text-[44px] lg:text-[52px]">
            {t({ ru: "Подключите школу к пилоту", uz: "Maktabingizni pilotga ulang" })}
          </h2>
          <p className="mt-5 max-w-[520px] text-[17px] leading-relaxed opacity-85 sm:text-[18px]">
            {t({
              ru: "Оставьте контакты — покажем, как платформа будет выглядеть в стиле вашей школы, и расскажем, с чего начать.",
              uz: "Kontaktlaringizni qoldiring — platforma maktabingiz uslubida qanday ko'rinishini ko'rsatamiz va nimadan boshlashni aytib beramiz.",
            })}
          </p>
          <ul className="mt-8 grid gap-3">
            {next.map((s, i) => (
              <li key={i} className="flex items-center gap-3 text-[16px] font-bold">
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-pri-ink/10">
                  <I.Check size={16} />
                </span>
                {t(s)}
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 rounded-card bg-surface p-5 text-ink shadow-[0_40px_80px_-40px_color-mix(in_srgb,var(--text)_55%,transparent)] sm:p-8">
          <LeadForm lang={lang} />
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Подвал                                                              */
/* ------------------------------------------------------------------ */

export function Footer({ lang, schools }: { lang: Lang; schools: PreviewSchool[] }) {
  const t = (s: L) => tr(lang, s);
  const head = "mb-3 text-[12.5px] font-extrabold uppercase tracking-[0.12em] text-muted";
  const link = "inline-flex min-h-8 items-center gap-1.5 text-[15px] font-semibold text-ink-2 hover:text-ink";
  return (
    <footer className="border-t border-line bg-bg">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="max-w-[340px]">
          <Wordmark />
          <p className="mt-4 text-[15px] leading-relaxed text-ink-2">
            {t({ ru: "Цифровая школа в стиле вашей школы. Сделано в Ташкенте.", uz: "Maktabingiz uslubidagi raqamli maktab. Toshkentda yaratilgan." })}
          </p>
        </div>
        <nav aria-label={t({ ru: "Разделы", uz: "Bo'limlar" })}>
          <div className={head}>{t({ ru: "Продукт", uz: "Mahsulot" })}</div>
          <ul className="grid gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <a href={n.href} className={link}>
                  {t(n.label)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t({ ru: "Демо-школы", uz: "Demo maktablar" })}>
          <div className={head}>{t({ ru: "Демо-школы", uz: "Demo maktablar" })}</div>
          <ul className="grid gap-1">
            {schools.map((s) => (
              <li key={s.slug}>
                <Link href={`/s/${s.slug}`} className={link}>
                  {s.shortName}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <div className={head}>{t({ ru: "Партнёр", uz: "Hamkor" })}</div>
          <a href={PRODUCT.unihelperUrl} target="_blank" rel="noopener" className={link}>
            UniHelper
            <I.External size={14} />
          </a>
          <p className="mt-1 text-[13.5px] leading-snug text-muted">{t({ ru: "Поступление в вузы для 9–11 классов", uz: "9–11-sinflar uchun oliygohga kirish" })}</p>
          <a href="#contact" className="btn btn-pri mt-5">
            {t({ ru: "Подключить школу", uz: "Maktabni ulash" })}
          </a>
        </div>
      </Container>
      <Container className="flex flex-col gap-2 border-t border-line py-6 text-[13px] text-muted sm:flex-row sm:justify-between">
        <span>
          © {new Date().getFullYear()} {PRODUCT.name}
        </span>
        <span>{t({ ru: "Демо-школы и их данные на сайте вымышленные.", uz: "Saytdagi demo maktablar va ularning ma'lumotlari o'ylab topilgan." })}</span>
      </Container>
    </footer>
  );
}
