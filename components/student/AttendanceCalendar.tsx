import { addDays, dayOffReason, HOLIDAYS, lessonsOn, weekdayOf, type SchoolData } from "@/lib/data/helpers";
import { fmtDay, tr, WEEKDAYS_SHORT, type L, type Lang } from "@/lib/i18n";
import type { AttCounts } from "./attendance";
import { fmtMonth } from "./format";

// Календарь четверти: по дню — был ли пропуск, по уважительной ли причине, опоздание.

type Kind = "ok" | "absent" | "excused" | "late" | "holiday" | "future" | "off";

const CELL: Record<Kind, string> = {
  ok: "bg-good-soft text-good",
  absent: "bg-bad-soft text-bad font-extrabold",
  excused: "bg-surface-2 text-ink font-extrabold ring-1 ring-inset ring-line-2",
  late: "bg-warn-soft text-warn font-extrabold",
  holiday: "text-acc-text font-bold ring-1 ring-inset ring-acc",
  future: "text-ink-2 ring-1 ring-inset ring-line",
  off: "text-muted opacity-50",
};

export const LEGEND: { kind: Kind; label: L }[] = [
  { kind: "ok", label: { ru: "Без пропусков", uz: "Qoldirilmagan" } },
  { kind: "absent", label: { ru: "Пропуск без причины", uz: "Sababsiz" } },
  { kind: "excused", label: { ru: "Уважительная причина", uz: "Sababli" } },
  { kind: "late", label: { ru: "Опоздание", uz: "Kechikish" } },
  { kind: "holiday", label: { ru: "Праздник", uz: "Bayram" } },
];

export default function AttendanceCalendar({ data, lang, from, to, weekDays, byDate }: { data: SchoolData; lang: Lang; from: string; to: string; weekDays: number; byDate: Map<string, AttCounts> }) {
  const today = data.today;
  // Месяцы, в которых в четверти были или будут уроки.
  const months: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if ((lessonsOn(data, d).length || HOLIDAYS[d]) && !months.includes(d.slice(0, 7))) months.push(d.slice(0, 7));
  }

  const kindOf = (d: string): Kind => {
    const inRange = d >= from && d <= to;
    if (!inRange) return "off";
    if (HOLIDAYS[d] && weekdayOf(d) < weekDays) return "holiday";
    if (!lessonsOn(data, d).length) return "off";
    if (d > today) return "future";
    const c = byDate.get(d);
    if (!c || !c.held) return "future";
    if (c.absent) return "absent";
    if (c.excused) return "excused";
    if (c.late) return "late";
    return "ok";
  };

  const titleOf = (d: string, k: Kind): string => {
    const day = fmtDay(lang, d);
    if (k === "holiday") return `${day}: ${tr(lang, dayOffReason(d) ?? { ru: "", uz: "" })}`;
    const c = byDate.get(d);
    if (!c || (k !== "absent" && k !== "excused" && k !== "late")) return day;
    const parts: string[] = [];
    if (c.absent) parts.push(tr(lang, { ru: `без причины: ${c.absent}`, uz: `sababsiz: ${c.absent}` }));
    if (c.excused) parts.push(tr(lang, { ru: `уважительная: ${c.excused}`, uz: `sababli: ${c.excused}` }));
    if (c.late) parts.push(tr(lang, { ru: `опоздание: ${c.late}`, uz: `kechikish: ${c.late}` }));
    return `${day}: ${parts.join(", ")}`;
  };

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-1">
      {months.map((m) => {
        const first = `${m}-01`;
        const lead = weekdayOf(first);
        const cells: (string | null)[] = Array.from({ length: lead }, () => null);
        for (let d = first; d.slice(0, 7) === m; d = addDays(d, 1)) cells.push(d);
        return (
          <div key={m} className="max-w-[340px]">
            <div className="mb-2 text-[14px] font-bold text-ink">{fmtMonth(lang, m)}</div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS_SHORT[lang].map((w) => (
                <div key={w} className="pb-1 text-[11px] font-bold uppercase text-muted">
                  {w}
                </div>
              ))}
              {cells.map((d, i) => {
                if (!d) return <div key={`e${i}`} />;
                const k = kindOf(d);
                const missed = k === "absent" || k === "excused" || k === "late";
                const cls = `flex aspect-square w-full items-center justify-center rounded-chip text-[12.5px] font-semibold tabular-nums ${CELL[k]} ${d === today ? "ring-2 ring-pri" : ""}`;
                return missed ? (
                  <a key={d} href={`#att-${d}`} title={titleOf(d, k)} className={`${cls} hover:opacity-80`}>
                    {Number(d.slice(8))}
                  </a>
                ) : (
                  <div key={d} title={titleOf(d, k)} className={cls}>
                    {Number(d.slice(8))}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Legend({ lang }: { lang: Lang }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12.5px] text-muted">
      {LEGEND.map((x) => (
        <li key={x.kind} className="flex items-center gap-1.5">
          <span className={`h-3.5 w-3.5 rounded-chip ${CELL[x.kind].split(" ").filter((c) => c.startsWith("bg-") || c.startsWith("ring")).join(" ") || "ring-1 ring-inset ring-line"}`} aria-hidden="true" />
          {tr(lang, x.label)}
        </li>
      ))}
    </ul>
  );
}
