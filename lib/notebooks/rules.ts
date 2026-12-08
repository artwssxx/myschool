import type { Lang } from "@/lib/i18n";

// Конспекты без ИИ: разбор источников по правилам. Ответы собираются только из предложений
// источников, каждое — с номером источника [n]. Используется, когда нет ключа Gemini или он не ответил.

export interface Src {
  /** Номер для ссылок [n], с единицы. */
  n: number;
  title: string;
  text: string;
}

export interface Sentence {
  text: string;
  n: number;
  /** Порядковый номер предложения в источнике. */
  idx: number;
  tokens: string[];
}

export interface Point {
  text: string;
  cites: number[];
}
export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  cite?: number;
  explain?: string;
}
export interface CardOut {
  front: string;
  back: string;
  cite?: number;
}
export interface OutlineOut {
  title: string;
  items: { heading: string; points: { text: string; cite?: number }[] }[];
}
export interface TermOut {
  term: string;
  def: string;
  cite?: number;
}

// ── Предложения и слова ─────────────────────────────────────────────────────────────────

const ABBR = new Set(["т", "е", "др", "пр", "см", "напр", "г", "гг", "в", "вв", "им", "ул", "стр", "рис", "табл", "№", "mr", "mrs", "dr", "vs", "etc", "e.g", "i.e"]);

