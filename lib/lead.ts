import { z } from "zod";

// Заявка школы с лендинга. Проверяем здесь, а пересылаем в UniHelper (/api/partners):
// там заявки партнёров сохраняются и уходят команде в Telegram.

/** Длина сообщения: у UniHelper предел 1000 символов, плюс наш префикс. */
export const LEAD_MESSAGE_MAX = 900;
export const LEAD_PREFIX = "[my.school]";

/** Телефон (+998 90 123 45 67), Telegram (@name или t.me/name) или e-mail. */
export function isContact(raw: string): boolean {
  const s = raw.trim();
  if (/^\+?[\d\s()-]+$/.test(s)) {
    const digits = s.replace(/\D/g, "").length;
    return digits >= 7 && digits <= 15;
  }
  if (/^@?[A-Za-z][A-Za-z0-9_]{3,31}$/.test(s)) return true;
  if (/^(https?:\/\/)?(www\.)?t\.me\/[A-Za-z][A-Za-z0-9_]{3,31}\/?$/i.test(s)) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}

export const leadSchema = z.object({
  org: z.string().trim().min(2).max(120),
  name: z.string().trim().min(2).max(80),
  contact: z.string().trim().min(5).max(120).refine(isContact),
  message: z.string().trim().max(LEAD_MESSAGE_MAX).default(""),
  consent: z.literal(true),
});

export type Lead = z.infer<typeof leadSchema>;
export type LeadField = keyof Lead;
export const LEAD_FIELDS: LeadField[] = ["org", "name", "contact", "message", "consent"];

export type LeadParse = { ok: true; lead: Lead } | { ok: false; fields: LeadField[] };

/** Проверка тела запроса: либо заявка, либо список полей с ошибками. */
export function parseLead(body: unknown): LeadParse {
  const r = leadSchema.safeParse(body);
  if (r.success) return { ok: true, lead: r.data };
  const fields = new Set<LeadField>();
  for (const issue of r.error.issues) {
    const f = issue.path[0];
    if (typeof f === "string" && (LEAD_FIELDS as string[]).includes(f)) fields.add(f as LeadField);
  }
  // Тело не объект вовсе — подсвечиваем обязательные поля.
  if (!fields.size) LEAD_FIELDS.filter((f) => f !== "message").forEach((f) => fields.add(f));
  return { ok: false, fields: LEAD_FIELDS.filter((f) => fields.has(f)) };
}

/** Поле-ловушка для ботов: людям не видно, боты его заполняют. */
export function isBot(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const v = (body as Record<string, unknown>).website;
  return typeof v === "string" && v.trim().length > 0;
}

/** Тело для UniHelper POST /api/partners. */
export function toPartnerPayload(lead: Lead) {
  return {
    kind: "school" as const,
    org: lead.org,
    name: lead.name,
    contact: lead.contact,
    message: `${LEAD_PREFIX} ${lead.message}`.trim(),
    consent: true as const,
  };
}

/**
 * Ограничение частоты в памяти процесса: не больше limit запросов за windowMs с одного ключа.
 * На serverless память не общая между инстансами — это защита от случайного спама, а не строгий учёт.
 */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return {
    take(key: string, now = Date.now()): { ok: boolean; retryAfter: number } {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return { ok: false, retryAfter: Math.ceil((recent[0] + windowMs - now) / 1000) };
      }
      recent.push(now);
      hits.set(key, recent);
      if (hits.size > 5000) {
        for (const [k, ts] of hits) if (!ts.some((t) => now - t < windowMs)) hits.delete(k);
      }
      return { ok: true, retryAfter: 0 };
    },
  };
}

/** IP клиента из заголовков прокси (Vercel ставит x-forwarded-for). */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim() || "local";
}
