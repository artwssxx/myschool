import type { Club, SchoolEvent } from "@/lib/data/types";
import type { L } from "@/lib/i18n";

// Кружки и мероприятия: подписи, поиск и фильтры ленты, места и лист ожидания, файл календаря (.ics).

export type ClubCategory = Club["category"];

export const CATEGORIES: ClubCategory[] = ["science", "it", "art", "sport", "language", "social"];

export const CATEGORY_LABEL: Record<ClubCategory, L> = {
  science: { ru: "Наука", uz: "Fan" },
  it: { ru: "IT", uz: "IT" },
  art: { ru: "Творчество", uz: "Ijod" },
  sport: { ru: "Спорт", uz: "Sport" },
  language: { ru: "Языки", uz: "Tillar" },
  social: { ru: "Общество", uz: "Jamiyat" },
};

/** Ключи демо-хранилища раздела (общие DEMO_KEYS.clubs / DEMO_KEYS.events — членство и запись). */
export const CLUB_KEYS = {
  requests: "clubs.requests", // Record<clubId, { date }> — заявки на вступление
  proposals: "clubs.proposals", // string[] — id отправленных предложений (Feedback в DEMO_KEYS.feedback)
  waitlist: "events.waitlist", // Record<eventId, { at: string; pos: number }> — лист ожидания
} as const;

export type ClubRequests = Record<string, { date: string }>;
export type Waitlist = Record<string, { at: string; pos: number }>;

export type FeedTab = "all" | "clubs" | "events" | "mine";
export const FEED_TABS: FeedTab[] = ["all", "clubs", "events", "mine"];

/** Строка для поиска: нижний регистр, ё → е, все виды узбекского апострофа → «'». */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[`ʻʼ‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function hay(parts: (string | L | undefined)[]): string {
  return norm(parts.flatMap((p) => (p == null ? [] : typeof p === "string" ? [p] : [p.ru, p.uz])).join(" "));
}

export function matchQuery(text: string, q: string): boolean {
  const words = norm(q).split(" ").filter(Boolean);
  return words.every((w) => text.includes(w));
}

export interface ClubFilter {
  q?: string;
  cat?: ClubCategory | null;
  mine?: boolean;
  /** Имена руководителей по id — ищутся тоже. */
  leaders?: Record<string, string>;
}

export function filterClubs(clubs: Club[], f: ClubFilter): Club[] {
  return clubs.filter((c) => {
    if (f.mine && !c.joined) return false;
    if (f.cat && c.category !== f.cat) return false;
    if (f.q && !matchQuery(hay([c.name, c.about, c.schedule, c.room, CATEGORY_LABEL[c.category], f.leaders?.[c.leaderId]]), f.q)) return false;
    return true;
  });
}

export interface EventFilter {
  q?: string;
  today: string;
  mine?: boolean;
  /** Категория кружка-организатора. */
  cat?: ClubCategory | null;
  clubs?: Club[];
}

/** Предстоящие мероприятия (сегодня и позже) по дате и времени. */
export function filterEvents(events: SchoolEvent[], f: EventFilter): SchoolEvent[] {
  return events
    .filter((e) => {
      if (e.date < f.today) return false;
      if (f.mine && !e.going) return false;
      if (f.cat) {
        const club = f.clubs?.find((c) => c.id === e.clubId);
        if (!club || club.category !== f.cat) return false;
      }
      if (f.q && !matchQuery(hay([e.title, e.about, e.place, e.audience]), f.q)) return false;
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}

/** Свободные места. */
export function placesLeft(x: { capacity: number; members?: number; registered?: number }): number {
  return Math.max(0, x.capacity - (x.registered ?? x.members ?? 0));
}

/** Место в листе ожидания: демо-очередь из 1–4 человек перед учеником, зависит только от id. */
export function waitlistPosition(eventId: string): number {
  let h = 0;
  for (const ch of eventId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return 1 + (h % 4);
}

/** Код билета: короткий и стабильный для пары «мероприятие — ученик». */
export function ticketCode(slug: string, eventId: string, studentId: string): string {
  let h = 2166136261;
  for (const ch of `${slug}|${eventId}|${studentId}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const s = h.toString(36).toUpperCase().padStart(7, "0").slice(-7);
  return `${s.slice(0, 3)}-${s.slice(3)}`;
}

// ── Календарь (.ics) ─────────────────────────────────────────────────────────────────

const TASHKENT_OFFSET_H = 5;

/** «2026-12-17» + «14:00» по Ташкенту → «20261217T090000Z» (UTC). */
export function icsUtc(date: string, time: string, plusMinutes = 0): string {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const ms = Date.UTC(y, m - 1, d, hh - TASHKENT_OFFSET_H, mm + plusMinutes);
  return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Экранирование текста по RFC 5545: \ ; , и переводы строк. */
export function icsEscape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Перенос длинных строк: не больше 75 байт, продолжение начинается с пробела. */
export function icsFold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = out.length ? 74 : 75; // у строк-продолжений первый байт — пробел
    if (bytes + b > limit) {
      out.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export interface IcsEvent {
  uid: string;
  title: string;
  description?: string;
  location?: string;
  date: string;
  time: string;
  /** Длительность в минутах (по умолчанию 2 часа). */
  minutes?: number;
  url?: string;
  /** Метка создания (UTC, как в icsUtc), чтобы файл был детерминированным в тестах. */
  stamp: string;
}

export function eventIcs(e: IcsEvent, calName: string): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//my.school//events//RU",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsEscape(calName)}`,
    "BEGIN:VEVENT",
    `UID:${e.uid}`,
    `DTSTAMP:${e.stamp}`,
    `DTSTART:${icsUtc(e.date, e.time)}`,
    `DTEND:${icsUtc(e.date, e.time, e.minutes ?? 120)}`,
    `SUMMARY:${icsEscape(e.title)}`,
    ...(e.description ? [`DESCRIPTION:${icsEscape(e.description)}`] : []),
    ...(e.location ? [`LOCATION:${icsEscape(e.location)}`] : []),
    ...(e.url ? [`URL:${e.url}`] : []),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT1H",
    `DESCRIPTION:${icsEscape(e.title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(icsFold).join("\r\n") + "\r\n";
}

/** Ссылка «Добавить в Google Календарь». */
export function googleCalendarUrl(e: Omit<IcsEvent, "uid" | "stamp">): string {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${icsUtc(e.date, e.time)}/${icsUtc(e.date, e.time, e.minutes ?? 120)}`,
    ...(e.description ? { details: e.url ? `${e.description}\n${e.url}` : e.description } : {}),
    ...(e.location ? { location: e.location } : {}),
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
