"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay } from "@/lib/i18n";
import { canIssue, dueDateFor, holdState, isOpen, MAX_RENEWALS, overdueDays, queuePosition } from "@/lib/library/logic";
import { normInv, searchCatalog, searchReaders } from "@/lib/library/search";
import type { Edition, Loan, Reader } from "@/lib/library/types";
import { isCardCode } from "@/lib/student/card";
import { replaceQuery, useFlash } from "../bits";
import { Cover } from "../Cover";
import { useLib } from "../LibraryProvider";
import { RENEW_REASON } from "../student/LoanItem";
import { deskHref, ISSUE_ERROR, LoanDue, ReaderLink } from "./common";

// Выдача и возврат: найти читателя (код билета со сканера, фамилия, класс), выдать по инвентарному номеру
// или по названию, принять книгу, продлить, выдать отложенную бронь. Читатель — в адресе (?reader=).

const MAX_ON_HAND = 5;

export function Circulation({ initReader, initQuery }: { initReader?: string; initQuery?: string }) {
  const t = useT();
  const lib = useLib();
  const [flashNode, flash] = useFlash();
  const [readerId, setReaderId] = useState<string | undefined>(initReader && lib.reader(initReader) ? initReader : undefined);
  const [q, setQ] = useState(initQuery ?? "");
  const found = useMemo(() => (q.trim() ? searchReaders(lib.seed.readers, q, 12) : []), [q, lib.seed.readers]);
  const reader = readerId ? lib.reader(readerId) : undefined;
  const qRef = useRef<HTMLInputElement>(null);

  const pick = (r: Reader | undefined) => {
    setReaderId(r?.id);
    setQ("");
    replaceQuery({ reader: r?.id, q: undefined });
  };

  // Код билета со сканера: сразу открываем читателя.
  useEffect(() => {
    if (isCardCode(q) && found.length === 1) pick(found[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, found]);

  return (
    <>
      {flashNode}
      <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="card card-pad" aria-labelledby="c-reader">
          <h2 id="c-reader" className="mb-2 flex items-center gap-2 text-[15px] font-bold">
            <I.User size={17} />
            {t({ ru: "Читатель", uz: "Kitobxon" })}
          </h2>
          {reader ? (
            <ReaderHead reader={reader} onClear={() => pick(undefined)} />
          ) : (
            <>
              <label className="relative block">
                <span className="sr-only">{t({ ru: "Код билета, фамилия или класс", uz: "Chipta kodi, familiya yoki sinf" })}</span>
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                  <I.Scan size={18} />
                </span>
                <input
                  ref={qRef}
                  autoFocus
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value.slice(0, 60))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && found.length >= 1) pick(found[0]);
                  }}
                  className="field !pl-10"
                  placeholder={t({ ru: "Отсканируйте билет или введите фамилию, класс", uz: "Chiptani skanerlang yoki familiya, sinfni kiriting" })}
                />
              </label>
              {q.trim() && (
                <ul className="mt-2 max-h-[340px] overflow-y-auto" aria-label={t({ ru: "Найденные читатели", uz: "Topilgan kitobxonlar" })}>
                  {found.length ? (
                    found.map((r) => {
                      const on = lib.loans.filter((l) => l.readerId === r.id && isOpen(l));
                      const late = on.some((l) => overdueDays(l, lib.today) > 0);
                      return (
                        <li key={r.id}>
                          <button type="button" onClick={() => pick(r)} className="flex min-h-11 w-full items-center gap-3 rounded-btn px-2 py-1.5 text-left hover:bg-surface-2">
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[14.5px] font-bold">{r.name}</span>
                              <span className="block truncate text-[12.5px] text-muted">
                                {t(r.className)} · <span className="font-mono">{r.card}</span>
                              </span>
                            </span>
                            {on.length > 0 && <span className={`chip flex-none ${late ? "bg-bad-soft text-bad" : "bg-surface-2 text-ink-2"}`}>{t({ ru: `на руках ${on.length}`, uz: `qo'lda ${on.length}` })}</span>}
                          </button>
                        </li>
                      );
                    })
                  ) : (
                    <li className="px-2 py-2 text-[14px] text-muted">
                      {isCardCode(q) ? t({ ru: "Билет не из этой школы или ученик выбыл.", uz: "Chipta bu maktabniki emas yoki o'quvchi ketgan." }) : t({ ru: "Никого не нашли. Проверьте фамилию или класс («7-Б»).", uz: "Hech kim topilmadi. Familiya yoki sinfni tekshiring («7-B»)." })}
                    </li>
                  )}
                </ul>
              )}
              {!q.trim() && <p className="mt-2 text-[13px] text-muted">{t({ ru: "Сканер QR вводит код билета сам — читатель откроется сразу.", uz: "QR skaner chipta kodini o'zi kiritadi — kitobxon darhol ochiladi." })}</p>}
            </>
          )}
        </section>
        <QuickReturn flash={flash} />
      </div>

      {reader ? <ReaderDesk reader={reader} flash={flash} /> : <NoReader flash={flash} onPick={pick} />}
    </>
  );
}

