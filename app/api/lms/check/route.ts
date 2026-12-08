import { NextResponse } from "next/server";
import { z } from "zod";
import { gradeQuiz } from "@/lib/lms/check";
import { findCourse } from "@/lib/lms/content";
import { variantSeed } from "@/lib/lms/variant";
import { getSchool } from "@/schools";

// Проверка ответов курса на сервере: правильные ответы не уходят в браузер до отправки.
// POST { action: "quiz", slug, courseId, blockId, variant, attempt, answers } → QuizResult
//   (баллы по вопросам; правильные ответы и разбор — только если это разрешают настройки теста);
// POST { action: "code", slug, courseId, blockId } → { tests } — все тесты задачи (и скрытые),
//   когда ученик отправляет решение: код запускается в его браузере.

export const dynamic = "force-dynamic";

const MAX_BODY = 40_000;
const WINDOW = 60_000;
const LIMIT = 60;
const hits = new Map<string, number[]>();

function limited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > LIMIT;
}

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0] : req.headers.get("x-real-ip"))?.trim() || "local";
}

const id = z.string().min(1).max(64).regex(/^[\w-]+$/);
const AnswerSchema = z.union([z.string().max(500), z.array(z.string().max(200)).max(40), z.record(z.string().max(32), z.string().max(500))]);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("quiz"), slug: id, courseId: id, blockId: id, variant: z.string().max(80), attempt: z.number().int().min(1).max(1000), answers: z.record(z.string().max(64), AnswerSchema) }),
  z.object({ action: z.literal("code"), slug: id, courseId: id, blockId: id }),
]);

export async function POST(req: Request) {
  if (limited(clientIp(req))) return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "retry-after": "30" } });
  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ error: "too_large" }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }
  const parsed = Body.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const body = parsed.data;

  const school = getSchool(body.slug);
  if (!school || !school.modules.includes("courses")) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const course = findCourse(school, body.courseId);
  const block = course?.modules.flatMap((m) => m.lessons).flatMap((l) => l.blocks).find((b) => b.id === body.blockId);
  if (!course || !block) return NextResponse.json({ error: "not_found" }, { status: 404 });

  if (body.action === "quiz") {
    if (block.kind !== "quiz") return NextResponse.json({ error: "bad_request" }, { status: 400 });
    const result = gradeQuiz(block, body.answers, variantSeed(body.variant), body.attempt);
    return NextResponse.json(result, { headers: { "cache-control": "no-store" } });
  }
  if (block.kind !== "code") return NextResponse.json({ error: "bad_request" }, { status: 400 });
  return NextResponse.json({ tests: block.tests.map((t) => ({ args: t.args, expected: t.expected, hidden: !!t.hidden })) }, { headers: { "cache-control": "no-store" } });
}
