"use client";

import { useRouter } from "next/navigation";

/** Выпадающий список-навигация (телефон): выбор пункта открывает его адрес. */
export default function SelectNav({ label, value, options, className = "" }: { label: string; value: string; options: { value: string; label: string; href: string }[]; className?: string }) {
  const router = useRouter();
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className="text-[13px] font-semibold text-muted">{label}</span>
      <select
        className="field min-h-11 text-[15px] font-semibold"
        value={value}
        onChange={(e) => {
          const o = options.find((x) => x.value === e.target.value);
          if (o) router.push(o.href, { scroll: false });
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
