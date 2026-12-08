import type { Excuse, ExcuseType, ISODate } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";

// Справки класса для классного руководителя: решения, переписка, «Освободить ученика».
// Данные — общая коллекция DEMO_KEYS.excuses (ученик и родитель видят решение и ответы).

export const EXCUSE_TYPES: ExcuseType[] = ["illness", "family", "olympiad", "sport", "other"];

export const EXCUSE_TYPE_LABEL: Record<ExcuseType, L> = {
  illness: { ru: "Болезнь", uz: "Kasallik" },
  family: { ru: "Семейные обстоятельства", uz: "Oilaviy sabab" },
  olympiad: { ru: "Олимпиада, конкурс", uz: "Olimpiada, tanlov" },
  sport: { ru: "Соревнования", uz: "Musobaqa" },
  other: { ru: "Другое", uz: "Boshqa" },
};

/** Для болезни и олимпиады нужен документ (справка, приглашение). */
export function needsDocument(t: ExcuseType): boolean {
  return t === "illness" || t === "olympiad";
}

export const EXCUSE_STATUS_LABEL: Record<Excuse["status"], L> = {
  pending: { ru: "На рассмотрении", uz: "Ko'rib chiqilmoqda" },
  approved: { ru: "Одобрена", uz: "Tasdiqlangan" },
  rejected: { ru: "Отклонена", uz: "Rad etilgan" },
  cancelled: { ru: "Отозвана", uz: "Bekor qilingan" },
};

export type ExcuseDecision = "approve" | "reject" | "revoke";

/** Комментарий обязателен при отказе и отзыве. */
export function commentRequired(d: ExcuseDecision): boolean {
  return d !== "approve";
}

/**
 * Изменения справки при решении классного руководителя. Комментарий попадает и в переписку,
 * чтобы ученик и родитель видели, почему так решено.
 */
export function decide(ex: Excuse, d: ExcuseDecision, comment: string, today: ISODate): Partial<Excuse> | null {
  const text = comment.trim();
  if (commentRequired(d) && !text) return null;
  if (d === "revoke" && ex.status !== "approved") return null;
  if ((d === "approve" || d === "reject") && ex.status !== "pending" && ex.status !== "rejected" && ex.status !== "approved") return null;
  const status: Excuse["status"] = d === "approve" ? "approved" : d === "reject" ? "rejected" : "cancelled";
  const thread = text ? [...ex.thread, { from: "curator" as const, text, at: today }] : ex.thread;
  return { status, decisionComment: text || undefined, thread };
}

/** Ответ классного руководителя в переписке по справке. */
export function reply(ex: Excuse, text: string, today: ISODate): Partial<Excuse> | null {
  const t = text.trim();
  if (!t) return null;
  return { thread: [...ex.thread, { from: "curator", text: t.slice(0, 1000), at: today }] };
}

export interface ReleaseInput {
  studentId: string;
  type: ExcuseType;
  from: ISODate;
  to: ISODate;
  /** Пусто — весь день. */
  periods: number[];
  reason: string;
}

/** Проверка формы «Освободить ученика»: что не так (пусто — всё верно). */
export function releaseErrors(inp: ReleaseInput): ("student" | "dates" | "periods" | "reason")[] {
  const out: ("student" | "dates" | "periods" | "reason")[] = [];
  if (!inp.studentId) out.push("student");
  if (!inp.from || !inp.to || inp.to < inp.from) out.push("dates");
  if (inp.periods.some((p) => !Number.isInteger(p) || p < 1 || p > 10)) out.push("periods");
  if (!inp.reason.trim()) out.push("reason");
  return out;
}

/** Справка от классного руководителя: сразу одобрена. */
export function releaseExcuse(inp: ReleaseInput, id: string, today: ISODate): Excuse {
  const periods = [...new Set(inp.periods)].sort((a, b) => a - b);
  return {
    id,
    studentId: inp.studentId,
    type: inp.type,
    from: inp.from,
    to: inp.to,
    periods: periods.length ? periods : undefined,
    details: inp.reason.trim().slice(0, 1000),
    status: "approved",
    createdAt: today,
    by: "curator",
    decisionComment: undefined,
    thread: [],
  };
}

/** Справки класса: на рассмотрении — сначала старые; решённые — сначала новые. */
export function splitExcuses(list: Excuse[]): { pending: Excuse[]; resolved: Excuse[] } {
  const pending = list.filter((e) => e.status === "pending").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const resolved = list.filter((e) => e.status !== "pending").sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.from.localeCompare(a.from));
  return { pending, resolved };
}

/** Дней освобождения (включительно). */
export function excuseDays(e: Pick<Excuse, "from" | "to">): number {
  return Math.round((Date.parse(`${e.to}T00:00:00Z`) - Date.parse(`${e.from}T00:00:00Z`)) / 86_400_000) + 1;
}
