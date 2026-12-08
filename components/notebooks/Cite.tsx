"use client";

import { Fragment } from "react";
import { useT } from "@/components/school/SchoolProvider";

export type CiteMap = { n: number; id: string; title: string }[];

/** Номер источника кнопкой: подсказка — название, нажатие — показать источник. */
export function CiteChip({ n, map, onOpen }: { n: number; map: CiteMap; onOpen?: (id: string) => void }) {
  const t = useT();
  const src = map.find((x) => x.n === n);
  return (
    <button
      type="button"
      onClick={() => src && onOpen?.(src.id)}
      title={src?.title}
      aria-label={t({ ru: `Источник ${n}${src ? `: ${src.title}` : ""}`, uz: `${n}-manba${src ? `: ${src.title}` : ""}` })}
      className="mx-0.5 inline-flex h-[20px] min-w-[20px] -translate-y-px items-center justify-center rounded-chip bg-pri-soft px-1 align-middle text-[11.5px] font-extrabold tabular-nums text-pri-text hover:bg-pri hover:text-pri-ink"
    >
      {n}
    </button>
  );
}

/** Текст с маркерами [1], [2, 3] — маркеры превращаются в кнопки источников. */
export function CitedText({ text, map, onOpen }: { text: string; map: CiteMap; onOpen?: (id: string) => void }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(/\[(\d+(?:\s*[,;]\s*\d+)*)\]/g)) {
    parts.push(text.slice(last, m.index));
    const nums = m[1].split(/[,;]/).map((x) => Number(x.trim()));
    parts.push(
      <Fragment key={m.index}>
        {nums.map((n) => (
          <CiteChip key={n} n={n} map={map} onOpen={onOpen} />
        ))}
      </Fragment>,
    );
    last = (m.index ?? 0) + m[0].length;
  }
  parts.push(text.slice(last));
  return <span className="whitespace-pre-wrap">{parts}</span>;
}
