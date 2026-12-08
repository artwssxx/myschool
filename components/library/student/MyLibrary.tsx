"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay, plural } from "@/lib/i18n";
import { HL_CLASS, HL_COLORS, HL_DOT, HL_LABEL, SHELF_LABEL } from "@/lib/library/labels";
import { fmtDuration, holdState, isOpen, notesMarkdown, overdueDays, MAX_RENEWALS, LOAN_DAYS } from "@/lib/library/logic";
import { fold } from "@/lib/library/search";
import type { HighlightColor, ShelfState } from "@/lib/library/types";
import { downloadText, Sheet, useFlash } from "../bits";
import { Cover } from "../Cover";
import { useLib } from "../LibraryProvider";
import { BookRow, bookHref } from "./BookTile";
import { HoldItem, LoanItem } from "./LoanItem";

// «Моя библиотека»: читательский билет, книги на руках и брони, полка, заметки (с выгрузкой в Markdown), история.

export type MyTab = "loans" | "shelf" | "notes" | "history";

export function MyLibrary({ tab, qr }: { tab: MyTab; qr: React.ReactNode }) {
  const { base, lang, school } = useSchool();
  const t = useT();
  const lib = useLib();
  const [flashNode, flash] = useFlash();
  const me = lib.seed.me;
  const root = `${base}/app/library`;

  const myLoans = lib.loans.filter((l) => l.readerId === me.readerId && isOpen(l)).sort((a, b) => a.due.localeCompare(b.due));
  const myHolds = lib.holds.filter((h) => h.readerId === me.readerId && ["ready", "waiting"].includes(holdState(h, lib.today)));
  const overdue = myLoans.filter((l) => overdueDays(l, lib.today) > 0);
  const history = lib.loans.filter((l) => l.readerId === me.readerId && !isOpen(l)).sort((a, b) => (b.returned ?? b.due).localeCompare(a.returned ?? a.due));
  const shelfIds = Object.keys(lib.shelf);
  const notes = lib.notes;
  const year = lib.today.slice(0, 4);
  const readThisYear = new Set([
    ...history.filter((l) => (l.returned ?? "").startsWith(year)).map((l) => l.editionId),
    ...Object.entries(lib.progress).filter(([, p]) => p.pct >= 95 && p.last.startsWith(year)).map(([id]) => id),
    ...Object.entries(lib.shelf).filter(([, s]) => s.state === "done" && s.at.startsWith(year)).map(([id]) => id),
  ]).size;
  const seconds = Object.values(lib.progress).reduce((s, p) => s + p.seconds, 0);

  const tabs: { id: MyTab; label: string; n?: number }[] = [
    { id: "loans", label: t({ ru: "На руках и брони", uz: "Qo'limda va bronlar" }), n: myLoans.length + myHolds.length },
    { id: "shelf", label: t({ ru: "Полка", uz: "Javon" }), n: shelfIds.length },
    { id: "notes", label: t({ ru: "Заметки", uz: "Eslatmalar" }), n: notes.length },
    { id: "history", label: t({ ru: "История", uz: "Tarix" }) },
  ];

  return (
    <>
      {flashNode}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 lg:order-1">
          <nav className="mb-5 flex flex-wrap gap-2" aria-label={t({ ru: "Моя библиотека", uz: "Mening kutubxonam" })}>
            {tabs.map((x) => (
              <Link
                key={x.id}
                href={`${root}/my?tab=${x.id}`}
                aria-current={tab === x.id ? "page" : undefined}
                className={`flex min-h-10 items-center gap-1.5 rounded-chip border px-3.5 text-[14px] font-bold ${tab === x.id ? "border-ink bg-ink text-surface" : "border-line-2 bg-surface text-ink-2 hover:border-ink"}`}
              >
                {x.label}
                {!!x.n && <span className={`text-[12.5px] tabular-nums ${tab === x.id ? "opacity-80" : "text-muted"}`}>{x.n}</span>}
              </Link>
            ))}
          </nav>

          {tab === "loans" && (
            <div className="flex flex-col gap-5">
              {overdue.length > 0 && (
                <div className="flex items-start gap-3 rounded-card bg-bad-soft p-4 text-bad" role="alert">
                  <span className="mt-0.5 flex-none">
                    <I.Alert size={19} />
                  </span>
                  <div className="text-[14.5px]">
                    <b>{t({ ru: "Срок вышел", uz: "Muddat o'tdi" })}</b>{" "}
                    {t({
                      ru: `Верните ${plural(overdue.length, "книгу", "книги", "книг")} в библиотеку как можно скорее: пока есть долг, новые книги не выдают.`,
                      uz: "Kitobni imkon qadar tezroq kutubxonaga qaytaring: qarz bor ekan, yangi kitob berilmaydi.",
                    })}
                  </div>
                </div>
              )}
              <section className="card card-pad">
                <h2 className="mb-2 text-[16px] font-bold">{t({ ru: "Книги на руках", uz: "Qo'limdagi kitoblar" })}</h2>
                {myLoans.length ? (
                  <ul>
                    {myLoans.map((l) => (
                      <LoanItem key={l.id} loan={l} flash={flash} />
                    ))}
                  </ul>
                ) : (
                  <p className="py-1 text-[14.5px] text-muted">{t({ ru: "Сейчас у вас нет книг из библиотеки.", uz: "Hozir sizda kutubxona kitoblari yo'q." })}</p>
                )}
              </section>
              <section className="card card-pad">
                <h2 className="mb-2 text-[16px] font-bold">{t({ ru: "Брони", uz: "Bronlar" })}</h2>
                {myHolds.length ? (
                  <ul>
                    {myHolds.map((h) => (
                      <HoldItem key={h.id} hold={h} flash={flash} />
                    ))}
                  </ul>
                ) : (
                  <p className="py-1 text-[14.5px] text-muted">
                    {t({ ru: "Броней нет. Забронировать книгу можно на её странице в каталоге.", uz: "Bronlar yo'q. Kitobni katalogdagi sahifasida bron qilish mumkin." })}{" "}
                    <Link href={`${root}/catalog`} className="font-semibold text-pri-text underline">
                      {t({ ru: "Открыть каталог", uz: "Katalogni ochish" })}
                    </Link>
                  </p>
                )}
              </section>
              <section className="rounded-card border border-line p-4 text-[13.5px] text-ink-2">
                <h2 className="mb-1.5 flex items-center gap-2 font-bold text-ink">
                  <I.Info size={16} />
                  {t({ ru: "Правила библиотеки", uz: "Kutubxona qoidalari" })}
                </h2>
                <ul className="flex list-disc flex-col gap-1 pl-5">
                  <li>{t({ ru: `Художественные книги и пособия — на ${LOAN_DAYS} дней, учебники — до конца учебного года, справочники — на 3 дня.`, uz: `Badiiy kitoblar va qo'llanmalar — ${LOAN_DAYS} kunga, darsliklar — o'quv yili oxirigacha, ma'lumotnomalar — 3 kunga.` })}</li>
                  <li>{t({ ru: `Продлить можно ${MAX_RENEWALS} раза, если срок не прошёл и на книгу нет очереди.`, uz: `Muddat o'tmagan va kitobga navbat bo'lmasa, ${MAX_RENEWALS} marta uzaytirish mumkin.` })}</li>
                  <li>{t({ ru: "Готовая бронь ждёт вас на полке выдачи 3 рабочих дня.", uz: "Tayyor bron sizni berish javonida 3 ish kuni kutadi." })}</li>
                </ul>
              </section>
            </div>
          )}

          {tab === "shelf" && <ShelfTab />}
          {tab === "notes" && <NotesTab flash={flash} />}

          {tab === "history" && (
            <div className="flex flex-col gap-5">
              <section className="card card-pad">
                <h2 className="mb-2 text-[16px] font-bold">{t({ ru: "Бумажные книги", uz: "Qog'oz kitoblar" })}</h2>
                {history.length ? (
                  <ul>
                    {history.map((l) => {
                      const e = lib.edition(l.editionId);
                      if (!e) return null;
                      const late = l.returned && l.returned > l.due;
                      return (
                        <li key={l.id} className="flex items-center gap-3.5 border-t border-line py-3 first:border-0 first:pt-1">
                          <Link href={bookHref(base, e.id)} tabIndex={-1} aria-hidden="true" className="flex-none">
                            <Cover book={e} size="xs" />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link href={bookHref(base, e.id)} className="line-clamp-1 text-[14.5px] font-bold hover:underline">
                              {e.title}
                            </Link>
                            <div className="text-[12.5px] text-muted">
                              {fmtDay(lang, l.issued)} — {l.returned ? fmtDay(lang, l.returned) : "…"} · {l.copyId}
                            </div>
                          </div>
                          {l.lost ? (
                            <span className="chip bg-bad-soft text-bad">{t({ ru: "Утеряна", uz: "Yo'qolgan" })}</span>
                          ) : late ? (
                            <span className="chip bg-warn-soft text-warn">{t({ ru: "Сдана с опозданием", uz: "Kechikib topshirilgan" })}</span>
                          ) : (
                            <span className="chip bg-good-soft text-good">{t({ ru: "Сдана", uz: "Topshirilgan" })}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-[14.5px] text-muted">{t({ ru: "Пока пусто.", uz: "Hozircha bo'sh." })}</p>
                )}
              </section>
              <section className="card card-pad">
                <h2 className="mb-2 text-[16px] font-bold">{t({ ru: "Электронные материалы", uz: "Elektron materiallar" })}</h2>
                {Object.keys(lib.progress).length ? (
                  <ul>
                    {Object.entries(lib.progress)
                      .sort((a, b) => b[1].last.localeCompare(a[1].last))
                      .map(([id, p]) => {
                        const e = lib.edition(id);
                        if (!e) return null;
                        return (
                          <li key={id} className="flex items-center gap-3.5 border-t border-line py-3 first:border-0 first:pt-1">
                            <Link href={bookHref(base, e.id)} tabIndex={-1} aria-hidden="true" className="flex-none">
                              <Cover book={e} size="xs" />
                            </Link>
                            <div className="min-w-0 flex-1">
                              <Link href={bookHref(base, e.id)} className="line-clamp-1 text-[14.5px] font-bold hover:underline">
                                {e.title}
                              </Link>
                              <div className="text-[12.5px] text-muted">
                                {t({ ru: `Начато ${fmtDay(lang, p.started)}`, uz: `${fmtDay(lang, p.started)} boshlangan` })}
                                {p.seconds ? ` · ${fmtDuration(p.seconds, lang)}` : ""}
                              </div>
                            </div>
                            {p.pct >= 95 ? (
                              <span className="chip bg-good-soft text-good">{t({ ru: "Прочитано", uz: "O'qildi" })}</span>
                            ) : (
                              <Link href={`${root}/read/${e.id}`} className="btn btn-sec !min-h-10 !px-3 text-[13.5px]">
                                {p.pct}%
                              </Link>
                            )}
                          </li>
                        );
                      })}
                  </ul>
                ) : (
                  <p className="text-[14.5px] text-muted">{t({ ru: "Вы ещё ничего не открывали в читалке.", uz: "Siz hali o'quvchida hech narsa ochmagansiz." })}</p>
                )}
              </section>
            </div>
          )}
        </div>

        <aside className="card card-pad lg:sticky lg:top-20 lg:order-2" aria-label={t({ ru: "Читательский билет", uz: "Kitobxon chiptasi" })}>
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Читательский билет", uz: "Kitobxon chiptasi" })}</div>
              <div className="mt-1 text-[17px] font-bold leading-tight">{me.name}</div>
              <div className="text-[13.5px] text-muted">{t(lib.reader(me.readerId)?.className ?? { ru: "", uz: "" })}</div>
              <div className="mt-2 font-mono text-[18px] font-bold tracking-wider">{me.card}</div>
            </div>
            {/* QR всегда тёмным по светлому (так его читают все сканеры): светлая тема школы на обёртке. */}
            <div data-school={school.slug} data-scheme="light" className="flex-none rounded-btn border border-line bg-surface p-1.5 text-ink [&_svg]:h-[88px] [&_svg]:w-[88px]">
              {qr}
            </div>
          </div>
          <p className="mt-3 text-[12.5px] text-muted">{t({ ru: "Покажите код библиотекарю — так выдача займёт секунды.", uz: "Kodni kutubxonachiga ko'rsating — kitob berish bir necha soniya oladi." })}</p>
          <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
            <div>
              <dt className="text-[11.5px] text-muted">{t({ ru: "На руках", uz: "Qo'limda" })}</dt>
              <dd className={`text-[20px] font-bold tabular-nums ${overdue.length ? "text-bad" : ""}`}>{myLoans.length}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] text-muted">{t({ ru: `Прочитано в ${year}`, uz: `${year}-yilda o'qildi` })}</dt>
              <dd className="text-[20px] font-bold tabular-nums">{readThisYear}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] text-muted">{t({ ru: "Онлайн, ч", uz: "Onlayn, soat" })}</dt>
              <dd className="text-[20px] font-bold tabular-nums">{(Math.round(seconds / 360) / 10).toString().replace(".", ",")}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </>
  );
}

function ShelfTab() {
  const t = useT();
  const lib = useLib();
  const { base } = useSchool();
  const groups: ShelfState[] = ["reading", "want", "done"];
  const entries = Object.entries(lib.shelf);
  if (!entries.length)
    return (
      <div className="card card-pad text-[14.5px] text-muted">
        {t({ ru: "Полка пуста. На странице книги нажмите «Хочу прочитать», «Читаю» или «Прочитал».", uz: "Javon bo'sh. Kitob sahifasida «O'qimoqchiman», «O'qiyapman» yoki «O'qib bo'ldim» tugmasini bosing." })}{" "}
        <Link href={`${base}/app/library/catalog`} className="font-semibold text-pri-text underline">
          {t({ ru: "В каталог", uz: "Katalogga" })}
        </Link>
      </div>
    );
  return (
    <div className="flex flex-col gap-5">
      {groups.map((g) => {
        const items = entries
          .filter(([, s]) => s.state === g)
          .sort((a, b) => b[1].at.localeCompare(a[1].at))
          .map(([id]) => lib.edition(id))
          .filter((e): e is NonNullable<typeof e> => !!e);
        if (!items.length) return null;
        return (
          <section key={g} className="card card-pad">
            <h2 className="mb-1 text-[16px] font-bold">
              {t(SHELF_LABEL[g])} <span className="text-[14px] font-semibold text-muted">{items.length}</span>
            </h2>
            {items.map((e) => (
              <BookRow
                key={e.id}
                e={e}
                extra={
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor={`sh-${e.id}`}>
                      {t({ ru: "Полка", uz: "Javon" })}
                    </label>
                    <select
                      id={`sh-${e.id}`}
                      className="field !min-h-10 !w-auto !py-1.5 text-[13.5px]"
                      value={g}
                      onChange={(ev) => lib.act.setShelf(e.id, ev.target.value === "none" ? null : (ev.target.value as ShelfState))}
                    >
                      {groups.map((x) => (
                        <option key={x} value={x}>
                          {t(SHELF_LABEL[x])}
                        </option>
                      ))}
                      <option value="none">{t({ ru: "Убрать с полки", uz: "Javondan olib tashlash" })}</option>
                    </select>
                    {e.textId && lib.progress[e.id] && lib.progress[e.id].pct < 95 && (
                      <Link href={`${base}/app/library/read/${e.id}`} className="btn btn-sec !min-h-10 !px-3 text-[13.5px]">
                        <I.BookOpen size={15} />
                        {t({ ru: `Продолжить, ${lib.progress[e.id].pct}%`, uz: `Davom etish, ${lib.progress[e.id].pct}%` })}
                      </Link>
                    )}
                  </div>
                }
              />
            ))}
          </section>
        );
      })}
    </div>
  );
}

function NotesTab({ flash }: { flash: (m: string, tone?: "good" | "bad" | "warn") => void }) {
  const t = useT();
  const { base, lang } = useSchool();
  const lib = useLib();
  const [q, setQ] = useState("");
  const [color, setColor] = useState<HighlightColor | "all">("all");
  const [edit, setEdit] = useState<{ id: string; text: string } | null>(null);
  const qf = fold(q);
  const shown = useMemo(
    () => lib.notes.filter((n) => (color === "all" || n.color === color) && (!qf || fold(`${n.text} ${n.note ?? ""} ${lib.edition(n.editionId)?.title ?? ""}`).includes(qf))),
    [lib, color, qf],
  );
  const groups = useMemo(() => {
    const m = new Map<string, typeof shown>();
    for (const n of shown) m.set(n.editionId, [...(m.get(n.editionId) ?? []), n]);
    return [...m.entries()];
  }, [shown]);
  const marks = lib.bookmarks;

  const exportMd = () => {
    const ed = new Map(lib.editions.map((e) => [e.id, e]));
    const md = notesMarkdown(shown, ed, {
      title: t({ ru: "Мои заметки из библиотеки", uz: "Kutubxonadagi eslatmalarim" }),
      exported: t({ ru: `Выгружено ${fmtDay(lang, lib.today)} ${lib.today.slice(0, 4)}, ${lib.seed.schoolName}`, uz: `${lib.today.slice(0, 4)}-yil ${fmtDay(lang, lib.today)}da yuklab olindi, ${lib.seed.schoolName}` }),
      note: t({ ru: "Заметка", uz: "Eslatma" }),
      colors: Object.fromEntries(HL_COLORS.map((c) => [c, t(HL_LABEL[c])])) as Record<HighlightColor, string>,
    });
    downloadText(`notes-${lib.today}.md`, md, "text/markdown");
    flash(t({ ru: "Файл с заметками скачан", uz: "Eslatmalar fayli yuklab olindi" }));
  };

  if (!lib.notes.length && !marks.length)
    return (
      <div className="card card-pad text-[14.5px] text-muted">
        {t({ ru: "Заметок пока нет. В читалке выделите текст — появятся цвета и кнопка «Заметка».", uz: "Hozircha eslatmalar yo'q. O'quvchida matnni belgilang — ranglar va «Eslatma» tugmasi chiqadi." })}
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{t({ ru: "Поиск по заметкам", uz: "Eslatmalardan qidirish" })}</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <I.Search size={17} />
          </span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value.slice(0, 60))} className="field !pl-10" placeholder={t({ ru: "Поиск по заметкам", uz: "Eslatmalardan qidirish" })} />
        </label>
        <button type="button" className="btn btn-sec flex-none" onClick={exportMd} disabled={!shown.length}>
          <I.Download size={16} />
          {t({ ru: "Скачать в Markdown", uz: "Markdown'da yuklab olish" })}
        </button>
      </div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t({ ru: "Цвет", uz: "Rang" })}>
        {(["all", ...HL_COLORS] as const).map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={color === c}
            onClick={() => setColor(c)}
            className={`flex min-h-10 items-center gap-2 rounded-chip border px-3 text-[13.5px] font-bold ${color === c ? "border-ink bg-surface-2" : "border-line-2 text-ink-2"}`}
          >
            {c !== "all" && <span className={`h-3 w-3 rounded-full ${HL_DOT[c]}`} aria-hidden="true" />}
            {c === "all" ? t({ ru: "Все цвета", uz: "Barcha ranglar" }) : t(HL_LABEL[c])}
            <span className="text-[12px] tabular-nums text-muted">{c === "all" ? lib.notes.length : lib.notes.filter((n) => n.color === c).length}</span>
          </button>
        ))}
      </div>

      {groups.length === 0 && <p className="text-[14.5px] text-muted">{t({ ru: "Ничего не найдено.", uz: "Hech narsa topilmadi." })}</p>}
      {groups.map(([eid, list]) => {
        const e = lib.edition(eid);
        return (
          <section key={eid} className="card card-pad">
            <div className="mb-2 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[16px] font-bold leading-snug">{e?.title ?? eid}</h2>
                <div className="text-[13px] text-muted">{e?.authors.join(", ")}</div>
              </div>
              {e?.textId && (
                <Link href={`${base}/app/library/read/${eid}`} className="btn btn-ghost !min-h-10 flex-none !px-3 text-[13.5px]">
                  <I.BookOpen size={15} />
                  <span className="hidden sm:inline">{t({ ru: "Читать", uz: "O'qish" })}</span>
                </Link>
              )}
            </div>
            <ul className="flex flex-col">
              {[...list]
                .sort((a, b) => a.pid.localeCompare(b.pid, undefined, { numeric: true }) || a.start - b.start)
                .map((n) => (
                  <li key={n.id} className="flex gap-2 border-t border-line py-3 first:border-0">
                    <div className="min-w-0 flex-1">
                      <Link href={`${base}/app/library/read/${eid}?p=${n.pid}`} className="block hover:underline">
                        <span className={`rounded-[3px] px-0.5 [box-decoration-break:clone] text-[14.5px] leading-relaxed ${HL_CLASS[n.color]}`}>{n.text}</span>
                      </Link>
                      {n.note && <p className="mt-1.5 text-[14px] text-ink-2">{n.note}</p>}
                      <div className="mt-1 text-[12px] text-muted">{fmtDay(lang, n.created)}</div>
                    </div>
                    <div className="flex flex-none flex-col gap-1 sm:flex-row">
                      <button type="button" className="flex h-10 w-10 items-center justify-center rounded-btn text-ink-2 hover:bg-surface-2" onClick={() => setEdit({ id: n.id, text: n.note ?? "" })} aria-label={t({ ru: "Изменить заметку", uz: "Eslatmani o'zgartirish" })}>
                        <I.Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="flex h-10 w-10 items-center justify-center rounded-btn text-ink-2 hover:bg-surface-2"
                        onClick={() => {
                          lib.coll.notes.remove(n.id);
                          flash(t({ ru: "Выделение удалено", uz: "Belgi o'chirildi" }));
                        }}
                        aria-label={t({ ru: "Удалить выделение", uz: "Belgini o'chirish" })}
                      >
                        <I.Trash size={16} />
                      </button>
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        );
      })}

      {marks.length > 0 && (
        <section className="card card-pad">
          <h2 className="mb-2 text-[16px] font-bold">{t({ ru: "Закладки", uz: "Xatcho'plar" })}</h2>
          <ul>
            {marks.map((b) => (
              <li key={b.id} className="flex items-center gap-2 border-t border-line py-2.5 first:border-0">
                <span className="text-pri-text">
                  <I.Pin size={16} />
                </span>
                <Link href={`${base}/app/library/read/${b.editionId}?p=${b.pid}`} className="min-w-0 flex-1 hover:underline">
                  <span className="block truncate text-[13px] font-bold">{lib.edition(b.editionId)?.title}</span>
                  <span className="line-clamp-1 text-[13.5px] text-ink-2">{b.label}</span>
                </Link>
                <button type="button" className="flex h-10 w-10 flex-none items-center justify-center rounded-btn text-ink-2 hover:bg-surface-2" onClick={() => lib.coll.bookmarks.remove(b.id)} aria-label={t({ ru: "Удалить закладку", uz: "Xatcho'pni o'chirish" })}>
                  <I.Trash size={16} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Sheet
        open={!!edit}
        onClose={() => setEdit(null)}
        title={t({ ru: "Заметка", uz: "Eslatma" })}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button
              type="button"
              className="btn btn-pri"
              onClick={() => {
                if (edit) lib.coll.notes.update(edit.id, { note: edit.text.trim() || undefined });
                setEdit(null);
              }}
            >
              {t({ ru: "Сохранить", uz: "Saqlash" })}
            </button>
          </>
        }
      >
        <textarea className="field" rows={5} value={edit?.text ?? ""} onChange={(e) => setEdit((x) => (x ? { ...x, text: e.target.value.slice(0, 1000) } : x))} />
      </Sheet>
    </div>
  );
}
