import { NextResponse } from "next/server";
import { getSchoolData } from "@/lib/data";
import {
  AssistantRequest,
  buildAssistantContext,
  createRateLimiter,
  geminiBody,
  parseGemini,
  ruleAnswer,
  type AssistantContext,
  type ChatMessage,
} from "@/lib/assistant";
import { cleanReply } from "@/lib/assistant-text";
import type { Lang } from "@/lib/i18n";
import { getSchool } from "@/schools";

// ИИ-помощник ученика. POST { slug, lang, messages } → { reply, mode }.
// С ключом GEMINI_API_KEY отвечает модель; без ключа или при ошибке — правила по данным кабинета.

export const dynamic = "force-dynamic";

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
const MAX_BODY = 120_000;
const limiter = createRateLimiter(20, 60_000);

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0] : req.headers.get("x-real-ip"))?.trim() || "local";
}

async function askGemini(key: string, ctx: AssistantContext, lang: Lang, messages: ChatMessage[]): Promise<string | null> {
  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(geminiBody(ctx, lang, messages)),
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const text = parseGemini(await res.json());
  return text ? cleanReply(text) : null;
}

export async function POST(req: Request) {
  const rl = limiter.check(clientIp(req));
  if (!rl.ok) return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "retry-after": String(rl.retryAfter) } });

  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ error: "too_large" }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }
  const parsed = AssistantRequest.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { slug, lang, messages } = parsed.data;
  const last = messages[messages.length - 1];
  if (last.role !== "user") return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const school = getSchool(slug);
  if (!school || !school.modules.includes("assistant")) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const ctx = buildAssistantContext(school, getSchoolData(school));

  const key = process.env.GEMINI_API_KEY;
  if (key) {
    try {
      const reply = await askGemini(key, ctx, lang, messages);
      if (reply) return NextResponse.json({ reply, mode: "ai" });
    } catch {
      // Сеть, тайм-аут, неожиданный ответ — отвечаем по правилам.
    }
  }
  return NextResponse.json({ reply: ruleAnswer(last.content, ctx, lang), mode: "demo" });
}
