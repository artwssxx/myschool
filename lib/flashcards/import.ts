// Импорт карточек из текста: строка = карточка, «термин<разделитель>определение».
// Разделитель — табуляция, точка с запятой или запятая (по умолчанию определяется сам).
// Поле в кавычках может содержать разделитель: "a, b",c. Определение — всё после первого разделителя.

export type Separator = "tab" | "semicolon" | "comma";
export const SEPARATORS: Separator[] = ["tab", "semicolon", "comma"];
const CHAR: Record<Separator, string> = { tab: "\t", semicolon: ";", comma: "," };

export const MAX_FIELD = 1000;
export const MAX_CARDS = 500;

export interface ImportResult {
  cards: { front: string; back: string }[];
  /** Непустые строки, из которых не получилась карточка (нет разделителя или пустая сторона). */
  skipped: number;
  separator: Separator;
}

function lines(text: string): string[] {
  return text.replace(/^﻿/, "").split(/\r\n|\r|\n/);
}

/** Разделитель по тексту: табуляция, если есть; иначе тот из «;» и «,», что встречается в большем числе строк. */
export function detectSeparator(text: string): Separator {
  const ls = lines(text).filter((l) => l.trim());
  if (ls.some((l) => l.includes("\t"))) return "tab";
  const semi = ls.filter((l) => l.includes(";")).length;
  const comma = ls.filter((l) => l.includes(",")).length;
  return semi >= comma && semi > 0 ? "semicolon" : "comma";
}

function unquote(s: string): string {
  const t = s.trim();
  if (t.length >= 2 && t.startsWith('"') && t.endsWith('"')) return t.slice(1, -1).replace(/""/g, '"').trim();
  return t;
}

/** Разбить строку на «термин» и «определение» по первому разделителю вне кавычек. */
export function splitLine(line: string, sep: Separator): [string, string] | null {
  const ch = CHAR[sep];
  let inQ = false;
  const s = line.trimStart();
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') {
      // Кавычки учитываем, только если поле начинается с кавычки.
      if (i === 0 || inQ) {
        if (inQ && s[i + 1] === '"') {
          i++;
          continue;
        }
        inQ = !inQ;
      }
      continue;
    }
    if (c === ch && !inQ) {
      const front = unquote(s.slice(0, i));
      const back = unquote(s.slice(i + 1));
      return [front, back];
    }
  }
  return null;
}

export function parseCards(text: string, separator: Separator | "auto" = "auto"): ImportResult {
  const sep = separator === "auto" ? detectSeparator(text) : separator;
  const cards: ImportResult["cards"] = [];
  let skipped = 0;
  for (const raw of lines(text)) {
    if (!raw.trim()) continue;
    const parts = splitLine(raw, sep);
    if (!parts || !parts[0] || !parts[1] || cards.length >= MAX_CARDS) {
      skipped++;
      continue;
    }
    cards.push({ front: parts[0].slice(0, MAX_FIELD), back: parts[1].slice(0, MAX_FIELD) });
  }
  return { cards, skipped, separator: sep };
}

/** Колода в текст для экспорта/копирования: термин<TAB>определение. */
export function cardsToText(cards: { front: string; back: string }[]): string {
  const clean = (s: string) => s.replace(/[\t\r\n]+/g, " ").trim();
  return cards.map((c) => `${clean(c.front)}\t${clean(c.back)}`).join("\n");
}
