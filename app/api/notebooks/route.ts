import { NextResponse } from "next/server";
import { citesIn, cleanChat, createLimiter, geminiBody, geminiText, NotebookRequest, parseStudio, ruleReply, type NotebookReply } from "@/lib/notebooks/ai";
import { getSchool } from "@/schools";

// ИИ конспектов. POST { slug, lang, action, sources, question?, history? } → { mode, chat? | studio? }.
// С ключом GEMINI_API_KEY отвечает модель строго по источникам; без ключа или при ошибке —
// разбор по правилам (lib/notebooks/rules.ts). Не больше 20 запросов в минуту с одного адреса.

export const dynamic = "force-dynamic";

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
const MAX_BODY = 90_000;
const limiter = createLimiter(20, 60_000);

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0] : req.headers.get("x-real-ip"))?.trim() || "local";
}

async function askGemini(key: string, body: NotebookRequest): Promise<NotebookReply | null> {
  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(geminiBody(body)),
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const text = geminiText(await res.json());
  if (!text) return null;
  if (body.action === "chat") {
    const clean = cleanChat(text);
    return { mode: "ai", chat: { text: clean, cites: citesIn(clean, body.sources.length) } };
  }
  const studio = parseStudio(body.action, text, body.sources.length);
  return studio ? { mode: "ai", studio } : null;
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
  const parsed = NotebookRequest.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const body = parsed.data;
  if (body.action === "chat" && !body.question?.trim()) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const school = getSchool(body.slug);
  if (!school || !school.modules.includes("notebooks")) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const key = process.env.GEMINI_API_KEY;
  if (key) {
    try {
      const reply = await askGemini(key, body);
      if (reply) return NextResponse.json(reply);
    } catch {
      // Сеть, тайм-аут, неожиданный ответ — отвечаем по правилам.
    }
  }
  return NextResponse.json(ruleReply(body));
}
