"use client";

import Link from "next/link";
import { useMemo } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import type { Dir } from "@/lib/admin/dir";
import { fmtDayWd, pct } from "@/lib/admin/format";
import type { WorkOff } from "@/lib/data/helpers";
import { DEMO_KEYS, useDemoCollection } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import { CsvButton, useUrlState } from "./client";
import { Badge, EmptyRow, Meter, TD, TDN, TH, Tile } from "./ui";

// Отработки: открытые и закрытые по предметам, учителям, классам; просроченные.
// Класс демо-ученика — общая коллекция DEMO_KEYS.workOffs (учитель закрывает — отчёт меняется).

type By = "subject" | "teacher" | "class";
const BY: Record<By, L> = {
  subject: { ru: "По предметам", uz: "Fanlar bo'yicha" },
  teacher: { ru: "По учителям", uz: "O'qituvchilar bo'yicha" },
  class: { ru: "По классам", uz: "Sinflar bo'yicha" },
};

export default function WorkoffsReport({ mainSeed, others, students, dir, today, root, initial }: { mainSeed: WorkOff[]; others: WorkOff[]; students: Record<string, { name: string; classId: string }>; dir: Dir; today: string; root: string; initial: { by: string } }) {
  const t = useT();
  const main = useDemoCollection<WorkOff>(DEMO_KEYS.workOffs, mainSeed);
  const [f, setF] = useUrlState(initial);
  const by: By = f.by === "teacher" || f.by === "class" ? f.by : "subject";
  const all = useMemo(() => [...main.items, ...others], [main.items, others]);
  const open = all.filter((w) => w.status === "open");
  const overdue = open.filter((w) => w.due < today).sort((a, b) => a.due.localeCompare(b.due));
  const done = all.filter((w) => w.status === "done");
  const key = (w: WorkOff) => (by === "subject" ? w.subjectId : by === "teacher" ? w.teacherId : (students[w.studentId]?.classId ?? ""));
  const label = (k: string) => (by === "subject" ? (dir.subjects[k] ? t(dir.subjects[k].name) : k) : by === "teacher" ? (dir.staff[k] ?? k) : t(dir.classes[k]?.name ?? { ru: k, uz: k }));
  const groups = useMemo(() => {
    const m = new Map<string, { open: number; done: number; overdue: number }>();
    for (const w of all) {
      const k = key(w);
      const g = m.get(k) ?? { open: 0, done: 0, overdue: 0 };
      if (w.status === "done") g.done++;
      else {
        g.open++;
        if (w.due < today) g.overdue++;
      }
      m.set(k, g);
    }
    return [...m.entries()].map(([k, g]) => ({ k, ...g, total: g.open + g.done })).sort((a, b) => b.open - a.open || b.total - a.total);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, by, today]);

  const csv = () => [
    [t(BY[by]), t({ ru: "Открыто", uz: "Ochiq" }), t({ ru: "Просрочено", uz: "Muddati o'tgan" }), t({ ru: "Закрыто", uz: "Yopilgan" })],
    ...groups.map((g) => [label(g.k), g.open, g.overdue, g.done]),
  ];

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={I.Repeat} tone="pri" value={all.length} label={t({ ru: "Отработок за четверть", uz: "Chorakdagi qayta topshirishlar" })} />
        <Tile icon={I.Clock} tone={open.length ? "acc" : "muted"} value={open.length} label={t({ ru: "Открыты", uz: "Ochiq" })} />
        <Tile icon={I.Alert} tone={overdue.length ? "bad" : "good"} value={overdue.length} label={t({ ru: "Просрочены", uz: "Muddati o'tgan" })} />
        <Tile icon={I.CheckCircle} tone="good" value={pct(all.length ? (done.length / all.length) * 100 : 100, 0)} label={t({ ru: "Закрыто", uz: "Yopilgan" })} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="card min-w-0 overflow-hidden">
          <div className="card-pad flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="tabs-row" role="tablist">
              {(Object.keys(BY) as By[]).map((k) => (
                <button key={k} type="button" role="tab" aria-selected={by === k} className="tab" onClick={() => setF({ by: k === "subject" ? "" : k })}>
                  {t(BY[k])}
                </button>
              ))}
            </div>
            <CsvButton filename={`workoffs-${by}.csv`} rows={csv} />
          </div>
          <div className="max-h-[560px] overflow-auto">
            <table className="w-full border-collapse text-[14px]">
              <thead className="sticky top-0 bg-surface">
                <tr>
                  <th className={TH}>{t(by === "subject" ? { ru: "Предмет", uz: "Fan" } : by === "teacher" ? { ru: "Учитель", uz: "O'qituvchi" } : { ru: "Класс", uz: "Sinf" })}</th>
                  <th className={`${TH} text-right`}>{t({ ru: "Открыто", uz: "Ochiq" })}</th>
                  <th className={`${TH} text-right`}>{t({ ru: "Просрочено", uz: "Muddati o'tgan" })}</th>
                  <th className={`${TH} text-right`}>{t({ ru: "Закрыто", uz: "Yopilgan" })}</th>
                  <th className={`${TH} w-[28%] min-w-[7rem]`}>{t({ ru: "Доля закрытых", uz: "Yopilganlar ulushi" })}</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => (
                  <tr key={g.k}>
                    <td className={`${TD} font-semibold`}>{by === "teacher" && g.k ? <Link href={`${root}/staff/${g.k}`} className="hover:underline">{label(g.k)}</Link> : label(g.k)}</td>
                    <td className={TDN}>{g.open}</td>
                    <td className={`${TDN} ${g.overdue ? "font-bold text-bad" : ""}`}>{g.overdue}</td>
                    <td className={TDN}>{g.done}</td>
                    <td className={TD}>
                      <Meter value={(g.done / Math.max(1, g.total)) * 100} label={pct((g.done / Math.max(1, g.total)) * 100, 0)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card card-pad min-w-0">
          <h2 className="mb-3 mt-0 flex items-center gap-2 text-[15px] font-bold text-ink-2">
            <span className="text-bad">
              <I.Alert size={17} />
            </span>
            {t({ ru: "Просроченные", uz: "Muddati o'tganlar" })}
          </h2>
          {overdue.length ? (
            <ul className="m-0 grid grid-cols-1 list-none gap-1.5 p-0">
              {overdue.slice(0, 25).map((w) => (
                <li key={w.id} className="rounded-field bg-surface-2 px-3 py-2 text-[14px]">
                  <span className="flex flex-wrap items-center gap-x-2">
                    <Link href={`${root}/students/${w.studentId}`} className="font-semibold hover:underline">
                      {students[w.studentId]?.name ?? w.studentId}
                    </Link>
                    <span className="text-[12.5px] font-bold text-muted">{t(dir.classes[students[w.studentId]?.classId ?? ""]?.name ?? { ru: "", uz: "" })}</span>
                    <Badge tone="bad">{t({ ru: `срок ${fmtDayWd("ru", w.due, true)}`, uz: `muddat ${fmtDayWd("uz", w.due, true)}` })}</Badge>
                  </span>
                  <span className="block truncate text-[13px] text-muted">
                    {dir.subjects[w.subjectId] ? t(dir.subjects[w.subjectId].name) : w.subjectId} · {w.reason === "absent" ? t({ ru: "пропуск", uz: "qoldirilgan dars" }) : t({ ru: "низкая оценка", uz: "past baho" })} · {dir.staff[w.teacherId] ?? ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyRow>{t({ ru: "Просроченных отработок нет.", uz: "Muddati o'tgan qayta topshirishlar yo'q." })}</EmptyRow>
          )}
          {overdue.length > 25 && <p className="mb-0 mt-2 text-[13px] text-muted">{t({ ru: `и ещё ${overdue.length - 25}`, uz: `va yana ${overdue.length - 25} ta` })}</p>}
          <p className="mb-0 mt-3 text-[12.5px] text-muted">{t({ ru: "Отработку назначает и закрывает учитель предмета.", uz: "Qayta topshirishni fan o'qituvchisi belgilaydi va yopadi." })}</p>
        </section>
      </div>
    </>
  );
}
