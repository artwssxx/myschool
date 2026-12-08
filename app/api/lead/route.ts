import { NextResponse } from "next/server";
import { PRODUCT } from "@/lib/brand";
import { clientIp, createRateLimiter, isBot, parseLead, toPartnerPayload } from "@/lib/lead";

// Заявка школы с лендинга → UniHelper /api/partners (сохраняет заявку и пишет команде в Telegram).
// LEAD_DRY_RUN=1 — ничего не пересылаем, только пишем в лог (для разработки и тестов).

const limiter = createRateLimiter(5, 60_000);

export async function POST(req: Request) {
  const rate = limiter.take(clientIp(req.headers));
  if (!rate.ok) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": String(rate.retryAfter) } });
  }

  const body: unknown = await req.json().catch(() => null);
  // Бот заполнил поле-ловушку: отвечаем как обычно, но никуда не отправляем.
  if (isBot(body)) return NextResponse.json({ ok: true });

  const parsed = parseLead(body);
  if (!parsed.ok) return NextResponse.json({ error: "invalid", fields: parsed.fields }, { status: 400 });

  const payload = toPartnerPayload(parsed.lead);
  if (process.env.LEAD_DRY_RUN === "1") {
    console.info("[lead] dry run, not forwarded:", { ...payload, contact: mask(payload.contact) });
    return NextResponse.json({ ok: true, dryRun: true });
  }

  try {
    const res = await fetch(`${PRODUCT.unihelperUrl}/api/partners`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("[lead] UniHelper answered", res.status);
      return NextResponse.json({ error: res.status === 429 ? "rate_limited" : "upstream" }, { status: res.status === 429 ? 429 : 502 });
    }
  } catch (e) {
    console.error("[lead] UniHelper unreachable:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "upstream" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}

function mask(s: string): string {
  return s.length <= 4 ? "***" : `${s.slice(0, 3)}***${s.slice(-2)}`;
}
