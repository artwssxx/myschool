import { dayOffReason, fmtAvg, lessonsOn } from "@/lib/data";
import { fmtDay, fmtDayLong, tr } from "@/lib/i18n";
import { K, linkStats, mapOf, type BotExcuse, type BotFeedback, type ExcuseDecisions } from "./store";
import type { Btn, Screen } from "./types";
import { app, cabinetUrl, cb, cut, esc, footer, l, NOOP, pager, paginate, screen, t, type LCtx } from "./ui";

// Экраны администрации (демо-персона — завуч) и библиотекаря: сводка школы, обращения из бота,
// вход в рассылки (кабинет администрации в мини-приложении).

function personName(ctx: LCtx): string {
  const id = ctx.role === "librarian" ? ctx.data.people.librarianId : ctx.data.people.deputyId;
  return ctx.data.staff.find((s) => s.id === id)?.name ?? "";
}

export function staffMenu(ctx: LCtx): Screen {
  const lines = [
    `<b>${esc(ctx.school.appName)}</b> · ${esc(tr(ctx.lang, ctx.school.name))}`,
    tr(ctx.lang, {
      ru: `Здравствуйте, ${esc(personName(ctx))}! ${ctx.role === "librarian" ? "Библиотека школы." : "Администрация школы."}`,
      uz: `Assalomu alaykum, ${esc(personName(ctx))}! ${ctx.role === "librarian" ? "Maktab kutubxonasi." : "Maktab ma'muriyati."}`,
    }),
    "",
    t(ctx, l("Выберите раздел.", "Bo'limni tanlang.")),
  ];
  const kb: Btn[][] = [[cb(t(ctx, l("— Школа —", "— Maktab —")), NOOP)]];
  if (ctx.role === "admin") {
    kb.push([cb(t(ctx, l("Сводка", "Xulosa")), "sm"), cb(t(ctx, l("Новости", "Yangiliklar")), "n:0")]);
    kb.push([cb(t(ctx, l("Обращения из бота", "Botdagi murojaatlar")), "fl:0")]);
    kb.push([app(t(ctx, l("Рассылка", "Xabar tarqatish")), cabinetUrl(ctx, "/broadcasts"))]);
  } else {
    kb.push([cb(t(ctx, l("Новости", "Yangiliklar")), "n:0"), cb(t(ctx, l("Книги на руках", "Berilgan kitoblar")), "lbs")]);
  }
  kb.push(
    [cb(t(ctx, l("— Аккаунт —", "— Hisob —")), NOOP)],
    [cb(t(ctx, l("Настройки", "Sozlamalar")), "st"), cb(t(ctx, l("Помощь", "Yordam")), "hp")],
    [cb(t(ctx, l("Обратная связь", "Fikr-mulohaza")), "fb")],
    [app(t(ctx, l("Открыть кабинет", "Kabinetni ochish")), cabinetUrl(ctx))],
  );
  return { text: lines.join("\n"), kb };
}

