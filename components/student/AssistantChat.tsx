"use client";

import { useEffect, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { MAX_CHARS, MAX_MESSAGES, toBlocks } from "@/lib/assistant-text";
import type { L } from "@/lib/i18n";

// Чат с ИИ-помощником. Ответы — простой текст: абзацы и списки, без HTML.

type Msg = { role: "user" | "assistant"; content: string; mode?: "ai" | "demo" };
type Failure = { text: L; retry: string };

const SUGGESTIONS: L[] = [
  { ru: "Что задали на завтра?", uz: "Ertaga nima vazifa berilgan?" },
  { ru: "Какие у меня слабые предметы?", uz: "Qaysi fanlardan zaifroqman?" },
  { ru: "Составь план подготовки к контрольной", uz: "Nazorat ishiga tayyorgarlik rejasini tuz" },
  { ru: "Объясни теорему Пифагора", uz: "Pifagor teoremasini tushuntir" },
];

/** Текст ответа: абзацы, маркированные и нумерованные списки. */
function AssistantText({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2.5 text-[15px] leading-relaxed [overflow-wrap:anywhere]">
      {toBlocks(text).map((b, i) =>
        b.type === "p" ? (
          <p key={i}>
            {b.lines.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                {l}
              </span>
            ))}
          </p>
        ) : b.type === "ul" ? (
          <ul key={i} className="flex flex-col gap-1 pl-1">
            {b.items.map((it, j) => (
              <li key={j} className="flex gap-2">
                <span className="mt-[0.6em] h-1.5 w-1.5 flex-none rounded-full bg-current opacity-50" aria-hidden="true" />
                <span className="min-w-0">{it}</span>
              </li>
            ))}
          </ul>
        ) : (
          <ol key={i} className="flex flex-col gap-1 pl-1">
            {b.items.map((it, j) => (
              <li key={j} className="flex gap-2">
                <span className="w-5 flex-none text-right font-bold tabular-nums opacity-60">{j + 1}.</span>
                <span className="min-w-0">{it}</span>
              </li>
            ))}
          </ol>
        ),
      )}
    </div>
  );
}

function Avatar() {
  return (
    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-pri-soft text-pri-text" aria-hidden="true">
      <I.Sparkles size={16} />
    </span>
  );
}

