"use client";

import { useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";

/** Кнопка «Скопировать» для телефона, кода карты и т. п. */
export default function CopyButton({ value, label, className = "" }: { value: string; label?: { ru: string; uz: string }; className?: string }) {
  const t = useT();
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* нет буфера обмена */
      }
      ta.remove();
    }
    setDone(true);
    setTimeout(() => setDone(false), 1600);
  };
  return (
    <button type="button" onClick={copy} className={`btn btn-ghost min-h-10 px-3 ${className}`} aria-live="polite">
      {done ? <I.Check size={16} /> : <I.Copy size={16} />}
      {done ? t({ ru: "Скопировано", uz: "Nusxalandi" }) : t(label ?? { ru: "Скопировать", uz: "Nusxalash" })}
    </button>
  );
}
