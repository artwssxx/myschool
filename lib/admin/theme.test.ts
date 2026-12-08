import { describe, expect, it } from "vitest";
import chinor from "@/schools/chinor";
import { normHex, sanitizeTheme, themeDiff, themeSnippet } from "./theme";

describe("редактор оформления", () => {
  it("цвета", () => {
    expect(normHex("#ABC")).toBe("#aabbcc");
    expect(normHex("1f3a6d")).toBe("#1f3a6d");
    expect(normHex("red")).toBeNull();
  });

  it("неверные значения заменяются исходными", () => {
    const t = sanitizeTheme({ primary: "nope", radius: "huge" as never, headingFont: "unbounded", logo: { mark: "star", initials: "ABCD" } }, chinor.theme);
    expect(t.primary).toBe(chinor.theme.primary);
    expect(t.radius).toBe(chinor.theme.radius);
    expect(t.headingFont).toBe("unbounded");
    expect(t.logo).toEqual({ mark: "star", initials: "ABC" });
    expect(themeDiff(t, chinor.theme)).toEqual(["headingFont", "logo"]);
  });

  it("фрагмент для schools/<slug>.ts — валидный объект темы", () => {
    const snip = themeSnippet(chinor.theme);
    expect(snip.startsWith("  theme: {")).toBe(true);
    // Фрагмент — это свойство объекта: оборачиваем и вычисляем.
    const obj = new Function(`return {${snip}}`)() as { theme: typeof chinor.theme };
    expect(obj.theme).toEqual(chinor.theme);
  });
});
