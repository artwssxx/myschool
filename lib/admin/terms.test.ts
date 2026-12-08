import { describe, expect, it } from "vitest";
import { checkBells, shiftBells, toHM, toMin } from "./terms";

const bells = [
  { period: 1, start: "08:00", end: "08:45" },
  { period: 2, start: "08:55", end: "09:40" },
  { period: 3, start: "09:50", end: "10:35" },
];

describe("звонки", () => {
  it("время туда и обратно", () => {
    expect(toMin("08:05")).toBe(485);
    expect(toHM(485)).toBe("08:05");
    expect(Number.isNaN(toMin("25:00"))).toBe(true);
    expect(Number.isNaN(toMin("8.00"))).toBe(true);
  });
  it("нормальные звонки без замечаний", () => {
    expect(checkBells(bells)).toEqual([]);
  });
  it("пересечение и конец раньше начала — ошибки", () => {
    const bad = [bells[0], { period: 2, start: "08:40", end: "09:25" }, { period: 3, start: "10:00", end: "09:50" }];
    const issues = checkBells(bad);
    expect(issues.filter((x) => x.level === "error").map((x) => x.period)).toEqual([2, 3]);
  });
  it("короткая перемена и длинный урок — предупреждения", () => {
    const w = checkBells([bells[0], { period: 2, start: "08:47", end: "09:42" }]);
    expect(w.map((x) => x.level)).toEqual(["warn", "warn"]);
  });
  it("сдвиг звонков с урока", () => {
    const s = shiftBells(bells, 2, 10);
    expect(s[0]).toEqual(bells[0]);
    expect(s[1]).toEqual({ period: 2, start: "09:05", end: "09:50" });
    expect(checkBells(s)).toEqual([]);
  });
});
