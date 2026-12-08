import type { SchoolData } from "@/lib/data/types";
import { fmtDay, tr, weekdayIndex, WEEKDAYS_SHORT, type L, type Lang } from "@/lib/i18n";
import type { Kv } from "@/lib/server/kv";
import type { SchoolConfig } from "@/lib/schools/types";
import { addDays } from "@/lib/data/calendar";
import { ROLE_PATH, type BotApi, type BotRole, type Btn, type ChatRec, type Screen } from "./types";

// Общие помощники экранов бота: контекст, перевод, экранирование HTML, даты, листание, кнопки.

export interface Ctx {
  rec: ChatRec;
  lang: Lang;
  kv: Kv;
  api: BotApi;
  appUrl: string;
  now: number;
  today: string;
  nowHM: string;
}

/** Контекст привязанного чата: школа, данные и роль. */
export interface LCtx extends Ctx {
  school: SchoolConfig;
  data: SchoolData;
  role: BotRole;
}

export const PAGE_SIZE = 8;
/** Пустая кнопка-подпись (заголовок группы в меню, номер страницы). */
export const NOOP = "_";

export const l = (ru: string, uz: string): L => ({ ru, uz });
export const t = (ctx: { lang: Lang }, s: L): string => tr(ctx.lang, s);

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function cut(s: string, n: number): string {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > n ? `${one.slice(0, n - 1).trimEnd()}…` : one;
}

export const cb = (text: string, data: string): Btn => ({ text, cb: data });
export const app = (text: string, url: string): Btn => ({ text, app: url });

/** «ср, 9 дек» / «Ch, 9-dek». */
export function dayShort(lang: Lang, iso: string): string {
  const wd = WEEKDAYS_SHORT[lang][weekdayIndex(iso)];
  return `${lang === "ru" ? wd.toLowerCase() : wd}, ${fmtDay(lang, iso, true)}`;
}

/** «сегодня», «завтра», «вчера» или «ср, 9 дек». */
export function dayRel(ctx: Ctx, iso: string): string {
  if (iso === ctx.today) return t(ctx, l("сегодня", "bugun"));
  if (iso === addDays(ctx.today, 1)) return t(ctx, l("завтра", "ertaga"));
  if (iso === addDays(ctx.today, -1)) return t(ctx, l("вчера", "kecha"));
  return dayShort(ctx.lang, iso);
}

/** Сколько дней от today до date (может быть отрицательным). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

/** «через 3 дня», «завтра», «сегодня», «просрочено на 2 дн.». */
export function dueWords(ctx: Ctx, iso: string): string {
  const n = daysBetween(ctx.today, iso);
  if (n === 0) return t(ctx, l("сегодня", "bugun"));
  if (n === 1) return t(ctx, l("завтра", "ertaga"));
  if (n > 1) return ctx.lang === "uz" ? `${n} kundan keyin` : `через ${n} ${ruDays(n)}`;
  return ctx.lang === "uz" ? `${-n} kun kechikdi` : `просрочено на ${-n} ${ruDays(-n)}`;
}

function ruDays(n: number): string {
  const a = n % 100;
  const b = n % 10;
  if (a > 10 && a < 20) return "дней";
  if (b === 1) return "день";
  if (b > 1 && b < 5) return "дня";
  return "дней";
}

export function paginate<T>(items: T[], page: number, size = PAGE_SIZE): { items: T[]; page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(Math.max(0, Number.isFinite(page) ? page : 0), pages - 1);
  return { items: items.slice(p * size, p * size + size), page: p, pages };
}

/** Ряд листания: «‹» «2 / 3» «›». prefix — callback без номера страницы. */
export function pager(prefix: string, page: number, pages: number): Btn[] {
  if (pages <= 1) return [];
  const row: Btn[] = [];
  row.push(page > 0 ? cb("‹", `${prefix}:${page - 1}`) : cb(" ", NOOP));
  row.push(cb(`${page + 1} / ${pages}`, NOOP));
  row.push(page < pages - 1 ? cb("›", `${prefix}:${page + 1}`) : cb(" ", NOOP));
  return row;
}

export const BACK = l("‹ Назад", "‹ Orqaga");
export const MENU = l("Меню", "Menyu");

/** Последний ряд экрана: «Назад» (если есть куда, кроме меню) и «Меню». */
export function footer(ctx: Ctx, back?: string): Btn[] {
  return back && back !== "m" ? [cb(t(ctx, BACK), back), cb(t(ctx, MENU), "m")] : [cb(t(ctx, MENU), "m")];
}

export function screen(text: string, ...rows: (Btn[] | null | undefined | false)[]): Screen {
  return { text, kb: rows.filter((r): r is Btn[] => !!r && r.length > 0) };
}

/** Адрес мини-приложения: вход /s/<slug>/tg. Школа, роль и язык в адресе — по ним бот восстановит привязку. */
export function miniAppUrl(appUrl: string, slug: string, role: BotRole, lang: Lang): string {
  return `${appUrl}/s/${slug}/tg?r=${role}&l=${lang}`;
}

/** Прямая ссылка в раздел кабинета роли. */
export function cabinetUrl(ctx: LCtx, path = ""): string {
  return `${ctx.appUrl}/s/${ctx.school.slug}${ROLE_PATH[ctx.role]}${path}`;
}

/** Разбор адреса мини-приложения (для восстановления привязки по кнопке меню чата). */
export function parseMiniAppUrl(url: string): { slug: string; role: string; lang?: string } | null {
  try {
    const u = new URL(url);
    const m = /\/s\/([a-z0-9-]+)\/tg\/?$/.exec(u.pathname);
    if (!m) return null;
    const role = u.searchParams.get("r");
    if (!role) return null;
    return { slug: m[1], role, lang: u.searchParams.get("l") ?? undefined };
  } catch {
    return null;
  }
}

/** Telegram-клавиатура из кнопок экрана. */
export function markup(kb: Btn[][]) {
  return {
    inline_keyboard: kb.map((row) =>
      row.map((b) => ("cb" in b ? { text: b.text, callback_data: b.cb } : "app" in b ? { text: b.text, web_app: { url: b.app } } : { text: b.text, url: b.url })),
    ),
  };
}

export function firstName(full: string): string {
  return full.split(/\s+/)[0] ?? full;
}

export function studentShort(s: { firstName: string; lastName: string }): string {
  return `${s.lastName} ${s.firstName.charAt(0)}.`;
}
