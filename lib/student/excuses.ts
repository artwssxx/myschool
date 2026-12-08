import type { Excuse } from "@/lib/data/helpers";

// Связь пропусков и справок в посещаемости ученика.

const RANK: Record<Excuse["status"], number> = { approved: 0, pending: 1, rejected: 2, cancelled: 3 };

/**
 * Справка, которая покрывает пропуск: дата в периоде и (если в справке указаны уроки) хотя бы
 * один из пропущенных уроков. Отменённые не считаются; из нескольких — сначала принятая,
 * затем на рассмотрении, затем отклонённая.
 */
export function excuseFor(excuses: Excuse[], date: string, periods: number[]): Excuse | undefined {
  return excuses
    .filter((e) => e.status !== "cancelled" && e.from <= date && date <= e.to && (!e.periods?.length || periods.some((p) => e.periods!.includes(p))))
    .sort((a, b) => RANK[a.status] - RANK[b.status])[0];
}
