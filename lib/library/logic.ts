import { addDays, isHoliday } from "@/lib/data/calendar";
import type { BookType, Copy, Edition, Highlight, Hold, ISODate, Loan, ProgressMap, ReadingList, ShelfMap } from "./types";

// Чистая логика фонда: сроки, просрочки, продление, доступность экземпляров, очередь броней,
// прогресс списков чтения, экспорт заметок. Без React — работает и на сервере, и в тестах.

/** Дней от from до to (to − from); отрицательное — срок прошёл. */
export function daysUntil(from: string, to: string): number {
  const ms = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((ms(to) - ms(from)) / 86400000);
}

function weekday(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 — воскресенье
}

/** Библиотека работает с понедельника по субботу, кроме праздников. */
export function isOpenDay(iso: string): boolean {
  return weekday(iso) !== 0 && !isHoliday(iso);
}

/** Этот день или ближайший следующий рабочий день библиотеки. */
export function nextOpenDay(iso: string): string {
  let d = iso;
  for (let i = 0; i < 14 && !isOpenDay(d); i++) d = addDays(d, 1);
  return d;
}

/** До какого дня держим отложенную книгу: три дня, воскресенье и праздники пропускаем. */
export function reserveUntil(today: string, days = 3): string {
  return nextOpenDay(addDays(today, days));
}

export const LOAN_DAYS = 14;
export const RENEW_DAYS = 14;
export const MAX_RENEWALS = 2;

/** Конец учебного года (учебники выдаются до него). */
export function schoolYearEnd(today: string): string {
  const [y, m] = today.split("-").map(Number);
  return `${m >= 7 ? y + 1 : y}-05-31`;
}

/** Срок возврата при выдаче: учебник — до конца года, справочник — 3 дня, остальное — 14 дней. */
export function dueDateFor(type: BookType, issued: string, readingRoom = false): string {
  if (type === "textbook") return nextOpenDay(schoolYearEnd(issued));
  if (readingRoom || type === "reference") return nextOpenDay(addDays(issued, 3));
  return nextOpenDay(addDays(issued, LOAN_DAYS));
}

export type LoanState = "active" | "dueSoon" | "overdue" | "returned" | "lost";

export function isOpen(l: Loan): boolean {
  return !l.returned && !l.lost;
}

export function loanState(l: Loan, today: string): LoanState {
  if (l.lost) return "lost";
  if (l.returned) return "returned";
  const d = daysUntil(today, l.due);
  if (d < 0) return "overdue";
  if (d <= 3) return "dueSoon";
  return "active";
}

/** На сколько дней просрочено (0 — не просрочено). */
export function overdueDays(l: Loan, today: string): number {
  if (!isOpen(l)) return 0;
  return Math.max(0, -daysUntil(today, l.due));
}

export type RenewCheck = { ok: true; due: string } | { ok: false; reason: "closed" | "overdue" | "limit" | "queue" };

/**
 * Можно ли продлить выдачу. Ученик не продлевает просроченную книгу (только в библиотеке),
 * никто не продлевает, если на книгу есть очередь, и не больше двух раз.
 */
export function canRenew(l: Loan, holds: Hold[], today: string, by: "student" | "librarian"): RenewCheck {
  if (!isOpen(l)) return { ok: false, reason: "closed" };
  if (l.renewals >= MAX_RENEWALS) return { ok: false, reason: "limit" };
  if (by === "student" && daysUntil(today, l.due) < 0) return { ok: false, reason: "overdue" };
  if (holds.some((h) => h.editionId === l.editionId && h.readerId !== l.readerId && holdState(h, today) === "waiting")) return { ok: false, reason: "queue" };
  const from = l.due > today ? l.due : today;
  return { ok: true, due: nextOpenDay(addDays(from, RENEW_DAYS)) };
}

// ── Брони и доступность ─────────────────────────────────────────────────────

/** Состояние брони на сегодня: отложенная книга, которую не забрали в срок, — истекла. */
export function holdState(h: Hold, today: string): Hold["status"] {
  if (h.status === "ready" && h.readyUntil && h.readyUntil < today) return "expired";
  return h.status;
}

