"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { nowTashkentHM, todayTashkent, type Message } from "@/lib/data/helpers";
import { demoId, DEMO_KEYS, useDemoCollection, useDemoState } from "@/lib/demo-store";
import { fmtDay } from "@/lib/i18n";
import { baseSubject, isUnread, mailThreads, readKey, replyRecipients, unreadMail, type MailBox, type MailReadMap, type MailThread } from "@/lib/student/mail";

export type MailContact = { id: string; name: string; sub: string };

/** Письмо с именами вложенных файлов (вложения в демо — только имена). */
type Mail = Message & { attachments?: string[] };

/** Свой ключ раздела: прочитанные письма по получателю (Record<"<me>:<id>", true>). */
const READ_KEY = "inbox.mail.read";
const EMPTY_READ: MailReadMap = {};

// Внутренняя почта школы для любой роли (ученик, родитель, учитель): входящие / отправленные,
// переписка по теме (threadId), ответ, новое письмо (кому — из contacts), вложения-имена, непрочитанные.
// Новые письма — useDemoCollection(DEMO_KEYS.messages): адресат видит их в своём кабинете.
// Адрес: ?box=sent, ?thread=<id>, ?compose=1 (&to=<id контакта>).
export default function Mailbox({ messages, me, contacts }: { messages: Message[]; me: { id: string; name: string; role: Message["from"]["role"] }; contacts: MailContact[] }) {
  const t = useT();
  const { lang } = useSchool();
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const col = useDemoCollection<Mail>(DEMO_KEYS.messages, messages);
  const [read, setRead] = useDemoState<MailReadMap>(READ_KEY, EMPTY_READ);
  const [q, setQ] = useState("");

  const box: MailBox = sp.get("box") === "sent" ? "sent" : "inbox";
  const threadId = sp.get("thread");
  const composing = sp.get("compose") === "1";
  const composeTo = sp.get("to");

  const go = (next: Record<string, string | null>) => {
    const u = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) u.set(k, v);
      else u.delete(k);
    }
    const s = u.toString();
    router.replace(s ? `${path}?${s}` : path, { scroll: false });
  };

  const threads = useMemo(() => mailThreads(col.items, me.id, box, read), [col.items, me.id, box, read]);
  const shown = q.trim()
    ? threads.filter((th) => `${th.subject} ${th.with.join(" ")} ${th.messages.map((m) => m.body).join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()))
    : threads;
  const allThreads = useMemo(() => [...mailThreads(col.items, me.id, "inbox", read), ...mailThreads(col.items, me.id, "sent", read)], [col.items, me.id, read]);
  const thread = threadId ? allThreads.find((th) => th.id === threadId) ?? null : null;
  const unread = unreadMail(col.items, me.id, read);

  const openThread = (th: MailThread) => {
    const ids = th.messages.filter((m) => isUnread(m, me.id, read)).map((m) => readKey(me.id, m.id));
    if (ids.length) setRead((r) => ({ ...r, ...Object.fromEntries(ids.map((k) => [k, true])) }));
    go({ thread: th.id, compose: null, to: null });
  };

  const send = (draft: { to: { id: string; name: string }[]; subject: string; body: string; attachments: string[] }, threadOf?: MailThread) => {
    const id = demoId("msg");
    col.add({
      id,
      threadId: threadOf?.id ?? demoId("th"),
      from: { id: me.id, name: me.name, role: me.role },
      to: draft.to,
      subject: draft.subject,
      body: draft.body,
      date: todayTashkent(),
      time: nowTashkentHM(),
      read: false,
      attachments: draft.attachments.length ? draft.attachments : undefined,
    });
    return id;
  };

  const when = (m: Message) => (m.date === todayTashkent() ? m.time : fmtDay(lang, m.date, true));
  const listHidden = !!thread || composing;

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
      {/* Список переписок */}
      <section className={`card min-w-0 overflow-hidden ${listHidden ? "hidden lg:block" : ""}`}>
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <div className="grid grid-cols-2 gap-1 rounded-btn bg-surface-2 p-1" role="group" aria-label={t({ ru: "Папки", uz: "Papkalar" })}>
            <button type="button" className="tab text-center" aria-selected={box === "inbox"} onClick={() => go({ box: null, thread: null })}>
              {t({ ru: "Входящие", uz: "Kiruvchi" })}
              {unread > 0 && <span className="ml-1.5 tabular-nums">{unread}</span>}
            </button>
            <button type="button" className="tab text-center" aria-selected={box === "sent"} onClick={() => go({ box: "sent", thread: null })}>
              {t({ ru: "Отправленные", uz: "Yuborilgan" })}
            </button>
          </div>
          <div className="flex gap-2">
            <label className="relative block min-w-0 flex-1">
              <span className="sr-only">{t({ ru: "Поиск по письмам", uz: "Xatlar bo'yicha qidirish" })}</span>
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"><I.Search size={16} /></span>
              <input className="field pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t({ ru: "Поиск", uz: "Qidirish" })} />
            </label>
            <button type="button" className="btn btn-pri flex-none px-3.5" onClick={() => go({ compose: "1", thread: null, to: null })}>
              <I.Pencil size={16} />
              {t({ ru: "Написать", uz: "Yozish" })}
            </button>
          </div>
        </div>
        {shown.length ? (
          <ul className="max-h-[70vh] divide-y divide-line overflow-y-auto">
            {shown.map((th) => {
              const on = th.id === thread?.id;
              const fromLine = box === "sent" ? th.with.join(", ") : th.last.from.id === me.id ? th.with.join(", ") : th.last.from.name;
              return (
                <li key={th.id}>
                  <button type="button" onClick={() => openThread(th)} className={`flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-surface-2 ${on ? "bg-surface-2" : ""}`} aria-current={on ? "true" : undefined}>
                    <Avatar name={box === "sent" ? th.with[0] ?? "?" : th.last.from.id === me.id ? th.with[0] ?? "?" : th.last.from.name} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className={`min-w-0 flex-1 truncate text-[14px] text-ink ${th.unread ? "font-extrabold" : "font-semibold"}`}>{fromLine || t({ ru: "Всем", uz: "Hammaga" })}</span>
                        <span className="flex-none text-[12px] text-muted tabular-nums">{when(th.last)}</span>
                      </span>
                      <span className={`block truncate text-[14px] ${th.unread ? "font-bold text-ink" : "text-ink-2"}`}>{th.subject}</span>
                      <span className="block truncate text-[13px] text-muted">{th.last.body}</span>
                    </span>
                    {th.unread > 0 && <span className="mt-1.5 h-2.5 w-2.5 flex-none rounded-full bg-pri" aria-label={t({ ru: "Есть непрочитанные", uz: "O'qilmaganlar bor" })} />}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col items-start gap-2 p-5 text-[14px] text-muted">
            <I.Inbox size={22} />
            {q ? t({ ru: "Ничего не нашлось", uz: "Hech narsa topilmadi" }) : box === "sent" ? t({ ru: "Вы ещё не отправляли писем", uz: "Siz hali xat yubormagansiz" }) : t({ ru: "Писем пока нет", uz: "Hozircha xatlar yo'q" })}
          </div>
        )}
      </section>

      {/* Переписка / новое письмо */}
      <section className={`min-w-0 ${listHidden ? "" : "hidden lg:block"}`}>
        {composing ? (
          <Compose
            contacts={contacts}
            initialTo={composeTo && contacts.some((c) => c.id === composeTo) ? composeTo : ""}
            onCancel={() => go({ compose: null, to: null })}
            onSend={(d) => {
              send(d);
              go({ compose: null, to: null, box: "sent", thread: null });
            }}
          />
        ) : thread ? (
          <ThreadView
            thread={thread}
            meId={me.id}
            when={(m) => `${fmtDay(lang, m.date)}, ${m.time}`}
            onBack={() => go({ thread: null })}
            onReply={(body, attachments) => send({ to: replyRecipients(thread, me.id), subject: `Re: ${baseSubject(thread.subject)}`, body, attachments }, thread)}
            canReply={replyRecipients(thread, me.id).length > 0}
          />
        ) : (
          <div className="card card-pad flex min-h-[260px] flex-col items-center justify-center gap-3 text-center text-[15px] text-muted">
            <span className="flex h-12 w-12 items-center justify-center rounded-chip bg-pri-soft text-pri-text"><I.Mail size={22} /></span>
            {t({ ru: "Выберите письмо слева или напишите новое", uz: "Chapdan xatni tanlang yoki yangisini yozing" })}
          </div>
        )}
      </section>
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  const ini = name.split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";
  return <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-pri-soft text-[13px] font-extrabold text-pri-text" aria-hidden="true">{ini}</span>;
}

function FilesPicker({ files, setFiles }: { files: string[]; setFiles: (f: string[]) => void }) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="btn btn-ghost cursor-pointer px-3">
        <I.Upload size={16} />
        {t({ ru: "Прикрепить файл", uz: "Fayl biriktirish" })}
        <input
          type="file"
          multiple
          className="sr-only"
          onChange={(e) => {
            const names = [...(e.target.files ?? [])].map((f) => f.name);
            if (names.length) setFiles([...files, ...names.filter((n) => !files.includes(n))]);
            e.target.value = "";
          }}
        />
      </label>
      {files.map((f) => (
        <span key={f} className="chip max-w-full bg-surface-2 text-ink-2">
          <I.FileText size={13} />
          <span className="truncate">{f}</span>
          <button type="button" className="-mr-1 flex h-6 w-6 items-center justify-center rounded-full hover:bg-surface" onClick={() => setFiles(files.filter((x) => x !== f))} aria-label={t({ ru: `Убрать ${f}`, uz: `${f} ni olib tashlash` })}>
            <I.Close size={12} />
          </button>
        </span>
      ))}
    </div>
  );
}

function ThreadView({ thread, meId, when, onBack, onReply, canReply }: { thread: MailThread; meId: string; when: (m: Message) => string; onBack: () => void; onReply: (body: string, files: string[]) => void; canReply: boolean }) {
  const t = useT();
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  return (
    <div className="card overflow-hidden">
      <div className="flex items-start gap-2 border-b border-line p-4 sm:p-5">
        <button type="button" onClick={onBack} className="flex h-10 w-10 flex-none items-center justify-center rounded-btn border border-line-2 text-ink-2 hover:bg-surface-2 lg:hidden" aria-label={t({ ru: "К списку писем", uz: "Xatlar ro'yxatiga" })}>
          <I.ArrowLeft size={18} />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="h-display text-[20px] [overflow-wrap:anywhere] sm:text-[22px]">{thread.subject}</h2>
          <div className="mt-1 text-[13px] text-muted">
            {thread.with.length ? thread.with.join(", ") : t({ ru: "Рассылка для всех", uz: "Hamma uchun xabar" })} · {t({ ru: `${thread.messages.length} в переписке`, uz: `yozishmada ${thread.messages.length} ta` })}
          </div>
        </div>
      </div>
      <ol className="flex flex-col gap-3 p-4 sm:p-5">
        {thread.messages.map((m) => {
          const mine = m.from.id === meId;
          const att = (m as Mail).attachments ?? [];
          return (
            <li key={m.id} className={`max-w-[92%] rounded-card px-4 py-3 ${mine ? "self-end bg-pri-soft" : "self-start bg-surface-2"}`}>
              <div className="flex flex-wrap items-baseline gap-x-2 text-[12.5px]">
                <span className="font-bold text-ink">{mine ? t({ ru: "Вы", uz: "Siz" }) : m.from.name}</span>
                <span className="text-muted">{when(m)}</span>
              </div>
              <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed text-ink [overflow-wrap:anywhere]">{m.body}</p>
              {att.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {att.map((f) => (
                    <span key={f} className="chip max-w-full bg-surface text-ink-2"><I.FileText size={13} /><span className="truncate">{f}</span></span>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {canReply ? (
        <form
          className="flex flex-col gap-3 border-t border-line p-4 sm:p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!body.trim()) return;
            onReply(body.trim(), files);
            setBody("");
            setFiles([]);
            setSent(true);
          }}
        >
          <label className="sr-only" htmlFor={`reply-${thread.id}`}>{t({ ru: "Ответ", uz: "Javob" })}</label>
          <textarea id={`reply-${thread.id}`} className="field min-h-[96px]" value={body} onChange={(e) => { setBody(e.target.value); setSent(false); }} placeholder={t({ ru: "Ваш ответ…", uz: "Javobingiz…" })} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FilesPicker files={files} setFiles={setFiles} />
            <div className="flex items-center gap-3">
              {sent && <span className="text-[13px] font-semibold text-good" role="status">{t({ ru: "Отправлено", uz: "Yuborildi" })}</span>}
              <button type="submit" className="btn btn-pri" disabled={!body.trim()}>
                <I.Send size={16} />
                {t({ ru: "Ответить", uz: "Javob berish" })}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <p className="border-t border-line p-4 text-[13px] text-muted sm:p-5">{t({ ru: "На рассылку для всех ответить нельзя — напишите отправителю новое письмо.", uz: "Hammaga yuborilgan xatga javob berib bo'lmaydi — yuboruvchiga yangi xat yozing." })}</p>
      )}
    </div>
  );
}

function Compose({ contacts, initialTo, onCancel, onSend }: { contacts: MailContact[]; initialTo: string; onCancel: () => void; onSend: (d: { to: { id: string; name: string }[]; subject: string; body: string; attachments: string[] }) => void }) {
  const t = useT();
  const [to, setTo] = useState(initialTo);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const contact = contacts.find((c) => c.id === to);
  const ok = !!contact && subject.trim() && body.trim();
  return (
    <form
      className="card card-pad flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (!ok || !contact) return;
        onSend({ to: [{ id: contact.id, name: contact.name }], subject: subject.trim(), body: body.trim(), attachments: files });
      }}
    >
      <div className="flex items-center gap-2">
        <button type="button" onClick={onCancel} className="flex h-10 w-10 flex-none items-center justify-center rounded-btn border border-line-2 text-ink-2 hover:bg-surface-2 lg:hidden" aria-label={t({ ru: "Назад", uz: "Orqaga" })}>
          <I.ArrowLeft size={18} />
        </button>
        <h2 className="h-display text-[22px]">{t({ ru: "Новое письмо", uz: "Yangi xat" })}</h2>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold text-ink-2">{t({ ru: "Кому", uz: "Kimga" })}</span>
        <select className="field" value={to} onChange={(e) => setTo(e.target.value)} aria-invalid={tried && !contact}>
          <option value="">{t({ ru: "Выберите адресата", uz: "Qabul qiluvchini tanlang" })}</option>
          {contacts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} — {c.sub}
            </option>
          ))}
        </select>
        {tried && !contact && <span className="text-[13px] font-semibold text-bad">{t({ ru: "Выберите, кому написать", uz: "Kimga yozishni tanlang" })}</span>}
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold text-ink-2">{t({ ru: "Тема", uz: "Mavzu" })}</span>
        <input className="field" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} aria-invalid={tried && !subject.trim()} />
        {tried && !subject.trim() && <span className="text-[13px] font-semibold text-bad">{t({ ru: "Напишите тему", uz: "Mavzuni yozing" })}</span>}
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold text-ink-2">{t({ ru: "Текст", uz: "Matn" })}</span>
        <textarea className="field min-h-[160px]" value={body} onChange={(e) => setBody(e.target.value)} aria-invalid={tried && !body.trim()} />
        {tried && !body.trim() && <span className="text-[13px] font-semibold text-bad">{t({ ru: "Напишите текст письма", uz: "Xat matnini yozing" })}</span>}
      </label>
      <FilesPicker files={files} setFiles={setFiles} />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>{t({ ru: "Отмена", uz: "Bekor qilish" })}</button>
        <button type="submit" className="btn btn-pri">
          <I.Send size={16} />
          {t({ ru: "Отправить", uz: "Yuborish" })}
        </button>
      </div>
      <p className="text-[12.5px] text-muted">{t({ ru: "Демо: письмо и имена файлов сохраняются только в этом браузере, сами файлы никуда не загружаются.", uz: "Demo: xat va fayl nomlari faqat shu brauzerda saqlanadi, fayllarning o'zi hech qayerga yuklanmaydi." })}</p>
    </form>
  );
}
