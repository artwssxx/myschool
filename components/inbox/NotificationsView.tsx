"use client";

import type { Notification } from "@/lib/data/helpers";

// ЗАГОТОВКА (делает раздел ученика): страница уведомлений для любой роли — фильтры, непрочитанные,
// «прочитать всё» (демо-хранилище DEMO_KEYS.notificationsRead). hrefBase — префикс школы.
export default function NotificationsView({ items }: { items: Notification[]; hrefBase: string }) {
  return <ul>{items.map((n) => <li key={n.id}>{n.title.ru}</li>)}</ul>;
}
