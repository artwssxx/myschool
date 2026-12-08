"use client";

import type { Message } from "@/lib/data/helpers";

export type MailContact = { id: string; name: string; sub: string };

// ЗАГОТОВКА (делает раздел ученика): внутренняя почта школы для любой роли — входящие, отправленные,
// переписка по теме, новое письмо (кому — из contacts). Новые письма — DEMO_KEYS.messages.
export default function Mailbox({ messages }: { messages: Message[]; me: { id: string; name: string; role: Message["from"]["role"] }; contacts: MailContact[] }) {
  return <ul>{messages.map((m) => <li key={m.id}>{m.subject}</li>)}</ul>;
}
