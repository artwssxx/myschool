import type { Bell } from "@/lib/data/types";
import type { L } from "@/lib/i18n";

// Звонки и перенос учебных дней: проверка правок администрации.

export const toMin = (hm: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
  if (!m) return NaN;
  const h = Number(m[1]);
  const mm = Number(m[2]);
  return h < 24 && mm < 60 ? h * 60 + mm : NaN;
};

export const toHM = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

export interface BellIssue {
  period: number;
  level: "error" | "warn";
  text: L;
}

/** Ошибки (урок кончается раньше начала, уроки пересекаются) и предупреждения (перемена короче 5 минут, урок не 40–45 минут). */
export function checkBells(bells: Bell[]): BellIssue[] {
  const out: BellIssue[] = [];
  const sorted = [...bells].sort((a, b) => a.period - b.period);
  sorted.forEach((b, i) => {
    const s = toMin(b.start);
    const e = toMin(b.end);
    if (Number.isNaN(s) || Number.isNaN(e)) {
      out.push({ period: b.period, level: "error", text: { ru: "Время в формате ЧЧ:ММ", uz: "Vaqt SS:DD formatida" } });
      return;
    }
    if (e <= s) out.push({ period: b.period, level: "error", text: { ru: "Конец урока раньше начала", uz: "Dars tugashi boshlanishidan oldin" } });
    else if (e - s < 40 || e - s > 45) out.push({ period: b.period, level: "warn", text: { ru: `Урок ${e - s} мин (обычно 40–45)`, uz: `Dars ${e - s} daqiqa (odatda 40–45)` } });
    const prev = sorted[i - 1];
    if (prev) {
      const pe = toMin(prev.end);
      if (!Number.isNaN(pe)) {
        if (s < pe) out.push({ period: b.period, level: "error", text: { ru: `Пересекается с ${prev.period}-м уроком`, uz: `${prev.period}-dars bilan ustma-ust` } });
        else if (s - pe < 5) out.push({ period: b.period, level: "warn", text: { ru: `Перемена ${s - pe} мин`, uz: `Tanaffus ${s - pe} daqiqa` } });
      }
    }
  });
  return out;
}

/** Сдвинуть звонки начиная с урока period на delta минут (например, длинная перемена). */
export function shiftBells(bells: Bell[], period: number, delta: number): Bell[] {
  return bells.map((b) => (b.period >= period ? { ...b, start: toHM(toMin(b.start) + delta), end: toHM(toMin(b.end) + delta) } : b));
}

/** Перенос учебного дня: занимаемся в выходной (workDate) вместо дня offDate. */
export interface MovedDay {
  id: string;
  offDate: string;
  workDate: string;
  /** По расписанию какого дня недели (0 — понедельник). */
  asWeekday: number;
  note: string;
}
