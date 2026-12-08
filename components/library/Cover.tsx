import { LANG_SHORT } from "@/lib/library/labels";
import type { Edition } from "@/lib/library/types";
import { inkOn } from "@/lib/theme/color";

// Обложка-заглушка издания: цвет из каталога + типографика названия. Без картинок.
// Работает и в серверных, и в клиентских компонентах.

/**
 * Размер названия в долях ширины обложки: самое длинное слово должно поместиться в строку
 * (запас — 0,75 em на латинскую букву и 0,9 em на кириллицу), но не крупнее 10 % ширины.
 */
export function coverTitleSize(title: string): number {
  const width = (w: string) => [...w].reduce((s, ch) => s + (/[а-яёўқғҳ]/i.test(ch) ? 0.9 : 0.75), 0);
  const longest = Math.max(1, ...title.split(/\s+/).map(width));
  const lenFactor = title.length > 40 ? 0.8 : 1;
  return Math.round(Math.min(10, 68 / longest) * lenFactor * 10) / 10;
}

type CoverBook = Pick<Edition, "title" | "authors" | "year" | "lang" | "cover" | "textId" | "type">;

export function Cover({ book, size = "md", className = "" }: { book: CoverBook; size?: "xs" | "sm" | "md"; className?: string }) {
  const style = {
    backgroundColor: book.cover,
    // Корешок слева и лёгкий блик — поверх цвета обложки.
    backgroundImage:
      "linear-gradient(90deg, rgba(0,0,0,0.24) 0 7%, rgba(255,255,255,0.08) 7% 8.5%, transparent 8.5% 100%), linear-gradient(160deg, rgba(255,255,255,0.10), transparent 45%)",
    color: inkOn(book.cover),
  };
  if (size !== "md") {
    const dim = size === "xs" ? "h-[52px] w-[38px] text-[16px]" : "h-[72px] w-[52px] text-[20px]";
    return (
      <div className={`relative flex flex-none items-center justify-center rounded-[min(var(--r-card),6px)] pl-1 shadow-sm ${dim} ${className}`} style={style} aria-hidden="true">
        <span className="font-head font-bold leading-none">{book.title.charAt(0)}</span>
      </div>
    );
  }
  const electronic = !!book.textId || book.type === "electronic";
  return (
    <div className={`@container relative aspect-[3/4] w-full overflow-hidden rounded-[min(var(--r-card),10px)] shadow-sm ${className}`} style={style} aria-hidden="true">
      <div className="absolute inset-y-2.5 left-[14%] right-2.5 rounded-[3px] border border-current opacity-20" />
      <div className="absolute inset-y-0 left-[8.5%] right-0 flex flex-col px-[12%] py-[13%]">
        <div className="flex items-center justify-between gap-1 text-[10px] font-bold tracking-[0.2em] opacity-70">
          <span>{LANG_SHORT[book.lang]}</span>
          {electronic && <span className="tracking-normal">e</span>}
        </div>
        <div className="mt-auto line-clamp-4 font-head font-bold leading-[1.15] break-words" style={{ fontSize: `${coverTitleSize(book.title)}cqw` }}>
          {book.title}
        </div>
        <div className="mt-3 h-px w-7 bg-current opacity-50" />
        <div className="mt-2 line-clamp-2 text-[10.5px] font-semibold uppercase tracking-wider opacity-80">{book.authors.join(", ")}</div>
        <div className="mt-auto text-[10px] font-semibold tabular-nums opacity-60">{book.year}</div>
      </div>
    </div>
  );
}
