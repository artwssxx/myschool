import { addDays, weekdayOf } from "@/lib/data/helpers";
import { fmtDay, plural, tr, WEEKDAYS_SHORT, type L, type Lang } from "@/lib/i18n";

// Даты, сроки и подписи для страниц кабинета ученика. Чистые функции — покрыты тестом.

export function isISODate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const t = Date.parse(`${v}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === v;
}

/** Сколько дней от from до to (to − from). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Понедельник недели, в которую входит дата. */
export function mondayOf(date: string): string {
  return addDays(date, -weekdayOf(date));
}

/** Минуты между «HH:MM» (to − from). */
export function minutesBetween(from: string, to: string): number {
  const m = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  return m(to) - m(from);
}

/** «Сегодня», «Завтра», «Через 5 дней», «Вчера», «3 дня назад». */
export function relDays(lang: Lang, n: number): string {
  if (n === 0) return tr(lang, { ru: "Сегодня", uz: "Bugun" });
  if (n === 1) return tr(lang, { ru: "Завтра", uz: "Ertaga" });
  if (n === 2) return tr(lang, { ru: "Послезавтра", uz: "Indinga" });
  if (n === -1) return tr(lang, { ru: "Вчера", uz: "Kecha" });
  if (n > 0) return tr(lang, { ru: `Через ${n} ${plural(n, "день", "дня", "дней")}`, uz: `${n} kundan keyin` });
  const m = -n;
  return tr(lang, { ru: `${m} ${plural(m, "день", "дня", "дней")} назад`, uz: `${m} kun oldin` });
}

/** «Чт, 10 декабря» (short — «Чт, 10 дек»). */
export function fmtDayWd(lang: Lang, iso: string, short = false): string {
  return `${WEEKDAYS_SHORT[lang][weekdayOf(iso)]}, ${fmtDay(lang, iso, short)}`;
}

/** Заголовок дня относительно сегодня: «Сегодня», «Завтра» или «Чт, 10 декабря». */
export function dayHeading(lang: Lang, today: string, iso: string): string {
  const n = daysBetween(today, iso);
  return n === 0 || n === 1 ? relDays(lang, n) : fmtDayWd(lang, iso);
}

/** «7–11 декабря», «30 ноября – 4 декабря» / «7–11-dekabr». */
export function fmtRange(lang: Lang, a: string, b: string): string {
  if (a.slice(0, 7) === b.slice(0, 7)) return `${Number(a.slice(8))}–${fmtDay(lang, b)}`;
  return `${fmtDay(lang, a)} – ${fmtDay(lang, b)}`;
}

const WD_ACC_RU = ["понедельник", "вторник", "среду", "четверг", "пятницу", "субботу", "воскресенье"];
const WD_UZ = ["Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba", "Yakshanba"];

/** «Уроки сегодня», «Уроки на завтра», «Уроки на среду». */
export function lessonsTitle(lang: Lang, today: string, iso: string): string {
  const n = daysBetween(today, iso);
  if (n === 0) return tr(lang, { ru: "Уроки сегодня", uz: "Bugungi darslar" });
  if (n === 1) return tr(lang, { ru: "Уроки на завтра", uz: "Ertangi darslar" });
  const wd = weekdayOf(iso);
  return tr(lang, { ru: `Уроки на ${WD_ACC_RU[wd]}`, uz: `${WD_UZ[wd]} darslari` });
}

/** «3-й урок» / «3-dars». */
export function periodLabel(lang: Lang, period: number): string {
  return tr(lang, { ru: `${period}-й урок`, uz: `${period}-dars` });
}

/** Подпись кабинета: «каб. 203», «спортзал», «лаборатория 1». */
export function roomLabel(room: string): L {
  if (/^\d+$/.test(room)) return { ru: `каб. ${room}`, uz: `${room}-xona` };
  if (room === "Sport") return { ru: "спортзал", uz: "sport zali" };
  const lab = /^Lab-(\d+)$/.exec(room);
  if (lab) return { ru: `лаборатория ${lab[1]}`, uz: `${lab[1]}-laboratoriya` };
  return { ru: `каб. ${room}`, uz: `${room} xonasi` };
}

/** «Rustam Aliyev» → «R. Aliyev». */
export function shortName(name: string): string {
  const [first, ...rest] = name.split(" ");
  return rest.length ? `${first[0]}. ${rest.join(" ")}` : name;
}

/** Процент с запятой: 0.9762 → «97,6%», 1 → «100%». */
export function fmtPct(v: number | null): string {
  if (v == null) return "—";
  const p = Math.round(v * 1000) / 10;
  return `${Number.isInteger(p) ? p : p.toFixed(1).replace(".", ",")}%`;
}

const MONTHS_NOM: Record<Lang, string[]> = {
  ru: ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"],
  uz: ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"],
};

/** «Ноябрь 2026» / «Noyabr 2026». month — «YYYY-MM». */
export function fmtMonth(lang: Lang, month: string): string {
  return `${MONTHS_NOM[lang][Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

/** «2-я четверть» / «2-chorak». */
export function quarterLabel(lang: Lang, n: number): string {
  return tr(lang, { ru: `${n}-я четверть`, uz: `${n}-chorak` });
}

/** Ссылка с параметрами: пустые значения не попадают в адрес. */
export function withQuery(path: string, q: Record<string, string | undefined | null | false>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `${path}?${s}` : path;
}

/** Первое значение параметра адреса. */
export function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
