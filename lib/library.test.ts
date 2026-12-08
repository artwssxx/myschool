import { describe, expect, it } from "vitest";
import type { Book } from "@/lib/data/types";
import { daysUntil, filterBooks, parseReservations, reserveUntil } from "./library";

const book = (title: string, author: string, lang: Book["lang"]): Book => ({
  id: title,
  title,
  author,
  year: 2000,
  lang,
  total: 3,
  available: 1,
  cover: "#1f3a6d",
});
const books = [book("O'tkan kunlar", "Abdulla Qodiriy", "uz"), book("Капитанская дочка", "А. С. Пушкин", "ru"), book("Animal Farm", "George Orwell", "en")];

describe("library", () => {
  it("daysUntil", () => {
    expect(daysUntil("2026-12-08", "2026-12-10")).toBe(2);
    expect(daysUntil("2026-12-30", "2027-01-02")).toBe(3);
    expect(daysUntil("2026-12-10", "2026-12-08")).toBe(-2);
  });

  it("поиск по названию и автору, апострофы и регистр", () => {
    expect(filterBooks(books, "o’tkan", null).map((b) => b.id)).toEqual(["O'tkan kunlar"]);
    expect(filterBooks(books, "пушкин", null)).toHaveLength(1);
    expect(filterBooks(books, "", "en").map((b) => b.id)).toEqual(["Animal Farm"]);
    expect(filterBooks(books, "orwell", "ru")).toEqual([]);
  });

  it("бронь — три дня, без воскресенья", () => {
    expect(reserveUntil("2026-12-08")).toBe("2026-12-11"); // вт → пт
    expect(reserveUntil("2026-12-10")).toBe("2026-12-14"); // чт → вс → пн
  });

  it("брони из localStorage: мусор и просроченные отбрасываются", () => {
    expect(parseReservations('{"b1":"2026-12-11","b2":"2026-12-01","b3":5}', "2026-12-08")).toEqual({ b1: "2026-12-11" });
    expect(parseReservations("not json", "2026-12-08")).toEqual({});
    expect(parseReservations(null, "2026-12-08")).toEqual({});
  });
});
