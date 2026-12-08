import type { Book } from "@/lib/data/types";
import { inkOn } from "@/lib/theme/color";

// Обложка-заглушка книги: цвет из каталога + типографика названия. Без картинок.

const LANG_LABEL: Record<Book["lang"], string> = { ru: "RU", uz: "UZ", en: "EN" };

/**
 * Размер названия в долях ширины обложки: самое длинное слово должно поместиться в строку
 * даже в широком шрифте (запас — 0,75 em на латинскую букву и 0,9 em на кириллицу),
 * но не крупнее 10 % ширины.
 */
export function coverTitleSize(title: string): number {
  const width = (w: string) => [...w].reduce((s, ch) => s + (/[а-яё]/i.test(ch) ? 0.9 : 0.75), 0);
  const longest = Math.max(1, ...title.split(/\s+/).map(width));
  return Math.round(Math.min(10, 68 / longest) * 10) / 10;
}

export function LibraryCover({ book, size = "md" }: { book: Book; size?: "sm" | "md" }) {
  const style = {
    backgroundColor: book.cover,
    // Корешок слева и лёгкий блик — поверх цвета обложки.
    backgroundImage:
      "linear-gradient(90deg, rgba(0,0,0,0.24) 0 7%, rgba(255,255,255,0.08) 7% 8.5%, transparent 8.5% 100%), linear-gradient(160deg, rgba(255,255,255,0.10), transparent 45%)",
    color: inkOn(book.cover),
  };
  if (size === "sm")
    return (
      <div
        className="relative flex h-[64px] w-[46px] flex-none items-center justify-center rounded-[min(var(--r-card),6px)] pl-1 shadow-sm"
        style={style}
        aria-hidden="true"
      >
        <span className="font-head text-[20px] font-bold leading-none">{book.title.charAt(0)}</span>
      </div>
    );
  return (
    <div className="@container relative aspect-[3/4] w-full overflow-hidden rounded-[min(var(--r-card),10px)] shadow-sm" style={style} aria-hidden="true">
      <div className="absolute inset-y-2.5 left-[14%] right-2.5 rounded-[3px] border border-current opacity-20" />
      <div className="absolute inset-y-0 left-[8.5%] right-0 flex flex-col px-[12%] py-[13%]">
        <div className="text-[10px] font-bold tracking-[0.2em] opacity-70">{LANG_LABEL[book.lang]}</div>
        <div className="mt-auto line-clamp-4 font-head font-bold leading-[1.15] break-words" style={{ fontSize: `${coverTitleSize(book.title)}cqw` }}>
          {book.title}
        </div>
        <div className="mt-3 h-px w-7 bg-current opacity-50" />
        <div className="mt-2 line-clamp-2 text-[10.5px] font-semibold uppercase tracking-wider opacity-80">{book.author}</div>
        <div className="mt-auto text-[10px] font-semibold tabular-nums opacity-60">{book.year}</div>
      </div>
    </div>
  );
}
