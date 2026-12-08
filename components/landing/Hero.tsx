import Link from "next/link";
import { I } from "@/components/icons";
import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { FONT_FAMILIES, FONT_VARS } from "@/lib/theme/fonts";
import { Container, Mark, Mono, PenCircle, PenUnderline } from "./kit";
import { PhoneMock } from "./mocks";
import type { PreviewSchool } from "./preview-data";

// Первый экран — страница тетради в клетку: дата и «Классная работа», заголовок,
// бумажный дневник и тот же день в кабинете школы. Ниже — образцы трёх демо-школ.

const RU_DAY = [
  "Первое", "Второе", "Третье", "Четвёртое", "Пятое", "Шестое", "Седьмое", "Восьмое", "Девятое", "Десятое",
  "Одиннадцатое", "Двенадцатое", "Тринадцатое", "Четырнадцатое", "Пятнадцатое", "Шестнадцатое", "Семнадцатое", "Восемнадцатое", "Девятнадцатое", "Двадцатое",
  "Двадцать первое", "Двадцать второе", "Двадцать третье", "Двадцать четвёртое", "Двадцать пятое", "Двадцать шестое", "Двадцать седьмое", "Двадцать восьмое", "Двадцать девятое", "Тридцатое",
  "Тридцать первое",
];
const RU_MONTH = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const UZ_MONTH = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

/** Дата, как её пишут в тетради: «Девятое декабря» / «9-dekabr». */
function notebookDate(lang: Lang, iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return lang === "ru" ? `${RU_DAY[d - 1]} ${RU_MONTH[m - 1]}` : `${d}-${UZ_MONTH[m - 1]}`;
}

const DIARY: { subject: L; task: L; mark?: number }[] = [
  { subject: { ru: "Алгебра", uz: "Algebra" }, task: { ru: "№ 214–218", uz: "№ 214–218" }, mark: 5 },
  { subject: { ru: "Литература", uz: "Adabiyot" }, task: { ru: "гл. 5–7, читать", uz: "5–7-boblar" } },
  { subject: { ru: "Физика", uz: "Fizika" }, task: { ru: "§ 12, вопросы", uz: "12-§, savollar" } },
  { subject: { ru: "Англ. язык", uz: "Ingliz tili" }, task: { ru: "эссе, 250 слов", uz: "esse, 250 so'z" } },
];