export interface Avail {
  /** Экземпляров в фонде (без утерянных и списанных). */
  total: number;
  onLoan: number;
  /** Отложено по броням. */
  reserved: number;
  /** В очереди. */
  waiting: number;
  /** Можно взять прямо сейчас. */
  available: number;
}

export const NO_AVAIL: Avail = { total: 0, onLoan: 0, reserved: 0, waiting: 0, available: 0 };

/** Доступность всех изданий разом. */
export function availabilityMap(copies: Copy[], loans: Loan[], holds: Hold[], today: string): Map<string, Avail> {
  const map = new Map<string, Avail>();
  const get = (id: string) => {
    let a = map.get(id);
    if (!a) map.set(id, (a = { ...NO_AVAIL }));
    return a;
  };
  for (const c of copies) if (c.status === "ok") get(c.editionId).total++;
  for (const l of loans) if (isOpen(l)) get(l.editionId).onLoan++;
  for (const h of holds) {
    const s = holdState(h, today);
    if (s === "ready") get(h.editionId).reserved++;
    else if (s === "waiting") get(h.editionId).waiting++;
  }
  for (const a of map.values()) a.available = Math.max(0, a.total - a.onLoan - a.reserved);
  return map;
}

export function availability(editionId: string, copies: Copy[], loans: Loan[], holds: Hold[], today: string): Avail {
  return availabilityMap(
    copies.filter((c) => c.editionId === editionId),
    loans.filter((l) => l.editionId === editionId),
    holds.filter((h) => h.editionId === editionId),
    today,
  ).get(editionId) ?? { ...NO_AVAIL };
}

const byQueue = (a: Hold, b: Hold) => a.created.localeCompare(b.created) || a.seq - b.seq || a.id.localeCompare(b.id);

/** Очередь на издание (ждущие брони по порядку). */
export function queueOf(editionId: string, holds: Hold[], today: string): Hold[] {
  return holds.filter((h) => h.editionId === editionId && holdState(h, today) === "waiting").sort(byQueue);
}

/** Место в очереди (1 — следующий), null — бронь не в очереди. */
export function queuePosition(h: Hold, holds: Hold[], today: string): number | null {
  if (holdState(h, today) !== "waiting") return null;
  const i = queueOf(h.editionId, holds, today).findIndex((x) => x.id === h.id);
  return i < 0 ? null : i + 1;
}

export type HoldCheck = { ok: true; hold: Hold } | { ok: false; reason: "duplicate" | "onLoan" | "noCopies" | "readingRoom" };

/**
 * Забронировать: если экземпляр есть на полке — он откладывается (ready до reserveUntil),
 * иначе читатель встаёт в очередь.
 */
export function placeHold(
  edition: Pick<Edition, "id" | "readingRoom">,
  readerId: string,
  state: { copies: Copy[]; loans: Loan[]; holds: Hold[] },
  today: string,
  id: string,
): HoldCheck {
  if (edition.readingRoom) return { ok: false, reason: "readingRoom" };
  const mine = state.holds.filter((h) => h.editionId === edition.id && h.readerId === readerId);
  if (mine.some((h) => ["waiting", "ready"].includes(holdState(h, today)))) return { ok: false, reason: "duplicate" };
  if (state.loans.some((l) => l.editionId === edition.id && l.readerId === readerId && isOpen(l))) return { ok: false, reason: "onLoan" };
  const a = availability(edition.id, state.copies, state.loans, state.holds, today);
  if (!a.total) return { ok: false, reason: "noCopies" };
  const seq = state.holds.reduce((m, h) => Math.max(m, h.seq), 0) + 1;
  const hold: Hold =
    a.available > 0 && a.waiting === 0
      ? { id, editionId: edition.id, readerId, created: today, seq, status: "ready", readyUntil: reserveUntil(today) }
      : { id, editionId: edition.id, readerId, created: today, seq, status: "waiting" };
  return { ok: true, hold };
}

export interface Patch<T> {
  id: string;
  patch: Partial<T>;
}

