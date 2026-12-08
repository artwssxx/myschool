import type { SchoolData, Subject } from "@/lib/data/types";
import { tr, type L, type Lang } from "@/lib/i18n";
import { NOTES } from "@/lib/notebooks/materials";
import { answer, DAY, dayStart, newState } from "./srs";
import type { CardState, Deck, FlashSeed, Rating, StudyLog } from "./types";

// Готовые колоды: по предметам школы из тем пройденных уроков (термины и определения из материалов).
// Плюс демо-история занятий, чтобы у ученика были карточки «к повторению» и тепловая карта.

/** Короткий стабильный хэш строки (FNV-1a, base36). */
export function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** С заглавной — только если начинается со слова (не с формулы вроде «x² + px»). */
const cap = (s: string) => (/^\p{L}\p{L}/u.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** Темы уроков предмета, уже пройденные к сегодняшнему дню (по порядку первого урока). */
export function subjectTopics(data: SchoolData, subjectId: string): { topic: L; first: string; last: string }[] {
  const map = new Map<string, { topic: L; first: string; last: string }>();
  for (const m of data.marks) {
    if (m.subjectId !== subjectId || !m.topic || m.date > data.today) continue;
    const cur = map.get(m.topic.ru);
    if (!cur) map.set(m.topic.ru, { topic: m.topic, first: m.date, last: m.date });
    else {
      if (m.date < cur.first) cur.first = m.date;
      if (m.date > cur.last) cur.last = m.date;
    }
  }
  return [...map.values()].sort((a, b) => a.first.localeCompare(b.first));
}

export function readyDeckFor(data: SchoolData, subject: Subject, lang: Lang): Deck | null {
  const topics = subjectTopics(data, subject.id).filter((x) => NOTES[x.topic.ru]);
  if (!topics.length) return null;
  const cards = topics.flatMap(({ topic }) =>
    NOTES[topic.ru].terms.map((term, i) => ({ id: `r.${subject.id}.${hash(topic.ru)}.${i}`, front: term.t[lang], back: cap(term.d[lang]) })),
  );
  return {
    id: `r-${subject.id}`,
    title: tr(lang, subject.name),
    description: tr(lang, { ru: "Термины из тем уроков: ", uz: "Dars mavzularidagi atamalar: " }) + topics.map((x) => tr(lang, x.topic)).join(", "),
    subjectId: subject.id,
    source: "ready",
    cards,
    createdAt: topics[0].first,
  };
}

export function readyDecks(data: SchoolData, lang: Lang): Deck[] {
  return data.subjects.map((s) => readyDeckFor(data, s, lang)).filter((d): d is Deck => d != null);
}

// ── Демо-история ────────────────────────────────────────────────────────────────────────

function rng(seed: string) {
  let a = parseInt(hash(seed), 36) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Демо-прогресс: ученик занимался по двум-трём колодам последние недели. Прогоняем настоящий
 * алгоритм по выдуманным ответам — состояния получаются честными. Сроки — относительно today.
 */
export function demoProgress(decks: Deck[], today: string, seed: string): Record<string, CardState> {
  const r = rng(`${seed}:flash`);
  const out: Record<string, CardState> = {};
  const studied = decks.slice(0, 3);
  const t0 = dayStart(today);
  studied.forEach((deck, di) => {
    const take = Math.ceil(deck.cards.length * (di === 0 ? 0.8 : di === 1 ? 0.6 : 0.35));
    deck.cards.slice(0, take).forEach((c, ci) => {
      // Первое знакомство — от 30 до 6 дней назад, вечером.
      let now = t0 - (6 + Math.floor(r() * 24)) * DAY + 18 * 3600 * 1000 + ci * 40_000;
      let s = newState();
      // Изучение в тот же вечер.
      s = answer(s, 3, now);
      now += 11 * 60_000;
      s = answer(s, r() < 0.2 ? 4 : 3, now);
      // Повторения по сроку, пока срок не в будущем; часть карточек оставляем «к повторению» сегодня.
      for (let k = 0; k < 6 && s.due < t0; k++) {
        if (s.due >= t0 - 2 * DAY && r() < 0.6) break;
        now = Math.max(now, s.due + (r() < 0.3 ? DAY : 0));
        if (now >= t0) break;
        const roll = r();
        const rating: Rating = roll < 0.12 ? 1 : roll < 0.25 ? 2 : roll < 0.9 ? 3 : 4;
        s = answer(s, rating, now);
        if (s.phase === "relearning") {
          now += 10 * 60_000;
          s = answer(s, 3, now);
        }
      }
      out[c.id] = s;
    });
  });
  return out;
}

/** Демо-журнал: занятия за последние ~4 месяца, серия последних дней до вчера. */
export function demoLog(today: string, seed: string, deckIds: string[]): StudyLog {
  const r = rng(`${seed}:log`);
  const log: StudyLog = {};
  const t0 = dayStart(today);
  const streak = 3 + Math.floor(r() * 4);
  for (let i = 120; i >= 1; i--) {
    const date = new Date(t0 - i * DAY + 5 * 3600 * 1000).toISOString().slice(0, 10);
    const active = i <= streak || r() < (i < 40 ? 0.55 : 0.3);
    if (!active || !deckIds.length) continue;
    const reviews = 5 + Math.floor(r() * (i < 30 ? 55 : 30));
    const newCards = Math.min(reviews, Math.floor(r() * 8));
    const deck = deckIds[Math.floor(r() * Math.min(3, deckIds.length))];
    log[date] = { reviews, newCards, ms: reviews * (6000 + Math.floor(r() * 6000)), decks: { [deck]: { n: newCards, r: reviews - newCards } } };
  }
  return log;
}

/** Всё для страниц карточек: готовые колоды на языке интерфейса и демо-история школы. */
export function flashSeed(data: SchoolData, lang: Lang, slug: string): FlashSeed {
  const ready = readyDecks(data, lang);
  return {
    ready,
    progress: demoProgress(ready, data.today, slug),
    log: demoLog(data.today, slug, ready.map((d) => d.id)),
    now: Date.now(),
    today: data.today,
  };
}