export function AssistantChat({ firstName, aiOn, initialQuestion }: { firstName: string; aiOn: boolean; initialQuestion?: string }) {
  const { school, lang } = useSchool();
  const t = useT();
  const storeKey = `ms-chat:${school.slug}`;
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Переписка живёт до закрытия вкладки. Вопрос из ссылки (?q= с главной) отправляется один раз.
  const asked = useRef(false);
  useEffect(() => {
    let loaded: Msg[] = [];
    try {
      const v: unknown = JSON.parse(sessionStorage.getItem(storeKey) ?? "[]");
      if (Array.isArray(v)) loaded = v.filter((m): m is Msg => (m?.role === "user" || m?.role === "assistant") && typeof m?.content === "string").slice(-40);
    } catch {}
    setMessages(loaded);
    if (initialQuestion && !asked.current) {
      asked.current = true;
      const url = new URL(window.location.href);
      url.searchParams.delete("q");
      window.history.replaceState(null, "", url);
      void send(initialQuestion, loaded);
    }
    // send — обычная функция компонента; эффект нужен один раз на школу.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeKey]);
  useEffect(() => {
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(messages.slice(-40)));
    } catch {}
  }, [messages, storeKey]);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy, failure]);

  const resize = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  };

  async function send(raw: string, base: Msg[] = messages) {
    const content = raw.trim().slice(0, MAX_CHARS);
    if (!content || busy) return;
    const next: Msg[] = [...base, { role: "user", content }];
    setMessages(next);
    setInput("");
    setFailure(null);
    setBusy(true);
    requestAnimationFrame(resize);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug: school.slug, lang, messages: next.slice(-MAX_MESSAGES).map(({ role, content }) => ({ role, content })) }),
      });
      if (res.status === 429) {
        setFailure({
          text: {
            ru: "Слишком много вопросов подряд. Подождите минуту и спросите снова.",
            uz: "Ketma-ket juda ko'p savol berildi. Bir daqiqa kutib, qayta so'rang.",
          },
          retry: content,
        });
      } else if (!res.ok) {
        setFailure({ text: { ru: "Не удалось получить ответ. Попробуйте ещё раз.", uz: "Javob olib bo'lmadi. Yana urinib ko'ring." }, retry: content });
      } else {
        const data = (await res.json()) as { reply?: unknown; mode?: unknown };
        const reply = typeof data.reply === "string" ? data.reply : "";
        setMessages((m) => [...m, { role: "assistant", content: reply, mode: data.mode === "ai" ? "ai" : "demo" }]);
      }
    } catch {
      setFailure({
        text: {
          ru: "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.",
          uz: "Server bilan aloqa yo'q. Internetni tekshirib, qayta urinib ko'ring.",
        },
        retry: content,
      });
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  const retry = () => {
    if (!failure) return;
    // Повторяем тот же вопрос: убираем его из истории, чтобы не задвоить.
    const q = failure.retry;
    const last = messages[messages.length - 1];
    send(q, last?.role === "user" && last.content === q ? messages.slice(0, -1) : messages);
  };

  const reset = () => {
    setMessages([]);
    setFailure(null);
    setInput("");
    inputRef.current?.focus();
  };

  const left = MAX_CHARS - input.length;

  return (
    <section className="card flex min-w-0 flex-col overflow-hidden" aria-label={t({ ru: "Чат с помощником", uz: "Yordamchi bilan chat" })}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-pri text-pri-ink" aria-hidden="true">
            <I.Sparkles size={18} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[15px] font-bold">{t({ ru: "Помощник по учёбе", uz: "O'qish bo'yicha yordamchi" })}</div>
            <div className="text-[12.5px] leading-snug text-muted">
              {aiOn
                ? t({ ru: "Отвечает ИИ", uz: "Sun'iy intellekt javob beradi" })
                : t({ ru: "Демо-режим: ответы по данным кабинета", uz: "Demo rejim: kabinet ma'lumotlari bo'yicha javoblar" })}
            </div>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={reset}
            className="btn btn-ghost !min-h-10 flex-none !px-2.5 text-[13px] sm:!px-3"
            aria-label={t({ ru: "Новый чат", uz: "Yangi chat" })}
          >
            <I.Plus size={16} />
            <span className="hidden sm:inline">{t({ ru: "Новый чат", uz: "Yangi chat" })}</span>
          </button>
        )}
      </div>

      <div ref={scrollRef} className="h-[52dvh] min-h-[340px] overflow-y-auto px-4 py-5 sm:h-[min(60dvh,580px)]" aria-live="polite">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-4 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-pri-soft text-pri-text" aria-hidden="true">
              <I.Sparkles size={26} />
            </span>
            <div>
              <div className="h-display text-[22px]">{t({ ru: `Чем помочь, ${firstName}?`, uz: `Qanday yordam beray, ${firstName}?` })}</div>
              <p className="mx-auto mt-1.5 max-w-[420px] text-[14.5px] text-muted">
                {t({
                  ru: "Спросите о расписании, заданиях и оценках или попросите объяснить тему.",
                  uz: "Dars jadvali, vazifalar va baholar haqida so'rang yoki mavzuni tushuntirishni so'rang.",
                })}
              </p>
            </div>
            <div className="flex max-w-[560px] flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.ru}
                  type="button"
                  onClick={() => send(t(s))}
                  className="min-h-10 rounded-btn border border-line-2 bg-surface px-3.5 py-2 text-left text-[14px] font-semibold text-ink-2 hover:bg-surface-2 hover:text-ink"
                >
                  {t(s)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ol className="flex flex-col gap-4">
            {messages.map((m, i) =>
              m.role === "user" ? (
                <li
                  key={i}
                  className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-card bg-pri px-4 py-2.5 text-[15px] leading-relaxed text-pri-ink [overflow-wrap:anywhere]"
                >
                  <span className="sr-only">{t({ ru: "Вы: ", uz: "Siz: " })}</span>
                  {m.content}
                </li>
              ) : (
                <li key={i} className="flex max-w-[92%] gap-2.5">
                  <Avatar />
                  <div className="min-w-0">
                    <div className="rounded-card bg-surface-2 px-4 py-3 text-ink">
                      <span className="sr-only">{t({ ru: "Помощник: ", uz: "Yordamchi: " })}</span>
                      <AssistantText text={m.content} />
                    </div>
                    {aiOn && m.mode === "demo" && (
                      <div className="mt-1 px-1 text-[11.5px] text-muted">
                        {t({
                          ru: "ИИ сейчас недоступен — ответ по данным кабинета",
                          uz: "Sun'iy intellekt hozir mavjud emas — kabinet ma'lumotlari bo'yicha javob",
                        })}
                      </div>
                    )}
                  </div>
                </li>
              ),
            )}
            {busy && (
              <li className="flex gap-2.5">
                <Avatar />
                <div className="flex items-center gap-1.5 rounded-card bg-surface-2 px-4 py-3.5" role="status">
                  <span className="sr-only">{t({ ru: "Помощник печатает", uz: "Yordamchi yozmoqda" })}</span>
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="h-2 w-2 animate-pulse rounded-full bg-muted" style={{ animationDelay: `${d * 200}ms` }} />
                  ))}
                </div>
              </li>
            )}
            {failure && (
              <li className="flex flex-wrap items-center gap-3 rounded-card bg-bad-soft px-4 py-3 text-[14px] font-semibold text-bad" role="alert">
                <I.Alert size={18} />
                <span className="min-w-0 flex-1">{t(failure.text)}</span>
                <button type="button" onClick={retry} className="btn btn-sec !min-h-10 text-[13px]">
                  {t({ ru: "Повторить", uz: "Qayta" })}
                </button>
              </li>
            )}
          </ol>
        )}
      </div>

      <form
        className="flex items-end gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">{t({ ru: "Ваш вопрос", uz: "Savolingiz" })}</span>
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            maxLength={MAX_CHARS}
            onChange={(e) => {
              setInput(e.target.value);
              resize();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder={t({ ru: "Спросите что-нибудь об учёбе", uz: "O'qish haqida biror narsa so'rang" })}
            className="field block max-h-[140px] resize-none leading-snug"
          />
        </label>
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="btn btn-pri h-11 w-11 flex-none !p-0 disabled:opacity-50"
          aria-label={t({ ru: "Отправить", uz: "Yuborish" })}
        >
          <I.Send size={18} />
        </button>
      </form>
      <div className="flex items-start justify-between gap-3 px-4 pb-3 text-[12px] text-muted">
        <span className="flex items-start gap-1.5">
          <span className="mt-px flex-none">
            <I.Info size={14} />
          </span>
          {t({
            ru: "Ответы ИИ могут ошибаться. Важное проверяйте у учителя.",
            uz: "Sun'iy intellekt javoblarida xato bo'lishi mumkin. Muhim narsalarni ustozdan tekshiring.",
          })}
        </span>
        {left < 200 && <span className={`flex-none tabular-nums ${left < 0 ? "text-bad" : ""}`}>{left}</span>}
      </div>
    </section>
  );
}
