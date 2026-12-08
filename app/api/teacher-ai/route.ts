import { NextResponse } from "next/server";
import { createRateLimiter } from "@/lib/assistant";
import { geminiRequestBody, gradeFromText, parseGeminiText, TeacherAiRequest, templateAnswer, type AiResult } from "@/lib/staff/ai";
import { getSchool } from "@/schools";

// ИИ для урока (кабинет учителя). POST { slug, lang, tool, subject, topic, grade, … } → { text, mode, check? }.
// С ключом GEMINI_API_KEY отвечает модель (gemini-2.5-flash); без ключа или при ошибке — шаблоны по теме.

export const dynamic = "force-dynamic";

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
const MAX_BODY = 20_000;
const limiter = createRateLimiter(12, 60_000);

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0] : req.headers.get("x-real-ip"))?.trim() || "local";
}

async function askGemini(key: string, body: TeacherAiRequest): Promise<string | null> {
  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(geminiRequestBody(body)),
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  });
  if (!res.ok) return null;
  return parseGeminiText(await res.json());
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
  const parsed = TeacherAiRequest.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const body = parsed.data;
  if (body.tool === "check" && !body.work?.trim()) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (!getSchool(body.slug)) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const fallback = templateAnswer(body);
  const key = process.env.GEMINI_API_KEY;
  if (key) {
    try {
      const text = await askGemini(key, body);
      if (text) {
        const out: AiResult = { text, mode: "ai" };
        if (body.tool === "check" && fallback.check) {
          // Оценку модели (если есть) показываем вместо формальной; баллы по правилам — как ориентир.
          const g = gradeFromText(text);
          out.check = g ? { ...fallback.check, grade: g } : fallback.check;
        }
        return NextResponse.json(out);
      }
    } catch {
      // Сеть, тайм-аут, неожиданный ответ — отвечаем по шаблонам.
    }
  }
  return NextResponse.json(fallback);
}
