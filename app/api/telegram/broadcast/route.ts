import { NextResponse } from "next/server";
import { isAudience, MAX_BROADCAST, sendBroadcast } from "@/lib/bot/broadcast";
import { getSchoolData } from "@/lib/data";
import { checkAdminKey, clientIp } from "@/lib/server/bot";
import { getKv } from "@/lib/server/kv";
import { telegramFromEnv } from "@/lib/server/telegram";
import { getSchool } from "@/schools";

// Рассылка через бота. POST { slug, key, audience, classId?, text, mode: "self" | "all" }.
// «self» — предпросмотр в Telegram администрации школы (чаты, привязанные как «Администрация»).

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const check = checkAdminKey(body?.key, clientIp(req));
  if (check !== "ok") return NextResponse.json({ error: check }, { status: check === "not_configured" ? 503 : check === "rate_limited" ? 429 : 401 });
  const school = typeof body?.slug === "string" ? getSchool(body.slug) : undefined;
  if (!school) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const api = telegramFromEnv();
  if (!api) return NextResponse.json({ error: "no_token" }, { status: 503 });
  const text = typeof body?.text === "string" ? body.text.replace(/\r\n?/g, "\n").trim() : "";
  if (!text || text.length > MAX_BROADCAST) return NextResponse.json({ error: "bad_text" }, { status: 400 });
  const audience = body?.audience;
  if (!isAudience(audience)) return NextResponse.json({ error: "bad_audience" }, { status: 400 });
  const data = getSchoolData(school);
  const classId = typeof body?.classId === "string" && data.classes.some((c) => c.id === body.classId) ? body.classId : undefined;
  if (audience === "class" && !classId) return NextResponse.json({ error: "bad_class" }, { status: 400 });
  const mode = body?.mode === "all" ? "all" : "self";
  const result = await sendBroadcast({ api, kv: getKv(), school, data, audience, classId, text, mode });
  if (mode === "self" && result.recipients === 0) return NextResponse.json({ error: "no_admin_chat" }, { status: 409 });
  return NextResponse.json({ ok: true, result });
}
