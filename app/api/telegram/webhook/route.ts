import { after, NextResponse } from "next/server";
import { handleUpdate } from "@/lib/bot/handler";
import type { TgUpdate } from "@/lib/bot/types";
import { botConfig, botDeps, safeEqual } from "@/lib/server/bot";

// Вебхук Telegram. Проверяет секрет в заголовке X-Telegram-Bot-Api-Secret-Token, сразу отвечает 200,
// а апдейт обрабатывает после ответа (after) — Telegram не ждёт и не повторяет запрос.

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_BODY = 256_000;
// Последние апдейты в этом процессе: Telegram может прислать тот же апдейт повторно.
const seen: number[] = [];

export async function POST(req: Request) {
  const { token, secret } = botConfig();
  if (!token || !secret) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const given = req.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!safeEqual(given, secret)) return NextResponse.json({ error: "forbidden" }, { status: 401 });

  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ ok: true });
  let update: TgUpdate | null = null;
  try {
    update = JSON.parse(raw) as TgUpdate;
  } catch {
    update = null;
  }
  if (!update || typeof update.update_id !== "number" || seen.includes(update.update_id)) return NextResponse.json({ ok: true });
  seen.push(update.update_id);
  if (seen.length > 500) seen.splice(0, seen.length - 500);

  const deps = botDeps(req.url)!;
  const u = update;
  after(async () => {
    try {
      await handleUpdate(u, deps);
    } catch (e) {
      // Без содержимого апдейта и без токена: только тип ошибки.
      console.error("telegram update failed:", e instanceof Error ? e.message.replace(/bot\d+:[\w-]+/g, "bot***") : "unknown");
    }
  });
  return NextResponse.json({ ok: true });
}
