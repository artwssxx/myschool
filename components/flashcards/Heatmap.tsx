"use client";

import { useEffect, useRef } from "react";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { heatLevel, heatmap } from "@/lib/flashcards/stats";
import type { StudyLog } from "@/lib/flashcards/types";
import { fmtDay, plural, WEEKDAYS_SHORT } from "@/lib/i18n";

const LEVEL_BG = ["", "color-mix(in srgb, var(--pri) 28%, var(--surface))", "color-mix(in srgb, var(--pri) 50%, var(--surface))", "color-mix(in srgb, var(--pri) 75%, var(--surface))", "var(--pri)"];

/** Тепловая карта занятий за последние недели: чем темнее клетка, тем больше ответов. */
export default function Heatmap({ log, today, weeks = 26 }: { log: StudyLog; today: string; weeks?: number }) {
  const { lang } = useSchool();
  const t = useT();
  const grid = heatmap(log, today, weeks);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  const label = (date: string, count: number) =>
    count
      ? t({ ru: `${fmtDay("ru", date)}: ${count} ${plural(count, "ответ", "ответа", "ответов")}`, uz: `${fmtDay("uz", date)}: ${count} ta javob` })
      : t({ ru: `${fmtDay("ru", date)}: занятий не было`, uz: `${fmtDay("uz", date)}: mashg'ulot bo'lmagan` });

  // Подписи месяцев над первой неделей месяца.
  const months = grid.map((col, i) => {
    const first = col.find((c) => c)?.date;
    const prev = i ? grid[i - 1].find((c) => c)?.date : null;
    if (!first || (prev && prev.slice(0, 7) === first.slice(0, 7))) return "";
    return fmtDay(lang, first, true).replace(/^\d+[\s-]*/, "");
  });

  return (
    <div className="flex gap-2">
      <div className="flex flex-none flex-col gap-[3px] pt-[18px] text-[10.5px] font-semibold text-muted" aria-hidden="true">
        {WEEKDAYS_SHORT[lang].map((w, i) => (
          <div key={w} className="h-3 leading-3">
            {i % 2 === 0 ? w : ""}
          </div>
        ))}
      </div>
      <div ref={scroller} className="min-w-0 overflow-x-auto pb-1">
        <div className="flex gap-[3px]" role="img" aria-label={t({ ru: "Тепловая карта занятий", uz: "Mashg'ulotlar issiqlik xaritasi" })}>
          {grid.map((col, i) => (
            <div key={i} className="flex flex-col gap-[3px]">
              <div className="h-[15px] whitespace-nowrap text-[10.5px] font-semibold leading-[15px] text-muted">{months[i]}</div>
              {col.map((c, j) =>
                c ? (
                  <div
                    key={j}
                    title={label(c.date, c.count)}
                    className={`h-3 w-3 rounded-[3px] ${heatLevel(c.count) === 0 ? "bg-surface-2 ring-1 ring-inset ring-line" : ""} ${c.date === today ? "outline outline-2 outline-offset-1 outline-ink-2" : ""}`}
                    style={heatLevel(c.count) ? { background: LEVEL_BG[heatLevel(c.count)] } : undefined}
                  />
                ) : (
                  <div key={j} className="h-3 w-3" />
                ),
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HeatLegend() {
  const t = useT();
  return (
    <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-muted">
      {t({ ru: "меньше", uz: "kam" })}
      <span className="h-3 w-3 rounded-[3px] bg-surface-2 ring-1 ring-inset ring-line" />
      {LEVEL_BG.slice(1).map((bg) => (
        <span key={bg} className="h-3 w-3 rounded-[3px]" style={{ background: bg }} />
      ))}
      {t({ ru: "больше", uz: "ko'p" })}
    </div>
  );
}
