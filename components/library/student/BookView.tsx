"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay, plural } from "@/lib/i18n";
import { canRenew, fmtDuration, holdState, isOpen, queuePosition } from "@/lib/library/logic";
import { IMPORTANCE_LABEL, LANG_LABEL, SHELF_LABEL, TYPE_LABEL } from "@/lib/library/labels";
import type { ShelfState } from "@/lib/library/types";
import { AvailLine, Bar, DueChip, SubjectChip, useFlash } from "../bits";
import { Cover } from "../Cover";
import { useLib } from "../LibraryProvider";
import { BookTile } from "./BookTile";
import { RENEW_REASON } from "./LoanItem";

// Страница издания у ученика: описание, наличие и полка, бронь и очередь, читать онлайн, полка «хочу/читаю/прочитал».

export function BookView({ id, toc }: { id: string; toc: { id: string; title: string }[] }) {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const [flashNode, flash] = useFlash();
  const root = `${base}/app/library`;
  const e = lib.edition(id);
  const me = lib.seed.me;

  if (!e || e.hidden)
    return (
      <div className="card card-pad">
        <div className="flex flex-col items-start gap-2 py-2 text-[15px] text-muted">
          <I.Book size={22} />
          <div className="font-semibold text-ink">{t({ ru: "Издание не найдено", uz: "Nashr topilmadi" })}</div>
          <div>{t({ ru: "Возможно, его убрали из каталога.", uz: "Ehtimol, u katalogdan olib tashlangan." })}</div>
          <Link href={`${root}/catalog`} className="btn btn-sec mt-2">
            {t({ ru: "В каталог", uz: "Katalogga" })}
          </Link>
        </div>
      </div>
    );

  const a = lib.avail(e.id);
  const myLoan = lib.loans.find((l) => l.editionId === e.id && l.readerId === me.readerId && isOpen(l));
  const myHold = lib.holds.find((h) => h.editionId === e.id && h.readerId === me.readerId && ["ready", "waiting"].includes(holdState(h, lib.today)));
  const pos = myHold ? queuePosition(myHold, lib.holds, lib.today) : null;
  const prog = lib.progress[e.id];
  const shelf = lib.shelf[e.id]?.state;
  const lists = lib.lists.filter((l) => l.classIds.includes(me.classId) && l.items.some((i) => i.editionId === e.id));
  const similar = lib.visible
    .filter((x) => x.id !== e.id && (x.subjectIds.some((s) => e.subjectIds.includes(s)) || x.collections?.some((c) => e.collections?.includes(c))) && (!x.grades.length || x.grades.includes(me.grade)))
    .slice(0, 6);
  const hasCopies = a.total > 0;

  const doHold = () => {
    const r = lib.act.hold(e.id, me.readerId);
    if (!r.ok) {
      flash(
        t(
          r.reason === "duplicate"
            ? { ru: "Вы уже забронировали эту книгу", uz: "Siz bu kitobni allaqachon band qilgansiz" }
            : r.reason === "onLoan"
              ? { ru: "Эта книга уже у вас", uz: "Bu kitob allaqachon sizda" }
              : r.reason === "readingRoom"
                ? { ru: "Эту книгу читают только в читальном зале", uz: "Bu kitob faqat o'quv zalida o'qiladi" }
                : { ru: "В фонде нет экземпляров", uz: "Fondda nusxa yo'q" },
        ),
        "warn",
      );
      return;
    }
    if (r.hold.status === "ready")
      flash(t({ ru: `Книга отложена — заберите до ${fmtDay(lang, r.hold.readyUntil!)}`, uz: `Kitob ajratildi — ${fmtDay(lang, r.hold.readyUntil!)}gacha olib keting` }));
    else flash(t({ ru: "Вы в очереди. Сообщим, когда книгу вернут.", uz: "Siz navbatdasiz. Kitob qaytarilganda xabar beramiz." }));
  };
  const setShelf = (st: ShelfState) => lib.act.setShelf(e.id, shelf === st ? null : st);

  const details: [string, React.ReactNode][] = [
    [t({ ru: "Авторы", uz: "Mualliflar" }), e.authors.join(", ") || "—"],
    [t({ ru: "Издательство", uz: "Nashriyot" }), e.publisher || "—"],
    [t({ ru: "Год", uz: "Yil" }), e.year],
    ...(e.pages ? ([[t({ ru: "Страниц", uz: "Sahifalar" }), e.pages]] as [string, React.ReactNode][]) : []),
    [t({ ru: "Язык", uz: "Til" }), t(LANG_LABEL[e.lang])],
    [t({ ru: "Тип", uz: "Turi" }), t(TYPE_LABEL[e.type])],
    [
      t({ ru: "Классы", uz: "Sinflar" }),
      e.grades.length ? (e.grades.length > 2 ? `${e.grades[0]}–${e.grades[e.grades.length - 1]}` : e.grades.join(", ")) : t({ ru: "Для всех", uz: "Hamma uchun" }),
    ],
    ...(e.isbn
      ? ([
          [
            "ISBN",
            <span key="isbn">
              {e.isbn}
              {e.isbnDemo && <span className="ml-1.5 text-[12px] text-muted">({t({ ru: "вымышленный, демо", uz: "o'ylab topilgan, demo" })})</span>}
            </span>,
          ],
        ] as [string, React.ReactNode][])
      : []),
    ...(e.shelf ? ([[t({ ru: "Полка", uz: "Javon" }), e.shelf]] as [string, React.ReactNode][]) : []),
  ];

  return (
    <>
      {flashNode}
      <Link href={`${root}/catalog`} className="mb-4 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ChevronLeft size={17} />
        {t({ ru: "Каталог", uz: "Katalog" })}
      </Link>

      <div className="grid items-start gap-6 md:grid-cols-[200px_minmax(0,1fr)] lg:grid-cols-[200px_minmax(0,1fr)_320px] lg:gap-x-8">
        <div className="mx-auto w-[150px] md:row-span-2 md:mx-0 md:w-full lg:row-span-3">
          <Cover book={e} />
        </div>

        <div className="min-w-0 md:col-start-2">
          <h2 className="h-display text-[26px] leading-tight sm:text-[30px]">{e.title}</h2>
          <div className="mt-1 text-[15.5px] text-ink-2">{e.authors.join(", ")}</div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="chip bg-surface-2 text-ink-2">{t(TYPE_LABEL[e.type])}</span>
            <span className="chip bg-surface-2 text-ink-2">{t(LANG_LABEL[e.lang])}</span>
            <span className="text-[13px] text-muted">{e.year}</span>
            {e.subjectIds.map((s) => (
              <SubjectChip key={s} id={s} />
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-1.5" role="group" aria-label={t({ ru: "Моя полка", uz: "Mening javonim" })}>
            {(["want", "reading", "done"] as ShelfState[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setShelf(st)}
                aria-pressed={shelf === st}
                className={`flex min-h-10 items-center gap-1.5 rounded-btn border px-3 text-[13.5px] font-bold ${shelf === st ? "border-transparent bg-ink text-surface" : "border-line-2 text-ink-2 hover:bg-surface-2"}`}
              >
                {shelf === st ? <I.Check size={15} /> : st === "want" ? <I.Star size={15} /> : st === "reading" ? <I.BookOpen size={15} /> : <I.CheckCircle size={15} />}
                {t(SHELF_LABEL[st])}
              </button>
            ))}
          </div>

        </div>

        {/* Наличие и действия */}
        <aside className="flex flex-col gap-4 md:col-start-2 md:row-start-2 lg:col-start-3 lg:row-span-3 lg:row-start-1">
          {e.textId && (
            <div className="card card-pad">
              <div className="mb-2 flex items-center gap-2 text-[14px] font-bold text-ink-2">
                <I.BookOpen size={17} />
                {t({ ru: "Электронная версия", uz: "Elektron variant" })}
              </div>
              {prog ? (
                <div className="mb-3">
                  <div className="mb-1.5 flex justify-between text-[13px] text-muted">
                    <span>{t({ ru: `Прочитано ${prog.pct}%`, uz: `${prog.pct}% o'qildi` })}</span>
                    <span>{fmtDuration(prog.seconds, lang)}</span>
                  </div>
                  <Bar value={prog.pct} tone={prog.pct >= 95 ? "good" : "pri"} />
                </div>
              ) : (
                <p className="mb-3 text-[13.5px] text-muted">{t({ ru: "Можно читать прямо здесь: закладки, выделения и заметки сохраняются.", uz: "Shu yerning o'zida o'qish mumkin: xatcho'p, belgilar va eslatmalar saqlanadi." })}</p>
              )}
              <Link href={`${root}/read/${e.id}`} className="btn btn-pri w-full">
                <I.Play size={16} />
                {prog ? t({ ru: "Продолжить чтение", uz: "O'qishni davom ettirish" }) : t({ ru: "Читать онлайн", uz: "Onlayn o'qish" })}
              </Link>
            </div>
          )}

          {e.fileName && !e.textId && (
            <div className="card card-pad text-[14px]">
              <div className="mb-1 flex items-center gap-2 font-bold text-ink-2">
                <I.FileText size={17} />
                {e.fileName}
              </div>
              <p className="text-[13px] text-muted">{t({ ru: "Материал учителя. В демо-версии файл не прикреплён.", uz: "O'qituvchi materiali. Demo versiyada fayl biriktirilmagan." })}</p>
            </div>
          )}

          {(hasCopies || e.inv) && (
            <div className="card card-pad">
              <div className="mb-2 flex items-center gap-2 text-[14px] font-bold text-ink-2">
                <I.Library size={17} />
                {t({ ru: "Бумажные экземпляры", uz: "Bosma nusxalar" })}
              </div>
              <div className="mb-1">
                <AvailLine e={e} />
              </div>
              <div className="mb-3 text-[13px] text-muted">
                {e.shelf && t({ ru: `Полка ${e.shelf}`, uz: `Javon ${e.shelf}` })}
                {a.onLoan > 0 && t({ ru: ` · на руках ${a.onLoan}`, uz: ` · qo'lda ${a.onLoan} ta` })}
                {a.waiting > 0 && t({ ru: ` · в очереди ${a.waiting}`, uz: ` · navbatda ${a.waiting}` })}
              </div>

              {myLoan ? (
                <div className="rounded-btn bg-pri-soft p-3 text-[13.5px] text-pri-text">
                  <div className="font-bold">{t({ ru: `Книга у вас до ${fmtDay(lang, myLoan.due)}`, uz: `Kitob ${fmtDay(lang, myLoan.due)}gacha sizda` })}</div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <DueChip loan={myLoan} />
                    <button
                      type="button"
                      className="btn btn-sec !min-h-10 !px-3 text-[13px]"
                      onClick={() => {
                        const r = lib.act.renew(myLoan.id, "student");
                        flash(r.ok ? t({ ru: `Продлено до ${fmtDay(lang, r.due)}`, uz: `${fmtDay(lang, r.due)}gacha uzaytirildi` }) : t(RENEW_REASON[r.reason]), r.ok ? "good" : "warn");
                      }}
                      title={(() => {
                        const c = canRenew(myLoan, lib.holds, lib.today, "student");
                        return c.ok ? undefined : t(RENEW_REASON[c.reason]);
                      })()}
                    >
                      <I.Repeat size={15} />
                      {t({ ru: "Продлить", uz: "Uzaytirish" })}
                    </button>
                  </div>
                </div>
              ) : myHold ? (
                <div className={`rounded-btn p-3 text-[13.5px] ${myHold.status === "ready" ? "bg-good-soft text-good" : "bg-warn-soft text-warn"}`}>
                  <div className="font-bold">
                    {myHold.status === "ready"
                      ? t({ ru: `Отложена для вас до ${fmtDay(lang, myHold.readyUntil!)}`, uz: `${fmtDay(lang, myHold.readyUntil!)}gacha siz uchun ajratildi` })
                      : t({ ru: `Вы в очереди: ${pos}-й`, uz: `Siz navbatda: ${pos}-o'rin` })}
                  </div>
                  <div className="mt-0.5">
                    {myHold.status === "ready"
                      ? t({ ru: "Покажите читательский билет на выдаче.", uz: "Berish joyida kitobxon chiptasini ko'rsating." })
                      : t({ ru: "Когда книгу вернут, она будет отложена для вас на три дня.", uz: "Kitob qaytarilganda u siz uchun uch kunga ajratiladi." })}
                  </div>
                  <button type="button" className="btn btn-ghost mt-1.5 !min-h-10 !px-2 text-[13px]" onClick={() => { lib.act.cancelHold(myHold.id); flash(t({ ru: "Бронь отменена", uz: "Bron bekor qilindi" })); }}>
                    {t({ ru: "Отменить бронь", uz: "Bronni bekor qilish" })}
                  </button>
                </div>
              ) : e.readingRoom ? (
                <p className="rounded-btn bg-surface-2 p-3 text-[13.5px] text-ink-2">
                  {t({ ru: "Справочник выдаётся только в читальном зале — бронировать не нужно.", uz: "Ma'lumotnoma faqat o'quv zalida beriladi — band qilish shart emas." })}
                </p>
              ) : hasCopies ? (
                <>
                  <button type="button" onClick={doHold} disabled={!lib.ready} className="btn btn-pri w-full">
                    <I.Book size={16} />
                    {a.available > 0 && a.waiting === 0 ? t({ ru: "Забронировать", uz: "Band qilish" }) : t({ ru: "Встать в очередь", uz: "Navbatga turish" })}
                  </button>
                  <p className="mt-2 text-[12.5px] leading-snug text-muted">
                    {a.available > 0 && a.waiting === 0
                      ? t({ ru: "Книгу отложат на три дня — заберите её на выдаче.", uz: "Kitob uch kunga ajratiladi — uni berish joyidan olib keting." })
                      : a.waiting
                        ? t({
                            ru: `Сейчас в очереди ${a.waiting} ${plural(a.waiting, "человек", "человека", "человек")}. Когда книгу вернут, её отложат для вас на три дня.`,
                            uz: `Hozir navbatda ${a.waiting} kishi. Kitob qaytarilganda u siz uchun uch kunga ajratiladi.`,
                          })
                        : t({
                            ru: "Свободных экземпляров нет — вы будете первым в очереди.",
                            uz: "Bo'sh nusxa yo'q — navbatda birinchi bo'lasiz.",
                          })}
                  </p>
                </>
              ) : null}
            </div>
          )}
        </aside>

        <div className="min-w-0 md:col-span-2 lg:col-span-1 lg:col-start-2">
          {(e.about.ru || e.about.uz) && <p className="max-w-[68ch] text-[15.5px] leading-relaxed text-ink-2">{t(e.about)}</p>}

          {lists.length > 0 && (
            <div className="mt-5 flex flex-col gap-2">
              {lists.map((l) => {
                const it = l.items.find((i) => i.editionId === e.id)!;
                return (
                  <Link key={l.id} href={`${root}/lists#${l.id}`} className="flex items-center gap-2 rounded-btn bg-acc-soft px-3 py-2.5 text-[13.5px] text-acc-text hover:opacity-90">
                    <I.FileText size={16} />
                    <span className="min-w-0 flex-1">
                      <b>{t(l.title)}</b> · {t(IMPORTANCE_LABEL[it.importance])}
                      {it.due ? t({ ru: ` · до ${fmtDay(lang, it.due)}`, uz: ` · ${fmtDay(lang, it.due)}gacha` }) : ""}
                    </span>
                    <I.ChevronRight size={15} />
                  </Link>
                );
              })}
            </div>
          )}

          {toc.length > 0 && (
            <section className="mt-7">
              <h3 className="mb-2 text-[14px] font-bold text-ink-2">{t({ ru: "Содержание", uz: "Mundarija" })}</h3>
              <ol className="card divide-y divide-line overflow-hidden">
                {toc.map((c, i) => (
                  <li key={c.id}>
                    <Link href={`${root}/read/${e.id}?c=${c.id}`} className="flex min-h-11 items-center gap-3 px-4 py-2 text-[14.5px] hover:bg-surface-2">
                      <span className="w-5 flex-none text-right text-[12.5px] font-bold tabular-nums text-muted">{i + 1}</span>
                      <span className="min-w-0 flex-1">{c.title}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="mt-7">
            <h3 className="mb-2 text-[14px] font-bold text-ink-2">{t({ ru: "Об издании", uz: "Nashr haqida" })}</h3>
            <dl className="card grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-5 gap-y-2 px-4 py-3.5 text-[14px] sm:px-5">
              {details.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="min-w-0 break-words">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

      </div>

      {similar.length > 0 && (
        <section className="mt-10">
          <h2 className="h-display mb-3 text-[20px] sm:text-[22px]">{t({ ru: "Похожие", uz: "O'xshashlari" })}</h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-6">
            {similar.map((x) => (
              <li key={x.id} className="min-w-0">
                <BookTile e={x} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
