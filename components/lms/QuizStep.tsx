"use client";

import { useId, useState } from "react";
import { I } from "@/components/icons";
import { isAnswered } from "@/lib/lms/check";
import { parseInline, type Inline } from "@/lib/lms/markdown";
import type { Answer, PublicQuestion, PublicQuiz, QResult, QuizResult, Reveal, StepState } from "@/lib/lms/types";
import { LI } from "./icons";
import { num } from "./labels";
import { MdInline } from "./Markdown";
import type { Tr } from "./steps";

// Шаг «Тест»: вопросы семи типов, отправка на проверку, результат и (по настройке) разбор.

const now = () => new Date().toISOString();

function plain(s: string): string {
  const walk = (xs: Inline[]): string => xs.map((x) => (x.t === "text" || x.t === "code" || x.t === "math" ? x.v : walk(x.c))).join("");
  return walk(parseInline(s));
}

function defaults(quiz: PublicQuiz): Record<string, Answer> {
  const out: Record<string, Answer> = {};
  for (const q of quiz.questions) if (q.type === "order") out[q.id] = q.items.map((i) => i.id);
  return out;
}

export default function QuizStep({
  block,
  st,
  tc,
  t,
  onGrade,
  onSave,
  preview,
}: {
  block: PublicQuiz;
  st?: StepState;
  tc: Tr;
  t: Tr;
  onGrade: (answers: Record<string, Answer>, attempt: number) => Promise<QuizResult>;
  onSave: (p: StepState) => void;
  preview?: boolean;
}) {
  const [answers, setAnswers] = useState<Record<string, Answer>>(() => ({ ...defaults(block), ...(st?.last?.answers ?? {}) }));
  const [mode, setMode] = useState<"answer" | "result">(st?.last ? "result" : "answer");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const s = block.settings;
  const used = st?.attempts ?? 0;
  const left = s.attempts ? Math.max(0, s.attempts - used) : Infinity;
  const result = mode === "result" ? st?.last?.result : undefined;
  const answered = block.questions.filter((q) => isAnswered(q, answers[q.id])).length;

  const submit = async () => {
    setBusy(true);
    setError(false);
    try {
      const attempt = used + 1;
      const res = await onGrade(answers, attempt);
      const passed = !!st?.passed || res.passed;
      onSave({
        done: passed || (s.attempts > 0 && attempt >= s.attempts) || !!st?.done,
        at: now(),
        score: Math.max(st?.score ?? 0, res.score),
        max: res.max,
        passed,
        attempts: attempt,
        last: { answers, result: res },
      });
      setMode("result");
      window.requestAnimationFrame(() => document.getElementById(`quiz-${block.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const rules = [
    t({ ru: `Вопросов: ${block.questions.length}`, uz: `Savollar: ${block.questions.length}` }),
    t({ ru: `Баллов: ${num(block.max)}`, uz: `Ballar: ${num(block.max)}` }),
    s.attempts ? t({ ru: `Попыток осталось: ${left} из ${s.attempts}`, uz: `Qolgan urinishlar: ${s.attempts} dan ${left}` }) : t({ ru: "Попытки без ограничений", uz: "Urinishlar cheklanmagan" }),
    t({ ru: `Проходной балл: ${s.passPct}%`, uz: `O'tish bali: ${s.passPct}%` }),
  ];

  return (
    <div id={`quiz-${block.id}`} className="scroll-mt-24">
      <h2 className="h-display mb-2 text-[22px]">{tc(block.title)}</h2>
      <ul className="mb-4 flex flex-wrap gap-1.5">
        {rules.map((r) => (
          <li key={r} className="chip bg-surface-2 text-ink-2">
            {r}
          </li>
        ))}
        {s.shuffle && (
          <li className="chip bg-surface-2 text-ink-2" title={t({ ru: "Варианты перемешаны", uz: "Variantlar aralashtirilgan" })}>
            <LI.Shuffle size={13} />
            {t({ ru: "свой порядок вариантов", uz: "variantlar tartibi o'zingizniki" })}
          </li>
        )}
      </ul>

      {result && <ResultBanner result={result} t={t} passPct={s.passPct} left={left} />}
      {!result && st?.attempts ? (
        <div className={`mb-4 rounded-field px-4 py-3 text-[14.5px] ${st.passed ? "bg-good-soft text-ink" : "bg-surface-2 text-ink-2"}`}>
          {st.passed ? t({ ru: "Тест уже пройден. ", uz: "Test allaqachon o'tilgan. " }) : ""}
          {t({ ru: `Лучший результат: ${num(st.score ?? 0)} из ${num(st.max ?? block.max)}. Попыток использовано: ${used}.`, uz: `Eng yaxshi natija: ${num(st.max ?? block.max)} dan ${num(st.score ?? 0)}. Foydalanilgan urinishlar: ${used}.` })}
        </div>
      ) : null}

      <ol className="flex flex-col gap-4">
        {block.questions.map((q, i) => (
          <QuestionView
            key={q.id}
            q={q}
            n={i + 1}
            value={answers[q.id]}
            onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
            disabled={mode === "result" || busy || left === 0}
            result={result?.results.find((r) => r.id === q.id)}
            reveal={result?.reveal?.[q.id]}
            explain={result?.explain?.[q.id] ? tc(result.explain[q.id]) : undefined}
            tc={tc}
            t={t}
          />
        ))}
      </ol>

      {result && !result.reveal && s.showAnswers !== "always" && (
        <p className="mt-4 flex items-start gap-2 text-[13.5px] text-muted">
          <span className="mt-0.5 flex-none"><I.Info size={15} /></span>
          {s.showAnswers === "never"
            ? t({ ru: "Правильные ответы в этом тесте не показываются.", uz: "Bu testda to'g'ri javoblar ko'rsatilmaydi." })
            : s.showAnswers === "passed"
              ? t({ ru: "Правильные ответы и разбор появятся, когда тест будет пройден.", uz: "To'g'ri javoblar va tahlil test o'tilganda paydo bo'ladi." })
              : t({ ru: "Правильные ответы и разбор появятся после прохождения или последней попытки.", uz: "To'g'ri javoblar va tahlil test o'tilgandan yoki oxirgi urinishdan keyin paydo bo'ladi." })}
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-field bg-bad-soft px-4 py-3 text-[14px] font-semibold text-bad" role="alert">
          {t({ ru: "Не удалось проверить ответы. Проверьте интернет и попробуйте ещё раз.", uz: "Javoblarni tekshirib bo'lmadi. Internetni tekshiring va qayta urinib ko'ring." })}
        </p>
      )}

      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
        {mode === "answer" ? (
          <>
            <button type="button" className="btn btn-pri min-h-12 w-full sm:w-auto" disabled={busy || answered === 0 || left === 0} onClick={submit}>
              {busy ? <I.Clock size={18} /> : <I.Check size={18} />}
              {busy ? t({ ru: "Проверяем…", uz: "Tekshirilmoqda…" }) : t({ ru: "Отправить на проверку", uz: "Tekshirishga yuborish" })}
            </button>
            <span className="text-[13.5px] text-muted">
              {left === 0
                ? t({ ru: "Попытки закончились.", uz: "Urinishlar tugadi." })
                : t({ ru: `Отвечено ${answered} из ${block.questions.length}`, uz: `${block.questions.length} tadan ${answered} tasiga javob berildi` })}
              {preview && ` · ${t({ ru: "предпросмотр: проверка в браузере", uz: "oldindan ko'rish: tekshiruv brauzerda" })}`}
            </span>
          </>
        ) : left > 0 ? (
          <button type="button" className="btn btn-sec min-h-12 w-full sm:w-auto" onClick={() => setMode("answer")}>
            <I.Repeat size={18} />
            {t({ ru: "Попробовать ещё раз", uz: "Yana urinib ko'rish" })}
          </button>
        ) : (
          <span className="text-[13.5px] text-muted">{t({ ru: "Попытки закончились.", uz: "Urinishlar tugadi." })}</span>
        )}
      </div>
    </div>
  );
}

function ResultBanner({ result, t, passPct, left }: { result: QuizResult; t: Tr; passPct: number; left: number }) {
  const ok = result.passed;
  return (
    <div className={`mb-4 flex items-start gap-3 rounded-field px-4 py-3 ${ok ? "bg-good-soft" : "bg-bad-soft"}`} role="status">
      <span className={`mt-0.5 flex-none ${ok ? "text-good" : "text-bad"}`}>{ok ? <I.CheckCircle size={22} /> : <I.Alert size={22} />}</span>
      <div className="min-w-0">
        <div className={`text-[16px] font-extrabold ${ok ? "text-good" : "text-bad"}`}>
          {ok ? t({ ru: "Тест пройден", uz: "Test o'tildi" }) : t({ ru: "Пока не пройден", uz: "Hali o'tilmadi" })}
          {` · ${num(result.score)} / ${num(result.max)} (${result.pct}%)`}
        </div>
        {!ok && (
          <div className="text-[14px] text-ink">
            {t({ ru: `Нужно ${passPct}%.`, uz: `${passPct}% kerak.` })} {left > 0 && left !== Infinity ? t({ ru: `Осталось попыток: ${left}.`, uz: `Qolgan urinishlar: ${left}.` }) : ""}
          </div>
        )}
      </div>
    </div>
  );
}

function ResultChip({ r, t }: { r: QResult; t: Tr }) {
  const cls = r.correct ? "bg-good-soft text-good" : r.score > 0 ? "bg-warn-soft text-warn" : "bg-bad-soft text-bad";
  const label = r.correct ? t({ ru: "Верно", uz: "To'g'ri" }) : r.score > 0 ? t({ ru: "Частично", uz: "Qisman" }) : t({ ru: "Неверно", uz: "Noto'g'ri" });
  return (
    <span className={`chip ${cls}`}>
      {r.correct ? <I.Check size={13} /> : r.score > 0 ? <I.Dot size={13} /> : <I.Close size={13} />}
      {label} · {num(r.score)}/{num(r.max)}
    </span>
  );
}

function QuestionView({
  q,
  n,
  value,
  onChange,
  disabled,
  result,
  reveal,
  explain,
  tc,
  t,
}: {
  q: PublicQuestion;
  n: number;
  value: Answer | undefined;
  onChange: (v: Answer) => void;
  disabled: boolean;
  result?: QResult;
  reveal?: Reveal;
  explain?: string;
  tc: Tr;
  t: Tr;
}) {
  const uid = useId();
  const promptId = `${uid}-p`;
  return (
    <li className={`rounded-card border px-4 py-4 sm:px-5 ${result ? (result.correct ? "border-good/50" : result.score > 0 ? "border-warn/50" : "border-bad/50") : "border-line"}`}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <p id={promptId} className="min-w-0 flex-1 text-[16px] font-semibold leading-snug text-ink">
          <span className="mr-1.5 text-muted">{n}.</span>
          <MdInline text={tc(q.prompt)} />
        </p>
        {result && <ResultChip r={result} t={t} />}
      </div>
      <Input q={q} value={value} onChange={onChange} disabled={disabled} reveal={reveal} tc={tc} t={t} labelledBy={promptId} />
      {reveal && !result?.correct && <RevealBox q={q} reveal={reveal} tc={tc} t={t} />}
      {explain && (
        <p className="mt-3 flex items-start gap-2 rounded-field bg-surface-2 px-3 py-2.5 text-[14px] text-ink-2">
          <span className="mt-0.5 flex-none text-muted"><I.Info size={15} /></span>
          <span>
            <MdInline text={explain} />
          </span>
        </p>
      )}
    </li>
  );
}

const optCls = (on: boolean, good: boolean, bad: boolean) =>
  `flex w-full min-h-12 items-center gap-3 rounded-btn border-2 px-3.5 py-2.5 text-left text-[15.5px] transition-colors disabled:cursor-default ${
    good ? "border-good bg-good-soft" : bad ? "border-bad bg-bad-soft" : on ? "border-pri bg-pri-soft" : "border-line hover:border-line-2 hover:bg-surface-2"
  }`;

function Input({ q, value, onChange, disabled, reveal, tc, t, labelledBy }: { q: PublicQuestion; value: Answer | undefined; onChange: (v: Answer) => void; disabled: boolean; reveal?: Reveal; tc: Tr; t: Tr; labelledBy: string }) {
  switch (q.type) {
    case "single":
    case "multiple": {
      const multi = q.type === "multiple";
      const sel = new Set(multi ? (Array.isArray(value) ? value : []) : typeof value === "string" ? [value] : []);
      const right = new Set(reveal && (reveal.type === "single" || reveal.type === "multiple") ? (Array.isArray(reveal.answer) ? reveal.answer : [reveal.answer]) : []);
      return (
        <div role={multi ? "group" : "radiogroup"} aria-labelledby={labelledBy} className="flex flex-col gap-2">
          {multi && <span className="text-[13px] text-muted">{t({ ru: "Отметьте все подходящие", uz: "Barcha mos variantlarni belgilang" })}</span>}
          {q.options.map((o) => {
            const on = sel.has(o.id);
            return (
              <button
                key={o.id}
                type="button"
                role={multi ? "checkbox" : "radio"}
                aria-checked={on}
                disabled={disabled}
                className={optCls(on, !!reveal && right.has(o.id), !!reveal && on && !right.has(o.id))}
                onClick={() => {
                  if (!multi) return onChange(o.id);
                  const next = new Set(sel);
                  if (on) next.delete(o.id);
                  else next.add(o.id);
                  onChange(q.options.filter((x) => next.has(x.id)).map((x) => x.id));
                }}
              >
                <span className={`flex h-5 w-5 flex-none items-center justify-center border-2 ${multi ? "rounded-[5px]" : "rounded-full"} ${on ? "border-pri bg-pri text-pri-ink" : "border-line-2"}`}>
                  {on && (multi ? <I.Check size={13} /> : <span className="h-2 w-2 rounded-full bg-pri-ink" />)}
                </span>
                <span className="min-w-0 text-ink">
                  <MdInline text={tc(o.text)} />
                </span>
              </button>
            );
          })}
        </div>
      );
    }
    case "text":
      return (
        <input
          className="field text-[16px]"
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value.slice(0, 300))}
          disabled={disabled}
          aria-labelledby={labelledBy}
          placeholder={t({ ru: "Ваш ответ", uz: "Javobingiz" })}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      );
    case "number":
      return (
        <div className="flex items-center gap-2">
          <input
            className="field max-w-[220px] text-[16px] tabular-nums"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value.slice(0, 40))}
            disabled={disabled}
            aria-labelledby={labelledBy}
            inputMode="decimal"
            placeholder={t({ ru: "Число", uz: "Son" })}
            autoComplete="off"
          />
          {q.unit && <span className="text-[15px] font-semibold text-ink-2">{tc(q.unit)}</span>}
        </div>
      );
    case "order": {
      const order = Array.isArray(value) && value.length === q.items.length ? value : q.items.map((i) => i.id);
      const byId = new Map(q.items.map((i) => [i.id, i]));
      const move = (i: number, d: number) => {
        const next = [...order];
        [next[i], next[i + d]] = [next[i + d], next[i]];
        onChange(next);
      };
      return (
        <ol className="flex flex-col gap-2" aria-labelledby={labelledBy}>
          {order.map((id, i) => {
            const it = byId.get(id)!;
            const text = plain(tc(it.text));
            return (
              <li key={id} className="flex items-center gap-2 rounded-field border-2 border-line bg-surface px-2 py-1.5">
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-surface-2 text-[13px] font-extrabold tabular-nums text-ink-2">{i + 1}</span>
                <span className="min-w-0 flex-1 whitespace-pre-wrap break-words text-[15px] text-ink">
                  <MdInline text={tc(it.text)} />
                </span>
                <span className="flex flex-none gap-1">
                  <button type="button" className="flex h-10 w-10 items-center justify-center rounded-btn border border-line text-ink-2 hover:bg-surface-2 disabled:opacity-30" disabled={disabled || i === 0} onClick={() => move(i, -1)} aria-label={t({ ru: `Поднять: ${text}`, uz: `Yuqoriga: ${text}` })}>
                    <LI.ChevronUp size={18} />
                  </button>
                  <button type="button" className="flex h-10 w-10 items-center justify-center rounded-btn border border-line text-ink-2 hover:bg-surface-2 disabled:opacity-30" disabled={disabled || i === order.length - 1} onClick={() => move(i, 1)} aria-label={t({ ru: `Опустить: ${text}`, uz: `Pastga: ${text}` })}>
                    <I.ChevronDown size={18} />
                  </button>
                </span>
              </li>
            );
          })}
        </ol>
      );
    }
    case "match": {
      const v = value && typeof value === "object" && !Array.isArray(value) ? value : {};
      return (
        <div className="flex flex-col gap-2.5" aria-labelledby={labelledBy} role="group">
          {q.left.map((left) => (
            <div key={left.id} className="grid gap-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:gap-3">
              <label htmlFor={`${labelledBy}-${left.id}`} className="text-[15px] font-semibold text-ink">
                <MdInline text={tc(left.text)} />
              </label>
              <select
                id={`${labelledBy}-${left.id}`}
                className="field text-[15px]"
                value={v[left.id] ?? ""}
                disabled={disabled}
                onChange={(e) => onChange({ ...v, [left.id]: e.target.value })}
              >
                <option value="">{t({ ru: "Выберите…", uz: "Tanlang…" })}</option>
                {q.right.map((r) => (
                  <option key={r.id} value={r.id}>
                    {plain(tc(r.text))}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      );
    }
    case "blanks": {
      const v = value && typeof value === "object" && !Array.isArray(value) ? value : {};
      const parts = tc(q.text).split(/\[\[(\d+)\]\]/);
      return (
        <p className="whitespace-pre-wrap text-[16px] leading-[2.6] text-ink">
          {parts.map((p, i) => {
            if (i % 2 === 0) return p ? <MdInline key={i} text={p} /> : null;
            const id = q.blanks[Number(p) - 1];
            if (!id) return null;
            return (
              <input
                key={i}
                className="field mx-1 inline-block !min-h-10 w-28 px-2 py-1 align-middle text-[15px] sm:w-32"
                value={v[id] ?? ""}
                disabled={disabled}
                onChange={(e) => onChange({ ...v, [id]: e.target.value.slice(0, 80) })}
                aria-label={t({ ru: `Пропуск ${p}`, uz: `${p}-bo'sh joy` })}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
            );
          })}
        </p>
      );
    }
  }
}

function RevealBox({ q, reveal, tc, t }: { q: PublicQuestion; reveal: Reveal; tc: Tr; t: Tr }) {
  let body: React.ReactNode = null;
  if (reveal.type === "text") body = reveal.answer;
  else if (reveal.type === "number") body = `${String(reveal.answer).replace(".", ",")}${reveal.tolerance ? ` ± ${String(reveal.tolerance).replace(".", ",")}` : ""}`;
  else if (reveal.type === "order" && q.type === "order") {
    const byId = new Map(q.items.map((i) => [i.id, i]));
    body = (
      <ol className="list-decimal pl-5">
        {reveal.answer.map((id) => (
          <li key={id}>
            <MdInline text={tc(byId.get(id)?.text ?? { ru: "", uz: "" })} />
          </li>
        ))}
      </ol>
    );
  } else if (reveal.type === "match" && q.type === "match") {
    const r = new Map(q.right.map((x) => [x.id, x]));
    body = (
      <ul className="flex flex-col gap-0.5">
        {q.left.map((left) => (
          <li key={left.id}>
            <MdInline text={tc(left.text)} /> — <MdInline text={tc(r.get(reveal.answer[left.id])?.text ?? { ru: "", uz: "" })} />
          </li>
        ))}
      </ul>
    );
  } else if (reveal.type === "blanks" && q.type === "blanks") body = q.blanks.map((id, i) => `${i + 1}) ${reveal.answer[id]}`).join("   ");
  if (body == null) return null;
  return (
    <div className="mt-3 rounded-field bg-good-soft px-3 py-2.5 text-[14.5px] text-ink">
      <div className="mb-0.5 text-[12.5px] font-bold uppercase tracking-wide text-good">{t({ ru: "Правильный ответ", uz: "To'g'ri javob" })}</div>
      {body}
    </div>
  );
}
