"use client";

import Form from "next/form";
import Link from "next/link";
import { useMemo } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay } from "@/lib/i18n";
import { holdState, isOpen, overdueDays } from "@/lib/library/logic";
import { Cover } from "../Cover";
import { useLib } from "../LibraryProvider";
import { deskHref, LoanDue, ReaderLink, Section, Tile } from "./common";

// Обзор библиотекаря: что произошло сегодня, что ждёт действий (брони к выдаче, должники, заявки), популярное.

export function DeskOverview() {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const today = lib.today;

  const open = lib.loans.filter(isOpen);
  const issuedToday = lib.loans.filter((l) => l.issued === today).length;
  const returnedToday = lib.loans.filter((l) => l.returned === today).length;
  const overdue = open.filter((l) => overdueDays(l, today) > 0).sort((a, b) => a.due.localeCompare(b.due));
  const dueSoon = open.filter((l) => l.due >= today && l.due <= addDaysIso(today, 2));
  const ready = lib.holds.filter((h) => holdState(h, today) === "ready").sort((a, b) => (a.readyUntil ?? "").localeCompare(b.readyUntil ?? ""));
  const waiting = lib.holds.filter((h) => holdState(h, today) === "waiting");
  const pending = lib.suggestions.filter((s) => s.status === "pending");
  const readersWithBooks = new Set(open.map((l) => l.readerId)).size;

  const popular = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of lib.loans) if (l.issued >= addDaysIso(today, -60)) m.set(l.editionId, (m.get(l.editionId) ?? 0) + 1);
    for (const h of lib.holds) if (h.created >= addDaysIso(today, -60)) m.set(h.editionId, (m.get(h.editionId) ?? 0) + 1);
    return [...m.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id, n]) => ({ e: lib.edition(id), n }))
      .filter((x): x is { e: NonNullable<typeof x.e>; n: number } => !!x.e);
  }, [lib, today]);

  return (
    <>
      <Form action={deskHref(base, "/circulation")} className="mb-6 flex gap-2" role="search">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{t({ ru: "Найти читателя", uz: "Kitobxonni topish" })}</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <I.Scan size={18} />
          </span>
          <input name="q" type="search" maxLength={60} className="field !pl-10" placeholder={t({ ru: "Код билета, фамилия или класс", uz: "Chipta kodi, familiya yoki sinf" })} />
        </label>
        <button type="submit" className="btn btn-pri flex-none">
          {t({ ru: "К выдаче", uz: "Berishga" })}
        </button>
      </Form>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label={t({ ru: "Выдано сегодня", uz: "Bugun berildi" })} value={issuedToday} hint={t({ ru: `принято: ${returnedToday}`, uz: `qabul qilindi: ${returnedToday}` })} href={deskHref(base, "/circulation")} icon={I.Scan} />
        <Tile label={t({ ru: "На руках", uz: "Qo'lda" })} value={open.length} hint={t({ ru: `у ${readersWithBooks} читателей`, uz: `${readersWithBooks} kitobxonda` })} href={deskHref(base, "/books")} icon={I.Book} />
        <Tile label={t({ ru: "Просрочено", uz: "Muddati o'tgan" })} value={overdue.length} tone={overdue.length ? "bad" : "good"} hint={t({ ru: `сдать в ближайшие 2 дня: ${dueSoon.length}`, uz: `2 kun ichida qaytarish: ${dueSoon.length}` })} href={deskHref(base, "/overdue")} icon={I.Alert} />
        <Tile label={t({ ru: "Брони", uz: "Bronlar" })} value={ready.length} tone={ready.length ? "warn" : "ink"} hint={t({ ru: `готовы к выдаче; в очереди: ${waiting.length}`, uz: `berishga tayyor; navbatda: ${waiting.length}` })} href={deskHref(base, "/circulation")} icon={I.Clock} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Section title={t({ ru: "Отложено на полке выдачи", uz: "Berish javonida kutmoqda" })} icon={I.Clock} href={deskHref(base, "/circulation")} more={t({ ru: "Выдача", uz: "Berish" })}>
          {ready.length ? (
            <ul>
              {ready.slice(0, 6).map((h) => {
                const e = lib.edition(h.editionId);
                const last = h.readyUntil === today;
                return (
                  <li key={h.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-0 first:pt-0">
                    {e && <Cover book={e} size="xs" />}
                    <div className="min-w-0 flex-1 text-[14px]">
                      <div className="truncate font-bold">{e?.title}</div>
                      <div className="truncate text-[13px]">
                        <ReaderLink reader={lib.reader(h.readerId)} />
                      </div>
                    </div>
                    <span className={`chip flex-none ${last ? "bg-bad-soft text-bad" : "bg-surface-2 text-ink-2"}`}>
                      {last ? t({ ru: "последний день", uz: "oxirgi kun" }) : t({ ru: `до ${fmtDay(lang, h.readyUntil ?? today, true)}`, uz: `${fmtDay(lang, h.readyUntil ?? today, true)}gacha` })}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[14px] text-muted">{t({ ru: "Отложенных книг нет.", uz: "Ajratilgan kitoblar yo'q." })}</p>
          )}
        </Section>

        <Section title={t({ ru: "Дольше всех не сдают", uz: "Eng uzoq qaytarilmaganlar" })} icon={I.Alert} href={deskHref(base, "/overdue")} more={t({ ru: "Все должники", uz: "Barcha qarzdorlar" })}>
          {overdue.length ? (
            <ul>
              {overdue.slice(0, 6).map((l) => {
                const e = lib.edition(l.editionId);
                return (
                  <li key={l.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-0 first:pt-0">
                    <div className="min-w-0 flex-1 text-[14px]">
                      <div className="truncate">
                        <ReaderLink reader={lib.reader(l.readerId)} />
                      </div>
                      <div className="truncate text-[13px] text-muted">
                        {e?.title} · {l.copyId}
                      </div>
                    </div>
                    <LoanDue loan={l} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[14px] text-muted">{t({ ru: "Просрочек нет.", uz: "Kechikishlar yo'q." })}</p>
          )}
        </Section>

        <Section title={t({ ru: "Заявки и материалы на проверку", uz: "Tekshirish uchun takliflar va materiallar" })} icon={I.Inbox} href={deskHref(base, "/review")} more={t({ ru: "Проверка", uz: "Tekshirish" })}>
          {pending.length ? (
            <ul>
              {pending.slice(0, 5).map((s) => (
                <li key={s.id} className="flex items-start gap-3 border-t border-line py-2.5 first:border-0 first:pt-0">
                  <span className={`chip flex-none ${s.kind === "upload" ? "bg-pri-soft text-pri-text" : "bg-surface-2 text-ink-2"}`}>{s.kind === "upload" ? t({ ru: "Материал", uz: "Material" }) : t({ ru: "Заявка", uz: "Taklif" })}</span>
                  <div className="min-w-0 flex-1 text-[14px]">
                    <div className="truncate font-bold">{s.title}</div>
                    <div className="truncate text-[13px] text-muted">
                      {s.fromName} · {fmtDay(lang, s.created, true)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-muted">{t({ ru: "Новых заявок нет.", uz: "Yangi takliflar yo'q." })}</p>
          )}
        </Section>

        <Section title={t({ ru: "Популярно за два месяца", uz: "Ikki oyda mashhur" })} icon={I.Star} href={deskHref(base, "/stats")} more={t({ ru: "Статистика", uz: "Statistika" })}>
          <ol>
            {popular.map(({ e, n }, i) => {
              const a = lib.avail(e.id);
              return (
                <li key={e.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-0 first:pt-0">
                  <span className="w-5 flex-none text-right text-[13px] font-bold tabular-nums text-muted">{i + 1}</span>
                  <Link href={deskHref(base, `/books/${e.id}`)} className="min-w-0 flex-1 text-[14px] hover:underline">
                    <span className="block truncate font-bold">{e.title}</span>
                    <span className="block truncate text-[13px] text-muted">{e.authors.join(", ")}</span>
                  </Link>
                  <span className="flex-none text-right text-[12.5px] text-muted">
                    {t({ ru: `${n} выдач и броней`, uz: `${n} ta berish va bron` })}
                    <br />
                    {a.waiting ? <span className="font-semibold text-warn">{t({ ru: `очередь ${a.waiting}`, uz: `navbat ${a.waiting}` })}</span> : t({ ru: `свободно ${a.available} из ${a.total}`, uz: `${a.total} tadan ${a.available} bo'sh` })}
                  </span>
                </li>
              );
            })}
          </ol>
        </Section>
      </div>
    </>
  );
}

function addDaysIso(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
