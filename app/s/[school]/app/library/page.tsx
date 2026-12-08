import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import { LibraryCover } from "@/components/student/LibraryCover";
import { LibraryReserve } from "@/components/student/LibraryReserve";
import { Card, CardHead, Empty, PageTitle, SubjectDot } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import type { Book } from "@/lib/data/types";
import { fmtDay, plural, tr, type L, type Lang } from "@/lib/i18n";
import { BOOK_LANGS, daysUntil, filterBooks, isBookLang, type BookLang } from "@/lib/library";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Библиотека", uz: "Kutubxona" }) };
}

const LANG_FILTER: Record<BookLang, L> = {
  ru: { ru: "На русском", uz: "Rus tilida" },
  uz: { ru: "На узбекском", uz: "O'zbek tilida" },
  en: { ru: "На английском", uz: "Ingliz tilida" },
};

function dueText(lang: Lang, days: number): string {
  if (days < 0) return tr(lang, { ru: `просрочено на ${-days} ${plural(-days, "день", "дня", "дней")}`, uz: `${-days} kun kechikdi` });
  if (days === 0) return tr(lang, { ru: "сегодня последний день", uz: "bugun oxirgi kun" });
  return tr(lang, { ru: `осталось ${days} ${plural(days, "день", "дня", "дней")}`, uz: `${days} kun qoldi` });
}

function Availability({ lang, book }: { lang: Lang; book: Book }) {
  return book.available > 0 ? (
    <span className="chip bg-good-soft text-good">
      {tr(lang, { ru: `Есть ${book.available} из ${book.total}`, uz: `${book.total} tadan ${book.available} tasi bor` })}
    </span>
  ) : (
    <span className="chip bg-bad-soft text-bad">{tr(lang, { ru: "Нет в наличии", uz: "Mavjud emas" })}</span>
  );
}

