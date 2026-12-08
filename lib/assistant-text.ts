// Ответ помощника — простой текст. Здесь он чистится от разметки и делится на абзацы и списки;
// отрисовка — обычным текстом React, без HTML.

/** Лимиты чата: длина сообщения и сколько последних сообщений уходит на сервер. */
export const MAX_CHARS = 2000;
export const MAX_MESSAGES = 20;

export type TextBlock = { type: "p"; lines: string[] } | { type: "ul"; items: string[] } | { type: "ol"; items: string[] };

const MAX_REPLY = 4000;

/** Убирает Markdown, который модель может прислать вопреки просьбе, и лишние пустые строки. */
export function cleanReply(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/```[a-z]*\n?/gi, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^(\s*)[*•]\s+/gm, "$1- ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_REPLY);
}

const UL = /^\s*-\s+(.*)$/;
const OL = /^\s*\d{1,2}[.)]\s+(.*)$/;

/** Делит текст на абзацы и списки («- » и «1. »). */
export function toBlocks(text: string): TextBlock[] {
  const out: TextBlock[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const last = out[out.length - 1];
    const ul = line.match(UL);
    const ol = !ul && line.match(OL);
    if (ul) {
      if (last?.type === "ul") last.items.push(ul[1]);
      else out.push({ type: "ul", items: [ul[1]] });
    } else if (ol) {
      if (last?.type === "ol") last.items.push(ol[1]);
      else out.push({ type: "ol", items: [ol[1]] });
    } else if (!line.trim()) {
      if (last && !(last.type === "p" && last.lines.length === 0)) out.push({ type: "p", lines: [] });
    } else if (last?.type === "p") {
      last.lines.push(line);
    } else {
      out.push({ type: "p", lines: [line] });
    }
  }
  return out.filter((b) => (b.type === "p" ? b.lines.length > 0 : b.items.length > 0));
}