function ReaderHead({ reader, onClear }: { reader: Reader; onClear: () => void }) {
  const t = useT();
  const lib = useLib();
  const cls = lib.seed.classes.find((c) => c.id === reader.classId);
  return (
    <div className="flex flex-wrap items-start gap-3">
      <div className="min-w-0 flex-1">
        <div className="text-[19px] font-bold leading-tight">{reader.name}</div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-muted">
          <span>{t(reader.className)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{reader.card}</span>
          {cls?.curator && (
            <>
              <span aria-hidden="true">·</span>
              <span>{t({ ru: `кл. рук. ${cls.curator}`, uz: `sinf rahbari ${cls.curator}` })}</span>
            </>
          )}
        </div>
        <div className="mt-1.5">
          {reader.telegram ? (
            <span className="chip bg-pri-soft text-pri-text">
              <I.Telegram size={13} />
              {t({ ru: "Telegram подключён", uz: "Telegram ulangan" })}
            </span>
          ) : (
            <span className="chip bg-surface-2 text-muted">{t({ ru: "Без Telegram", uz: "Telegramsiz" })}</span>
          )}
        </div>
      </div>
      <button type="button" className="btn btn-sec flex-none" onClick={onClear}>
        <I.Swap size={16} />
        {t({ ru: "Другой читатель", uz: "Boshqa kitobxon" })}
      </button>
    </div>
  );
}

/** Принять книгу по инвентарному номеру — без поиска читателя. */
function QuickReturn({ flash }: { flash: (m: string, tone?: "good" | "bad" | "warn") => void }) {
  const t = useT();
  const lib = useLib();
  const [inv, setInv] = useState("");
  const [last, setLast] = useState<{ loan: Loan; next?: string } | null>(null);
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const id = normInv(inv, lib.seed.prefix);
    if (!id) return;
    const loan = lib.loans.find((l) => l.copyId === id && isOpen(l));
    if (!loan) {
      const copy = lib.copies.find((c) => c.id === id);
      flash(copy ? t({ ru: `${id} не числится на руках`, uz: `${id} qo'lda deb hisoblanmaydi` }) : t(ISSUE_ERROR.noCopy), "warn");
      return;
    }
    const before = new Set(lib.holds.filter((h) => h.editionId === loan.editionId && holdState(h, lib.today) === "ready").map((h) => h.id));
    lib.act.returnLoan(loan.id);
    setInv("");
    setLast({ loan, next: before.size ? undefined : "check" });
    const late = overdueDays(loan, lib.today);
    flash(
      late > 0
        ? t({ ru: `Принято с опозданием на ${late} дн.: ${lib.edition(loan.editionId)?.title}`, uz: `${late} kun kechikib qabul qilindi: ${lib.edition(loan.editionId)?.title}` })
        : t({ ru: `Принято: ${lib.edition(loan.editionId)?.title}`, uz: `Qabul qilindi: ${lib.edition(loan.editionId)?.title}` }),
      late > 0 ? "warn" : "good",
    );
  };
  // Если на книгу была очередь, после возврата первый в ней получает готовую бронь.
  const nextHold = last ? lib.holds.find((h) => h.editionId === last.loan.editionId && holdState(h, lib.today) === "ready" && h.readyUntil && h.closed === undefined && h.created <= lib.today && lib.reader(h.readerId)) : undefined;
  return (
    <section className="card card-pad" aria-labelledby="c-return">
      <h2 id="c-return" className="mb-2 flex items-center gap-2 text-[15px] font-bold">
        <I.Inbox size={17} />
        {t({ ru: "Быстрый возврат", uz: "Tezkor qaytarish" })}
      </h2>
      <form onSubmit={submit} className="flex gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">{t({ ru: "Инвентарный номер", uz: "Inventar raqami" })}</span>
          <input value={inv} onChange={(e) => setInv(e.target.value.slice(0, 20))} className="field font-mono" placeholder={`${lib.seed.prefix}-00123`} inputMode="text" autoComplete="off" />
        </label>
        <button type="submit" className="btn btn-pri flex-none" disabled={!lib.ready || !inv.trim()}>
          {t({ ru: "Принять", uz: "Qabul qilish" })}
        </button>
      </form>
      {last ? (
        <div className="mt-3 rounded-btn bg-surface-2 p-3 text-[13.5px]">
          <div className="font-bold">{lib.edition(last.loan.editionId)?.title}</div>
          <div className="text-muted">
            {last.loan.copyId} · <ReaderLink reader={lib.reader(last.loan.readerId)} />
          </div>
          {nextHold && (
            <div className="mt-2 flex items-start gap-2 font-semibold text-warn">
              <I.Alert size={16} />
              <span>
                {t({ ru: "Отложите на полку выдачи: бронь для ", uz: "Berish javoniga qo'ying: bron " })}
                <ReaderLink reader={lib.reader(nextHold.readerId)} />
              </span>
            </div>
          )}
        </div>
      ) : (
        <p className="mt-2 text-[13px] text-muted">{t({ ru: "Номер на наклейке книги; можно без нулей и префикса: «318».", uz: "Kitob yorlig'idagi raqam; nol va prefikssiz ham bo'ladi: «318»." })}</p>
      )}
    </section>
  );
}

