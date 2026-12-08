import Link from "next/link";
import { I } from "@/components/icons";
import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { NAV } from "./Header";
import { Container, H2, Lesson, Mono, Panjara, Wordmark } from "./kit";
import LeadForm from "./LeadForm";
import type { PreviewSchool } from "./preview-data";

/* ------------------------------------------------------------------ */
/* После уроков: заявка — школьное заявление на листе                  */
/* ------------------------------------------------------------------ */

export function Contact({ lang, date }: { lang: Lang; date: string }) {
  const t = (s: L) => tr(lang, s);
  const next: L[] = [
    { ru: "Ответим в Telegram или по телефону", uz: "Telegram yoki telefon orqali javob beramiz" },
    { ru: "Покажем демо в цветах вашей школы", uz: "Maktabingiz ranglarida demo ko'rsatamiz" },
    { ru: "Ни к чему не обязывает", uz: "Hech narsaga majburlamaydi" },
  ];
  return (
    <Lesson id="contact" lang={lang} bell={{ kind: "after" }} topic={{ ru: "Заявка", uz: "Ariza" }} tone="desk">
      <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] xl:gap-14">
        <div className="min-w-0">
          <H2 id="contact-h">{t({ ru: "Подключите школу к пилоту", uz: "Maktabingizni pilotga ulang" })}</H2>
          <p className="ms-lead mt-5 max-w-[460px]">
            {t({
              ru: "Пилот для первых школ — бесплатно. Оставьте контакты — покажем, как платформа будет выглядеть в стиле вашей школы, и расскажем, с чего начать.",
              uz: "Birinchi maktablar uchun pilot — bepul. Kontaktlaringizni qoldiring — platforma maktabingiz uslubida qanday ko'rinishini ko'rsatamiz va nimadan boshlashni aytib beramiz.",
            })}
          </p>
          <ul className="mt-7 grid gap-2">
            {next.map((s, i) => (
              <li key={i} className="flex gap-3 text-[16.5px] text-[var(--ink)]">
                <span className="flex-none text-[var(--ink-3)]" aria-hidden="true">
                  —
                </span>
                {t(s)}
              </li>
            ))}
          </ul>
        </div>
        <div className="ms-sheet min-w-0 max-w-[680px] px-5 py-7 sm:px-10 sm:py-10">
          <LeadForm lang={lang} date={date} />
        </div>
      </div>
    </Lesson>
  );
}

/* ------------------------------------------------------------------ */
/* Подвал с полосой панджары                                           */
/* ------------------------------------------------------------------ */

export function Footer({ lang, schools }: { lang: Lang; schools: PreviewSchool[] }) {
  const t = (s: L) => tr(lang, s);
  const head = "ms-mono mb-3 block text-[12.5px] text-[var(--ink-3)]";
  const link = "inline-flex min-h-10 items-center gap-1.5 text-[15.5px] text-[var(--ink-2)] hover:text-[var(--ink)] hover:underline underline-offset-4";
  return (
    <footer>
      <Panjara />
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="max-w-[340px]">
          <Wordmark />
          <p className="mt-4 text-[15.5px] leading-relaxed text-[var(--ink-2)]">
            {t({ ru: "Цифровая школа в стиле вашей школы. Сделано в Ташкенте.", uz: "Maktabingiz uslubidagi raqamli maktab. Toshkentda yaratilgan." })}
          </p>
        </div>
        <nav aria-label={t({ ru: "Разделы", uz: "Bo'limlar" })}>
          <span className={head}>{t({ ru: "Продукт", uz: "Mahsulot" })}</span>
          <ul className="grid">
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
          <span className={head}>{t({ ru: "Демо-школы", uz: "Demo maktablar" })}</span>
          <ul className="grid">
            {schools.map((s) => (
              <li key={s.slug}>
                <Link href={`/s/${s.slug}`} className={link}>
                  {s.shortName}
                  <span className="ms-mono text-[12px] text-[var(--ink-3)]">
                    {s.slug}.{PRODUCT.rootDomain}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <span className={head}>{t({ ru: "Партнёр", uz: "Hamkor" })}</span>
          <a href={PRODUCT.unihelperUrl} target="_blank" rel="noopener" className={link}>
            UniHelper
            <I.External size={14} />
          </a>
          <p className="mt-1 text-[14px] leading-snug text-[var(--ink-3)]">{t({ ru: "Поступление в вузы для 9–11 классов", uz: "9–11-sinflar uchun oliygohga kirish" })}</p>
          <a href="#contact" className="btn btn-pri mt-5 min-h-11">
            {t({ ru: "Подключить школу", uz: "Maktabni ulash" })}
          </a>
        </div>
      </Container>
      <Container className="flex flex-col gap-2 border-t border-[var(--rule-2)] py-6 sm:flex-row sm:justify-between">
        <Mono>
          © {new Date().getFullYear()} {PRODUCT.name}
        </Mono>
        <Mono>{t({ ru: "Демо-школы и их данные на сайте вымышленные.", uz: "Saytdagi demo maktablar va ularning ma'lumotlari o'ylab topilgan." })}</Mono>
      </Container>
    </footer>
  );
}
