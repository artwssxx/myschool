"use client";

import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDayWd, norm } from "@/lib/admin/format";
import type { AuditEntry } from "@/lib/admin/seed";
import type { L } from "@/lib/i18n";
import { CsvButton, Select, useAudit, useUrlState } from "./client";
import { Avatar, Badge, EmptyRow } from "./ui";

// Журнал действий: демо-записи школы и собственные действия в этом браузере (useAudit).

export const AREA: Record<AuditEntry["area"], L> = {
  timetable: { ru: "Расписание", uz: "Jadval" },
  changes: { ru: "Замены", uz: "Almashtirishlar" },
  people: { ru: "Люди", uz: "Odamlar" },
  roles: { ru: "Роли и доступ", uz: "Rollar va kirish" },
  news: { ru: "Новости", uz: "Yangiliklar" },
  excuses: { ru: "Справки", uz: "Arizalar" },
  settings: { ru: "Настройки", uz: "Sozlamalar" },
  import: { ru: "Импорт", uz: "Import" },
  exams: { ru: "Контрольные", uz: "Nazorat ishlari" },
  ai: { ru: "ИИ", uz: "AI" },
  knowledge: { ru: "База знаний", uz: "Bilimlar bazasi" },
  feedback: { ru: "Обратная связь", uz: "Fikr-mulohaza" },
  classes: { ru: "Классы", uz: "Sinflar" },
  terms: { ru: "Четверти и звонки", uz: "Choraklar" },
  subjects: { ru: "Предметы", uz: "Fanlar" },
};
const ROLE: Record<AuditEntry["role"], L> = {
  director: { ru: "директор", uz: "direktor" },
  deputy: { ru: "завуч", uz: "direktor o'rinbosari" },
  teacher: { ru: "учитель", uz: "o'qituvchi" },
  system: { ru: "система", uz: "tizim" },
};

export default function AuditLog({ seed, initial }: { seed: AuditEntry[]; initial: { area: string; q: string; who: string } }) {
  const t = useT();
  const { lang } = useSchool();
  const { log } = useAudit();
  const [f, setF] = useUrlState(initial);
  const [limit, setLimit] = useState(50);
  const own = new Set(log.map((x) => x.id));
  const all = useMemo(() => [...log, ...seed].sort((a, b) => b.at.localeCompare(a.at)), [log, seed]);
  const q = norm(f.q);
  const list = all
    .filter((x) => !f.area || x.area === f.area)
    .filter((x) => !f.who || (f.who === "me" ? own.has(x.id) : x.role === f.who))
    .filter((x) => !q || norm(`${x.actor} ${x.text.ru} ${x.text.uz}`).includes(q));
  const csv = () => [[t({ ru: "Время", uz: "Vaqt" }), t({ ru: "Кто", uz: "Kim" }), t({ ru: "Роль", uz: "Rol" }), t({ ru: "Раздел", uz: "Bo'lim" }), t({ ru: "Действие", uz: "Harakat" })], ...list.map((x) => [x.at.replace("T", " "), x.actor, t(ROLE[x.role]), t(AREA[x.area]), t(x.text)])];
  let lastDay = "";
  return (
    <>
      <div className="card card-pad mb-4 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[13rem] flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <I.Search size={18} />
          </span>
          <input className="field pl-10" value={f.q} onChange={(e) => setF({ q: e.target.value })} placeholder={t({ ru: "Кто или что", uz: "Kim yoki nima" })} aria-label={t({ ru: "Поиск", uz: "Qidiruv" })} />
        </label>
        <Select value={f.area} onChange={(v) => setF({ area: v })} ariaLabel={t({ ru: "Раздел", uz: "Bo'lim" })} className="w-full sm:w-[13rem]">
          <option value="">{t({ ru: "Все разделы", uz: "Barcha bo'limlar" })}</option>
          {(Object.keys(AREA) as AuditEntry["area"][]).map((k) => (
            <option key={k} value={k}>
              {t(AREA[k])}
            </option>
          ))}
        </Select>
        <Select value={f.who} onChange={(v) => setF({ who: v })} ariaLabel={t({ ru: "Кто", uz: "Kim" })} className="w-full sm:w-[13rem]">
          <option value="">{t({ ru: "Все", uz: "Barchasi" })}</option>
          <option value="me">{t({ ru: "Мои действия (демо)", uz: "Mening harakatlarim (demo)" })}</option>
          {(Object.keys(ROLE) as AuditEntry["role"][]).map((k) => (
            <option key={k} value={k}>
              {t(ROLE[k])}
            </option>
          ))}
        </Select>
        <CsvButton filename="audit.csv" rows={csv} />
      </div>
      {list.length ? (
        <section className="card card-pad">
          <ul className="m-0 grid grid-cols-1 list-none p-0">
            {list.slice(0, limit).map((x) => {
              const day = x.at.slice(0, 10);
              const head = day !== lastDay;
              lastDay = day;
              return (
                <li key={x.id}>
                  {head && <div className="pb-1.5 pt-3 text-[12.5px] font-bold uppercase tracking-wide text-muted first:pt-0">{fmtDayWd(lang, day)}</div>}
                  <div className="flex items-start gap-3 border-b border-line py-2.5 last:border-0">
                    <span className="w-11 flex-none pt-0.5 text-[13px] tabular-nums text-muted">{x.at.slice(11, 16)}</span>
                    <Avatar name={x.actor} size={30} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] text-ink">{t(x.text)}</span>
                      <span className="block text-[12.5px] text-muted">
                        {x.actor} · {t(ROLE[x.role])}
                      </span>
                    </span>
                    <span className="hidden flex-none sm:block">
                      <Badge tone={own.has(x.id) ? "acc" : "muted"}>{own.has(x.id) ? t({ ru: "вы", uz: "siz" }) : t(AREA[x.area])}</Badge>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
          {list.length > limit && (
            <div className="mt-3 flex justify-center">
              <button type="button" className="btn btn-sec" onClick={() => setLimit((n) => n + 50)}>
                {t({ ru: `Показать ещё (${list.length - limit})`, uz: `Yana ko'rsatish (${list.length - limit})` })}
              </button>
            </div>
          )}
        </section>
      ) : (
        <EmptyRow icon={I.History}>{t({ ru: "Записей нет.", uz: "Yozuvlar yo'q." })}</EmptyRow>
      )}
    </>
  );
}
