import { buildAssistantContext, geminiBody, parseGemini, ruleAnswer, type ChatMessage } from "@/lib/assistant";
import { cleanReply } from "@/lib/assistant-text";
import { getSchoolData } from "@/lib/data";
import type { Lang } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";

// Общий вызов ИИ-помощника для сервера: контекст из данных кабинета, Gemini при GEMINI_API_KEY,
// иначе (и при любой ошибке модели) — ответы по правилам. Используют бот (lib/bot) и, при желании,
// веб-чат (app/api/assistant/route.ts делает то же своим кодом).

export const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

export interface AskInput {
  school: SchoolConfig;
  lang: Lang;
  messages: ChatMessage[];
  /** Кто спрашивает: ученик (по умолчанию) или родитель — тогда модель знает, что говорит со взрослым. */
  audience?: "student" | "parent";
  today?: string;
  fetchImpl?: typeof fetch;
  apiKey?: string;
}

export async function askAssistant(inp: AskInput): Promise<{ reply: string; mode: "ai" | "demo" }> {
  const data = getSchoolData(inp.school, inp.today);
  const ctx = buildAssistantContext(inp.school, data);
  const last = inp.messages[inp.messages.length - 1]?.content ?? "";
  const key = inp.apiKey ?? process.env.GEMINI_API_KEY;
  if (key) {
    try {
      const body = geminiBody(ctx, inp.lang, inp.messages);
      if (inp.audience === "parent") {
        const note = `\n\nВажно: сейчас пишет не ученик, а его родитель (${data.parent.name}). Обращайся к родителю на «вы», говори об ученике в третьем лице.`;
        body.systemInstruction.parts[0].text += note;
      }
      const res = await (inp.fetchImpl ?? fetch)(GEMINI_URL, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20_000),
        cache: "no-store",
      });
      if (res.ok) {
        const text = parseGemini(await res.json());
        if (text) return { reply: cleanReply(text), mode: "ai" };
      }
    } catch {
      // Сеть, тайм-аут, неожиданный ответ — отвечаем по правилам.
    }
  }
  return { reply: ruleAnswer(last, ctx, inp.lang), mode: "demo" };
}
