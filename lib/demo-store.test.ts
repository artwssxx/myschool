import { describe, expect, it } from "vitest";
import { applyDiff } from "./demo-store";

describe("applyDiff", () => {
  const seed = [
    { id: "a", v: 1 },
    { id: "b", v: 2 },
  ];
  it("добавляет, правит и удаляет поверх демо-данных", () => {
    const out = applyDiff(seed, { added: [{ id: "c", v: 3 }], patches: { a: { v: 10 } }, removed: ["b"] });
    expect(out).toEqual([
      { id: "a", v: 10 },
      { id: "c", v: 3 },
    ]);
  });
  it("пустые изменения не трогают список", () => {
    expect(applyDiff(seed, { added: [], patches: {}, removed: [] })).toEqual(seed);
  });
});
