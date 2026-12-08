"use client";

import { useRef, useState } from "react";
import { I } from "@/components/icons";
import { callLabel, runInWorker, showValue, type RunResult, type RunTest } from "@/lib/lms/code";
import type { PublicCode, StepState } from "@/lib/lms/types";
import { LI } from "./icons";
import { num } from "./labels";
import Markdown from "./Markdown";
import type { Tr } from "./steps";

// Шаг «Код»: редактор (textarea), запуск открытых тестов и сдача — со скрытыми тестами.
// Код выполняется в Web Worker с таймаутом; скрытые тесты приходят с сервера только при сдаче.

const now = () => new Date().toISOString();

type Run = { kind: "run" | "submit"; tests: RunTest[]; res: RunResult };

export default function CodeStep({
  block,
  st,
  tc,
  t,
  onSave,
  loadTests,
  preview,
}: {
  block: PublicCode;
  st?: StepState;
  tc: Tr;
  t: Tr;
  onSave: (p: Partial<StepState>) => void;
  /** Все тесты задания (с сервера; в предпросмотре — из черновика). */
  loadTests: () => Promise<RunTest[]>;
  preview?: boolean;
}) {
  const [code, setCode] = useState(st?.code ?? block.starter);
  const [busy, setBusy] = useState<"" | "run" | "submit">("");
  const [run, setRun] = useState<Run | null>(null);
  const [loadError, setLoadError] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const lines = code.split("\n").length;

  const exec = async (kind: "run" | "submit") => {
    setBusy(kind);
    setLoadError(false);
    try {
      const tests = kind === "run" ? block.tests : await loadTests();
      const res = await runInWorker(code, block.fn, tests, block.timeoutMs);
      setRun({ kind, tests, res });
      if (kind === "submit") {
        const passed = res.results.filter((r) => r.pass).length;
        const all = !res.error && !res.timeout && tests.length > 0 && passed === tests.length;
        const score = res.error || res.timeout ? 0 : Math.round((block.points * passed * 10) / Math.max(1, tests.length)) / 10;
        onSave({
          done: !!st?.done || all,
          at: now(),
          code,
          score: Math.max(st?.score ?? 0, score),
          max: block.points,
          passed: !!st?.passed || all,
          attempts: (st?.attempts ?? 0) + 1,
        });
      } else onSave({ code });
    } catch {
      setLoadError(true);
    } finally {
      setBusy("");
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Tab" || e.shiftKey || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const el = e.currentTarget;
    const { selectionStart: s, selectionEnd: end } = el;
    const next = code.slice(0, s) + "  " + code.slice(end);
    setCode(next);
    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = s + 2;
    });
  };

  const res = run?.res;
  const passedN = res ? res.results.filter((r) => r.pass).length : 0;
  let hiddenN = 0;

  return (
    <>
      <h2 className="h-display mb-3 text-[22px]">{tc(block.title)}</h2>
      <Markdown text={tc(block.prompt)} />
      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="chip bg-surface-2 text-ink-2">
          <LI.Code size={13} />
          JavaScript · <code className="font-mono">{block.fn}</code>
        </span>
        <span className="chip bg-surface-2 text-ink-2">{t({ ru: `Открытых тестов: ${block.tests.length}, скрытых: ${block.hiddenCount}`, uz: `Ochiq testlar: ${block.tests.length}, yashirin: ${block.hiddenCount}` })}</span>
        <span className="chip bg-surface-2 text-ink-2">{t({ ru: `Баллов: ${block.points}`, uz: `Ballar: ${block.points}` })}</span>
        {st?.attempts ? (
          <span className={`chip ${st.passed ? "bg-good-soft text-good" : "bg-surface-2 text-ink-2"}`}>
            {st.passed ? <I.Check size={13} /> : null}
            {t({ ru: `Лучший результат: ${num(st.score ?? 0)} из ${block.points}`, uz: `Eng yaxshi natija: ${block.points} dan ${num(st.score ?? 0)}` })}
          </span>
        ) : null}
      </div>

      <div className="mt-4 overflow-hidden rounded-card border border-line bg-surface-2">
        <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-1.5 text-[12.5px] text-muted">
          <span className="font-mono">solution.js</span>
          <button type="button" className="inline-flex min-h-9 items-center gap-1 rounded-btn px-2 font-semibold hover:bg-surface hover:text-ink" onClick={() => { setCode(block.starter); setRun(null); }}>
            <I.Repeat size={14} />
            {t({ ru: "Вернуть заготовку", uz: "Boshlang'ich kodni qaytarish" })}
          </button>
        </div>
        <div className="flex">
          <div aria-hidden="true" className="select-none border-r border-line px-2 py-3 text-right font-mono text-[13.5px] leading-[1.6] text-muted">
            {Array.from({ length: lines }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          <textarea
            ref={ta}
            value={code}
            onChange={(e) => setCode(e.target.value.slice(0, 8000))}
            onKeyDown={onKey}
            onBlur={() => code !== (st?.code ?? block.starter) && onSave({ code })}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            rows={Math.max(8, lines + 1)}
            aria-label={t({ ru: "Ваш код", uz: "Sizning kodingiz" })}
            className="min-w-0 flex-1 resize-none overflow-x-auto bg-transparent px-3 py-3 font-mono text-[13.5px] leading-[1.6] text-ink outline-none"
          />
        </div>
      </div>
      <p className="mt-1.5 text-[12.5px] text-muted">{t({ ru: "Tab — отступ в два пробела. console.log выводится ниже.", uz: "Tab — ikki bo'shliqli chekinish. console.log natijasi pastda chiqadi." })}</p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn btn-sec min-h-12" disabled={!!busy} onClick={() => exec("run")}>
          <I.Play size={17} />
          {busy === "run" ? t({ ru: "Запускаем…", uz: "Ishga tushirilmoqda…" }) : t({ ru: "Запустить открытые тесты", uz: "Ochiq testlarni ishga tushirish" })}
        </button>
        <button type="button" className="btn btn-pri min-h-12" disabled={!!busy} onClick={() => exec("submit")}>
          <I.Send size={17} />
          {busy === "submit" ? t({ ru: "Проверяем…", uz: "Tekshirilmoqda…" }) : t({ ru: "Сдать на проверку", uz: "Tekshirishga topshirish" })}
        </button>
      </div>
      {preview && <p className="mt-2 text-[12.5px] text-muted">{t({ ru: "Предпросмотр: все тесты берутся из черновика.", uz: "Oldindan ko'rish: barcha testlar qoralamadan olinadi." })}</p>}
      {loadError && (
        <p className="mt-3 rounded-field bg-bad-soft px-4 py-3 text-[14px] font-semibold text-bad" role="alert">
          {t({ ru: "Не удалось получить тесты. Проверьте интернет и попробуйте ещё раз.", uz: "Testlarni olib bo'lmadi. Internetni tekshiring va qayta urinib ko'ring." })}
        </p>
      )}

      {run && res && (
        <div className="mt-5" role="status">
          {res.timeout ? (
            <Banner tone="bad" title={t({ ru: "Код работает слишком долго", uz: "Kod juda uzoq ishlayapti" })}>
              {t({ ru: `Выполнение остановлено через ${num(block.timeoutMs / 1000)} с. Проверьте, нет ли бесконечного цикла.`, uz: `Bajarilish ${num(block.timeoutMs / 1000)} soniyadan keyin to'xtatildi. Cheksiz sikl yo'qligini tekshiring.` })}
            </Banner>
          ) : res.error ? (
            <Banner tone="bad" title={res.error === "NOT_FOUND" ? t({ ru: `Не найдена функция ${block.fn}`, uz: `${block.fn} funksiyasi topilmadi` }) : t({ ru: "Ошибка в коде", uz: "Kodda xato" })}>
              {res.error === "NOT_FOUND" ? t({ ru: "Объявите функцию с этим именем и не переименовывайте её.", uz: "Shu nomli funksiyani e'lon qiling va nomini o'zgartirmang." }) : <code className="break-words font-mono text-[13.5px]">{res.error}</code>}
            </Banner>
          ) : (
            <Banner tone={passedN === run.tests.length ? "good" : "warn"} title={t({ ru: `Пройдено тестов: ${passedN} из ${run.tests.length}`, uz: `O'tgan testlar: ${run.tests.length} dan ${passedN}` })}>
              {run.kind === "submit"
                ? passedN === run.tests.length
                  ? t({ ru: `Задание сдано. Баллы: ${block.points} из ${block.points}.`, uz: `Topshiriq bajarildi. Ballar: ${block.points} dan ${block.points}.` })
                  : t({ ru: "Исправьте код и сдайте ещё раз — засчитывается лучший результат.", uz: "Kodni tuzating va yana topshiring — eng yaxshi natija hisoblanadi." })
                : t({ ru: "Это только открытые тесты. Чтобы получить баллы, нажмите «Сдать на проверку».", uz: "Bu faqat ochiq testlar. Ball olish uchun «Tekshirishga topshirish» tugmasini bosing." })}
            </Banner>
          )}

          {!res.error && !res.timeout && (
            <ul className="mt-3 flex flex-col gap-2">
              {run.tests.map((test, i) => {
                const r = res.results[i];
                const pass = !!r?.pass;
                if (test.hidden) hiddenN += 1;
                return (
                  <li key={i} className={`rounded-field border px-3 py-2.5 ${pass ? "border-good/40" : "border-bad/40"}`}>
                    <div className="flex items-start gap-2">
                      <span className={`mt-0.5 flex-none ${pass ? "text-good" : "text-bad"}`}>{pass ? <I.CheckCircle size={17} /> : <I.Close size={17} />}</span>
                      <div className="min-w-0 flex-1 text-[14px]">
                        {test.hidden ? (
                          <span className="font-semibold text-ink">{t({ ru: `Скрытый тест ${hiddenN}`, uz: `Yashirin test ${hiddenN}` })}</span>
                        ) : (
                          <>
                            <code className="block overflow-x-auto whitespace-pre font-mono text-[13.5px] text-ink">{callLabel(block.fn, test.args)}</code>
                            <div className="mt-1 grid gap-0.5 text-[13px] text-ink-2">
                              <span>
                                {t({ ru: "Ожидается: ", uz: "Kutilgan: " })}
                                <code className="break-all font-mono">{showValue(test.expected)}</code>
                              </span>
                              {!pass && (
                                <span>
                                  {t({ ru: "Получено: ", uz: "Olingan: " })}
                                  <code className="break-all font-mono">{r?.error ? r.error : (r?.got ?? "—")}</code>
                                </span>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {res.logs.length > 0 && (
            <div className="mt-3">
              <div className="mb-1 text-[12.5px] font-bold uppercase tracking-wide text-muted">console.log</div>
              <pre className="max-h-48 overflow-auto rounded-field bg-surface-2 px-3 py-2 font-mono text-[13px] text-ink">{res.logs.join("\n")}</pre>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Banner({ tone, title, children }: { tone: "good" | "warn" | "bad"; title: string; children: React.ReactNode }) {
  const cls = tone === "good" ? "bg-good-soft text-good" : tone === "warn" ? "bg-warn-soft text-warn" : "bg-bad-soft text-bad";
  return (
    <div className={`rounded-field px-4 py-3 ${cls.split(" ")[0]}`}>
      <div className={`flex items-center gap-2 text-[15.5px] font-extrabold ${cls.split(" ")[1]}`}>
        {tone === "good" ? <I.CheckCircle size={18} /> : <I.Alert size={18} />}
        {title}
      </div>
      <div className="mt-0.5 text-[14px] text-ink">{children}</div>
    </div>
  );
}