/** Страница бумажного дневника: печатные графы и записи синей ручкой, оценка — красной. */
function Diary({ lang, day }: { lang: Lang; day: string }) {
  const t = (s: L) => tr(lang, s);
  return (
    <div className="ms-sheet w-full max-w-[330px] px-4 pb-4 pt-3">
      <div className="flex items-baseline justify-between gap-3 border-b-2 border-[var(--rule-2)] pb-1.5">
        <span className="ms-serif text-[17px] text-[var(--ink)]">{t({ ru: "Дневник", uz: "Kundalik" })}</span>
        <Mono className="!text-[11.5px]">{day}</Mono>
      </div>
      <table className="w-full table-fixed border-collapse text-left">
        <thead>
          <tr className="ms-mono text-[10.5px] text-[var(--ink-3)]">
            <th className="w-5 py-1.5 font-normal">№</th>
            <th className="w-[34%] py-1.5 font-normal">{t({ ru: "Предмет", uz: "Fan" })}</th>
            <th className="py-1.5 font-normal">{t({ ru: "Что задано", uz: "Uyga vazifa" })}</th>
            <th className="w-12 py-1.5 text-center font-normal">{t({ ru: "Оценка", uz: "Baho" })}</th>
          </tr>
        </thead>
        <tbody>
          {DIARY.map((r, i) => (
            <tr key={i} className="h-[38px] border-t border-[var(--rule)]">
              <td className="ms-mono text-[11px] text-[var(--ink-3)]">{i + 1}</td>
              <td className="truncate pr-1 text-[13.5px] text-[var(--ink-2)]">{t(r.subject)}</td>
              <td className="truncate border-l border-[var(--rule)] pl-2 text-[14.5px] font-medium text-[var(--pen)]">{t(r.task)}</td>
              <td className="relative border-l border-[var(--rule)] text-center">
                {r.mark && (
                  <span className="relative inline-flex h-8 w-9 items-center justify-center">
                    <span className="ms-serif text-[22px] font-bold leading-none text-[var(--red)]">
                      {r.mark}
                    </span>
                    <PenCircle draw late className="absolute -inset-x-1 -inset-y-1 h-[calc(100%+8px)] w-[calc(100%+8px)]" />
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex items-end justify-between gap-3 border-t border-[var(--rule)] pt-2">
        <Mono className="!text-[10.5px]">{t({ ru: "Подпись родителей", uz: "Ota-ona imzosi" })}</Mono>
        <svg viewBox="0 0 90 22" className="h-[22px] w-[90px] text-[var(--pen)]" aria-hidden="true">
          <path fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M3 15c4-8 7-11 9-9 2 3-4 11-2 11 3 0 6-10 9-10 2 0 0 8 3 8 4 0 7-9 11-9 3 0 1 6 4 6 5 0 9-5 14-6 6-1 10 2 17 0 5-1 9-3 13-5" />
        </svg>
      </div>
    </div>
  );
}

/** Образец демо-школы, как в типографском каталоге: два цвета, шрифты, адрес. */
function Specimen({ p, lang }: { p: PreviewSchool; lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  const head = FONT_FAMILIES[p.theme.headingFont];
  const body = FONT_FAMILIES[p.theme.bodyFont];
  return (
    <li className="min-w-0 border-[var(--rule-2)] py-5 sm:border-l sm:px-5 sm:first:border-l-0 sm:first:pl-0">
      <Link href={`/s/${p.slug}`} className="group flex items-start gap-4">
        <span className="flex flex-none flex-col gap-1" aria-hidden="true">
          <span className="h-9 w-9" style={{ background: p.theme.primary }} />
          <span className="h-5 w-9" style={{ background: p.theme.accent }} />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <Mark theme={p.theme} size={22} />
            <span className="truncate text-[25px] leading-tight text-[var(--ink)]" style={{ fontFamily: `var(${FONT_VARS[p.theme.headingFont]})`, fontWeight: 700 }}>
              {p.shortName}
            </span>
          </span>
          <Mono className="mt-1.5 block">
            {p.theme.primary.toUpperCase()} · {p.theme.accent.toUpperCase()}
          </Mono>
          <Mono className="block">{head === body ? head : `${head} / ${body}`}</Mono>
          <span className="mt-1.5 inline-block text-[14.5px] text-[var(--pen)] underline decoration-[color-mix(in_srgb,var(--pen)_40%,transparent)] underline-offset-4 group-hover:decoration-[var(--pen)]">
            {p.slug}.{PRODUCT.rootDomain}
          </span>
          <span className="sr-only">{t({ ru: " — открыть сайт демо-школы", uz: " — demo maktab saytini ochish" })}</span>
        </span>
      </Link>
    </li>
  );
}

export default function Hero({ lang, previews, today }: { lang: Lang; previews: PreviewSchool[]; today: string }) {
  const t = (s: L) => tr(lang, s);
  const main = previews[0];
  const demo = main?.slug ?? "chinor";
  return (
    <section id="top" className="relative overflow-hidden [--cell-size:16px] lg:[--cell-size:20px]">
      <Container className="relative">
        <div className="ms-bleed ms-grid" aria-hidden="true" />
        <div className="ms-margin" aria-hidden="true" />
        <div className="relative pb-14 pl-4 pt-8 sm:pt-10 lg:grid lg:grid-cols-[148px_minmax(0,1fr)] lg:gap-x-10 lg:pb-16 lg:pl-0 lg:pt-10">
          <div className="hidden lg:block" />
          <div className="min-w-0">
            {/* Как в тетради: дата и «Классная работа» по центру строки. */}
            <p className="ms-serif text-center text-[17px] leading-8 text-[var(--pen)] sm:text-[19px] sm:leading-10">
              {notebookDate(lang, today)}
              <br />
              {t({ ru: "Классная работа", uz: "Sinf ishi" })}
            </p>

            <div className="mt-6 grid items-start gap-12 sm:mt-8 xl:grid-cols-[minmax(0,1fr)_500px] xl:gap-10">
              <div className="min-w-0">
                <h1 className="ms-h1">
                  {lang === "ru" ? (
                    <>
                      Цифровая школа в стиле{" "}
                      <span className="relative inline-block whitespace-nowrap">
                        вашей школы
                        <PenUnderline draw className="absolute -bottom-[0.2em] left-[-2%] h-auto w-[104%]" />
                      </span>
                    </>
                  ) : (
                    <>
                      Raqamli maktab —{" "}
                      <span className="relative inline-block whitespace-nowrap">
                        maktabingiz
                        <PenUnderline draw className="absolute -bottom-[0.2em] left-[-2%] h-auto w-[104%]" />
                      </span>{" "}
                      uslubida
                    </>
                  )}
                </h1>
                <p className="ms-lead mt-7 max-w-[560px]">
                  {t({
                    ru: "Кабинет ученика, журнал учителя, родители, бот в Telegram и поступление в вузы — на одной платформе. В цветах, шрифтах и с логотипом вашей школы, на её собственном адресе.",
                    uz: "O'quvchi kabineti, o'qituvchi jurnali, ota-onalar, Telegram bot va oliygohga kirish — bitta platformada. Maktabingiz ranglari, shriftlari va logotipi bilan, o'z manzilida.",
                  })}
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <a href="#contact" className="btn btn-pri min-h-[50px] px-6 text-[16px]">
                    {t({ ru: "Подключить школу", uz: "Maktabni ulash" })}
                  </a>
                  <Link href={`/s/${demo}/app`} className="btn btn-sec min-h-[50px] px-6 text-[16px]">
                    {t({ ru: "Посмотреть демо", uz: "Demoni ko'rish" })}
                    <I.ArrowRight size={17} />
                  </Link>
                </div>
                <p className="mt-6 max-w-[520px] text-[14.5px] leading-relaxed text-[var(--ink-3)]">
                  <span className="ms-mono text-[13px] font-semibold text-[var(--ink)]">{t({ ru: "Пилот для первых школ — бесплатно.", uz: "Birinchi maktablar uchun pilot — bepul." })}</span>{" "}
                  {t({
                    ru: "Сделано по опыту платформы, которой каждый день пользуется лицей в Ташкенте.",
                    uz: "Toshkentdagi litsey har kuni foydalanayotgan platforma tajribasi asosida yaratilgan.",
                  })}
                </p>
              </div>

              {main && (
                <figure className="min-w-0">
                  <div className="relative mx-auto flex max-w-[500px] flex-col items-start xl:block xl:h-[590px]">
                    <div className="relative z-10 w-full max-w-[330px] xl:absolute xl:-left-6 xl:top-[296px] xl:z-30 xl:w-[310px]">
                      <Diary lang={lang} day={main.dayDate} />
                    </div>
                    <div className="relative z-20 -mt-6 self-end xl:absolute xl:right-0 xl:top-0 xl:mt-0">
                      <PhoneMock p={main} lang={lang} />
                    </div>
                  </div>
                  <figcaption className="mx-auto mt-4 max-w-[500px] text-[13.5px] leading-snug text-[var(--ink-3)] xl:mt-3">
                    {t({
                      ru: `Было: бумажный дневник. Стало: кабинет ученика ${main.appName} — расписание, оценки и домашка в телефоне.`,
                      uz: `Avval: qog'oz kundalik. Endi: ${main.appName} o'quvchi kabineti — dars jadvali, baholar va uy vazifasi telefonda.`,
                    })}
                  </figcaption>
                </figure>
              )}
            </div>

            <div className="mt-14 bg-[var(--paper)] xl:mt-12">
              <p className="border-t border-[var(--rule-2)] pt-4 text-[15px] text-[var(--ink-2)]">
                {t({
                  ru: "Одна платформа — три демо-школы. У каждой свои цвета, шрифты, знак и адрес:",
                  uz: "Bitta platforma — uchta demo maktab. Har birining o'z ranglari, shriftlari, belgisi va manzili bor:",
                })}
              </p>
              <ul className="grid border-b border-[var(--rule-2)] sm:grid-cols-3">
                {previews.map((p) => (
                  <Specimen key={p.slug} p={p} lang={lang} />
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