/**
 * Пересчитать очередь издания после возврата, отмены или списания: истёкшие брони закрываются,
 * освободившиеся экземпляры откладываются следующим в очереди.
 */
export function promoteQueue(editionId: string, state: { copies: Copy[]; loans: Loan[]; holds: Hold[] }, today: string): Patch<Hold>[] {
  const patches: Patch<Hold>[] = [];
  const holds = state.holds.filter((h) => h.editionId === editionId);
  for (const h of holds) if (h.status === "ready" && holdState(h, today) === "expired") patches.push({ id: h.id, patch: { status: "expired", closed: today } });
  const total = state.copies.filter((c) => c.editionId === editionId && c.status === "ok").length;
  const onLoan = state.loans.filter((l) => l.editionId === editionId && isOpen(l)).length;
  const ready = holds.filter((h) => holdState(h, today) === "ready").length;
  let free = total - onLoan - ready;
  for (const h of queueOf(editionId, holds, today)) {
    if (free <= 0) break;
    patches.push({ id: h.id, patch: { status: "ready", readyUntil: reserveUntil(today) } });
    free--;
  }
  return patches;
}

export type IssueCheck =
  | { ok: true; warning?: "reserved"; holdId?: string }
  | { ok: false; reason: "noCopy" | "lost" | "writtenOff" | "onLoan" | "readingRoom" };

/**
 * Можно ли выдать экземпляр читателю. Если все свободные экземпляры отложены по чужим броням —
 * выдать можно, но с предупреждением. Если у читателя есть своя бронь — она закрывается.
 */
export function canIssue(copyId: string, readerId: string, state: { copies: Copy[]; loans: Loan[]; holds: Hold[]; editions: Edition[] }, today: string): IssueCheck {
  const copy = state.copies.find((c) => c.id === copyId);
  if (!copy) return { ok: false, reason: "noCopy" };
  if (copy.status === "lost") return { ok: false, reason: "lost" };
  if (copy.status === "writtenOff") return { ok: false, reason: "writtenOff" };
  if (state.loans.some((l) => l.copyId === copyId && isOpen(l))) return { ok: false, reason: "onLoan" };
  const ed = state.editions.find((e) => e.id === copy.editionId);
  if (ed?.readingRoom) return { ok: false, reason: "readingRoom" };
  const own = state.holds.filter((h) => h.editionId === copy.editionId && h.readerId === readerId && ["ready", "waiting"].includes(holdState(h, today)));
  const ownReady = own.find((h) => holdState(h, today) === "ready");
  if (ownReady) return { ok: true, holdId: ownReady.id };
  const a = availability(copy.editionId, state.copies, state.loans, state.holds, today);
  const holdId = own[0]?.id;
  return a.available > 0 ? { ok: true, holdId } : { ok: true, warning: "reserved", holdId };
}

/** Следующий свободный инвентарный номер. */
export function nextInv(copies: Copy[], prefix: string): number {
  let max = 0;
  for (const c of copies) {
    const m = /(\d+)$/.exec(c.id);
    if (m && c.id.startsWith(prefix)) max = Math.max(max, Number(m[1]));
  }
  return max + 1;
}

export function invId(prefix: string, n: number): string {
  return `${prefix}-${String(n).padStart(5, "0")}`;
}

/** Экземпляры издания из демо-описания inv. */
export function expandCopies(e: Edition, prefix: string): Copy[] {
  if (!e.inv) return [];
  const out: Copy[] = [];
  for (let i = 0; i < e.inv.n; i++) {
    const status = e.inv.lost?.includes(i) ? "lost" : e.inv.off?.includes(i) ? "writtenOff" : "ok";
    out.push({ id: invId(prefix, e.inv.from + i), editionId: e.id, status, acquired: e.inv.acquired });
  }
  return out;
}

// ── Чтение ──────────────────────────────────────────────────────────────────

