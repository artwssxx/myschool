"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useSchool } from "@/components/school/SchoolProvider";

// Демо-правки в браузере. Пока у школы нет базы, всё, что делают ученик, родитель, учитель,
// библиотекарь и администрация, сохраняется в localStorage этого браузера — по школе отдельно.
// Роли видят правки друг друга: ученик подал справку → классный руководитель видит её у себя
// (в том же браузере). Ключи — в DEMO_KEYS ниже; новый раздел добавляет свой ключ туда.
//
// На сервере и до гидрации хук отдаёт начальное значение (ready = false) — без расхождений разметки.

/** Все ключи демо-хранилища. Раздел пишет только в свои ключи; общие — по описанию. */
export const DEMO_KEYS = {
  // Общие процессы (данные — типы из lib/data/types.ts, хранятся как изменения поверх демо-данных)
  workOffs: "workoffs", // WorkOff — ученик видит, учитель создаёт и закрывает, админ смотрит отчёт
  excuses: "excuses", // Excuse — ученик/родитель подаёт, классный руководитель решает
  submissions: "submissions", // Submission — ученик сдаёт, учитель проверяет
  homeworkAdded: "homework", // Homework — учитель задаёт, ученик видит
  homeworkDone: "hw.done", // Record<homeworkId, boolean> — отметки ученика
  notificationsRead: "notifications.read", // Record<id, true>
  messages: "messages", // Message — почта
  clubs: "clubs", // Club (joined) — ученик
  events: "events", // SchoolEvent (going) — ученик
  feedback: "feedback", // Feedback — все отправляют, админ отвечает
  lessonChanges: "lesson.changes", // замены/отмены уроков — админ создаёт, все видят
  news: "news", // NewsItem — админ публикует
  journal: "journal", // правки журнала учителем (lib/journal.ts)
  attendanceEdits: "attendance", // правки посещаемости учителем
  settings: "settings", // настройки пользователя по роли: settings.<role>
} as const;

const EVT = "ms-demo-store";
const PREFIX = "ms:";

function fullKey(slug: string, key: string) {
  return `${PREFIX}${slug}:${key}`;
}

function readRaw(k: string): string | null {
  try {
    return window.localStorage.getItem(k);
  } catch {
    return null;
  }
}

export function writeDemo<T>(slug: string, key: string, value: T) {
  const k = fullKey(slug, key);
  try {
    if (value === undefined) window.localStorage.removeItem(k);
    else window.localStorage.setItem(k, JSON.stringify(value));
  } catch {
    // Переполнение или приватный режим — правка живёт до перезагрузки.
  }
  window.dispatchEvent(new CustomEvent(EVT, { detail: k }));
}

export function readDemo<T>(slug: string, key: string, fallback: T): T {
  const raw = readRaw(fullKey(slug, key));
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Стереть все демо-правки школы (кнопка «Сбросить демо»). */
export function resetDemo(slug: string) {
  const prefix = `${PREFIX}${slug}:`;
  const keys: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (k?.startsWith(prefix)) keys.push(k);
  }
  for (const k of keys) window.localStorage.removeItem(k);
  window.dispatchEvent(new CustomEvent(EVT, { detail: "*" }));
}

function subscribe(cb: () => void) {
  const onStorage = () => cb();
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVT, onStorage);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVT, onStorage);
  };
}

const parsed = new Map<string, { raw: string; value: unknown }>();
function parseCached<T>(raw: string): T | undefined {
  const hit = parsed.get(raw);
  if (hit) return hit.value as T;
  try {
    const value = JSON.parse(raw) as T;
    if (parsed.size > 200) parsed.clear();
    parsed.set(raw, { raw, value });
    return value;
  } catch {
    return undefined;
  }
}

/**
 * Значение из демо-хранилища школы. Возвращает [значение, записать, ready].
 * ready = false на сервере и до гидрации: тогда значение — initial.
 */
export function useDemoState<T>(key: string, initial: T): [T, (v: T | ((prev: T) => T)) => void, boolean] {
  const { school } = useSchool();
  const k = fullKey(school.slug, key);
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(k) ?? "\u0000none",
    () => null,
  );
  const ready = raw !== null;
  const value = raw === null || raw === "\u0000none" ? initial : (parseCached<T>(raw) ?? initial);
  const set = useCallback(
    (v: T | ((prev: T) => T)) => {
      const prevRaw = readRaw(k);
      const prev = prevRaw == null ? initial : (parseCached<T>(prevRaw) ?? initial);
      const next = typeof v === "function" ? (v as (p: T) => T)(prev) : v;
      writeDemo(school.slug, key, next);
    },
    // initial намеренно не в зависимостях: это значение по умолчанию.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [k, school.slug, key],
  );
  return [value, set, ready];
}

/** Изменения коллекции поверх демо-данных: добавленные, исправленные и удалённые элементы. */
export interface CollectionDiff<T> {
  added: T[];
  patches: Record<string, Partial<T>>;
  removed: string[];
}

const EMPTY_DIFF = { added: [], patches: {}, removed: [] };

/** Применить изменения к исходному списку (чистая функция — удобно и на сервере, и в тестах). */
export function applyDiff<T extends { id: string }>(seed: T[], diff: CollectionDiff<T>): T[] {
  const removed = new Set(diff.removed);
  const out: T[] = [];
  for (const item of [...seed, ...diff.added]) {
    if (removed.has(item.id)) continue;
    const p = diff.patches[item.id];
    out.push(p ? { ...item, ...p } : item);
  }
  return out;
}

/**
 * Коллекция с демо-правками: seed (демо-данные с сервера) + добавленное/исправленное/удалённое.
 * Хранятся только изменения, поэтому демо-данные могут обновляться каждый день.
 */
export function useDemoCollection<T extends { id: string }>(key: string, seed: T[]) {
  const [diff, setDiff, ready] = useDemoState<CollectionDiff<T>>(key, EMPTY_DIFF as CollectionDiff<T>);
  const items = useMemo(() => applyDiff(seed, diff), [seed, diff]);
  const add = useCallback((item: T) => setDiff((d) => ({ ...d, added: [...d.added.filter((x) => x.id !== item.id), item] })), [setDiff]);
  const update = useCallback(
    (id: string, patch: Partial<T>) =>
      setDiff((d) => {
        const inAdded = d.added.some((x) => x.id === id);
        if (inAdded) return { ...d, added: d.added.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
        return { ...d, patches: { ...d.patches, [id]: { ...(d.patches[id] ?? {}), ...patch } } };
      }),
    [setDiff],
  );
  const remove = useCallback(
    (id: string) =>
      setDiff((d) => ({
        ...d,
        added: d.added.filter((x) => x.id !== id),
        removed: d.added.some((x) => x.id === id) ? d.removed : [...d.removed, id],
      })),
    [setDiff],
  );
  const reset = useCallback(() => setDiff(EMPTY_DIFF as CollectionDiff<T>), [setDiff]);
  return { items, add, update, remove, reset, ready, diff };
}

/** Короткий уникальный id для новых демо-записей. */
export function demoId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
}
