import { NextResponse } from "next/server";
import { setupBot } from "@/lib/bot/setup";
import { appUrl, botConfig, checkAdminKey, clientIp } from "@/lib/server/bot";
import { createTelegramApi } from "@/lib/server/telegram";

// «Обновить настройки бота»: вебхук с секретом, команды, описание. Только с ключом администратора.

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { key?: unknown } | null;
  const check = checkAdminKey(body?.key, clientIp(req));
  if (check !== "ok") return NextResponse.json({ error: check }, { status: check === "not_configured" ? 503 : check === "rate_limited" ? 429 : 401 });
  const { token, secret } = botConfig();
  if (!token) return NextResponse.json({ error: "no_token" }, { status: 503 });
  if (!secret || !/^[A-Za-z0-9_-]{1,256}$/.test(secret)) return NextResponse.json({ error: "bad_secret" }, { status: 503 });
  const base = appUrl(req.url);
  if (!base.startsWith("https://")) return NextResponse.json({ error: "need_https", appUrl: base }, { status: 400 });
  const steps = await setupBot(createTelegramApi(token), { webhookUrl: `${base}/api/telegram/webhook`, secret });
  return NextResponse.json({ ok: steps.every((s) => s.ok), steps, webhookUrl: `${base}/api/telegram/webhook` });
}
