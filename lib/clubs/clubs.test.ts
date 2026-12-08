import { describe, expect, it } from "vitest";
import type { Club, SchoolEvent } from "@/lib/data/types";
import { eventIcs, filterClubs, filterEvents, googleCalendarUrl, icsEscape, icsFold, icsUtc, norm, placesLeft, ticketCode, waitlistPosition } from "./clubs";

const club = (over: Partial<Club>): Club => ({
  id: "c1",
  name: { ru: "Робототехника", uz: "Robototexnika" },
  about: { ru: "Arduino и датчики", uz: "Arduino va datchiklar" },
  category: "it",
  leaderId: "t1",
  schedule: { ru: "Вт — 15:00", uz: "Se — 15:00" },
  room: "IT-1",
  members: 10,
  capacity: 16,
  joinMode: "open",
  joined: false,
  ...over,
});

const ev = (over: Partial<SchoolEvent>): SchoolEvent => ({
  id: "e1",
  title: { ru: "Ярмарка проектов", uz: "Loyihalar yarmarkasi" },
  about: { ru: "Проекты учеников", uz: "O'quvchilar loyihalari" },
  date: "2026-12-17",
  time: "14:00",
  place: { ru: "Спортзал", uz: "Sport zali" },
  capacity: 60,
  registered: 41,
  audience: { ru: "5–11 классы", uz: "5–11-sinflar" },
  going: false,
  ...over,
});

describe("поиск и фильтры", () => {
  const clubs = [club({}), club({ id: "c2", name: { ru: "Футбол", uz: "Futbol" }, category: "sport", joined: true, leaderId: "t2" }), club({ id: "c3", name: { ru: "Хор", uz: "Xor" }, about: { ru: "Песни", uz: "Qo'shiqlar" }, category: "art" })];
  it("ищет по обоим языкам, руководителю и без учёта апострофа", () => {
    expect(filterClubs(clubs, { q: "робот" }).map((c) => c.id)).toEqual(["c1"]);
    expect(filterClubs(clubs, { q: "FUTBOL" }).map((c) => c.id)).toEqual(["c2"]);
    expect(filterClubs(clubs, { q: "qoʻshiq" }).map((c) => c.id)).toEqual(["c3"]);
    expect(filterClubs(clubs, { q: "каримов", leaders: { t2: "Каримов Азиз" } }).map((c) => c.id)).toEqual(["c2"]);
  });
  it("категория и «мои»", () => {
    expect(filterClubs(clubs, { cat: "art" }).map((c) => c.id)).toEqual(["c3"]);
    expect(filterClubs(clubs, { mine: true }).map((c) => c.id)).toEqual(["c2"]);
  });
  it("события: только предстоящие, по дате, фильтр по кружку", () => {
    const list = [ev({ id: "past", date: "2026-12-01" }), ev({ id: "b", date: "2026-12-20" }), ev({ id: "a", date: "2026-12-10", clubId: "c2" }), ev({ id: "a0", date: "2026-12-10", time: "09:00" })];
    expect(filterEvents(list, { today: "2026-12-08" }).map((e) => e.id)).toEqual(["a0", "a", "b"]);
    expect(filterEvents(list, { today: "2026-12-08", cat: "sport", clubs }).map((e) => e.id)).toEqual(["a"]);
  });
  it("norm", () => {
    expect(norm("  Ёлка  O‘zbek ")).toBe("елка o'zbek");
  });
});

describe("места, лист ожидания, билет", () => {
  it("свободные места", () => {
    expect(placesLeft(ev({}))).toBe(19);
    expect(placesLeft(ev({ registered: 70 }))).toBe(0);
    expect(placesLeft(club({}))).toBe(6);
  });
  it("позиция в листе ожидания стабильна и в пределах 1–4", () => {
    const p = waitlistPosition("ev-science");
    expect(p).toBe(waitlistPosition("ev-science"));
    expect(p).toBeGreaterThanOrEqual(1);
    expect(p).toBeLessThanOrEqual(4);
  });
  it("код билета стабилен и различается", () => {
    const a = ticketCode("chinor", "ev-1", "s1");
    expect(a).toMatch(/^[0-9A-Z]{3}-[0-9A-Z]{4}$/);
    expect(ticketCode("chinor", "ev-1", "s1")).toBe(a);
    expect(ticketCode("chinor", "ev-2", "s1")).not.toBe(a);
  });
});

describe("календарь .ics", () => {
  it("время Ташкента переводится в UTC", () => {
    expect(icsUtc("2026-12-17", "14:00")).toBe("20261217T090000Z");
    expect(icsUtc("2026-12-17", "03:30")).toBe("20261216T223000Z");
    expect(icsUtc("2027-01-01", "01:00")).toBe("20261231T200000Z");
    expect(icsUtc("2026-12-31", "23:00", 120)).toBe("20261231T200000Z");
  });
  it("экранирование и перенос строк", () => {
    expect(icsEscape("a, b; c\\d\nновая")).toBe("a\\, b\\; c\\\\d\\nновая");
    const long = "DESCRIPTION:" + "Ярмарка научных проектов ".repeat(6);
    const folded = icsFold(long);
    const parts = folded.split("\r\n");
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(new TextEncoder().encode(p).length).toBeLessThanOrEqual(75);
    expect(parts.slice(1).every((p) => p.startsWith(" "))).toBe(true);
    expect(parts.map((p, i) => (i ? p.slice(1) : p)).join("")).toBe(long);
  });
  it("файл события", () => {
    const ics = eventIcs({ uid: "ev-1@chinor.myschool.uz", title: "Ярмарка, проекты", description: "Жюри", location: "Спортзал", date: "2026-12-17", time: "14:00", stamp: "20261208T080000Z" }, "Школа");
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART:20261217T090000Z\r\n");
    expect(ics).toContain("DTEND:20261217T110000Z\r\n");
    expect(ics).toContain("SUMMARY:Ярмарка\\, проекты\r\n");
    expect(ics).toContain("UID:ev-1@chinor.myschool.uz");
    expect(ics.split("\r\n").filter((l) => /^BEGIN:/.test(l))).toHaveLength(3);
  });
  it("ссылка Google Календаря", () => {
    const u = new URL(googleCalendarUrl({ title: "Концерт", date: "2026-12-24", time: "11:00", location: "Актовый зал" }));
    expect(u.hostname).toBe("calendar.google.com");
    expect(u.searchParams.get("dates")).toBe("20261224T060000Z/20261224T080000Z");
    expect(u.searchParams.get("location")).toBe("Актовый зал");
  });
});
