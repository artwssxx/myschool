// Календарь .ics (iCalendar, RFC 5545) с уроками: файл для Google/Apple/Outlook-календаря.
// Время — по Ташкенту (UTC+5, без перехода на летнее время), в файле — в UTC.

export interface IcsEvent {
  uid: string;
  date: string; // YYYY-MM-DD
  start: string; // HH:MM
  end: string;
  summary: string;
  location?: string;
  description?: string;
  cancelled?: boolean;
}

export const TASHKENT_OFFSET = 5;

/** Экранирование текста: \ ; , и переводы строк. */
export function icsEscape(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Перенос длинной строки: не больше 75 байт, продолжение начинается с пробела. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = parts.length ? 74 : 75;
    if (bytes + b > limit) {
      parts.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  parts.push(cur);
  return parts.join("\r\n ");
}

/** «2026-12-09», «08:00» → «20261209T030000Z» (местное время Ташкента в UTC). */
export function utcStamp(date: string, hm: string, offsetHours = TASHKENT_OFFSET): string {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = hm.split(":").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d, hh - offsetHours, mm));
  return t.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Текст календаря. now — метка DTSTAMP (по умолчанию текущее время). */
export function buildIcs(events: IcsEvent[], opts: { name: string; domain?: string; now?: Date }): string {
  const stamp = (opts.now ?? new Date()).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const domain = opts.domain ?? "myschool.uz";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//my.school//timetable//RU",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsEscape(opts.name)}`,
    "X-WR-TIMEZONE:Asia/Tashkent",
  ];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}@${domain}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${utcStamp(e.date, e.start)}`,
      `DTEND:${utcStamp(e.date, e.end)}`,
      `SUMMARY:${icsEscape(e.summary)}`,
    );
    if (e.location) lines.push(`LOCATION:${icsEscape(e.location)}`);
    if (e.description) lines.push(`DESCRIPTION:${icsEscape(e.description)}`);
    if (e.cancelled) lines.push("STATUS:CANCELLED");
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
