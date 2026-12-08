// Колода в ссылке: /s/<школа>/share/deck/<код>.
// Код готовой колоды — «r-<предмет>» (колоду строит сервер школы из тем уроков).
// Своя колода целиком кодируется в код: «1» + base64url(UTF-8 JSON [название, [[термин, определение], …]]).
// Без сервера и базы: кто открыл ссылку, тот видит ровно то, что в ней.

export const SHARE_VERSION = "1";
export const MAX_SHARE_CARDS = 300;
export const MAX_SHARE_FIELD = 400;
/** Максимальная длина кода, чтобы ссылка открывалась везде (Vercel режет адреса длиннее ~14 КБ). */
export const MAX_CODE_LENGTH = 12_000;

export interface SharedDeck {
  title: string;
  cards: { front: string; back: string }[];
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Код колоды для ссылки или null, если колода слишком большая для ссылки. */
export function encodeDeck(deck: SharedDeck): string | null {
  const cut = (s: string) => s.slice(0, MAX_SHARE_FIELD);
  const payload = [cut(deck.title).slice(0, 120), deck.cards.slice(0, MAX_SHARE_CARDS).map((c) => [cut(c.front), cut(c.back)])];
  const code = SHARE_VERSION + toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  return code.length > MAX_CODE_LENGTH ? null : code;
}

/** Колода из кода или null, если код повреждён. */
export function decodeDeck(code: string): SharedDeck | null {
  if (!code.startsWith(SHARE_VERSION) || code.length > MAX_CODE_LENGTH || !/^[A-Za-z0-9_-]+$/.test(code.slice(1))) return null;
  try {
    const json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(fromBase64Url(code.slice(1))));
    if (!Array.isArray(json) || typeof json[0] !== "string" || !Array.isArray(json[1])) return null;
    const cards: SharedDeck["cards"] = [];
    for (const c of json[1].slice(0, MAX_SHARE_CARDS)) {
      if (!Array.isArray(c) || typeof c[0] !== "string" || typeof c[1] !== "string") return null;
      const front = c[0].slice(0, MAX_SHARE_FIELD).trim();
      const back = c[1].slice(0, MAX_SHARE_FIELD).trim();
      if (front && back) cards.push({ front, back });
    }
    const title = json[0].slice(0, 120).trim();
    return title && cards.length ? { title, cards } : null;
  } catch {
    return null;
  }
}

/** Код готовой колоды предмета. */
export function readyCode(subjectId: string): string {
  return `r-${subjectId}`;
}

/** id предмета из кода готовой колоды или null. */
export function readySubject(code: string): string | null {
  const m = /^r-([a-z0-9_]{1,40})$/.exec(code);
  return m ? m[1] : null;
}

/** Код из того, что вставил ученик: полная ссылка, путь или сам код. */
export function parseShareInput(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  const m = /\/share\/deck\/([A-Za-z0-9_-]+)/.exec(s);
  const code = m ? m[1] : s;
  if (readySubject(code)) return code;
  return decodeDeck(code) ? code : null;
}
