import type { Kv } from "@/lib/server/kv";
import type { Excuse, Feedback } from "@/lib/data/types";
import type { L } from "@/lib/i18n";
import { DEFAULT_PREFS, type BotRole, type ChatRec, type TgUser } from "./types";

// Ключи хранилища бота и операции над ними. Всё, что «сохраняется» в боте (демо), — здесь.
//   tg:chat:<chatId>                    запись чата (привязка, язык, настройки, шаг мастера)
//   tg:att:<slug>:<date>:<period>       посещаемость, отмеченная учителем в боте
//   tg:hw:<slug>:<date>:<period>        домашнее задание, заданное учителем в боте
//   tg:wo:<slug>                        отработки, отмеченные выполненными
//   tg:exd:<slug>                       решения по справкам (одобрено/отклонено)
//   tg:exn:<slug>                       новые справки, поданные родителями в боте
//   tg:fb:<slug>                        обратная связь из бота
//   tg:pages:<slug>                     информационные страницы для гостей (редактирует администрация)
//   tg:bc:<slug>                        история рассылок

export const K = {
  chat: (id: number) => `tg:chat:${id}`,
  chats: "tg:chat:",
  att: (slug: string, date: string, period: number) => `tg:att:${slug}:${date}:${period}`,
  hw: (slug: string, date: string, period: number) => `tg:hw:${slug}:${date}:${period}`,
  hwPrefix: (slug: string) => `tg:hw:${slug}:`,
  wo: (slug: string) => `tg:wo:${slug}`,
  exd: (slug: string) => `tg:exd:${slug}`,
  exn: (slug: string) => `tg:exn:${slug}`,
  fb: (slug: string) => `tg:fb:${slug}`,
  pages: (slug: string) => `tg:pages:${slug}`,
  bc: (slug: string) => `tg:bc:${slug}`,
};

export function newRec(chatId: number, from: TgUser | undefined, nowIso: string): ChatRec {
  return {
    chatId,
    name: from?.first_name ?? "",
    username: from?.username,
    tgLang: from?.language_code,
    prefs: { ...DEFAULT_PREFS },
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function getRec(kv: Kv, chatId: number): Promise<ChatRec | null> {
  const r = await kv.get<ChatRec>(K.chat(chatId));
  if (r) r.prefs = { ...DEFAULT_PREFS, ...r.prefs };
  return r;
}

export async function putRec(kv: Kv, rec: ChatRec, nowIso: string): Promise<void> {
  rec.updatedAt = nowIso;
  await kv.set(K.chat(rec.chatId), rec);
}

/** Привязанные чаты (по школе, если задана). */
export async function linkedChats(kv: Kv, slug?: string): Promise<ChatRec[]> {
  const all = await kv.list<ChatRec>(K.chats);
  return all
    .map((e) => ({ ...e.value, prefs: { ...DEFAULT_PREFS, ...e.value.prefs } }))
    .filter((r) => r.link && (!slug || r.link.slug === slug));
}

/** Сколько чатов школы привязано по ролям и сколько заблокировали бота. */
export async function linkStats(kv: Kv, slug: string): Promise<{ byRole: Record<BotRole, number>; total: number; blocked: number }> {
  const byRole: Record<BotRole, number> = { student: 0, parent: 0, teacher: 0, admin: 0, librarian: 0 };
  let blocked = 0;
  const chats = await linkedChats(kv, slug);
  for (const r of chats) {
    byRole[r.link!.role]++;
    if (r.blocked) blocked++;
  }
  return { byRole, total: chats.length, blocked };
}

// ── Посещаемость и домашние задания учителя ─────────────────────────────────────────────

export interface AttendanceSave {
  absent: string[];
  at: string;
  by: string;
}

export interface TeacherHomework {
  date: string;
  period: number;
  subjectId: string;
  text: string;
  at: string;
}

export async function teacherHomework(kv: Kv, slug: string): Promise<TeacherHomework[]> {
  return (await kv.list<TeacherHomework>(K.hwPrefix(slug))).map((e) => e.value);
}

// ── Отработки и справки ──────────────────────────────────────────────────────────────────

export type DoneMap = Record<string, { at: string }>;
export type ExcuseDecisions = Record<string, { status: "approved" | "rejected"; at: string }>;

/** Справка, поданная в боте: как Excuse + чат, откуда подана (туда придёт решение). */
export type BotExcuse = Excuse & { chatId: number };

export async function mapOf<T extends object>(kv: Kv, key: string): Promise<T> {
  return ((await kv.get<T>(key)) ?? {}) as T;
}

// ── Обратная связь ───────────────────────────────────────────────────────────────────────

export type BotFeedback = Feedback & { chatId: number };

export async function addFeedback(kv: Kv, slug: string, fb: BotFeedback): Promise<void> {
  const list = (await kv.get<BotFeedback[]>(K.fb(slug))) ?? [];
  list.unshift(fb);
  await kv.set(K.fb(slug), list.slice(0, 200));
}

// ── Информационные страницы и рассылки ──────────────────────────────────────────────────

export interface InfoPage {
  id: string;
  title: L;
  body: L;
}

export type Audience = "all" | "students" | "parents" | "teachers" | "class";

export interface BroadcastRecord {
  id: string;
  at: string;
  audience: Audience;
  classId?: string;
  text: string;
  mode: "self" | "all";
  recipients: number;
  sent: number;
  blocked: number;
  failed: number;
}

export async function addBroadcast(kv: Kv, slug: string, rec: BroadcastRecord): Promise<void> {
  const list = (await kv.get<BroadcastRecord[]>(K.bc(slug))) ?? [];
  list.unshift(rec);
  await kv.set(K.bc(slug), list.slice(0, 50));
}
