import { NextResponse } from "next/server";
import { runDigest } from "@/lib/bot/digest";
import { botConfig, botDeps, safeEqual } from "@/lib/server/bot";

// Вечерний cron (vercel.json, 14:00 UTC = 19:00 по Ташкенту): сводка на завтра ученикам и родителям,
// напоминание учителям об уроках без посещаемости. Vercel передаёт CRON_SECRET в Authorization: Bearer.

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const { cronSecret } = botConfig();
  if (!cronSecret) return NextResponse.json({ error: "cron_secret_not_set" }, { status: 503 });
  const auth = req.headers.get("authorization") ?? "";
  if (!safeEqual(auth, `Bearer ${cronSecret}`)) return NextResponse.json({ error: "forbidden" }, { status: 401 });
  const deps = botDeps(req.url);
  if (!deps) return NextResponse.json({ error: "bot_not_configured" }, { status: 503 });
  const stats = await runDigest(deps);
  return NextResponse.json({ ok: true, storage: deps.kv.backend, ...stats });
}