function ReaderDesk({ reader, flash }: { reader: Reader; flash: (m: string, tone?: "good" | "bad" | "warn") => void }) {
  const { lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const today = lib.today;
  const onHand = lib.loans.filter((l) => l.readerId === reader.id && isOpen(l)).sort((a, b) => a.due.localeCompare(b.due));
  const late = onHand.filter((l) => overdueDays(l, today) > 0);
  const holds = lib.holds.filter((h) => h.readerId === reader.id && ["ready", "waiting"].includes(holdState(h, today)));
  const ready = holds.filter((h) => holdState(h, today) === "ready");
  const waiting = holds.filter((h) => holdState(h, today) === "waiting");
  const history = lib.loans.filter((l) => l.readerId === reader.id && !isOpen(l)).sort((a, b) => (b.returned ?? b.lost ?? "").localeCompare(a.returned ?? a.lost ?? ""));

  const issueHold = (holdId: string) => {
    const r = lib.act.issueHold(holdId);
    if (r.ok && "loan" in r && r.loan) flash(t({ ru: `Выдано до ${fmtDay(lang, r.loan.due)}: ${r.loan.copyId}`, uz: `${fmtDay(lang, r.loan.due)}gacha berildi: ${r.loan.copyId}` }));
    else if (!r.ok) flash(t(ISSUE_ERROR[r.reason]), "bad");
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
      <div className="flex min-w-0 flex-col gap-5">
        {late.length > 0 && (
          <div className="flex items-start gap-3 rounded-card bg-bad-soft p-4 text-[14px] text-bad" role="alert">
            <I.Alert size={18} />
            <span>
              {t({ ru: `Есть просроченные книги (${late.length}). Новую книгу лучше выдать после возврата.`, uz: `Muddati o'tgan kitoblar bor (${late.length}). Yangi kitobni qaytarilgandan keyin bergan ma'qul.` })}
            </span>
          </div>
        )}
        {ready.length > 0 && (
          <section className="card card-pad border-warn" aria-labelledby="c-ready">
            <h2 id="c-ready" className="mb-2 text-[15px] font-bold">
              {t({ ru: "Отложено для читателя", uz: "Kitobxon uchun ajratilgan" })}
            </h2>
            <ul>
              {ready.map((h) => {
                const e = lib.edition(h.editionId);
                return (
                  <li key={h.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-0 first:pt-0">
                    {e && <Cover book={e} size="xs" />}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14.5px] font-bold">{e?.title}</div>
                      <div className="text-[12.5px] text-muted">{t({ ru: `полка ${e?.shelf} · ждёт до ${fmtDay(lang, h.readyUntil ?? today, true)}`, uz: `javon ${e?.shelf} · ${fmtDay(lang, h.readyUntil ?? today, true)}gacha kutadi` })}</div>
                    </div>
                    <button type="button" className="btn btn-pri flex-none" onClick={() => issueHold(h.id)} disabled={!lib.ready}>
                      {t({ ru: "Выдать", uz: "Berish" })}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <IssueBox reader={reader} onHandCount={onHand.length} flash={flash} />

        <section className="card card-pad" aria-labelledby="c-onhand">
          <h2 id="c-onhand" className="mb-2 text-[15px] font-bold">
            {t({ ru: "На руках", uz: "Qo'lida" })} <span className="font-semibold text-muted">{onHand.length}</span>
          </h2>
          {onHand.length ? (
            <ul>
              {onHand.map((l) => (
                <LoanRow key={l.id} loan={l} flash={flash} />
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-muted">{t({ ru: "Книг на руках нет.", uz: "Qo'lida kitob yo'q." })}</p>
          )}
        </section>
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <section className="card card-pad" aria-labelledby="c-queue">
          <h2 id="c-queue" className="mb-2 text-[15px] font-bold">
            {t({ ru: "В очереди", uz: "Navbatda" })}
          </h2>
          {waiting.length ? (
            <ul>
              {waiting.map((h) => {
                const e = lib.edition(h.editionId);
                return (
                  <li key={h.id} className="flex items-center gap-2 border-t border-line py-2 first:border-0 first:pt-0">
                    <div className="min-w-0 flex-1 text-[14px]">
                      <div className="truncate font-bold">{e?.title}</div>
                      <div className="text-[12.5px] text-muted">{t({ ru: `место ${queuePosition(h, lib.holds, today) ?? "—"} · с ${fmtDay(lang, h.created, true)}`, uz: `${queuePosition(h, lib.holds, today) ?? "—"}-o'rin · ${fmtDay(lang, h.created, true)}dan` })}</div>
                    </div>
                    <button type="button" className="btn btn-ghost !min-h-10 flex-none !px-3 text-[13px]" onClick={() => lib.act.cancelHold(h.id)}>
                      {t({ ru: "Снять", uz: "Olib tashlash" })}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[14px] text-muted">{t({ ru: "Нет.", uz: "Yo'q." })}</p>
          )}
        </section>
        <section className="card card-pad" aria-labelledby="c-hist">
          <h2 id="c-hist" className="mb-2 text-[15px] font-bold">
            {t({ ru: "История", uz: "Tarix" })} <span className="font-semibold text-muted">{history.length}</span>
          </h2>
          {history.length ? (
            <ul>
              {history.slice(0, 10).map((l) => (
                <li key={l.id} className="flex items-center gap-2 border-t border-line py-2 text-[13.5px] first:border-0 first:pt-0">
                  <span className="min-w-0 flex-1 truncate">{lib.edition(l.editionId)?.title}</span>
                  <span className="flex-none">
                    <LoanDue loan={l} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-muted">{t({ ru: "Пока пусто.", uz: "Hozircha bo'sh." })}</p>
          )}
        </section>
      </div>
    </div>
  );
}

function LoanRow({ loan, flash }: { loan: Loan; flash: (m: string, tone?: "good" | "bad" | "warn") => void }) {
  const { lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const e = lib.edition(loan.editionId);
  const [confirmLost, setConfirmLost] = useState(false);
  return (
    <li className="border-t border-line py-3 first:border-0 first:pt-0">
      <div className="flex items-start gap-3">
        {e && <Cover book={e} size="xs" />}
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] font-bold leading-snug">{e?.title}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
            <span className="font-mono">{loan.copyId}</span>
            <span>{t({ ru: `выдана ${fmtDay(lang, loan.issued, true)}`, uz: `${fmtDay(lang, loan.issued, true)} berilgan` })}</span>
            {loan.renewals > 0 && <span>{t({ ru: `продлевали ${loan.renewals}/${MAX_RENEWALS}`, uz: `uzaytirilgan ${loan.renewals}/${MAX_RENEWALS}` })}</span>}
            <LoanDue loan={loan} />
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2 pl-[52px]">
        <button
          type="button"
          className="btn btn-pri !min-h-10 !px-3 text-[13.5px]"
          onClick={() => {
            lib.act.returnLoan(loan.id);
            flash(t({ ru: `Принято: ${loan.copyId}`, uz: `Qabul qilindi: ${loan.copyId}` }));
          }}
        >
          {t({ ru: "Принять", uz: "Qabul qilish" })}
        </button>
        <button
          type="button"
          className="btn btn-sec !min-h-10 !px-3 text-[13.5px]"
          onClick={() => {
            const r = lib.act.renew(loan.id, "librarian");
            if (r.ok) flash(t({ ru: `Продлено до ${fmtDay(lang, r.due)}`, uz: `${fmtDay(lang, r.due)}gacha uzaytirildi` }));
            else flash(t(RENEW_REASON[r.reason]), "warn");
          }}
        >
          <I.Repeat size={15} />
          {t({ ru: "Продлить", uz: "Uzaytirish" })}
        </button>
        {confirmLost ? (
          <>
            <button
              type="button"
              className="btn btn-sec !min-h-10 !px-3 text-[13.5px] text-bad"
              onClick={() => {
                lib.act.markLost(loan.id);
                flash(t({ ru: "Отмечено как утерянная — экземпляр снят с выдачи", uz: "Yo'qolgan deb belgilandi — nusxa berishdan olindi" }), "warn");
              }}
            >
              {t({ ru: "Да, утеряна", uz: "Ha, yo'qolgan" })}
            </button>
            <button type="button" className="btn btn-ghost !min-h-10 !px-3 text-[13.5px]" onClick={() => setConfirmLost(false)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-ghost !min-h-10 !px-3 text-[13.5px]" onClick={() => setConfirmLost(true)}>
            {t({ ru: "Утеряна", uz: "Yo'qolgan" })}
          </button>
        )}
      </div>
    </li>
  );
}

/** Выдать книгу: инвентарный номер (сканер штрихкода) или поиск по названию. */
function IssueBox({ reader, onHandCount, flash }: { reader: Reader; onHandCount: number; flash: (m: string, tone?: "good" | "bad" | "warn") => void }) {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const [q, setQ] = useState("");
  const [force, setForce] = useState<string | null>(null);
  const looksInv = /^\s*([a-zа-я]{1,4}[\s-]?)?\d{1,6}\s*$/i.test(q);
  const invId = looksInv ? normInv(q, lib.seed.prefix) : "";
  const state = { copies: lib.copies, loans: lib.loans, holds: lib.holds, editions: lib.editions };
  const invCheck = invId ? canIssue(invId, reader.id, state, lib.today) : null;
  const invCopy = invId ? lib.copies.find((c) => c.id === invId) : undefined;
  const results = useMemo(
    () => (!looksInv && q.trim().length >= 2 ? searchCatalog(lib.editions.filter((e) => e.inv), { q } as never, "relevance", { subjectNames: lib.subjectNames }).slice(0, 6) : []),
    [q, looksInv, lib.editions, lib.subjectNames],
  );

  const freeCopy = (e: Edition) => {
    const busy = new Set(lib.loans.filter(isOpen).map((l) => l.copyId));
    return lib.copies.find((c) => c.editionId === e.id && c.status === "ok" && !busy.has(c.id));
  };

  const doIssue = (copyId: string) => {
    const check = canIssue(copyId, reader.id, state, lib.today);
    if (!check.ok) {
      flash(t(ISSUE_ERROR[check.reason]), "bad");
      return;
    }
    if (check.warning === "reserved" && force !== copyId) {
      setForce(copyId);
      return;
    }
    const r = lib.act.issue(copyId, reader.id);
    if (r.ok && r.loan) {
      flash(t({ ru: `Выдано до ${fmtDay(lang, r.loan.due)}: ${lib.edition(r.loan.editionId)?.title}`, uz: `${fmtDay(lang, r.loan.due)}gacha berildi: ${lib.edition(r.loan.editionId)?.title}` }));
      setQ("");
      setForce(null);
    }
  };

  const dueFor = (e: Edition | undefined) => (e ? dueDateFor(e.type, lib.today, e.readingRoom) : lib.today);

  return (
    <section className="card card-pad" aria-labelledby="c-issue">
      <h2 id="c-issue" className="mb-2 flex items-center gap-2 text-[15px] font-bold">
        <I.Book size={17} />
        {t({ ru: "Выдать книгу", uz: "Kitob berish" })}
      </h2>
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          if (invId && invCheck) doIssue(invId);
          else if (results[0]) {
            const c = freeCopy(results[0]);
            if (c) doIssue(c.id);
          }
        }}
        className="flex gap-2"
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">{t({ ru: "Инвентарный номер или название", uz: "Inventar raqami yoki nomi" })}</span>
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value.slice(0, 80));
              setForce(null);
            }}
            className="field"
            placeholder={t({ ru: "Инвентарный номер или название", uz: "Inventar raqami yoki nomi" })}
            autoComplete="off"
          />
        </label>
        <button type="submit" className="btn btn-pri flex-none" disabled={!lib.ready || !q.trim()}>
          {t({ ru: "Выдать", uz: "Berish" })}
        </button>
      </form>
      {onHandCount >= MAX_ON_HAND && <p className="mt-2 text-[13px] font-semibold text-warn">{t({ ru: `У читателя уже ${onHandCount} книг — по правилам не больше ${MAX_ON_HAND}.`, uz: `Kitobxonda allaqachon ${onHandCount} ta kitob bor — qoida bo'yicha ${MAX_ON_HAND} tadan oshmasin.` })}</p>}

      {invId && (
        <div className="mt-3 rounded-btn bg-surface-2 p-3">
          {invCopy ? (
            <div className="flex items-start gap-3">
              {lib.edition(invCopy.editionId) && <Cover book={lib.edition(invCopy.editionId)!} size="xs" />}
              <div className="min-w-0 flex-1 text-[13.5px]">
                <div className="font-bold">{lib.edition(invCopy.editionId)?.title}</div>
                <div className="text-muted">
                  <span className="font-mono">{invId}</span> · {t({ ru: `полка ${lib.edition(invCopy.editionId)?.shelf}`, uz: `javon ${lib.edition(invCopy.editionId)?.shelf}` })}
                </div>
                {invCheck?.ok ? (
                  <div className="mt-1 font-semibold text-good">{t({ ru: `Можно выдать до ${fmtDay(lang, dueFor(lib.edition(invCopy.editionId)))}`, uz: `${fmtDay(lang, dueFor(lib.edition(invCopy.editionId)))}gacha berish mumkin` })}</div>
                ) : invCheck ? (
                  <div className="mt-1 font-semibold text-bad">{t(ISSUE_ERROR[invCheck.reason])}</div>
                ) : null}
                {invCheck?.ok && invCheck.warning === "reserved" && <div className="mt-1 font-semibold text-warn">{t({ ru: "Все свободные экземпляры отложены для других читателей.", uz: "Barcha bo'sh nusxalar boshqa kitobxonlarga ajratilgan." })}</div>}
              </div>
            </div>
          ) : (
            <div className="text-[13.5px] font-semibold text-bad">{t(ISSUE_ERROR.noCopy)}</div>
          )}
        </div>
      )}

      {results.length > 0 && (
        <ul className="mt-3">
          {results.map((e) => {
            const a = lib.avail(e.id);
            const c = freeCopy(e);
            const mine = lib.holds.some((h) => h.editionId === e.id && h.readerId === reader.id && holdState(h, lib.today) === "ready");
            const can = !!c && !e.readingRoom && (a.available > 0 || mine);
            return (
              <li key={e.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-0">
                <Cover book={e} size="xs" />
                <div className="min-w-0 flex-1 text-[13.5px]">
                  <Link href={deskHref(base, `/books/${e.id}`)} className="line-clamp-1 font-bold hover:underline">
                    {e.title}
                  </Link>
                  <div className="truncate text-muted">
                    {e.authors.join(", ")} · {t({ ru: `полка ${e.shelf}`, uz: `javon ${e.shelf}` })} · {t({ ru: `свободно ${Math.max(0, a.available)} из ${a.total}`, uz: `${a.total} tadan ${Math.max(0, a.available)} bo'sh` })}
                    {a.waiting ? t({ ru: `, очередь ${a.waiting}`, uz: `, navbat ${a.waiting}` }) : ""}
                  </div>
                </div>
                {can ? (
                  <button type="button" className="btn btn-sec !min-h-10 flex-none !px-3 text-[13.5px]" onClick={() => doIssue(c!.id)}>
                    {c!.id}
                  </button>
                ) : e.readingRoom ? (
                  <span className="chip flex-none bg-surface-2 text-muted">{t({ ru: "Читальный зал", uz: "O'quv zali" })}</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-ghost !min-h-10 flex-none !px-3 text-[13px]"
                    onClick={() => {
                      const r = lib.act.hold(e.id, reader.id);
                      flash(r.ok ? t({ ru: "Поставили в очередь", uz: "Navbatga qo'yildi" }) : t({ ru: "Уже в очереди или книга у читателя", uz: "Allaqachon navbatda yoki kitob kitobxonda" }), r.ok ? "good" : "warn");
                    }}
                  >
                    {t({ ru: "В очередь", uz: "Navbatga" })}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {force && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-btn bg-warn-soft p-3 text-[13.5px] text-warn" role="alert">
          <span className="min-w-0 flex-1 font-semibold">{t({ ru: "Этот экземпляр отложен для другого читателя по брони. Всё равно выдать?", uz: "Bu nusxa bron bo'yicha boshqa kitobxonga ajratilgan. Baribir berilsinmi?" })}</span>
          <button type="button" className="btn btn-sec !min-h-10 !px-3" onClick={() => doIssue(force)}>
            {t({ ru: "Выдать", uz: "Berish" })}
          </button>
          <button type="button" className="btn btn-ghost !min-h-10 !px-3" onClick={() => setForce(null)}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
        </div>
      )}
    </section>
  );
}

/** Без выбранного читателя: брони к выдаче и сегодняшние операции. */
function NoReader({ flash, onPick }: { flash: (m: string, tone?: "good" | "bad" | "warn") => void; onPick: (r: Reader) => void }) {
  const { lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const ready = lib.holds.filter((h) => holdState(h, lib.today) === "ready").sort((a, b) => (a.readyUntil ?? "").localeCompare(b.readyUntil ?? ""));
  const todayOps = lib.loans
    .filter((l) => l.issued === lib.today || l.returned === lib.today)
    .sort((a, b) => b.id.localeCompare(a.id))
    .slice(0, 12);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card card-pad">
        <h2 className="mb-2 text-[15px] font-bold">
          {t({ ru: "Брони к выдаче", uz: "Berishga tayyor bronlar" })} <span className="font-semibold text-muted">{ready.length}</span>
        </h2>
        {ready.length ? (
          <ul>
            {ready.map((h) => {
              const e = lib.edition(h.editionId);
              const r = lib.reader(h.readerId);
              return (
                <li key={h.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-0 first:pt-0">
                  {e && <Cover book={e} size="xs" />}
                  <div className="min-w-0 flex-1 text-[13.5px]">
                    <div className="truncate font-bold">{e?.title}</div>
                    <button type="button" className="truncate text-left hover:underline" onClick={() => r && onPick(r)}>
                      {r?.name}
                      <span className="text-muted">, {r ? t(r.className) : ""}</span>
                    </button>
                    <div className="text-[12px] text-muted">{t({ ru: `ждёт до ${fmtDay(lang, h.readyUntil ?? lib.today, true)}`, uz: `${fmtDay(lang, h.readyUntil ?? lib.today, true)}gacha kutadi` })}</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sec !min-h-10 flex-none !px-3 text-[13.5px]"
                    onClick={() => {
                      const res = lib.act.issueHold(h.id);
                      if (res.ok && "loan" in res && res.loan) flash(t({ ru: `Выдано: ${e?.title} — ${r?.name}`, uz: `Berildi: ${e?.title} — ${r?.name}` }));
                      else if (!res.ok) flash(t(ISSUE_ERROR[res.reason]), "bad");
                    }}
                  >
                    {t({ ru: "Выдать", uz: "Berish" })}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[14px] text-muted">{t({ ru: "Нет готовых броней.", uz: "Tayyor bronlar yo'q." })}</p>
        )}
      </section>
      <section className="card card-pad">
        <h2 className="mb-2 text-[15px] font-bold">{t({ ru: "Сегодня", uz: "Bugun" })}</h2>
        {todayOps.length ? (
          <ul>
            {todayOps.map((l) => (
              <li key={l.id} className="flex items-center gap-2 border-t border-line py-2 text-[13.5px] first:border-0 first:pt-0">
                <span className={`chip flex-none ${l.returned === lib.today ? "bg-good-soft text-good" : "bg-pri-soft text-pri-text"}`}>{l.returned === lib.today ? t({ ru: "Возврат", uz: "Qaytarish" }) : t({ ru: "Выдача", uz: "Berish" })}</span>
                <span className="min-w-0 flex-1 truncate">{lib.edition(l.editionId)?.title}</span>
                <span className="min-w-0 max-w-[45%] truncate text-muted">{lib.reader(l.readerId)?.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-muted">{t({ ru: "Сегодня ещё не было выдач и возвратов.", uz: "Bugun hali berish va qaytarishlar bo'lmagan." })}</p>
        )}
      </section>
    </div>
  );
}
