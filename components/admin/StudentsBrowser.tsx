"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import { norm, num, pct } from "@/lib/admin/format";
import { RISK_LABEL, type RiskReason } from "@/lib/admin/school";
import type { L } from "@/lib/i18n";
import { CsvButton, Select, useUrlState } from "./client";
import { useStudentPatches } from "./store";
import { Avatar, Badge, EmptyRow, TD, TDN, TH } from "./ui";

// Список учеников школы: поиск и фильтры (в адресе), таблица на компьютере и карточки на телефоне.

export interface StudentLite {
  id: string;
  firstName: string;
  lastName: string;
  classId: string;
  avg: number | null;
  attendance: number;
  telegram: boolean;
  risk: RiskReason[];
  login: string;
}

export type StudentFilters = { q: string; class: string; tg: string; risk: string };

const PAGE = 60;

export default function StudentsBrowser({ rows, classes, root, initial }: { rows: StudentLite[]; classes: { id: string; name: L; grade: number }[]; root: string; initial: StudentFilters }) {
  const t = useT();
  const [f, setF] = useUrlState<StudentFilters>(initial);
  const [patches] = useStudentPatches();
  const [limit, setLimit] = useState(PAGE);
  const className = (id: string) => t(classes.find((c) => c.id === id)?.name ?? { ru: id, uz: id });

  // Демо-правки: перевод в другой класс, Telegram, блокировка, импортированные ученики.
  const all = useMemo(() => {
    const out: (StudentLite & { blocked?: boolean; imported?: boolean })[] = rows.map((r) => {
      const p = patches[r.id];
      return p ? { ...r, classId: p.classId ?? r.classId, telegram: p.telegram ?? r.telegram, blocked: p.blocked } : r;
    });
    for (const p of Object.values(patches)) {
      if (!p.imported || !p.firstName || !p.lastName || !p.classId) continue;
      out.push({ id: p.id, firstName: p.firstName, lastName: p.lastName, classId: p.classId, avg: null, attendance: 100, telegram: false, risk: [], login: "", imported: true, blocked: p.blocked });
    }
    return out;
  }, [rows, patches]);

  const list = useMemo(() => {
    const q = norm(f.q);
    return all
      .filter((s) => !f.class || (f.class.startsWith("g") ? classes.find((c) => c.id === s.classId)?.grade === Number(f.class.slice(1)) : s.classId === f.class))
      .filter((s) => !f.tg || (f.tg === "yes" ? s.telegram : !s.telegram))
      .filter((s) => !f.risk || s.risk.length > 0)
      .filter((s) => !q || norm(`${s.lastName} ${s.firstName} ${s.firstName} ${s.login}`).includes(q))
      .sort((a, b) => {
        const ca = classes.findIndex((c) => c.id === a.classId);
        const cb = classes.findIndex((c) => c.id === b.classId);
        return ca - cb || a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName);
      });
  }, [all, f, classes]);

  const grades = [...new Set(classes.map((c) => c.grade))];
  const shown = list.slice(0, limit);
  const filtered = !!(f.q || f.class || f.tg || f.risk);
  const csv = () => [
    [t({ ru: "Фамилия", uz: "Familiya" }), t({ ru: "Имя", uz: "Ism" }), t({ ru: "Класс", uz: "Sinf" }), t({ ru: "Логин", uz: "Login" }), t({ ru: "Средний балл", uz: "O'rtacha baho" }), t({ ru: "Посещаемость, %", uz: "Davomat, %" }), "Telegram", t({ ru: "Зона риска", uz: "Xavf guruhi" })],
    ...list.map((s) => [s.lastName, s.firstName, className(s.classId), s.login, num(s.avg), num(s.attendance, 1), s.telegram ? "+" : "", s.risk.map((r) => t(RISK_LABEL[r])).join(", ")]),
  ];

  return (
    <>
      <div className="card card-pad mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
        <label className="relative block sm:col-span-2 lg:col-span-1">
          <span className="sr-only">{t({ ru: "Поиск", uz: "Qidiruv" })}</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <I.Search size={18} />
          </span>
          <input
            className="field pl-10"
            value={f.q}
            onChange={(e) => {
              setF({ q: e.target.value });
              setLimit(PAGE);
            }}
            placeholder={t({ ru: "Фамилия, имя или логин", uz: "Familiya, ism yoki login" })}
            type="search"
          />
        </label>
        <Select value={f.class} onChange={(v) => (setF({ class: v }), setLimit(PAGE))} ariaLabel={t({ ru: "Класс", uz: "Sinf" })}>
          <option value="">{t({ ru: "Все классы", uz: "Barcha sinflar" })}</option>
          {grades.map((g) => (
            <optgroup key={g} label={t({ ru: `${g} классы`, uz: `${g}-sinflar` })}>
              <option value={`g${g}`}>{t({ ru: `Вся параллель ${g}`, uz: `Butun ${g}-parallel` })}</option>
              {classes
                .filter((c) => c.grade === g)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(c.name)}
                  </option>
                ))}
            </optgroup>
          ))}
        </Select>
        <Select value={f.tg} onChange={(v) => (setF({ tg: v }), setLimit(PAGE))} ariaLabel="Telegram">
          <option value="">{t({ ru: "Telegram: все", uz: "Telegram: hammasi" })}</option>
          <option value="yes">{t({ ru: "Telegram привязан", uz: "Telegram ulangan" })}</option>
          <option value="no">{t({ ru: "Telegram не привязан", uz: "Telegram ulanmagan" })}</option>
        </Select>
        <label className="flex min-h-[44px] items-center gap-2.5 rounded-field border border-line-2 px-3 text-[14.5px] font-semibold">
          <input type="checkbox" className="h-5 w-5 accent-[var(--pri)]" checked={f.risk === "1"} onChange={(e) => (setF({ risk: e.target.checked ? "1" : "" }), setLimit(PAGE))} />
          {t({ ru: "Только в зоне риска", uz: "Faqat xavf guruhi" })}
        </label>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[14px] text-muted">
          {t({ ru: `Найдено: ${list.length} из ${all.length}`, uz: `Topildi: ${all.length} tadan ${list.length} ta` })}
          {filtered && (
            <button className="ml-3 font-semibold text-pri-text hover:underline" onClick={() => setF({ q: "", class: "", tg: "", risk: "" })}>
              {t({ ru: "Сбросить фильтры", uz: "Filtrlarni tozalash" })}
            </button>
          )}
        </div>
        <CsvButton filename="students.csv" rows={csv} label={t({ ru: "Скачать CSV", uz: "CSV yuklab olish" })} />
      </div>

      {!list.length ? (
        <EmptyRow icon={I.Search}>{t({ ru: "Никого не нашли. Измените поиск или фильтры.", uz: "Hech kim topilmadi. Qidiruv yoki filtrlarni o'zgartiring." })}</EmptyRow>
      ) : (
        <>
          {/* Компьютер: таблица */}
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr>
                  <th className={TH}>{t({ ru: "Ученик", uz: "O'quvchi" })}</th>
                  <th className={TH}>{t({ ru: "Класс", uz: "Sinf" })}</th>
                  <th className={`${TH} text-right`}>{t({ ru: "Средний", uz: "O'rtacha" })}</th>
                  <th className={`${TH} text-right`}>{t({ ru: "Посещаемость", uz: "Davomat" })}</th>
                  <th className={TH}>Telegram</th>
                  <th className={TH}>{t({ ru: "Внимание", uz: "Diqqat" })}</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((s) => (
                  <tr key={s.id} className="hover:bg-surface-2">
                    <td className={TD}>
                      <Link href={`${root}/students/${s.id}`} className="flex items-center gap-3">
                        <Avatar name={`${s.firstName} ${s.lastName}`} size={32} />
                        <span className="min-w-0">
                          <span className="block font-semibold text-ink hover:underline">
                            {s.lastName} {s.firstName}
                          </span>
                          <span className="block text-[12.5px] text-muted">{s.login || t({ ru: "новый, без входа", uz: "yangi, kirishsiz" })}</span>
                        </span>
                      </Link>
                    </td>
                    <td className={`${TD} font-semibold`}>{className(s.classId)}</td>
                    <td className={TDN}>{num(s.avg)}</td>
                    <td className={TDN}>{pct(s.attendance)}</td>
                    <td className={TD}>{s.telegram ? <Badge tone="good">{t({ ru: "привязан", uz: "ulangan" })}</Badge> : <Badge>{t({ ru: "нет", uz: "yo'q" })}</Badge>}</td>
                    <td className={TD}>
                      <span className="flex flex-wrap gap-1">
                        {s.blocked && <Badge tone="bad">{t({ ru: "Заблокирован", uz: "Bloklangan" })}</Badge>}
                        {s.imported && <Badge tone="acc">{t({ ru: "Импорт", uz: "Import" })}</Badge>}
                        {s.risk.map((r) => (
                          <Badge key={r} tone="warn">
                            {t(RISK_LABEL[r])}
                          </Badge>
                        ))}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Телефон: карточки */}
          <ul className="m-0 grid grid-cols-1 list-none gap-2 p-0 md:hidden">
            {shown.map((s) => (
              <li key={s.id}>
                <Link href={`${root}/students/${s.id}`} className="card flex items-start gap-3 p-3.5">
                  <Avatar name={`${s.firstName} ${s.lastName}`} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[15px] font-semibold text-ink">
                        {s.lastName} {s.firstName}
                      </span>
                      <span className="flex-none text-[14px] font-bold">{className(s.classId)}</span>
                    </span>
                    <span className="block text-[13px] text-muted">
                      {t({ ru: "средний", uz: "o'rtacha" })} {num(s.avg)} · {pct(s.attendance)} · {s.telegram ? "Telegram" : t({ ru: "без Telegram", uz: "Telegramsiz" })}
                    </span>
                    {(s.risk.length > 0 || s.blocked || s.imported) && (
                      <span className="mt-1.5 flex flex-wrap gap-1">
                        {s.blocked && <Badge tone="bad">{t({ ru: "Заблокирован", uz: "Bloklangan" })}</Badge>}
                        {s.imported && <Badge tone="acc">{t({ ru: "Импорт", uz: "Import" })}</Badge>}
                        {s.risk.map((r) => (
                          <Badge key={r} tone="warn">
                            {t(RISK_LABEL[r])}
                          </Badge>
                        ))}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          {list.length > limit && (
            <div className="mt-4 flex justify-center">
              <button className="btn btn-sec" onClick={() => setLimit((n) => n + PAGE * 2)}>
                {t({ ru: `Показать ещё (${list.length - limit})`, uz: `Yana ko'rsatish (${list.length - limit})` })}
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
