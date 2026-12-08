import type { L } from "@/lib/i18n";
import type { Notification, NotificationKind } from "@/lib/data/helpers";

// Уведомления любой роли: группы видов для фильтра, прочитанность с учётом демо-отметок
// (DEMO_KEYS.notificationsRead), подсчёт непрочитанных. Чистые функции — покрыты тестом.

export type NotifGroup = "marks" | "tasks" | "attendance" | "news" | "other";

export const NOTIF_GROUPS: { key: NotifGroup; label: L }[] = [
  { key: "marks", label: { ru: "Оценки", uz: "Baholar" } },
  { key: "tasks", label: { ru: "Задания", uz: "Vazifalar" } },
  { key: "attendance", label: { ru: "Посещаемость", uz: "Davomat" } },
  { key: "news", label: { ru: "Объявления", uz: "E'lonlar" } },
  { key: "other", label: { ru: "Другое", uz: "Boshqa" } },
];

export const KIND_GROUP: Record<NotificationKind, NotifGroup> = {
  mark: "marks",
  control: "tasks",
  homework: "tasks",
  workoff: "tasks",
  absence: "attendance",
  excuse: "attendance",
  announcement: "news",
  lesson_change: "news",
  library: "other",
  course: "other",
  message: "other",
};

export type ReadMap = Record<string, boolean>;

export function isRead(n: Notification, read: ReadMap): boolean {
  return n.read || read[n.id] === true;
}

export function unreadCount(items: Notification[], read: ReadMap): number {
  return items.filter((n) => !isRead(n, read)).length;
}

/** Новые сверху. */
export function sortNotifications(items: Notification[]): Notification[] {
  return [...items].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || a.id.localeCompare(b.id));
}

export function filterNotifications(items: Notification[], read: ReadMap, f: { unread?: boolean; group?: NotifGroup | null }): Notification[] {
  return sortNotifications(items).filter((n) => (!f.unread || !isRead(n, read)) && (!f.group || KIND_GROUP[n.kind] === f.group));
}

/** Какие группы есть в списке (для фильтра — пустые не показываем). */
export function groupsPresent(items: Notification[]): NotifGroup[] {
  const has = new Set(items.map((n) => KIND_GROUP[n.kind]));
  return NOTIF_GROUPS.map((g) => g.key).filter((k) => has.has(k));
}

/** Отметить прочитанными: новая карта прочитанного. */
export function markRead(read: ReadMap, ids: string[]): ReadMap {
  const next = { ...read };
  for (const id of ids) next[id] = true;
  return next;
}

/** Группы по дням для списка: [дата, уведомления]. */
export function byDay(items: Notification[]): [string, Notification[]][] {
  const m = new Map<string, Notification[]>();
  for (const n of items) {
    const list = m.get(n.date);
    if (list) list.push(n);
    else m.set(n.date, [n]);
  }
  return [...m.entries()];
}
