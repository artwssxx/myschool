// Запуск кода ученика (JavaScript) в Web Worker: без доступа к странице, с таймаутом
// (основной поток завершает воркер). Исходник воркера — строка: воркер создаётся из Blob,
// без сторонних библиотек и без отдельного файла в public.

export interface RunTest {
  args: unknown[];
  expected: unknown;
  hidden?: boolean;
}

export interface TestOutcome {
  pass: boolean;
  /** Что вернула функция (для открытых тестов). */
  got?: string;
  error?: string;
}

export interface RunResult {
  /** Ошибка до запуска тестов: синтаксис, нет функции. */
  error?: string;
  timeout?: boolean;
  logs: string[];
  results: TestOutcome[];
}

/**
 * Код воркера. Получает { code, fn, tests }, отвечает { results, logs } или { error, logs }.
 * console.log перехватывается (до 200 строк), значения сравниваются глубоко.
 */
export const WORKER_SOURCE = String.raw`
"use strict";
const fmt = (v) => {
  if (typeof v === "string") return v;
  if (v === undefined) return "undefined";
  try { return JSON.stringify(v); } catch (e) { return String(v); }
};
const show = (v) => (typeof v === "string" ? JSON.stringify(v) : fmt(v));
const eq = (a, b) => {
  if (Object.is(a, b)) return true;
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) < 1e-9;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && eq(a[k], b[k]));
};
self.onmessage = (e) => {
  const { code, fn, tests } = e.data;
  const logs = [];
  const log = (...a) => { if (logs.length < 200) logs.push(a.map(fmt).join(" ").slice(0, 500)); };
  const sandboxConsole = { log, info: log, warn: log, error: log };
  let f;
  try {
    if (!/^[A-Za-z_$][\w$]*$/.test(fn)) throw new Error("bad function name");
    f = new Function("console", "self", "postMessage", "fetch", "importScripts", '"use strict";\n' + code + "\n;return typeof " + fn + ' === "function" ? ' + fn + " : undefined;")(sandboxConsole, undefined, undefined, undefined, undefined);
  } catch (err) {
    self.postMessage({ error: String(err && err.message ? err.name + ": " + err.message : err), logs, results: [] });
    return;
  }
  if (typeof f !== "function") {
    self.postMessage({ error: "NOT_FOUND", logs, results: [] });
    return;
  }
  const results = tests.map((t) => {
    try {
      const args = JSON.parse(JSON.stringify(t.args));
      const got = f(...args);
      return { pass: eq(got, t.expected), got: show(got) };
    } catch (err) {
      return { pass: false, error: String(err && err.message ? err.name + ": " + err.message : err) };
    }
  });
  self.postMessage({ results, logs });
};
`;

/** Показ значения в таблице тестов: строки — в кавычках. */
export function showValue(v: unknown): string {
  if (typeof v === "string") return JSON.stringify(v);
  if (v === undefined) return "undefined";
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

/** Вызов функции с аргументами для подписи теста: greet("Aziz"). */
export function callLabel(fn: string, args: unknown[]): string {
  return `${fn}(${args.map(showValue).join(", ")})`;
}

/** Запустить код в воркере (только в браузере). */
export function runInWorker(code: string, fn: string, tests: RunTest[], timeoutMs = 2000): Promise<RunResult> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    const w = new Worker(url);
    const done = (r: RunResult) => {
      clearTimeout(timer);
      w.terminate();
      URL.revokeObjectURL(url);
      resolve(r);
    };
    const timer = setTimeout(() => done({ timeout: true, logs: [], results: [] }), timeoutMs);
    w.onmessage = (e: MessageEvent<RunResult>) => done({ logs: e.data.logs ?? [], results: e.data.results ?? [], ...(e.data.error ? { error: e.data.error } : {}) });
    w.onerror = (e) => {
      e.preventDefault();
      done({ error: e.message || "Error", logs: [], results: [] });
    };
    w.postMessage({ code, fn, tests: tests.map((t) => ({ args: t.args, expected: t.expected })) });
  });
}