/** Прочитана ли книга демо-учеником: полка «прочитал», дочитанный электронный текст или возвращённая книга. */
export function isRead(editionId: string, ctx: { shelf: ShelfMap; progress: ProgressMap; loans: Loan[]; readerId: string }): boolean {
  if (ctx.shelf[editionId]?.state === "done") return true;
  if ((ctx.progress[editionId]?.pct ?? 0) >= 95) return true;
  return ctx.loans.some((l) => l.editionId === editionId && l.readerId === ctx.readerId && !!l.returned);
}

export function listProgress(list: ReadingList, read: (editionId: string) => boolean) {
  const req = list.items.filter((i) => i.importance === "required");
  const extra = list.items.filter((i) => i.importance === "extra");
  return {
    required: { done: req.filter((i) => read(i.editionId)).length, total: req.length },
    extra: { done: extra.filter((i) => read(i.editionId)).length, total: extra.length },
  };
}

/** Списки чтения для класса. */
export function listsForClass(lists: ReadingList[], classId: string): ReadingList[] {
  return lists.filter((l) => l.classIds.includes(classId)).sort((a, b) => b.created.localeCompare(a.created));
}

/** «1 ч 05 мин» / «12 мин». */
export function fmtDuration(seconds: number, lang: "ru" | "uz"): string {
  const m = Math.round(seconds / 60);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  if (lang === "uz") return h ? `${h} soat ${mm} daq` : `${mm} daq`;
  return h ? `${h} ч ${String(mm).padStart(2, "0")} мин` : `${mm} мин`;
}

/** Экспорт заметок и выделений в Markdown. */
export function notesMarkdown(
  notes: Highlight[],
  editions: Map<string, Edition>,
  labels: { title: string; exported: string; note: string; colors: Record<Highlight["color"], string> },
): string {
  const lines: string[] = [`# ${labels.title}`, "", `_${labels.exported}_`, ""];
  const groups = new Map<string, Highlight[]>();
  for (const n of notes) groups.set(n.editionId, [...(groups.get(n.editionId) ?? []), n]);
  for (const [eid, list] of groups) {
    const e = editions.get(eid);
    lines.push(`## ${e ? e.title : eid}${e?.authors.length ? ` — ${e.authors.join(", ")}` : ""}`, "");
    for (const n of [...list].sort((a, b) => a.pid.localeCompare(b.pid, undefined, { numeric: true }) || a.start - b.start)) {
      lines.push(`> ${n.text.replace(/\s+/g, " ").trim()}`);
      lines.push(`>`, `> — ${labels.colors[n.color]}, ${n.created}`);
      if (n.note?.trim()) lines.push("", `**${labels.note}:** ${n.note.trim()}`);
      lines.push("");
    }
  }
  return lines.join("\n").trimEnd() + "\n";
}

/** «2026-12» для группировки по месяцам. */
export function monthOf(iso: string): string {
  return iso.slice(0, 7);
}

/** Последние n месяцев до месяца today включительно: ["2026-01", …, "2026-12"]. */
export function lastMonths(today: string, n: number): string[] {
  const [y, m] = today.split("-").map(Number);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const t = y * 12 + (m - 1) - i;
    out.push(`${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`);
  }
  return out;
}

/** Валидный ISBN-13 (с контрольной цифрой). */
export function isbn13(body12: string): string {
  const d = body12.replace(/\D/g, "").slice(0, 12).padEnd(12, "0");
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(d[i]) * (i % 2 ? 3 : 1);
  const check = (10 - (sum % 10)) % 10;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7, 12)}-${check}`.replace(/^(\d{3})-(\d{4})-(\d{5})-(\d)$/, "$1-$2-$3-$4");
}

/** Проверка ISBN-10/13 по контрольной цифре. */
export function isValidIsbn(raw: string): boolean {
  const s = raw.replace(/[\s-]/g, "").toUpperCase();
  if (/^\d{13}$/.test(s)) {
    let sum = 0;
    for (let i = 0; i < 13; i++) sum += Number(s[i]) * (i % 2 ? 3 : 1);
    return sum % 10 === 0;
  }
  if (/^\d{9}[\dX]$/.test(s)) {
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += (s[i] === "X" ? 10 : Number(s[i])) * (10 - i);
    return sum % 11 === 0;
  }
  return false;
}