export default async function LibraryPage({ params, searchParams }: { params: SchoolParams; searchParams: Promise<{ q?: string; lang?: string }> }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("library")) notFound();
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 80);
  const bookLang = isBookLang(sp.lang) ? sp.lang : null;

  const action = `${base}/app/library`;
  const href = (l: BookLang | null) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (l) u.set("lang", l);
    const s = u.toString();
    return `${action}${s ? `?${s}` : ""}`;
  };

  const loans = data.books.filter((b) => b.loanDue).sort((a, b) => a.loanDue!.localeCompare(b.loanDue!));
  const list = filterBooks(data.books, q, bookLang);
  const langsPresent = BOOK_LANGS.filter((l) => data.books.some((b) => b.lang === l));

  return (
    <>
      <PageTitle>{tr(lang, { ru: "Библиотека", uz: "Kutubxona" })}</PageTitle>

      <Card className="mb-8">
        <CardHead icon={I.Book} title={tr(lang, { ru: "Мои книги", uz: "Mening kitoblarim" })} />
        {loans.length ? (
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {loans.map((b) => {
              const days = daysUntil(data.today, b.loanDue!);
              const tone = days < 0 ? "bg-bad-soft text-bad" : days <= 3 ? "bg-warn-soft text-warn" : "bg-surface-2 text-ink-2";
              return (
                <li key={b.id} className="flex items-center gap-3 border-t border-line py-3 first:border-0 sm:[&:nth-child(2)]:border-0">
                  <LibraryCover book={b} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-bold">{b.title}</div>
                    <div className="truncate text-[13px] text-muted">{b.author}</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-2">
                      <span>{tr(lang, { ru: `Вернуть до ${fmtDay(lang, b.loanDue!)}`, uz: `${fmtDay(lang, b.loanDue!)}gacha qaytarish` })}</span>
                      <span className={`chip ${tone}`}>
                        {days <= 3 && <I.Clock size={13} />}
                        {dueText(lang, days)}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty icon={I.Library}>{tr(lang, { ru: "Сейчас у вас нет книг из библиотеки.", uz: "Hozir sizda kutubxona kitoblari yo'q." })}</Empty>
        )}
      </Card>

      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="h-display text-[22px]">{tr(lang, { ru: "Каталог", uz: "Katalog" })}</h2>
        <span className="text-[13px] text-muted">
          {list.length === data.books.length
            ? tr(lang, { ru: `${list.length} ${plural(list.length, "книга", "книги", "книг")}`, uz: `${list.length} ta kitob` })
            : tr(lang, { ru: `Найдено: ${list.length} из ${data.books.length}`, uz: `Topildi: ${data.books.length} tadan ${list.length} ta` })}
        </span>
      </div>

      <Form action={action} className="mb-3 flex gap-2" role="search">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{tr(lang, { ru: "Поиск по названию или автору", uz: "Nomi yoki muallif bo'yicha qidirish" })}</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <I.Search size={18} />
          </span>
          <input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={80}
            className="field !pl-10"
            placeholder={tr(lang, { ru: "Название или автор", uz: "Nomi yoki muallif" })}
          />
        </label>
        {bookLang && <input type="hidden" name="lang" value={bookLang} />}
        <button type="submit" className="btn btn-pri flex-none">
          {tr(lang, { ru: "Найти", uz: "Qidirish" })}
        </button>
      </Form>

      <nav className="tabs-row mb-6" aria-label={tr(lang, { ru: "Язык книги", uz: "Kitob tili" })}>
        <Link href={href(null)} aria-current={!bookLang ? "page" : undefined} className="tab">
          {tr(lang, { ru: "Все", uz: "Barchasi" })}
        </Link>
        {langsPresent.map((l) => (
          <Link key={l} href={href(l)} aria-current={bookLang === l ? "page" : undefined} className="tab">
            {tr(lang, LANG_FILTER[l])}
          </Link>
        ))}
      </nav>

      {list.length ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {list.map((b) => {
            const subj = b.subjectId ? data.subjects.find((s) => s.id === b.subjectId) : undefined;
            return (
              <li key={b.id} className="flex min-w-0 flex-col">
                <LibraryCover book={b} />
                <div className="mt-3 line-clamp-2 text-[15px] font-bold leading-snug">{b.title}</div>
                <div className="truncate text-[13px] text-muted">
                  {b.author}, {b.year}
                </div>
                {subj && (
                  <div className="mt-1 text-[12.5px] text-ink-2">
                    <SubjectDot subject={subj} label={tr(lang, subj.name)} />
                  </div>
                )}
                <div className="mt-2">
                  <Availability lang={lang} book={b} />
                </div>
                <div className="mt-auto pt-3">
                  {b.loanDue ? (
                    <div className="flex min-h-10 items-center gap-1.5 rounded-btn bg-pri-soft px-2.5 text-[12.5px] font-semibold text-pri-text">
                      <I.Book size={15} />
                      {tr(lang, { ru: `У вас до ${fmtDay(lang, b.loanDue)}`, uz: `${fmtDay(lang, b.loanDue)}gacha sizda` })}
                    </div>
                  ) : (
                    <LibraryReserve bookId={b.id} available={b.available} today={data.today} title={b.title} />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Card>
          <Empty icon={I.Search}>
            <div>
              {q
                ? tr(lang, { ru: `По запросу «${q}» ничего не нашлось.`, uz: `«${q}» bo'yicha hech narsa topilmadi.` })
                : tr(lang, { ru: "Книг на этом языке пока нет.", uz: "Bu tilda hozircha kitoblar yo'q." })}
            </div>
            <Link href={action} className="mt-2 inline-flex font-semibold text-pri-text hover:underline">
              {tr(lang, { ru: "Показать весь каталог", uz: "Butun katalogni ko'rsatish" })}
            </Link>
          </Empty>
        </Card>
      )}

      <p className="mt-8 flex gap-2 text-[12.5px] leading-snug text-muted">
        <span className="mt-px flex-none">
          <I.Info size={15} />
        </span>
        {tr(lang, {
          ru: "Бронь действует три дня. В демо-версии она сохраняется только в этом браузере.",
          uz: "Bron uch kun amal qiladi. Demo versiyada u faqat shu brauzerda saqlanadi.",
        })}
      </p>
    </>
  );
}
