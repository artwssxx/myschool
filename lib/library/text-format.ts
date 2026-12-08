import type { EText, TextBlock } from "./types";

// Простой формат электронных материалов школы (похож на Markdown):
//   # Глава          — новая глава
//   ### Подзаголовок — подзаголовок
//   - пункт          — пункт списка
//   > цитата         — цитата / пример
//   ```…```          — код (несколько строк)
//   пустая строка    — конец абзаца
// Id блока — «c<глава>-<номер>», по нему сохраняются позиция, закладки и выделения.

export function parseText(id: string, src: string): EText {
  const chapters: EText["chapters"] = [];
  let cur: EText["chapters"][number] | null = null;
  let para: string[] = [];
  let code: string[] | null = null;

  const push = (kind: TextBlock["kind"], text: string) => {
    if (!cur) {
      cur = { id: `c${chapters.length + 1}`, title: "", blocks: [] };
      chapters.push(cur);
    }
    cur.blocks.push({ id: `${cur.id}-${cur.blocks.length + 1}`, kind, text });
  };
  const flush = () => {
    if (para.length) push("p", para.join(" ").replace(/\s+/g, " ").trim());
    para = [];
  };

  for (const raw of src.replace(/\r\n?/g, "\n").split("\n")) {
    if (code) {
      if (raw.trim().startsWith("```")) {
        push("code", code.join("\n"));
        code = null;
      } else code.push(raw);
      continue;
    }
    const line = raw.trim();
    if (line.startsWith("```")) {
      flush();
      code = [];
    } else if (!line) flush();
    else if (line.startsWith("### ")) {
      flush();
      push("h", line.slice(4).trim());
    } else if (line.startsWith("# ")) {
      flush();
      cur = { id: `c${chapters.length + 1}`, title: line.slice(2).trim(), blocks: [] };
      chapters.push(cur);
    } else if (line.startsWith("- ")) {
      flush();
      push("li", line.slice(2).trim());
    } else if (line.startsWith("> ")) {
      flush();
      push("quote", line.slice(2).trim());
    } else para.push(line);
  }
  if (code) push("code", (code as string[]).join("\n"));
  flush();
  return { id, chapters };
}

/** Все блоки по порядку. */
export function allBlocks(t: EText): TextBlock[] {
  return t.chapters.flatMap((c) => c.blocks);
}

/** Сколько слов в тексте (для оценки времени чтения). */
export function wordCount(t: EText): number {
  return allBlocks(t).reduce((n, b) => n + b.text.split(/\s+/).filter(Boolean).length, 0);
}

export interface TextHit {
  pid: string;
  chapter: string;
  start: number;
  end: number;
  before: string;
  match: string;
  after: string;
}

/** Поиск по тексту без учёта регистра и вида апострофа. */
export function searchText(t: EText, query: string, limit = 100): TextHit[] {
  const norm = (s: string) => s.toLowerCase().replace(/[ʻʼ’‘`´]/g, "'").replace(/ё/g, "е");
  const q = norm(query.trim());
  if (q.length < 2) return [];
  const hits: TextHit[] = [];
  for (const c of t.chapters) {
    for (const b of c.blocks) {
      const hay = norm(b.text);
      let i = hay.indexOf(q);
      while (i >= 0 && hits.length < limit) {
        const from = Math.max(0, i - 40);
        const to = Math.min(b.text.length, i + q.length + 60);
        hits.push({
          pid: b.id,
          chapter: c.title,
          start: i,
          end: i + q.length,
          before: (from > 0 ? "…" : "") + b.text.slice(from, i),
          match: b.text.slice(i, i + q.length),
          after: b.text.slice(i + q.length, to) + (to < b.text.length ? "…" : ""),
        });
        i = hay.indexOf(q, i + q.length);
      }
    }
  }
  return hits;
}

/** Куски абзаца с выделениями: [{ text, hl? }]. Выделения не пересекаются (берём первое). */
export function segments<T extends { start: number; end: number }>(text: string, ranges: T[]): { text: string; start: number; hl?: T }[] {
  const sorted = [...ranges].filter((r) => r.end > r.start && r.start < text.length).sort((a, b) => a.start - b.start);
  const out: { text: string; start: number; hl?: T }[] = [];
  let pos = 0;
  for (const r of sorted) {
    const s = Math.max(r.start, pos);
    const e = Math.min(r.end, text.length);
    if (e <= s) continue;
    if (s > pos) out.push({ text: text.slice(pos, s), start: pos });
    out.push({ text: text.slice(s, e), start: s, hl: r });
    pos = e;
  }
  if (pos < text.length) out.push({ text: text.slice(pos), start: pos });
  return out;
}
