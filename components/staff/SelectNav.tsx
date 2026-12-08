"use client";

import { useRouter } from "next/navigation";
import { I } from "@/components/icons";

type Option = { value: string; label: string };

/** Выпадающий список, который меняет адрес страницы (значение опции — ссылка). */
export default function SelectNav({ label, value, groups, className = "" }: { label: string; value: string; groups: { label?: string; options: Option[] }[]; className?: string }) {
  const router = useRouter();
  return (
    <label className={`grid gap-1.5 text-[12.5px] font-bold uppercase tracking-wider text-muted ${className}`}>
      {label}
      <span className="relative block">
        <select className="field appearance-none pr-10 text-[15px] font-semibold normal-case tracking-normal" value={value} onChange={(e) => router.push(e.target.value, { scroll: false })}>
          {groups.map((g, i) =>
            g.label ? (
              <optgroup key={i} label={g.label}>
                {g.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </optgroup>
            ) : (
              g.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))
            ),
          )}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted">
          <I.ChevronDown size={18} />
        </span>
      </span>
    </label>
  );
}
