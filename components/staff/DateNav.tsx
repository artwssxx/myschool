"use client";

import { useRouter } from "next/navigation";

/** Выбор даты: меняет ?date= в адресе. */
export default function DateNav({ label, value, min, max, hrefFor }: { label: string; value: string; min: string; max: string; hrefFor: string }) {
  const router = useRouter();
  return (
    <label className="grid gap-1.5 text-[12.5px] font-bold uppercase tracking-wider text-muted">
      {label}
      <input
        type="date"
        className="field text-[15px] font-semibold normal-case tracking-normal"
        value={value}
        min={min}
        max={max}
        onChange={(e) => {
          const v = e.target.value;
          if (/^\d{4}-\d{2}-\d{2}$/.test(v)) router.push(`${hrefFor}${v}`, { scroll: false });
        }}
      />
    </label>
  );
}
