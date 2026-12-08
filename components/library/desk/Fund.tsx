"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { BOOK_LANGS, BOOK_TYPES, LANG_LABEL, LANG_SHORT, TYPE_LABEL } from "@/lib/library/labels";
import { toCsvRow } from "@/lib/library/csv";
import { searchCatalog } from "@/lib/library/search";
import type { BookLang, BookType, Edition } from "@/lib/library/types";
import { downloadText, replaceQuery } from "../bits";
import { Cover } from "../Cover";
import { useLib } from "../LibraryProvider";
import { deskHref } from "./common";

// Фонд: таблица изданий с поиском и фильтрами (в адресе), выгрузка CSV, переход к карточке издания.

export type FundStatus = "all" | "free" | "none" | "queue" | "lost" | "hidden" | "online";
export interface FundInit {
  q: string;
  type: BookType | "";
  lang: BookLang | "";
  subject: string;
  status: FundStatus;
  sort: "title" | "new" | "busy";
}

const STATUS_LABEL: Record<FundStatus, { ru: string; uz: string }> = {
  all: { ru: "Все", uz: "Hammasi" },
  free: { ru: "Есть на полке", uz: "Javonda bor" },
  none: { ru: "Нет свободных", uz: "Bo'sh nusxa yo'q" },
  queue: { ru: "С очередью", uz: "Navbatli" },
  lost: { ru: "С утерянными", uz: "Yo'qolganlari bor" },
  hidden: { ru: "Скрытые", uz: "Yashirilgan" },
  online: { ru: "Только онлайн", uz: "Faqat onlayn" },
};

