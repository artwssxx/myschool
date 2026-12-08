import type { SchoolData } from "@/lib/data/types";
import { tr, type Lang } from "@/lib/i18n";
import type { Kv } from "@/lib/server/kv";
import type { SchoolConfig } from "@/lib/schools/types";
import { deliver } from "./send";
import { addBroadcast, linkedChats, type Audience, type BroadcastRecord } from "./store";
import type { BotApi, ChatRec, Screen } from "./types";
import { esc, screen } from "./ui";

// Рассылки администрации через бота: аудитория, текст, отправка себе (предпросмотр) или всем.

export const MAX_BROADCAST = 3500;
export const AUDIENCES: Audience[] = ["all", "students", "parents", "teachers", "class"];

export function isAudience(v: unknown): v is Audience {
  return typeof v === "string" && (AUDIENCES as string[]).includes(v);
}

/** Попадает ли чат в аудиторию. Класс — ученики и родители класса (в демо персоны есть только у класса демо-ученика). */
export function inAudience(rec: ChatRec, audience: Audience, classId: string | undefined, data: SchoolData): boolean {
  const role = rec.link?.role;
  if (!role) return false;
  switch (audience) {
    case "all":
      return true;
    case "students":
      return role === "student";
    case "parents":
      return role === "parent";
    case "teachers":
      return role === "teacher";
    case "class":
      return !!classId && classId === data.classGroup.id && (role === "student" || role === "parent");
  }
}

export async function audienceChats(kv: Kv, slug: string, audience: Audience, classId: string | undefined, data: SchoolData): Promise<ChatRec[]> {
  return (await linkedChats(kv, slug)).filter((r) => !r.blocked && inAudience(r, audience, classId, data));
}

/** Чаты администрации школы — «Отправить себе». */
export async function adminChats(kv: Kv, slug: string): Promise<ChatRec[]> {
  return (await linkedChats(kv, slug)).filter((r) => !r.blocked && r.link!.role === "admin");
}

export function broadcastScreen(school: SchoolConfig, text: string, lang: Lang): Screen {
  return screen(`<b>${esc(tr(lang, { ru: "Объявление", uz: "E'lon" }))} · ${esc(school.appName)}</b>\n\n${esc(text.trim())}`);
}

export interface SendBroadcastInput {
  api: BotApi;
  kv: Kv;
  school: SchoolConfig;
  data: SchoolData;
  audience: Audience;
  classId?: string;
  text: string;
  mode: "self" | "all";
  now?: number;
  pauseMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

export async function sendBroadcast(inp: SendBroadcastInput): Promise<BroadcastRecord> {
  const now = inp.now ?? Date.now();
  const chats = inp.mode === "self" ? await adminChats(inp.kv, inp.school.slug) : await audienceChats(inp.kv, inp.school.slug, inp.audience, inp.classId, inp.data);
  const stats = await deliver(inp.api, inp.kv, chats, (r) => broadcastScreen(inp.school, inp.text, r.lang ?? (r.tgLang?.startsWith("uz") ? "uz" : "ru")), {
    pauseMs: inp.pauseMs ?? 50,
    sleep: inp.sleep,
    nowIso: new Date(now).toISOString(),
  });
  const rec: BroadcastRecord = {
    id: `bc-${now.toString(36)}`,
    at: new Date(now).toISOString(),
    audience: inp.audience,
    classId: inp.audience === "class" ? inp.classId : undefined,
    text: inp.text.trim(),
    mode: inp.mode,
    recipients: chats.length,
    sent: stats.sent,
    blocked: stats.blocked,
    failed: stats.failed,
  };
  if (inp.mode === "all") await addBroadcast(inp.kv, inp.school.slug, rec);
  return rec;
}
