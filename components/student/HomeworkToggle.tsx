"use client";

import { useEffect, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";

// Отметка «сделано» для домашнего задания. Пока у кабинета нет записи на сервер, отметка
// хранится в браузере (localStorage, ключ ms-hw:<slug>) и перекрывает статус из данных школы.

const EVENT = "ms-hw-change";

function read(key: string): Record<string, boolean> {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export default function HomeworkToggle({ id, done: serverDone, overdue }: { id: string; done: boolean; overdue: boolean }) {
  const { school } = useSchool();
  const t = useT();
  const key = `ms-hw:${school.slug}`;
  const [done, setDone] = useState(serverDone);

  useEffect(() => {
    const sync = () => {
      const v = read(key)[id];
      setDone(typeof v === "boolean" ? v : serverDone);
    };
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [key, id, serverDone]);

  const toggle = () => {
    const next = !done;
    setDone(next);
    try {
      const map = read(key);
      if (next === serverDone) delete map[id];
      else map[id] = next;
      localStorage.setItem(key, JSON.stringify(map));
      window.dispatchEvent(new Event(EVENT));
    } catch {}
  };

  const tone = done ? "bg-good-soft text-good border-transparent" : overdue ? "bg-bad-soft text-bad border-transparent" : "bg-surface text-ink-2 border-line-2 hover:bg-surface-2";
  const label = done ? t({ ru: "Сдано", uz: "Topshirildi" }) : overdue ? t({ ru: "Просрочено", uz: "Muddati o'tgan" }) : t({ ru: "Не сдано", uz: "Topshirilmagan" });

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={done}
      title={done ? t({ ru: "Снять отметку", uz: "Belgini olib tashlash" }) : t({ ru: "Отметить как сделанное", uz: "Bajarildi deb belgilash" })}
      className={`inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-btn border px-3 transition-colors ${tone}`}
    >
      {done ? <I.CheckCircle size={18} /> : <span className="h-[17px] w-[17px] flex-none rounded-full border-2 border-current" aria-hidden="true" />}
      <span className="text-[13px] font-bold">{label}</span>
    </button>
  );
}