/** Разбить текст на предложения; инициалы («Д. И. Менделеев») и сокращения не режут предложение. */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  const s = text.replace(/\s+/g, " ").trim();
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== "." && c !== "!" && c !== "?" && c !== "…") continue;
    // Конец предложения: знак, затем пробел и заглавная/цифра/кавычка, или конец текста.
    while (i + 1 < s.length && /[.!?…»")]/.test(s[i + 1])) i++;
    if (i + 1 >= s.length) break;
    if (s[i + 1] !== " ") continue;
    const next = s[i + 2] ?? "";
    if (!/[A-ZА-ЯЁЎҚҒҲ0-9«"(]/.test(next)) continue;
    if (c === ".") {
      const before = s.slice(start, i).split(" ").pop() ?? "";
      const word = before.replace(/[^\p{L}№.]/gu, "").toLowerCase();
      if (/^\p{L}$/u.test(word) || ABBR.has(word)) continue; // инициал или сокращение
    }
    out.push(s.slice(start, i + 1).trim());
    start = i + 2;
  }
  const tail = s.slice(start).trim();
  if (tail) out.push(tail);
  return out.filter((x) => /\p{L}|\d/u.test(x));
}

const STOP = new Set(
  (
    "это как что для при или его она они оно так все всё тот тем был была были быть есть если когда где кто чем этот эта эти этих который которая которые которое также только между после через перед такое такой какой какие какая каких ещё уже них нем ней него она под над про без еще себя свой своя свои свое можно нужно надо может будет было один одна одно его её их чтобы потому поэтому тоже очень более менее самый самая самое где-то почему зачем расскажи объясни скажи назови приведи пример примеры вопрос вопросы тема теме темы " +
    "bu va bilan uchun ham esa deb bo'lsa bo'lgan qanday nima nimalar kabi yoki lekin uning ular har bir emas edi qiladi bo'ladi shu ushbu u o'z qaysi qachon nega qayerda kim aytib ber tushuntir misol savol mavzu " +
    "the and for with that this are was were what how which from into have has had why who when where does did its it's about explain tell"
  ).split(" "),
);

/** Слова предложения: нижний регистр, без стоп-слов, грубая основа (первые 5 букв). */
export function tokenize(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[‘’ʻʼ`]/g, "'")
    .split(/[^\p{L}\p{N}']+/u)
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter(Boolean);
  const out: string[] = [];
  for (const w of words) {
    if (STOP.has(w)) continue;
    if (/^\p{N}+$/u.test(w)) {
      out.push(w);
      continue;
    }
    if (w.length < 3) continue;
    out.push(w.length > 5 ? w.slice(0, 5) : w);
  }
  return out;
}

export function sentencesOf(srcs: Src[]): Sentence[] {
  return srcs.flatMap((src) => splitSentences(src.text).map((text, idx) => ({ text, n: src.n, idx, tokens: tokenize(text) })));
}

// ── Определения «X — это Y» ─────────────────────────────────────────────────────────────

const DEF_PATTERNS: RegExp[] = [
  /^(.{1,80}?)\s+[—–-]\s+это\s+(.{2,})$/i,
  /^(.{1,80}?)\s+[—–-]\s+bu\s+(.{2,})$/i,
  /^([^—–:;,]{1,60}?)\s+(?:is|are)\s+(?:a|an|the)\s+(.{2,})$/,
  /^([^—–:;]{1,60}?)\s+[—–]\s+(.{2,})$/,
];

/** С заглавной — только если начинается со слова (не с формулы вроде «x² + px»). */
const cap = (s: string) => (/^\p{L}\p{L}/u.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** Определение из предложения или null. */
export function parseDefinition(sentence: string): { term: string; def: string } | null {
  const s = sentence.trim().replace(/[.!…]+$/, "");
  for (const re of DEF_PATTERNS) {
    const m = re.exec(s);
    if (!m) continue;
    const term = m[1].trim();
    const def = m[2].trim();
    const words = term.split(/\s+/).length;
    if (!term || words > 8 || def.length < 2) continue;
    if (/^(и|а|но|если|когда|va|lekin|agar)\s/i.test(term)) continue;
    return { term, def: cap(def) };
  }
  return null;
}

export function definitions(srcs: Src[]): (TermOut & { cite: number })[] {
  const out: (TermOut & { cite: number })[] = [];
  const seen = new Set<string>();
  for (const s of sentencesOf(srcs)) {
    const d = parseDefinition(s.text);
    if (!d) continue;
    const key = d.term.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ term: d.term, def: d.def, cite: s.n });
  }
  return out;
}

// ── Оценка предложений ──────────────────────────────────────────────────────────────────

function docFreq(sents: Sentence[]): Map<string, number> {
  const df = new Map<string, number>();
  for (const s of sents) for (const t of new Set(s.tokens)) df.set(t, (df.get(t) ?? 0) + 1);
  return df;
}

/** Важность предложения для выжимки: частые по всем источникам слова, определения, начало источника. */
function centrality(sents: Sentence[]): Map<Sentence, number> {
  const df = docFreq(sents);
  const out = new Map<Sentence, number>();
  for (const s of sents) {
    const uniq = new Set(s.tokens);
    if (!uniq.size) {
      out.set(s, 0);
      continue;
    }
    let score = 0;
    for (const t of uniq) score += Math.min(df.get(t) ?? 0, 6);
    score /= Math.sqrt(uniq.size + 2);
    if (parseDefinition(s.text)) score *= 1.25;
    if (s.idx === 0) score *= 1.1;
    out.set(s, score);
  }
  return out;
}

const byPosition = (a: Sentence, b: Sentence) => a.n - b.n || a.idx - b.idx;

// ── Действия ────────────────────────────────────────────────────────────────────────────

const NOT_FOUND = {
  ru: "В выбранных источниках нет ответа на этот вопрос. Попробуйте спросить иначе или добавьте источник.",
  uz: "Tanlangan manbalarda bu savolga javob yo'q. Boshqacha so'rang yoki manba qo'shing.",
};

/** Ответ на вопрос: до трёх самых подходящих предложений источников с номерами [n]. */
export function answerQuestion(question: string, srcs: Src[], lang: Lang): { text: string; cites: number[]; found: boolean } {
  const sents = sentencesOf(srcs);
  const q = [...new Set(tokenize(question))];
  if (!sents.length || !q.length) return { text: NOT_FOUND[lang], cites: [], found: false };
  const df = docFreq(sents);
  const idf = (t: string) => Math.log(1 + sents.length / (df.get(t) ?? sents.length));
  // «Что такое X?» / «X nima?» — сначала определение X.
  const asked = /(?:что такое|что значит|what is|what are)\s+(.+?)\??$/i.exec(question.trim())?.[1] ?? /^(.+?)\s+(?:nima|degani nima)\??$/i.exec(question.trim())?.[1];
  const askedTokens = asked ? new Set(tokenize(asked)) : null;
  const scored = sents
    .map((s) => {
      const toks = new Set(s.tokens);
      let score = 0;
      for (const t of q) if (toks.has(t)) score += idf(t);
      if (askedTokens && askedTokens.size) {
        const d = parseDefinition(s.text);
        if (d) {
          const term = tokenize(d.term);
          if (term.length && term.length === askedTokens.size && term.every((t) => askedTokens.has(t))) score += 12;
          else if (term.some((t) => askedTokens.has(t))) score += 4;
        }
      }
      return { s, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!scored.length) return { text: NOT_FOUND[lang], cites: [], found: false };
  const best = scored[0].score;
  const top = scored.filter((x) => x.score >= best * 0.45).slice(0, 3).map((x) => x.s);
  // На «что такое X» определение идёт первым, остальное — по порядку в источниках.
  const chosen = askedTokens ? [top[0], ...top.slice(1).sort(byPosition)] : top.sort(byPosition);
  const lead = lang === "uz" ? "Manbalarda shunday deyilgan:" : "Вот что говорится в источниках:";
  const body = chosen.map((s) => `${s.text} [${s.n}]`).join(" ");
  return { text: `${lead} ${body}`, cites: [...new Set(chosen.map((s) => s.n))], found: true };
}

/** Краткий конспект: самые важные предложения, не больше двух из одного источника, по порядку. */
export function summarize(srcs: Src[], max = 6): Point[] {
  const sents = sentencesOf(srcs);
  if (!sents.length) return [];
  const score = centrality(sents);
  const perSource = new Map<number, number>();
  const cap2 = srcs.length > 2 ? 2 : max;
  const chosen: Sentence[] = [];
  for (const s of [...sents].sort((a, b) => score.get(b)! - score.get(a)!)) {
    if (chosen.length >= max) break;
    if ((perSource.get(s.n) ?? 0) >= cap2) continue;
    if (s.tokens.length < 2) continue;
    perSource.set(s.n, (perSource.get(s.n) ?? 0) + 1);
    chosen.push(s);
  }
  return chosen.sort(byPosition).map((s) => ({ text: s.text, cites: [s.n] }));
}

/** Детерминированное «случайное» число из строки — для порядка вариантов ответа. */
function seedOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function placeAnswer(correct: string, wrong: string[], seed: string): { options: string[]; answer: number } {
  const options = [...wrong];
  const pos = seedOf(seed) % (options.length + 1);
  options.splice(pos, 0, correct);
  return { options, answer: pos };
}

/** Вопросы для самопроверки: по определениям («Что такое X?»), иначе — вставить пропущенное слово. */
export function quiz(srcs: Src[], lang: Lang, max = 5): QuizQuestion[] {
  const defs = definitions(srcs);
  const out: QuizQuestion[] = [];
  if (defs.length >= 2) {
    defs.slice(0, max).forEach((d, i) => {
      const others = defs.filter((x) => x !== d);
      const wrong = Array.from({ length: Math.min(3, others.length) }, (_, k) => others[(i + k * 2 + 1) % others.length].def).filter((v, k, a) => a.indexOf(v) === k && v !== d.def);
      const { options, answer } = placeAnswer(d.def, wrong, d.term);
      out.push({
        q: lang === "uz" ? `«${d.term}» nima?` : `Что такое «${d.term}»?`,
        options,
        answer,
        cite: d.cite,
        explain: lang === "uz" ? `${d.term} — bu ${d.def.charAt(0).toLowerCase()}${d.def.slice(1)}.` : `${d.term} — это ${d.def.charAt(0).toLowerCase()}${d.def.slice(1)}.`,
      });
    });
  }
  if (out.length >= max) return out;
  // Пропущенное слово: длинное слово, которое встречается и в других предложениях.
  const sents = sentencesOf(srcs).filter((s) => !parseDefinition(s.text));
  const words = sents.flatMap((s) => s.text.split(/[^\p{L}\p{N}'-]+/u).filter((w) => w.length >= 6));
  const pool = [...new Set(words)];
  for (const s of sents) {
    if (out.length >= max) break;
    const cand = s.text.split(/[^\p{L}\p{N}'-]+/u).filter((w) => w.length >= 6).sort((a, b) => b.length - a.length)[0];
    if (!cand) continue;
    const wrong = pool.filter((w) => w !== cand && w.toLowerCase() !== cand.toLowerCase()).sort((a, b) => Math.abs(a.length - cand.length) - Math.abs(b.length - cand.length) || seedOf(a + cand) - seedOf(b + cand)).slice(0, 3);
    if (wrong.length < 2) continue;
    const { options, answer } = placeAnswer(cand, wrong, s.text);
    out.push({
      q: (lang === "uz" ? "Tushib qolgan so'zni toping: " : "Вставьте пропущенное слово: ") + `«${s.text.replace(cand, "_____")}»`,
      options,
      answer,
      cite: s.n,
      explain: s.text,
    });
  }
  return out;
}

/** Карточки «термин — определение» из источников. */
export function cards(srcs: Src[], max = 30): CardOut[] {
  return definitions(srcs)
    .slice(0, max)
    .map((d) => ({ front: d.term, back: d.def, cite: d.cite }));
}

/** Глоссарий по алфавиту. */
export function glossary(srcs: Src[], lang: Lang): TermOut[] {
  return definitions(srcs).sort((a, b) => a.term.replace(/^[«"]/, "").localeCompare(b.term.replace(/^[«"]/, ""), lang === "uz" ? "uz" : "ru"));
}

/** План ответа: введение (определение), по пункту на источник с главными мыслями, вывод. */
export function outline(srcs: Src[], lang: Lang, topic?: string): OutlineOut {
  const sents = sentencesOf(srcs);
  const score = centrality(sents);
  const used = new Set<Sentence>();
  const top = (list: Sentence[], k: number) =>
    [...list]
      .filter((s) => !used.has(s))
      .sort((a, b) => score.get(b)! - score.get(a)!)
      .slice(0, k)
      .sort(byPosition)
      .map((s) => (used.add(s), { text: s.text, cite: s.n }));
  const L = (ru: string, uz: string) => (lang === "uz" ? uz : ru);
  const items: OutlineOut["items"] = [];
  const firstDef = sents.find((s) => parseDefinition(s.text));
  if (firstDef) {
    used.add(firstDef);
    items.push({ heading: L("Введение: основное понятие", "Kirish: asosiy tushuncha"), points: [{ text: firstDef.text, cite: firstDef.n }] });
  }
  for (const src of srcs.slice(0, 5)) {
    const pts = top(
      sents.filter((s) => s.n === src.n),
      2,
    );
    if (pts.length) items.push({ heading: src.title.replace(/^(Материал урока|Dars materiali):\s*/i, ""), points: pts });
  }
  const rest = top(sents, 1);
  items.push({
    heading: L("Вывод", "Xulosa"),
    points: rest.length ? rest : [{ text: L("Сформулируйте, что главное нужно запомнить по теме.", "Mavzu bo'yicha eng muhim nimani eslab qolish kerakligini ayting.") }],
  });
  return { title: topic?.trim() || srcs[0]?.title.replace(/^(Материал урока|Dars materiali):\s*/i, "") || L("План ответа", "Javob rejasi"), items };
}
