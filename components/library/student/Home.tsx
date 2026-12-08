"use client";

import Form from "next/form";
import Link from "next/link";
import { useMemo } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { SubjectIcon } from "@/components/ui";
import { fmtDay, plural } from "@/lib/i18n";
import { fmtDuration, holdState, isOpen, isRead, listProgress, listsForClass } from "@/lib/library/logic";
import { Bar, useFlash } from "../bits";
import { Cover } from "../Cover";
import { useLib } from "../LibraryProvider";
import { bookHref, ShelfRow } from "./BookTile";
import { HoldItem, LoanItem } from "./LoanItem";

// Главная библиотеки ученика: на руках, брони, читаю сейчас, для моего класса, подборки, полки, новые.

export function StudentHome() {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const [flashNode, flash] = useFlash();
  const me = lib.seed.me;
  const root = `${base}/app/library`;

  const myLoans = lib.loans.filter((l) => l.readerId === me.readerId && isOpen(l)).sort((a, b) => a.due.localeCompare(b.due));
  const myHolds = lib.holds
    .filter((h) => h.readerId === me.readerId && ["ready", "waiting"].includes(holdState(h, lib.today)))
    .sort((a, b) => (a.status === "ready" ? -1 : 1) - (b.status === "ready" ? -1 : 1));
  const forMe = (e: { grades: number[] }) => !e.grades.length || e.grades.includes(me.grade);

  const reading = useMemo(() => {
    const ids = new Set<string>();
    for (const [id, p] of Object.entries(lib.progress)) if (p.pct < 95) ids.add(id);
    for (const [id, s] of Object.entries(lib.shelf)) if (s.state === "reading") ids.add(id);
    return [...ids]
      .map((id) => lib.edition(id))
      .filter((e): e is NonNullable<typeof e> => !!e && !e.hidden)
      .sort((a, b) => (lib.progress[b.id]?.last ?? "").localeCompare(lib.progress[a.id]?.last ?? ""));
  }, [lib]);

  const lists = listsForClass(lib.lists, me.classId);
  const read = (id: string) => isRead(id, { shelf: lib.shelf, progress: lib.progress, loans: lib.loans, readerId: me.readerId });
  const textbooks = lib.visible.filter((e) => e.type === "textbook" && e.grades.includes(me.grade));
  const fresh = [...lib.visible].sort((a, b) => b.added.localeCompare(a.added)).filter(forMe).slice(0, 12);
  const subjects = lib.seed.subjects
    .map((s) => ({ s, items: lib.visible.filter((e) => e.subjectIds.includes(s.id) && e.type !== "textbook" && forMe(e)) }))
    .filter((x) => x.items.length >= 2)
    .sort((a, b) => b.items.length - a.items.length);
  const collections = lib.seed.collections.map((c) => ({ c, items: lib.visible.filter((e) => e.collections?.includes(c.id)) })).filter((x) => x.items.length >= 3);

  return (
    <>
      {flashNode}
      <Form action={`${root}/catalog`} className="mb-7 flex gap-2" role="search">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{t({ ru: "Поиск в библиотеке", uz: "Kutubxonadan qidirish" })}</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <I.Search size={18} />
          </span>
          <input type="search" name="q" maxLength={80} className="field !pl-10" placeholder={t({ ru: "Название, автор или тема", uz: "Nomi, muallif yoki mavzu" })} />
        </label>
        <button type="submit" className="btn btn-pri flex-none">
          {t({ ru: "Найти", uz: "Qidirish" })}
        </button>
      </Form>

      <div className="mb-9 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="card card-pad">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[14px] font-bold text-ink-2">
              <span className="text-muted">
                <I.Book size={17} />
              </span>
              {t({ ru: "Книги на руках", uz: "Qo'limdagi kitoblar" })}
            </h2>
            <Link href={`${root}/my`} className="flex items-center gap-0.5 text-[13px] font-semibold text-muted hover:text-ink">
              {t({ ru: "Моя библиотека", uz: "Mening kutubxonam" })}
              <I.ChevronRight size={15} />
            </Link>
          </div>
          {myLoans.length ? (
            <ul>
              {myLoans.map((l) => (
                <LoanItem key={l.id} loan={l} flash={flash} />
              ))}
            </ul>
          ) : (
            <p className="py-2 text-[15px] text-muted">{t({ ru: "Сейчас у вас нет книг из библиотеки.", uz: "Hozir sizda kutubxona kitoblari yo'q." })}</p>
          )}
          {myHolds.length > 0 && (
            <>
              <h3 className="mb-1 mt-4 text-[13px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Брони", uz: "Bronlar" })}</h3>
              <ul>
                {myHolds.map((h) => (
                  <HoldItem key={h.id} hold={h} flash={flash} />
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card card-pad">
          <h2 className="mb-3 flex items-center gap-2 text-[14px] font-bold text-ink-2">
            <span className="text-muted">
              <I.BookOpen size={17} />
            </span>
            {t({ ru: "Читаю сейчас", uz: "Hozir o'qiyapman" })}
          </h2>
          {reading.length ? (
            <ul className="flex flex-col gap-3">
              {reading.slice(0, 4).map((e) => {
                const p = lib.progress[e.id];
                return (
                  <li key={e.id} className="flex items-center gap-3.5">
                    <Link href={bookHref(base, e.id)} tabIndex={-1} aria-hidden="true">
                      <Cover book={e} size="sm" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={bookHref(base, e.id)} className="line-clamp-1 text-[15px] font-bold hover:underline">
                        {e.title}
                      </Link>
                      <div className="truncate text-[13px] text-muted">{e.authors.join(", ")}</div>
                      {p ? (
                        <div className="mt-1.5 flex items-center gap-2.5">
                          <Bar value={p.pct} label={t({ ru: "Прочитано", uz: "O'qildi" })} />
                          <span className="flex-none text-[12px] font-semibold tabular-nums text-muted">
                            {p.pct}% · {fmtDuration(p.seconds, lang)}
                          </span>
                        </div>
                      ) : (
                        <div className="mt-1 text-[12.5px] text-muted">{t({ ru: "Бумажная книга", uz: "Bosma kitob" })}</div>
                      )}
                    </div>
                    {e.textId && (
                      <Link href={`${root}/read/${e.id}`} className="btn btn-pri !min-h-10 flex-none !px-3 text-[13.5px]" aria-label={t({ ru: `Продолжить: ${e.title}`, uz: `Davom etish: ${e.title}` })}>
                        <I.Play size={15} />
                        <span className="hidden sm:inline">{t({ ru: "Читать", uz: "O'qish" })}</span>
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-2 text-[15px] text-muted">
              {t({ ru: "Откройте любой электронный материал — он появится здесь.", uz: "Istalgan elektron materialni oching — u shu yerda paydo bo'ladi." })}
            </p>
          )}
        </section>
      </div>

      {(lists.length > 0 || textbooks.length > 0) && (
        <section className="mb-9">
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="h-display text-[20px] sm:text-[22px]">{t({ ru: "Для моего класса", uz: "Sinfim uchun" })}</h2>
            <Link href={`${root}/lists`} className="flex items-center gap-0.5 text-[13.5px] font-semibold text-muted hover:text-ink">
              {t({ ru: "Списки чтения", uz: "O'qish ro'yxatlari" })}
              <I.ChevronRight size={15} />
            </Link>
          </div>
          {lists.length > 0 && (
            <ul className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {lists.map((l) => {
                const p = listProgress(l, read);
                const s = l.subjectId ? lib.subject(l.subjectId) : undefined;
                const due = l.items.map((i) => i.due).filter(Boolean).sort()[0];
                return (
                  <li key={l.id}>
                    <Link href={`${root}/lists#${l.id}`} className="card card-pad flex h-full flex-col gap-2 transition-colors hover:bg-surface-2">
                      <div className="flex items-start gap-3">
                        {s && <SubjectIcon subject={{ ...s, short: s.name, teacherId: "" }} size={34} />}
                        <div className="min-w-0">
                          <div className="line-clamp-2 text-[15px] font-bold leading-snug">{t(l.title)}</div>
                          <div className="truncate text-[12.5px] text-muted">{l.authorName}</div>
                        </div>
                      </div>
                      <div className="mt-auto">
                        <div className="mb-1.5 flex items-center justify-between gap-2 text-[12.5px] font-semibold">
                          <span className={p.required.done === p.required.total ? "text-good" : "text-ink-2"}>
                            {t({ ru: `Прочитано ${p.required.done} из ${p.required.total} обязательных`, uz: `${p.required.total} ta majburiydan ${p.required.done} tasi o'qildi` })}
                          </span>
                          {due && <span className="text-muted">{t({ ru: `до ${fmtDay(lang, due, true)}`, uz: `${fmtDay(lang, due, true)}gacha` })}</span>}
                        </div>
                        <Bar value={p.required.total ? (p.required.done / p.required.total) * 100 : 0} tone={p.required.done === p.required.total ? "good" : "pri"} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <ShelfRow
            title={t({ ru: `Учебники для ${me.grade} класса`, uz: `${me.grade}-sinf darsliklari` })}
            sub={t({ ru: "Резервный фонд: если учебник потерялся или испортился", uz: "Zaxira fondi: darslik yo'qolsa yoki yaroqsiz bo'lsa" })}
            items={textbooks}
            href={`${root}/catalog?type=textbook&grade=${me.grade}`}
            more={t({ ru: "Все", uz: "Barchasi" })}
          />
        </section>
      )}

      {collections.length > 0 && (
        <section className="mb-9">
          <h2 className="h-display mb-3 text-[20px] sm:text-[22px]">{t({ ru: "Подборки", uz: "To'plamlar" })}</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {collections.map(({ c, items }) => (
              <li key={c.id}>
                <Link href={`${root}/catalog?col=${c.id}`} className="card flex items-center gap-4 overflow-hidden p-4 transition-colors hover:bg-surface-2">
                  <div className="flex flex-none -space-x-5">
                    {items.slice(0, 3).map((e, i) => (
                      <div key={e.id} className="w-[46px] rounded-[min(var(--r-card),8px)] ring-2 ring-surface" style={{ zIndex: 3 - i, transform: `rotate(${(i - 1) * 5}deg)` }}>
                        <Cover book={e} />
                      </div>
                    ))}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[15.5px] font-bold leading-snug">{t(c.title)}</div>
                    <div className="line-clamp-2 text-[12.5px] text-muted">{t(c.about)}</div>
                    <div className="mt-1 text-[12px] font-semibold text-pri-text">
                      {t({ ru: `${items.length} ${plural(items.length, "издание", "издания", "изданий")}`, uz: `${items.length} ta nashr` })}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ShelfRow title={t({ ru: "Новые поступления", uz: "Yangi kelganlar" })} items={fresh} href={`${root}/catalog?sort=new`} more={t({ ru: "Все", uz: "Barchasi" })} />

      {subjects.slice(0, 5).map(({ s, items }) => (
        <ShelfRow key={s.id} title={t(s.name)} items={items.slice(0, 12)} href={`${root}/catalog?subject=${s.id}`} more={t({ ru: "Все", uz: "Barchasi" })} />
      ))}
    </>
  );
}
