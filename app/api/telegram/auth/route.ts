import { NextResponse } from "next/server";
import { recoverLink } from "@/lib/bot/handler";
import { getRec, newRec, putRec } from "@/lib/bot/store";
import { isBotRole } from "@/lib/bot/types";
import { LANG_COOKIE } from "@/lib/i18n";
import { botConfig, clientIp } from "@/lib/server/bot";
import { getKv } from "@/lib/server/kv";
import { createTelegramApi } from "@/lib/server/telegram";
import { verifyInitData } from "@/lib/server/tg-auth";
import { createRateLimiter } from "@/lib/assistant";

// Вход из мини-приложения: проверка initData (подпись и срок) → роль и школа из привязки в боте.
// POST { initData } → { ok, slug, role, lang } | { error: "not_linked" | "bad_init_data" | ... }.

export const dynamic = "force-dynamic";

const limiter = createRateLimiter(30, 60_000);

export async function POST(req: Request) {
  if (!limiter.check(clientIp(req)).ok) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const { token } = botConfig();
  if (!token) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const body = (await req.json().catch(() => null)) as { initData?: unknown } | null;
  const initData = typeof body?.initData === "string" ? body.initData.slice(0, 8192) : "";
  const v = verifyInitData(initData, token);
  if (!v.ok) return NextResponse.json({ error: v.reason === "expired" ? "expired" : "bad_init_data" }, { status: 401 });

  const kv = getKv();
  let rec = await getRec(kv, v.user.id);
  if (!rec?.link) {
    // Хранилище в памяти могло «забыть» привязку — восстанавливаем по кнопке меню чата.
    const restored = await recoverLink(createTelegramApi(token), v.user.id);
    if (restored) {
      const nowIso = new Date().toISOString();
      rec ??= newRec(v.user.id, { id: v.user.id, first_name: v.user.first_name ?? "", username: v.user.username, language_code: v.user.language_code }, nowIso);
      rec.link = { slug: restored.slug, role: restored.role, at: nowIso };
      if (restored.lang) rec.lang = restored.lang;
      await putRec(kv, rec, nowIso);
    }
  }
  if (!rec?.link || !isBotRole(rec.link.role)) return NextResponse.json({ error: "not_linked" }, { status: 404 });
  const code = v.user.language_code ?? rec.tgLang ?? "";
  const lang = rec.lang ?? (code.toLowerCase().startsWith("uz") ? "uz" : "ru");
  const res = NextResponse.json({ ok: true, slug: rec.link.slug, role: rec.link.role, lang });
  res.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: 365 * 86400, sameSite: "lax" });
  return res;
}