export function FundTable({ init }: { init: FundInit }) {
  const { base } = useSchool();
  const t = useT();
  const lib = useLib();
  const [f, setF] = useState<FundInit>(init);
  const set = (patch: Partial<FundInit>) => {
    const next = { ...f, ...patch };
    setF(next);
    replaceQuery({ q: next.q, type: next.type, lang: next.lang, subject: next.subject, status: next.status === "all" ? "" : next.status, sort: next.sort === "title" ? "" : next.sort });
  };

  const stats = useMemo(() => {
    const m = new Map<string, { ok: number; lost: number; off: number }>();
    for (const c of lib.copies) {
      const s = m.get(c.editionId) ?? { ok: 0, lost: 0, off: 0 };
      if (c.status === "ok") s.ok++;
      else if (c.status === "lost") s.lost++;
      else s.off++;
      m.set(c.editionId, s);
    }
    return m;
  }, [lib.copies]);

  const rows = useMemo(() => {
    let list = searchCatalog(lib.editions, { q: f.q, type: f.type || undefined, lang: f.lang || undefined, subject: f.subject || undefined, includeHidden: true }, f.q ? "relevance" : "title", { subjectNames: lib.subjectNames });
    list = list.filter((e) => {
      const a = lib.avail(e.id);
      const s = stats.get(e.id);
      switch (f.status) {
        case "free":
          return a.available > 0;
        case "none":
          return !!e.inv && a.available <= 0;
        case "queue":
          return a.waiting > 0;
        case "lost":
          return (s?.lost ?? 0) > 0;
        case "hidden":
          return !!e.hidden;
        case "online":
          return !e.inv;
        default:
          return true;
      }
    });
    if (f.sort === "new") list = [...list].sort((a, b) => b.added.localeCompare(a.added));
    if (f.sort === "busy") list = [...list].sort((a, b) => lib.avail(b.id).onLoan + lib.avail(b.id).waiting - (lib.avail(a.id).onLoan + lib.avail(a.id).waiting));
    return list;
  }, [lib, f, stats]);

  const totals = useMemo(() => {
    let copies = 0;
    let onLoan = 0;
    let lost = 0;
    for (const e of rows) {
      copies += stats.get(e.id)?.ok ?? 0;
      lost += stats.get(e.id)?.lost ?? 0;
      onLoan += lib.avail(e.id).onLoan;
    }
    return { copies, onLoan, lost };
  }, [rows, stats, lib]);

  const exportCsv = () => {
    const head = ["Название", "Авторы", "Год", "Издательство", "ISBN", "Язык", "Тип", "Предметы", "Классы", "Полка", "В фонде", "На руках", "Утеряно"];
    const lines = [toCsvRow(head)];
    for (const e of rows) {
      const s = stats.get(e.id);
      lines.push(
        toCsvRow([
          e.title,
          e.authors.join(", "),
          e.year,
          e.publisher,
          e.isbn,
          e.lang,
          e.type,
          e.subjectIds.map((id) => lib.subject(id)?.name.ru ?? id).join(", "),
          e.grades.length ? `${Math.min(...e.grades)}-${Math.max(...e.grades)}` : "",
          e.shelf,
          s?.ok ?? 0,
          lib.avail(e.id).onLoan,
          s?.lost ?? 0,
        ]),
      );
    }
    downloadText(`fond-${lib.seed.prefix.toLowerCase()}-${lib.today}.csv`, "﻿" + lines.join("\n"), "text/csv");
  };

  const activeCount = [f.type, f.lang, f.subject, f.status !== "all" ? f.status : ""].filter(Boolean).length;

  return (
    <>
      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{t({ ru: "Поиск по фонду", uz: "Fonddan qidirish" })}</span>
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
              <I.Search size={18} />
            </span>
            <input type="search" value={f.q} onChange={(e) => set({ q: e.target.value.slice(0, 80) })} className="field !pl-10" placeholder={t({ ru: "Название, автор, ISBN, тема", uz: "Nomi, muallif, ISBN, mavzu" })} />
          </label>
          <div className="flex gap-2">
            <Link href={deskHref(base, "/books/new")} className="btn btn-pri flex-1 sm:flex-none">
              <I.Plus size={16} />
              {t({ ru: "Издание", uz: "Nashr" })}
            </Link>
            <Link href={deskHref(base, "/books/import")} className="btn btn-sec flex-1 sm:flex-none">
              <I.Upload size={16} />
              {t({ ru: "Импорт", uz: "Import" })}
            </Link>
            <button type="button" className="btn btn-sec flex-1 sm:flex-none" onClick={exportCsv}>
              <I.Download size={16} />
              CSV
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Select label={t({ ru: "Тип", uz: "Tur" })} value={f.type} onChange={(v) => set({ type: v as BookType | "" })} options={[["", t({ ru: "Все типы", uz: "Barcha turlar" })], ...BOOK_TYPES.map((x) => [x, t(TYPE_LABEL[x])] as [string, string])]} />
          <Select label={t({ ru: "Язык", uz: "Til" })} value={f.lang} onChange={(v) => set({ lang: v as BookLang | "" })} options={[["", t({ ru: "Все языки", uz: "Barcha tillar" })], ...BOOK_LANGS.map((x) => [x, t(LANG_LABEL[x])] as [string, string])]} />
          <Select label={t({ ru: "Предмет", uz: "Fan" })} value={f.subject} onChange={(v) => set({ subject: v })} options={[["", t({ ru: "Все предметы", uz: "Barcha fanlar" })], ...lib.seed.subjects.map((s) => [s.id, t(s.name)] as [string, string])]} />
          <Select label={t({ ru: "Наличие", uz: "Mavjudlik" })} value={f.status} onChange={(v) => set({ status: v as FundStatus })} options={(Object.keys(STATUS_LABEL) as FundStatus[]).map((k) => [k, t(STATUS_LABEL[k])])} />
          <Select
            label={t({ ru: "Сортировка", uz: "Saralash" })}
            value={f.sort}
            onChange={(v) => set({ sort: v as FundInit["sort"] })}
            options={[
              ["title", t({ ru: "По названию", uz: "Nomi bo'yicha" })],
              ["new", t({ ru: "Сначала новые", uz: "Avval yangilari" })],
              ["busy", t({ ru: "Самые востребованные", uz: "Eng talabgir" })],
            ]}
          />
          {activeCount > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => set({ type: "", lang: "", subject: "", status: "all" })}>
              {t({ ru: "Сбросить", uz: "Tozalash" })}
            </button>
          )}
        </div>
        <div className="text-[13.5px] text-muted" aria-live="polite">
          {t({
            ru: `Изданий: ${rows.length} · экземпляров: ${totals.copies} · на руках: ${totals.onLoan} · утеряно: ${totals.lost}`,
            uz: `Nashrlar: ${rows.length} · nusxalar: ${totals.copies} · qo'lda: ${totals.onLoan} · yo'qolgan: ${totals.lost}`,
          })}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="card card-pad text-[14.5px] text-muted">{t({ ru: "Ничего не найдено. Измените запрос или фильтры.", uz: "Hech narsa topilmadi. So'rov yoki filtrlarni o'zgartiring." })}</div>
      ) : (
        <>
          {/* Телефон: список карточек */}
          <ul className="card divide-y divide-line md:hidden">
            {rows.map((e) => (
              <li key={e.id}>
                <Link href={deskHref(base, `/books/${e.id}`)} className="flex gap-3 p-3.5">
                  <Cover book={e} size="xs" />
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 text-[14.5px] font-bold leading-snug">{e.title}</div>
                    <div className="truncate text-[12.5px] text-muted">
                      {e.authors.join(", ")}
                      {e.year ? `, ${e.year}` : ""}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Counts e={e} stats={stats.get(e.id)} />
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {/* Компьютер: таблица */}
          <div className="card relative hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] text-left text-[13.5px]">
              <thead className="border-b border-line text-[12px] font-bold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">{t({ ru: "Издание", uz: "Nashr" })}</th>
                  <th className="px-3 py-3">{t({ ru: "Тип", uz: "Tur" })}</th>
                  <th className="px-3 py-3">{t({ ru: "Полка", uz: "Javon" })}</th>
                  <th className="px-3 py-3 text-right">{t({ ru: "Экз.", uz: "Nusxa" })}</th>
                  <th className="px-3 py-3 text-right">{t({ ru: "Свободно", uz: "Bo'sh" })}</th>
                  <th className="px-3 py-3 text-right">{t({ ru: "На руках", uz: "Qo'lda" })}</th>
                  <th className="px-3 py-3 text-right">{t({ ru: "Очередь", uz: "Navbat" })}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((e) => {
                  const a = lib.avail(e.id);
                  const s = stats.get(e.id);
                  return (
                    <tr key={e.id} className="hover:bg-surface-2">
                      <td className="px-4 py-2.5">
                        <Link href={deskHref(base, `/books/${e.id}`)} className="flex items-center gap-3">
                          <Cover book={e} size="xs" />
                          <span className="min-w-0">
                            <span className="line-clamp-1 font-bold hover:underline">{e.title}</span>
                            <span className="line-clamp-1 text-[12.5px] text-muted">
                              {e.authors.join(", ")}
                              {e.year ? `, ${e.year}` : ""}
                              {e.hidden ? t({ ru: " · скрыто", uz: " · yashirilgan" }) : ""}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-ink-2">
                        {t(TYPE_LABEL[e.type])} · {LANG_SHORT[e.lang]}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-ink-2">{e.shelf || "—"}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {e.inv ? (s?.ok ?? 0) : <span className="text-muted">{t({ ru: "онлайн", uz: "onlayn" })}</span>}
                        {s?.lost ? <span className="ml-1 text-bad">−{s.lost}</span> : null}
                      </td>
                      <td className={`px-3 py-2.5 text-right font-bold tabular-nums ${e.inv && a.available <= 0 ? "text-bad" : "text-good"}`}>{e.inv ? Math.max(0, a.available) : ""}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{e.inv ? a.onLoan : ""}</td>
                      <td className={`px-3 py-2.5 text-right tabular-nums ${a.waiting ? "font-bold text-warn" : "text-muted"}`}>{a.waiting || ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

function Counts({ e, stats }: { e: Edition; stats?: { ok: number; lost: number; off: number } }) {
  const t = useT();
  const lib = useLib();
  const a = lib.avail(e.id);
  if (!e.inv) return <span className="chip bg-pri-soft text-pri-text">{t({ ru: "Онлайн", uz: "Onlayn" })}</span>;
  return (
    <>
      <span className={`chip ${a.available > 0 ? "bg-good-soft text-good" : "bg-bad-soft text-bad"}`}>{t({ ru: `свободно ${Math.max(0, a.available)} из ${stats?.ok ?? 0}`, uz: `${stats?.ok ?? 0} tadan ${Math.max(0, a.available)} bo'sh` })}</span>
      {a.waiting > 0 && <span className="chip bg-warn-soft text-warn">{t({ ru: `очередь ${a.waiting}`, uz: `navbat ${a.waiting}` })}</span>}
      <span className="chip bg-surface-2 font-mono text-ink-2">{e.shelf}</span>
    </>
  );
}

export function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="min-w-0">
      <span className="sr-only">{label}</span>
      <select className="field !min-h-10 !py-2 text-[14px] sm:!w-auto" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}
