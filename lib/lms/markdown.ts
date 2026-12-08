// Простой markdown для уроков: разбор в дерево (без HTML — рендер строит React-элементы,
// поэтому вставить разметку или скрипт в текст урока нельзя).
// Поддерживается: # заголовки, абзацы, списки (- и 1.), > врезка, ``` или ~~~ код, --- линия,
// таблицы | a | b |, **жирный**, *курсив*, `код`, $формула$, [ссылка](https://…).

export type Inline =
  | { t: "text"; v: string }
  | { t: "b"; c: Inline[] }
  | { t: "i"; c: Inline[] }
  | { t: "code"; v: string }
  | { t: "math"; v: string }
  | { t: "a"; href: string; c: Inline[] };

export type MdBlock =
  | { type: "h"; level: 1 | 2 | 3; c: Inline[] }
  | { type: "p"; c: Inline[] }
  | { type: "ul" | "ol"; items: Inline[][]; start?: number }
  | { type: "quote"; c: Inline[][] }
  | { type: "code"; lang: string; text: string }
  | { type: "table"; head: Inline[][]; rows: Inline[][][] }
  | { type: "hr" };

function safeHref(href: string): string | null {
  const h = href.trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(h) ? h : null;
}

/** Разбор строчной разметки. */
export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push({ t: "text", v: buf });
    buf = "";
  };
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\" && i + 1 < src.length && "*`$[\\_".includes(src[i + 1])) {
      buf += src[i + 1];
      i += 2;
      continue;
    }
    if (ch === "`") {
      const end = src.indexOf("`", i + 1);
      if (end > i + 1) {
        flush();
        out.push({ t: "code", v: src.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (ch === "$") {
      const end = src.indexOf("$", i + 1);
      if (end > i + 1 && !/\s/.test(src[i + 1])) {
        flush();
        out.push({ t: "math", v: src.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (ch === "*" && src[i + 1] === "*") {
      const end = src.indexOf("**", i + 2);
      if (end > i + 2) {
        flush();
        out.push({ t: "b", c: parseInline(src.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }
    if (ch === "*" && src[i + 1] !== " ") {
      const end = src.indexOf("*", i + 1);
      if (end > i + 1 && src[end - 1] !== " ") {
        flush();
        out.push({ t: "i", c: parseInline(src.slice(i + 1, end)) });
        i = end + 1;
        continue;
      }
    }
    if (ch === "[") {
      const m = /^\[([^\]]+)\]\(([^)\s]+)\)/.exec(src.slice(i));
      const href = m ? safeHref(m[2]) : null;
      if (m && href) {
        flush();
        out.push({ t: "a", href, c: parseInline(m[1]) });
        i += m[0].length;
        continue;
      }
    }
    buf += ch;
    i++;
  }
  flush();
  return out;
}

/** Убрать общий отступ строк кода. */
function dedent(lines: string[]): string[] {
  const ind = Math.min(...lines.filter((x) => x.trim()).map((x) => /^ */.exec(x)![0].length));
  return Number.isFinite(ind) && ind > 0 ? lines.map((x) => x.slice(ind)) : lines;
}

const splitRow = (line: string) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

/** Разбор текста урока в блоки. */
export function parseMarkdown(src: string): MdBlock[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const out: MdBlock[] = [];
  let i = 0;
  let para: string[] = [];
  const flushPara = () => {
    if (para.length) out.push({ type: "p", c: parseInline(para.join(" ")) });
    para = [];
  };
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      flushPara();
      i++;
      continue;
    }
    const fence = /^(```|~~~)\s*([\w+-]*)\s*$/.exec(trimmed);
    if (fence) {
      flushPara();
      const body: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== fence[1]) body.push(lines[i++]);
      i++; // закрывающая ``` или ~~~
      out.push({ type: "code", lang: fence[2] || "", text: dedent(body).join("\n") });
      continue;
    }
    const h = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (h) {
      flushPara();
      out.push({ type: "h", level: h[1].length as 1 | 2 | 3, c: parseInline(h[2]) });
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      flushPara();
      out.push({ type: "hr" });
      i++;
      continue;
    }
    if (trimmed.startsWith("|") && i + 1 < lines.length && /^\|?\s*:?-{2,}/.test(lines[i + 1].trim())) {
      flushPara();
      const head = splitRow(trimmed).map(parseInline);
      i += 2;
      const rows: Inline[][][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) rows.push(splitRow(lines[i++]).map(parseInline));
      out.push({ type: "table", head, rows });
      continue;
    }
    if (/^>\s?/.test(trimmed)) {
      flushPara();
      const q: Inline[][] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) q.push(parseInline(lines[i++].trim().replace(/^>\s?/, "")));
      out.push({ type: "quote", c: q });
      continue;
    }
    const ul = /^[-*]\s+(.+)$/.exec(trimmed);
    const ol = /^(\d+)[.)]\s+(.+)$/.exec(trimmed);
    if (ul || ol) {
      flushPara();
      const kind = ul ? "ul" : "ol";
      const start = ol ? Number(ol[1]) : undefined;
      const items: Inline[][] = [];
      while (i < lines.length) {
        const t = lines[i].trim();
        const m = kind === "ul" ? /^[-*]\s+(.+)$/.exec(t) : /^\d+[.)]\s+(.+)$/.exec(t);
        if (!m) break;
        items.push(parseInline(m[1]));
        i++;
      }
      out.push(kind === "ol" && start && start !== 1 ? { type: "ol", items, start } : { type: kind, items });
      continue;
    }
    para.push(trimmed);
    i++;
  }
  flushPara();
  return out;
}

/** Текст без разметки (для поиска и коротких описаний). */
export function plainText(src: string): string {
  const walk = (xs: Inline[]): string => xs.map((x) => (x.t === "text" || x.t === "code" || x.t === "math" ? x.v : walk(x.c))).join("");
  return parseMarkdown(src)
    .map((b) => {
      switch (b.type) {
        case "h":
        case "p":
          return walk(b.c);
        case "ul":
        case "ol":
          return b.items.map(walk).join(" ");
        case "quote":
          return b.c.map(walk).join(" ");
        case "code":
          return b.text;
        case "table":
          return [b.head, ...b.rows].map((r) => r.map(walk).join(" ")).join(" ");
        default:
          return "";
      }
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