/** Сводка школы для администрации. */
export async function summaryScreen(ctx: LCtx): Promise<Screen> {
  const { data } = ctx;
  const students = data.classes.reduce((s, c) => s + c.students.length, 0);
  const teachers = data.staff.filter((s) => s.roles.includes("teacher")).length;
  const avg = data.classes.length ? data.classes.reduce((s, c) => s + c.avg, 0) / data.classes.length : null;
  const att = data.classes.length ? data.classes.reduce((s, c) => s + c.attendance, 0) / data.classes.length : 0;
  const risk = data.classes.reduce((s, c) => s + c.atRisk, 0);
  const decided = await mapOf<ExcuseDecisions>(ctx.kv, K.exd(ctx.school.slug));
  const botEx = (await ctx.kv.get<BotExcuse[]>(K.exn(ctx.school.slug))) ?? [];
  const pending = [...botEx, ...data.excuses].filter((e) => e.status === "pending" && !decided[e.id]).length;
  const fbNew = data.feedback.filter((f) => f.status === "new").length;
  const fbBot = ((await ctx.kv.get<BotFeedback[]>(K.fb(ctx.school.slug))) ?? []).length;
  const stats = await linkStats(ctx.kv, ctx.school.slug);
  const off = dayOffReason(ctx.today);
  const todayLine = lessonsOn(data, ctx.today).length ? t(ctx, l("Сегодня учебный день.", "Bugun o'quv kuni.")) : off ? tr(ctx.lang, { ru: `Сегодня уроков нет — ${esc(off.ru)}.`, uz: `Bugun dars yo'q — ${esc(off.uz)}.` }) : t(ctx, l("Сегодня выходной.", "Bugun dam olish kuni."));
  const lines = [
    `<b>${t(ctx, l("Сводка школы", "Maktab xulosasi"))}</b> · ${esc(fmtDayLong(ctx.lang, ctx.today).toLowerCase())}`,
    todayLine,
    "",
    tr(ctx.lang, {
      ru: `Классов: ${data.classes.length} · учеников: ${students} · учителей: ${teachers}\nСредний балл: ${fmtAvg(avg == null ? null : Math.round(avg * 100) / 100)} · посещаемость: ${att.toFixed(1).replace(".", ",")}%\nВ зоне риска: ${risk}\nСправок на рассмотрении: ${pending}\nНовых обращений: ${fbNew} (из бота: ${fbBot})`,
      uz: `Sinflar: ${data.classes.length} · o'quvchilar: ${students} · o'qituvchilar: ${teachers}\nO'rtacha baho: ${fmtAvg(avg == null ? null : Math.round(avg * 100) / 100)} · davomat: ${att.toFixed(1).replace(".", ",")}%\nXavf guruhida: ${risk}\nKo'rib chiqilayotgan arizalar: ${pending}\nYangi murojaatlar: ${fbNew} (botdan: ${fbBot})`,
    }),
    "",
    tr(ctx.lang, {
      ru: `Бот: привязано ${stats.total} (ученики ${stats.byRole.student}, родители ${stats.byRole.parent}, учителя ${stats.byRole.teacher}, администрация ${stats.byRole.admin}).`,
      uz: `Bot: ulangan ${stats.total} (o'quvchilar ${stats.byRole.student}, ota-onalar ${stats.byRole.parent}, o'qituvchilar ${stats.byRole.teacher}, ma'muriyat ${stats.byRole.admin}).`,
    }),
  ];
  return screen(lines.join("\n"), [app(t(ctx, l("Отчёты в кабинете", "Hisobotlar kabinetda")), cabinetUrl(ctx, "/reports"))], footer(ctx));
}

export async function botFeedbackScreen(ctx: LCtx, page: number): Promise<Screen> {
  const list = (await ctx.kv.get<BotFeedback[]>(K.fb(ctx.school.slug))) ?? [];
  const pg = paginate(list, page);
  const kind = { idea: l("Идея", "G'oya"), problem: l("Проблема", "Muammo"), other: l("Другое", "Boshqa") };
  const role = { student: l("ученик", "o'quvchi"), parent: l("родитель", "ota-ona"), teacher: l("учитель", "o'qituvchi") };
  const lines = [`<b>${t(ctx, l("Обращения из бота", "Botdagi murojaatlar"))}</b> · ${list.length}`];
  if (!list.length) lines.push("", t(ctx, l("Пока пусто. Обращения учеников, родителей и учителей из бота появятся здесь.", "Hozircha bo'sh. Botdan kelgan murojaatlar shu yerda chiqadi.")));
  for (const f of pg.items) lines.push("", `<b>${t(ctx, kind[f.kind])}</b> · ${esc(f.from)} (${t(ctx, role[f.role])}) · ${fmtDay(ctx.lang, f.date, true)}`, esc(cut(f.text, 300)));
  return screen(lines.join("\n"), pager("fl", pg.page, pg.pages), [app(t(ctx, l("Вся обратная связь", "Barcha fikr-mulohazalar")), cabinetUrl(ctx, "/feedback"))], footer(ctx));
}

/** Библиотекарю: книги на руках у демо-ученика и сроки. */
export function loansScreen(ctx: LCtx): Screen {
  const loans = ctx.data.books.filter((b) => b.loanDue);
  const total = ctx.data.books.reduce((s, b) => s + b.total, 0);
  const avail = ctx.data.books.reduce((s, b) => s + b.available, 0);
  const lines = [
    `<b>${t(ctx, l("Фонд и выдача", "Fond va berish"))}</b>`,
    tr(ctx.lang, { ru: `Наименований: ${ctx.data.books.length} · экземпляров: ${total} · на полке: ${avail}`, uz: `Nomlar: ${ctx.data.books.length} · nusxalar: ${total} · javonda: ${avail}` }),
    "",
    ...loans.map((b) => `«${esc(b.title)}» — ${tr(ctx.lang, { ru: "вернуть до", uz: "qaytarish" })} ${fmtDay(ctx.lang, b.loanDue!, true)}`),
  ];
  return screen(lines.join("\n"), [app(t(ctx, l("Выдача и возврат", "Berish va qaytarish")), cabinetUrl(ctx, "/circulation"))], footer(ctx));
}
