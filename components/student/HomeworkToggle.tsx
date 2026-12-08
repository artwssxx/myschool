"use client";

import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import { useHomeworkDone } from "./demo";

// Отметка «сделано» для домашнего задания. Хранится в демо-хранилище школы
// (DEMO_KEYS.homeworkDone: Record<homeworkId, boolean>) и перекрывает статус из данных школы —
// эту же отметку видит родитель.
export default function HomeworkToggle({ id, done: serverDone, overdue, compact = false }: { id: string; done: boolean; overdue: boolean; compact?: boolean }) {
  const t = useT();
  const [map, setMap] = useHomeworkDone();
  const done = map[id] ?? serverDone;

  const toggle = () =>
    setMap((m) => {
      const next = { ...m };
      const v = !(m[id] ?? serverDone);
      if (v === serverDone) delete next[id];
      else next[id] = v;
      return next;
    });

  const tone = done ? "bg-good-soft text-good border-transparent" : overdue ? "bg-bad-soft text-bad border-transparent" : "bg-surface text-ink-2 border-line-2 hover:bg-surface-2";
  const label = done ? t({ ru: "Сделано", uz: "Bajarildi" }) : overdue ? t({ ru: "Просрочено", uz: "Muddati o'tgan" }) : t({ ru: "Не сделано", uz: "Bajarilmagan" });

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={done}
      title={done ? t({ ru: "Снять отметку", uz: "Belgini olib tashlash" }) : t({ ru: "Отметить как сделанное", uz: "Bajarildi deb belgilash" })}
      aria-label={compact ? label : undefined}
      className={`inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-btn border transition-colors ${compact ? "w-10 justify-center px-0" : "px-3"} ${tone}`}
    >
      {done ? <I.CheckCircle size={18} /> : <span className="h-[17px] w-[17px] flex-none rounded-full border-2 border-current" aria-hidden="true" />}
      {!compact && <span className="text-[13px] font-bold">{label}</span>}
    </button>
  );
}
