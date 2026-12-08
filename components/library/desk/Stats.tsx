"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay } from "@/lib/i18n";
import { monthOf } from "@/lib/library/logic";
import { fold } from "@/lib/library/search";
import { useLib } from "../LibraryProvider";
import { deskHref, Tile } from "./common";

// Статистика: выдачи по месяцам, самые читаемые книги, читатели по классам, поиски без результата
// (что докупить), чтение онлайн. Графики — простые полосы на токенах темы, у каждого есть таблица.

const MON: Record<"ru" | "uz", string[]> = {
  ru: ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
  uz: ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"],
};

export function Stats() {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const st = lib.seed.stats;
  const [asTable, setAsTable] = useState(false);
  const seedLoanIds = useMemo(() => new Set(lib.seed.loans.map((l) => l.id)), [lib.seed.loans]);

  // Выдачи этого браузера (демо) добавляем к текущему месяцу.
  const months = useMemo(() => {
    const extra = new Map<string, number>();
    for (const l of lib.loans) if (!seedLoanIds.has(l.id)) extra.set(monthOf(l.issued), (extra.get(monthOf(l.issued)) ?? 0) + 1);
    return (st?.months ?? []).map((m) => ({ ...m, issued: m.issued + (extra.get(m.month) ?? 0) }));
  }, [st, lib.loans, seedLoanIds]);

  const misses = useMemo(() => {
    const m = new Map<string, { q: string; n: number; last: string }>();
    for (const s of lib.seed.searches) m.set(fold(s.q), { ...s });
    for (const [q, v] of Object.entries(lib.searchLog)) {
      const k = fold(q);
      const prev = m.get(k);
      m.set(k, prev ? { q: prev.q, n: prev.n + v.n, last: v.last > prev.last ? v.last : prev.last } : { q, n: v.n, last: v.last });
    }
    return [...m.values()].sort((a, b) => b.n - a.n || b.last.localeCompare(a.last)).slice(0, 12);
  }, [lib.seed.searches, lib.searchLog]);

  if (!st) return null;
  const yearStart = `${Number(lib.today.slice(5, 7)) >= 9 ? lib.today.slice(0, 4) : Number(lib.today.slice(0, 4)) - 1}-09`;
  const yearIssued = months.filter((m) => m.month >= yearStart).reduce((s, m) => s + m.issued, 0);
  const students = st.byClass.reduce((s, c) => s + c.students, 0);
  const readers = st.byClass.reduce((s, c) => s + c.readers, 0);
  const minutes = st.eOpens.reduce((s, e) => s + e.minutes, 0);
  const max = Math.max(1, ...months.map((m) => m.issued));
  const peak = months.reduce((a, b) => (b.issued > a.issued ? b : a), months[0]);
  const cur = months[months.length - 1];
  const topMax = Math.max(1, ...st.top.map((x) => x.n));
  const classes = [...st.byClass]
    .map((c) => ({ ...c, rate: c.students ? c.readers / c.students : 0, cls: lib.seed.classes.find((x) => x.id === c.classId) }))
    .sort((a, b) => b.rate - a.rate);
  const mLabel = (m: string) => `${MON[lang][Number(m.slice(5)) - 1]}${m.endsWith("-01") ? ` ${m.slice(2, 4)}` : ""}`;

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label={t({ ru: "Выдач с сентября", uz: "Sentyabrdan beri berildi" })} value={yearIssued} />
        <Tile label={t({ ru: "Читают бумажные книги", uz: "Qog'oz kitob o'qiydi" })} value={`${Math.round((readers / Math.max(1, students)) * 100)}%`} hint={t({ ru: `${readers} из ${students} учеников`, uz: `${students} tadan ${readers} o'quvchi` })} />
        <Tile label={t({ ru: "Чтение онлайн", uz: "Onlayn o'qish" })} value={`${Math.round(minutes / 60)} ${t({ ru: "ч", uz: "soat" })}`} hint={t({ ru: `${st.eOpens.length} материалов`, uz: `${st.eOpens.length} ta material` })} />
        <Tile label={t({ ru: "Искали и не нашли", uz: "Qidirib topilmadi" })} value={misses.reduce((s, m) => s + m.n, 0)} tone="warn" hint={t({ ru: `${misses.length} разных запросов`, uz: `${misses.length} xil so'rov` })} />
      </div>

      <section className="card card-pad mb-5" aria-labelledby="st-months">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="st-months" className="text-[16px] font-bold">
              {t({ ru: "Выдачи по месяцам", uz: "Oylar bo'yicha berish" })}
            </h2>
            <p className="text-[13px] text-muted">{t({ ru: "Летом библиотека выдаёт только учебники на следующий год.", uz: "Yozda kutubxona faqat keyingi yil darsliklarini beradi." })}</p>
          </div>
          <button type="button" className="btn btn-ghost !min-h-10 !px-3 text-[13.5px]" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>
            {asTable ? t({ ru: "Показать график", uz: "Grafikni ko'rsatish" }) : t({ ru: "Показать таблицей", uz: "Jadval ko'rinishida" })}
          </button>
        </div>
        {asTable ? (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[320px] text-left text-[13.5px]">
              <thead className="border-b border-line text-[12px] font-bold uppercase tracking-wider text-muted">
                <tr>
                  <th className="py-2">{t({ ru: "Месяц", uz: "Oy" })}</th>
                  <th className="py-2 text-right">{t({ ru: "Выдано", uz: "Berildi" })}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {months.map((m) => (
                  <tr key={m.month}>
                    <td className="py-1.5">
                      {MON[lang][Number(m.month.slice(5)) - 1]} {m.month.slice(0, 4)}
                    </td>
                    <td className="py-1.5 text-right tabular-nums">{m.issued}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="relative" role="img" aria-label={t({ ru: `Выдачи по месяцам: больше всего в ${mLabel(peak.month)} — ${peak.issued}`, uz: `Oylar bo'yicha berish: eng ko'pi ${mLabel(peak.month)} — ${peak.issued}` })}>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[180px] border-b border-line" aria-hidden="true">
              <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-line" />
            </div>
            <ul className="relative flex h-[204px] items-end gap-1 sm:gap-2" aria-hidden="true">
              {months.map((m) => {
                const h = Math.max(2, Math.round((m.issued / max) * 172));
                const label = m === peak || m === cur;
                return (
                  <li key={m.month} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={`${MON[lang][Number(m.month.slice(5)) - 1]} ${m.month.slice(0, 4)}: ${m.issued}`}>
                    <span className={`mb-1 text-[11.5px] font-bold tabular-nums ${label ? "text-ink" : "text-transparent group-hover:text-ink"}`}>{m.issued}</span>
                    <span className={`w-full max-w-[44px] rounded-t-[4px] ${m === cur ? "bg-acc" : "bg-pri"} group-hover:opacity-80`} style={{ height: h }} />
                    <span className="mt-1.5 h-4 text-[11px] text-muted">{mLabel(m.month)}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-[12px] text-muted">{t({ ru: `Текущий месяц выделен; ${MON.ru[Number(cur.month.slice(5)) - 1]} ещё идёт.`, uz: `Joriy oy ajratilgan; ${MON.uz[Number(cur.month.slice(5)) - 1]} hali davom etmoqda.` })}</p>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="card card-pad min-w-0" aria-labelledby="st-top">
          <h2 id="st-top" className="mb-3 text-[16px] font-bold">
            {t({ ru: "Самые читаемые в этом учебном году", uz: "Bu o'quv yilida eng ko'p o'qilganlar" })}
          </h2>
          <ol className="flex flex-col gap-2.5">
            {st.top.slice(0, 10).map((x, i) => {
              const e = lib.edition(x.editionId);
              if (!e) return null;
              return (
                <li key={x.editionId} className="grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-2.5">
                  <span className="text-right text-[12.5px] font-bold tabular-nums text-muted">{i + 1}</span>
                  <div className="min-w-0">
                    <Link href={deskHref(base, `/books/${e.id}`)} className="block truncate text-[13.5px] font-semibold hover:underline">
                      {e.title}
                    </Link>
                    <div className="mt-1 h-2 w-full rounded-full bg-surface-2" aria-hidden="true">
                      <div className="h-2 rounded-full bg-pri" style={{ width: `${(x.n / topMax) * 100}%` }} />
                    </div>
                  </div>
                  <span className="text-[13px] font-bold tabular-nums">{x.n}</span>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="card card-pad min-w-0" aria-labelledby="st-classes">
          <h2 id="st-classes" className="mb-1 text-[16px] font-bold">
            {t({ ru: "Кто читает: доля учеников с книгами", uz: "Kim o'qiydi: kitob olgan o'quvchilar ulushi" })}
          </h2>
          <p className="mb-3 text-[13px] text-muted">{t({ ru: "С сентября; брали хотя бы одну книгу.", uz: "Sentyabrdan beri; kamida bitta kitob olgan." })}</p>
          <ul className="flex max-h-[420px] flex-col gap-2 overflow-y-auto pr-1">
            {classes.map((c) => (
              <li key={c.classId} className="grid grid-cols-[52px_minmax(0,1fr)_92px] items-center gap-x-2.5 text-[13px]">
                <Link href={deskHref(base, `/overdue?class=${c.classId}`)} className="font-bold hover:underline">
                  {c.cls ? t(c.cls.name) : c.classId}
                </Link>
                <div className="h-2 w-full rounded-full bg-surface-2" aria-hidden="true">
                  <div className={`h-2 rounded-full ${c.rate < 0.4 ? "bg-warn" : "bg-pri"}`} style={{ width: `${c.rate * 100}%` }} />
                </div>
                <span className="text-right tabular-nums">
                  <b>{Math.round(c.rate * 100)}%</b> <span className="text-muted">{t({ ru: `${c.loans} выд.`, uz: `${c.loans} ta` })}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12px] text-muted">{t({ ru: "Меньше 40% — отмечено: стоит поговорить с классным руководителем или дать список чтения.", uz: "40% dan kam — belgilangan: sinf rahbari bilan gaplashish yoki o'qish ro'yxati berish kerak." })}</p>
        </section>

        <section className="card card-pad min-w-0" aria-labelledby="st-miss">
          <h2 id="st-miss" className="mb-1 text-[16px] font-bold">
            {t({ ru: "Искали, но не нашли", uz: "Qidirishdi, lekin topilmadi" })}
          </h2>
          <p className="mb-3 text-[13px] text-muted">{t({ ru: "Запросы учеников в каталоге без результата — подсказка, что докупить.", uz: "Katalogda natija bermagan o'quvchi so'rovlari — nima sotib olish kerakligiga ishora." })}</p>
          {misses.length ? (
            <table className="w-full text-left text-[13.5px]">
              <thead className="border-b border-line text-[12px] font-bold uppercase tracking-wider text-muted">
                <tr>
                  <th className="py-2">{t({ ru: "Запрос", uz: "So'rov" })}</th>
                  <th className="py-2 text-right">{t({ ru: "Раз", uz: "Marta" })}</th>
                  <th className="py-2 text-right">{t({ ru: "Последний", uz: "Oxirgi" })}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {misses.map((m) => (
                  <tr key={m.q}>
                    <td className="py-1.5 pr-2 font-semibold">{m.q}</td>
                    <td className="py-1.5 text-right tabular-nums">{m.n}</td>
                    <td className="py-1.5 text-right text-muted">{fmtDay(lang, m.last, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-[14px] text-muted">{t({ ru: "Пусто.", uz: "Bo'sh." })}</p>
          )}
        </section>

        <section className="card card-pad min-w-0" aria-labelledby="st-online">
          <h2 id="st-online" className="mb-3 text-[16px] font-bold">
            {t({ ru: "Электронные материалы", uz: "Elektron materiallar" })}
          </h2>
          <table className="w-full text-left text-[13.5px]">
            <thead className="border-b border-line text-[12px] font-bold uppercase tracking-wider text-muted">
              <tr>
                <th className="py-2">{t({ ru: "Материал", uz: "Material" })}</th>
                <th className="py-2 text-right">{t({ ru: "Читателей", uz: "O'quvchilar" })}</th>
                <th className="py-2 text-right">{t({ ru: "Часов", uz: "Soat" })}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {[...st.eOpens]
                .sort((a, b) => b.readers - a.readers)
                .map((x) => (
                  <tr key={x.editionId}>
                    <td className="py-1.5 pr-2">
                      <Link href={deskHref(base, `/books/${x.editionId}`)} className="line-clamp-1 font-semibold hover:underline">
                        {lib.edition(x.editionId)?.title}
                      </Link>
                    </td>
                    <td className="py-1.5 text-right tabular-nums">{x.readers}</td>
                    <td className="py-1.5 text-right tabular-nums">{String(Math.round(x.minutes / 6) / 10).replace(".", ",")}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
