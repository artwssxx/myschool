import type { Message } from "@/lib/data/helpers";

// Внутренняя почта школы: переписки по теме (threadId), входящие и отправленные, непрочитанные.
// Прочитанность — у получателя: поле read письма или своя отметка в демо-хранилище.

export type MailBox = "inbox" | "sent";
export type MailReadMap = Record<string, boolean>;

export interface MailThread {
  id: string;
  subject: string;
  /** Письма по порядку (старые сверху). */
  messages: Message[];
  last: Message;
  /** Непрочитанных писем, адресованных мне. */
  unread: number;
  /** С кем переписка (кроме меня). */
  with: string[];
}

export const ALL = "all";

/** Письмо адресовано мне (лично или всем). */
export function isToMe(m: Message, meId: string): boolean {
  return m.to.some((x) => x.id === meId || x.id === ALL);
}

export function readKey(meId: string, msgId: string): string {
  return `${meId}:${msgId}`;
}

export function isUnread(m: Message, meId: string, read: MailReadMap): boolean {
  return isToMe(m, meId) && m.from.id !== meId && !m.read && !read[readKey(meId, m.id)];
}

const stamp = (m: Message) => `${m.date} ${m.time}`;

/** Тема без «Re:». */
export function baseSubject(s: string): string {
  return s.replace(/^\s*((re|fwd?)\s*:\s*)+/i, "").trim();
}

/**
 * Переписки ящика: «входящие» — есть письмо мне, «отправленные» — есть письмо от меня.
 * Свежие сверху.
 */
export function mailThreads(messages: Message[], meId: string, box: MailBox, read: MailReadMap = {}): MailThread[] {
  const byThread = new Map<string, Message[]>();
  for (const m of messages) {
    const mine = m.from.id === meId || isToMe(m, meId);
    if (!mine) continue;
    const list = byThread.get(m.threadId);
    if (list) list.push(m);
    else byThread.set(m.threadId, [m]);
  }
  const out: MailThread[] = [];
  for (const [id, list] of byThread) {
    const inBox = box === "inbox" ? list.some((m) => isToMe(m, meId) && m.from.id !== meId) : list.some((m) => m.from.id === meId);
    if (!inBox) continue;
    const sorted = [...list].sort((a, b) => stamp(a).localeCompare(stamp(b)) || a.id.localeCompare(b.id));
    const last = sorted[sorted.length - 1];
    const others = new Set<string>();
    for (const m of sorted) {
      if (m.from.id !== meId) others.add(m.from.name);
      for (const t of m.to) if (t.id !== meId && t.id !== ALL && t.name) others.add(t.name);
    }
    out.push({
      id,
      subject: baseSubject(sorted[0].subject) || "—",
      messages: sorted,
      last,
      unread: sorted.filter((m) => isUnread(m, meId, read)).length,
      with: [...others],
    });
  }
  return out.sort((a, b) => stamp(b.last).localeCompare(stamp(a.last)) || a.id.localeCompare(b.id));
}

export function unreadMail(messages: Message[], meId: string, read: MailReadMap = {}): number {
  return messages.filter((m) => isUnread(m, meId, read)).length;
}

/** Ответ в переписке: кому — всем участникам, кроме меня (кроме рассылки «всем»). */
export function replyRecipients(thread: MailThread, meId: string): { id: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const m of thread.messages) {
    if (m.from.id !== meId) seen.set(m.from.id, m.from.name);
    for (const t of m.to) if (t.id !== meId && t.id !== ALL && t.name) seen.set(t.id, t.name);
  }
  return [...seen].map(([id, name]) => ({ id, name }));
}
