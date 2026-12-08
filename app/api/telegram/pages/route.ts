import { NextResponse } from "next/server";
import { sanitizePages } from "@/lib/bot/pages";
import { K } from "@/lib/bot/store";
import { checkAdminKey, clientIp } from "@/lib/server/bot";
import { getKv } from "@/lib/server/kv";
import { getSchool } from "@/schools";

// Информационные страницы бота для гостей и родителей. POST { slug, key, pages } — сохранить;
// pages: null — вернуть стандартные.

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { slug?: unknown; key?: unknown; pages?: unknown } | null;
  const check = checkAdminKey(body?.key, clientIp(req));
  if (check !== "ok") return NextResponse.json({ error: check }, { status: check === "not_configured" ? 503 : check === "rate_limited" ? 429 : 401 });
  const school = typeof body?.slug === "string" ? getSchool(body.slug) : undefined;
  if (!school) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const kv = getKv();
  if (body?.pages === null) {
    await kv.del(K.pages(school.slug));
    return NextResponse.json({ ok: true, reset: true });
  }
  const pages = sanitizePages(body?.pages);
  if (!pages || !pages.length) return NextResponse.json({ error: "bad_pages" }, { status: 400 });
  await kv.set(K.pages(school.slug), pages);
  return NextResponse.json({ ok: true, pages });
}
