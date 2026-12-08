import { describe, expect, it } from "vitest";
import { publicQuestion } from "@/lib/lms/check";
import { findCourse } from "@/lib/lms/content";
import { variantSeed } from "@/lib/lms/variant";
import type { PublicQuestion } from "@/lib/lms/types";
import { POST } from "./route";

let ip = 0;
const req = (body: unknown) =>
  new Request("http://localhost/api/lms/check", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `10.1.0.${++ip}` }, body: JSON.stringify(body) });

describe("POST /api/lms/check", () => {
  it("тест: баллы по вопросам, ответы — по настройке «показывать всегда»", async () => {
    const res = await POST(req({ action: "quiz", slug: "chinor", courseId: "quadratic", blockId: "def-quiz", variant: "s5", attempt: 1, answers: { "def-q1": "c", "def-q3": "-6", "def-q2": { b1: "2", b2: "−7", b3: "3" } } }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.results.find((r: { id: string }) => r.id === "def-q1")).toMatchObject({ correct: true });
    expect(json.results.find((r: { id: string }) => r.id === "def-q2")).toMatchObject({ correct: true, score: 3 });
    expect(json.results.find((r: { id: string }) => r.id === "def-q4")).toMatchObject({ correct: false, score: 0 });
    expect(json.reveal["def-q1"]).toEqual({ type: "single", answer: "c" });
    expect(json.explain["def-q3"].ru).toContain("−6");
  });

  it("порядок проверяется в вариантe ученика, ответы скрыты до последней попытки", async () => {
    const course = findCourse({ kind: "school" }, "quadratic")!;
    const block = course.modules[1].lessons[0].blocks.find((b) => b.id === "form-quiz")!;
    if (block.kind !== "quiz") throw new Error();
    const q = block.questions.find((x) => x.id === "form-q4")!;
    const pub = publicQuestion(q, variantSeed("s5")) as Extract<PublicQuestion, { type: "order" }>;
    const right = q.type === "order" ? q.items.map((it) => pub.items.find((p) => p.text.ru === it.text.ru)!.id) : [];
    const res = await POST(req({ action: "quiz", slug: "kelajak", courseId: "quadratic", blockId: "form-quiz", variant: "s5", attempt: 1, answers: { "form-q4": right, "form-q3": "0,85" } }));
    const json = await res.json();
    expect(json.results.find((r: { id: string }) => r.id === "form-q4").correct).toBe(true);
    expect(json.results.find((r: { id: string }) => r.id === "form-q3")).toMatchObject({ correct: true, score: 2 });
    expect(json.passed).toBe(false);
    expect(json.reveal).toBeUndefined();
    const last = await (await POST(req({ action: "quiz", slug: "kelajak", courseId: "quadratic", blockId: "form-quiz", variant: "s5", attempt: 3, answers: {} }))).json();
    expect(last.reveal["form-q4"].answer).toEqual(right);
  });

  it("код: все тесты, включая скрытые, только по запросу на проверку", async () => {
    const res = await POST(req({ action: "code", slug: "kelajak", courseId: "js-functions", blockId: "br-code" }));
    const json = await res.json();
    expect(json.tests.length).toBe(7);
    expect(json.tests.filter((t: { hidden: boolean }) => t.hidden).length).toBe(3);
  });

  it("ошибки: чужая школа, неизвестный блок, неверный тип, плохое тело", async () => {
    expect((await POST(req({ action: "quiz", slug: "quyosh", courseId: "quadratic", blockId: "def-quiz", variant: "x", attempt: 1, answers: {} }))).status).toBe(404);
    expect((await POST(req({ action: "quiz", slug: "chinor", courseId: "quadratic", blockId: "nope", variant: "x", attempt: 1, answers: {} }))).status).toBe(404);
    expect((await POST(req({ action: "code", slug: "chinor", courseId: "quadratic", blockId: "def-quiz" }))).status).toBe(400);
    expect((await POST(req({ action: "quiz", slug: "chinor", courseId: "quadratic", blockId: "def-quiz", variant: "x", attempt: 0, answers: {} }))).status).toBe(400);
    expect((await POST(new Request("http://localhost/api/lms/check", { method: "POST", body: "{" }))).status).toBe(400);
  });
});
