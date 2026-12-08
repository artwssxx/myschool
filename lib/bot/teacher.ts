import { dayOffReason, lessonsOn, nextSchoolDay, subjectById } from "@/lib/data";
import { addDays } from "@/lib/data/calendar";
import type { Excuse, ExcuseType, Lesson, StaffMember, Student } from "@/lib/data/types";
import { fmtDay, fmtDayLong, tr, type L } from "@/lib/i18n";
import { K, mapOf, type AttendanceSave, type BotExcuse, type DoneMap, type ExcuseDecisions, type TeacherHomework } from "./store";
import type { Btn, Screen } from "./types";
import { app, cabinetUrl, cb, cut, dayRel, dayShort, dueWords, esc, footer, l, NOOP, pager, paginate, screen, studentShort, t, type LCtx } from "./ui";

// Экраны учителя (демо-персона — классный руководитель класса демо-ученика): уроки на сегодня,
// текущий урок, отметка присутствия, домашнее задание, отработки, справки на решение.

export function teacherOf(ctx: LCtx): StaffMember {
  return ctx.data.staff.find((s) => s.id === ctx.data.classGroup.homeroomTeacherId)!;
}

export function teacherLessons(ctx: LCtx, date: string): Lesson[] {
  const tid = ctx.data.classGroup.homeroomTeacherId;
  return lessonsOn(ctx.data, date).filter((x) => x.teacherId === tid);
}

const subj = (ctx: LCtx, id: string) => tr(ctx.lang, subjectById(ctx.data, id).name);
const className = (ctx: LCtx) => tr(ctx.lang, ctx.data.classGroup.name);
const periodWord = (ctx: LCtx, p: number) => tr(ctx.lang, { ru: `${p}-й урок`, uz: `${p}-dars` });

export const EXCUSE_TYPE: Record<ExcuseType, L> = {
  illness: l("Болезнь", "Kasallik"),
  family: l("Семейные обстоятельства", "Oilaviy sabab"),
  olympiad: l("Олимпиада", "Olimpiada"),
  sport: l("Соревнования", "Musobaqa"),
  other: l("Другое", "Boshqa"),
};

/** Урок начался (можно отмечать присутствие). */
export function lessonStarted(ctx: LCtx, date: string, ls: Lesson): boolean {
  return date < ctx.today || (date === ctx.today && ls.start <= ctx.nowHM);
}

export async function savedAttendance(ctx: LCtx, date: string, period: number): Promise<AttendanceSave | null> {
  return ctx.kv.get<AttendanceSave>(K.att(ctx.school.slug, date, period));
}

/** Отмечена ли посещаемость: прошлые дни — по данным школы, сегодня — если сохранили в боте. */
export async function attendanceMarked(ctx: LCtx, date: string, period: number): Promise<boolean> {
  if (date < ctx.today) return true;
  return !!(await savedAttendance(ctx, date, period));
}

/** Уроки сегодняшнего дня, которые закончились, а посещаемость не отмечена. */
export async function missingAttendance(ctx: LCtx): Promise<Lesson[]> {
  const out: Lesson[] = [];
  for (const ls of teacherLessons(ctx, ctx.today)) if (ls.end <= ctx.nowHM && !(await attendanceMarked(ctx, ctx.today, ls.period))) out.push(ls);
  return out;
}

async function pendingExcuses(ctx: LCtx): Promise<(Excuse & { chatId?: number })[]> {
  const decided = await mapOf<ExcuseDecisions>(ctx.kv, K.exd(ctx.school.slug));
  const fromBot = (await ctx.kv.get<BotExcuse[]>(K.exn(ctx.school.slug))) ?? [];
  return [...fromBot, ...ctx.data.excuses].filter((e) => e.status === "pending" && !decided[e.id]).sort((a, b) => a.from.localeCompare(b.from));
}

export async function pendingExcuseCount(ctx: LCtx): Promise<number> {
  return (await pendingExcuses(ctx)).length;
}

// ── Меню ─────────────────────────────────────────────────────────────────────────────────

export async function teacherMenu(ctx: LCtx): Promise<Screen> {
  const me = teacherOf(ctx);
  const lessons = teacherLessons(ctx, ctx.today);
  const pending = await pendingExcuseCount(ctx);
  const missing = await missingAttendance(ctx);
  const lines = [
    `<b>${esc(ctx.school.appName)}</b> · ${esc(tr(ctx.lang, ctx.school.name))}`,
    tr(ctx.lang, { ru: `Здравствуйте, ${esc(me.name)}! Классный руководитель ${className(ctx)}.`, uz: `Assalomu alaykum, ${esc(me.name)}! ${className(ctx)} sinf rahbari.` }),
    lessonsLine(ctx, lessons),
  ];
  if (missing.length) lines.push(tr(ctx.lang, { ru: `Не отмечена посещаемость: ${missing.length} ур.`, uz: `Davomat belgilanmagan: ${missing.length} ta dars.` }));
  if (pending) lines.push(tr(ctx.lang, { ru: `Справок на решении: ${pending}.`, uz: `Hal qilinadigan arizalar: ${pending}.` }));
  const kb: Btn[][] = [
    [cb(t(ctx, l("— Работа —", "— Ish —")), NOOP)],
    [cb(t(ctx, l("Сегодня", "Bugun")), `td:${ctx.today}`), cb(t(ctx, l("Текущий урок", "Joriy dars")), "l")],
    [cb(t(ctx, l("Отработки", "Qayta topshirish")), "wt:0"), cb(pending ? `${t(ctx, l("Справки", "Arizalar"))} (${pending})` : t(ctx, l("Справки", "Arizalar")), "e:0")],
    [cb(t(ctx, l("— Аккаунт —", "— Hisob —")), NOOP)],
    [cb(t(ctx, l("Уведомления", "Bildirishnomalar")), "nf:0"), cb(t(ctx, l("Настройки", "Sozlamalar")), "st")],
    [cb(t(ctx, l("Обратная связь", "Fikr-mulohaza")), "fb"), cb(t(ctx, l("Помощь", "Yordam")), "hp")],
    [app(t(ctx, l("Открыть кабинет", "Kabinetni ochish")), cabinetUrl(ctx))],
  ];
  return { text: lines.join("\n"), kb };
}

function lessonsLine(ctx: LCtx, lessons: Lesson[]): string {
  if (lessons.length) {
    const now = lessons.find((x) => x.start <= ctx.nowHM && ctx.nowHM < x.end);
    if (now) return tr(ctx.lang, { ru: `Сейчас ${now.period}-й урок: ${esc(subj(ctx, now.subjectId))}, ${className(ctx)}, каб. ${esc(now.room)}.`, uz: `Hozir ${now.period}-dars: ${esc(subj(ctx, now.subjectId))}, ${className(ctx)}, ${esc(now.room)}-xona.` });
    return tr(ctx.lang, { ru: `Сегодня уроков: ${lessons.length}, первый в ${lessons[0].start}.`, uz: `Bugun darslar: ${lessons.length} ta, birinchisi ${lessons[0].start} da.` });
  }
  const off = dayOffReason(ctx.today);
  const next = nextLesson(ctx);
  const head = off ? tr(ctx.lang, { ru: `Сегодня уроков нет — ${esc(off.ru)}.`, uz: `Bugun dars yo'q — ${esc(off.uz)}.` }) : t(ctx, l("Сегодня у вас нет уроков.", "Bugun sizda dars yo'q."));
  return next ? `${head} ${t(ctx, l("Следующий урок", "Keyingi dars"))}: ${dayRel(ctx, next.date)}, ${next.lesson.start} — ${esc(subj(ctx, next.lesson.subjectId))}.` : head;
}

/** Ближайший урок учителя начиная с текущего момента. */
export function nextLesson(ctx: LCtx): { date: string; lesson: Lesson } | null {
  const today = teacherLessons(ctx, ctx.today).find((x) => x.start > ctx.nowHM);
  if (today) return { date: ctx.today, lesson: today };
  let d = ctx.today;
  for (let i = 0; i < 30; i++) {
    d = nextSchoolDay(ctx.data, d);
    const ls = teacherLessons(ctx, d);
    if (ls.length) return { date: d, lesson: ls[0] };
  }
  return null;
}

// ── День учителя ────────────────────────────────────────────────────────────────────────

export async function teacherDayScreen(ctx: LCtx, date: string): Promise<Screen> {
  const min = addDays(ctx.today, -14);
  const max = addDays(ctx.today, 31);
  const d = date < min ? min : date > max ? max : date;
  const lessons = teacherLessons(ctx, d);
  const rel = d === ctx.today ? `${t(ctx, l("Сегодня", "Bugun"))}, ` : "";
  const lines = [`<b>${rel}${esc(rel ? fmtDayLong(ctx.lang, d).toLowerCase() : fmtDayLong(ctx.lang, d))}</b>`, ""];
  const rows: Btn[][] = [];
  if (!lessons.length) {
    const off = dayOffReason(d);
    lines.push(off ? tr(ctx.lang, { ru: `Уроков нет — ${esc(off.ru)}.`, uz: `Dars yo'q — ${esc(off.uz)}.` }) : lessonsOn(ctx.data, d).length ? t(ctx, l("В этот день у вас нет уроков.", "Bu kuni sizda dars yo'q.")) : t(ctx, l("Выходной.", "Dam olish kuni.")));
    if (d === ctx.today) {
      const next = nextLesson(ctx);
      if (next) {
        lines.push("", `${t(ctx, l("Следующий урок", "Keyingi dars"))}: ${esc(fmtDayLong(ctx.lang, next.date).toLowerCase())}, ${next.lesson.start} — ${esc(subj(ctx, next.lesson.subjectId))}, ${className(ctx)}, ${t(ctx, l("каб.", "xona"))} ${esc(next.lesson.room)}.`);
        rows.push([cb(`${t(ctx, l("Уроки", "Darslar"))}: ${dayShort(ctx.lang, next.date)}`, `td:${next.date}`)]);
      }
    }
  }
  for (const ls of lessons) {
    let status = "";
    if (lessonStarted(ctx, d, ls)) {
      const running = d === ctx.today && ctx.nowHM < ls.end;
      const marked = await attendanceMarked(ctx, d, ls.period);
      status = marked ? t(ctx, l("посещаемость отмечена", "davomat belgilangan")) : running ? t(ctx, l("идёт, посещаемость не отмечена", "davom etmoqda, davomat belgilanmagan")) : t(ctx, l("посещаемость не отмечена", "davomat belgilanmagan"));
      rows.push([cb(`${periodWord(ctx, ls.period)}: ${t(ctx, l("присутствие", "davomat"))}`, `at:${d}:${ls.period}:0`)]);
    }
    lines.push(`${ls.period}. ${ls.start}–${ls.end} · <b>${esc(subj(ctx, ls.subjectId))}</b> · ${className(ctx)} · ${t(ctx, l("каб.", "xona"))} ${esc(ls.room)}${status ? ` — ${status}` : ""}`);
  }
  const prev = addDays(d, -1);
  const next = addDays(d, 1);
  rows.push([d > min ? cb(`‹ ${dayShort(ctx.lang, prev)}`, `td:${prev}`) : cb(" ", NOOP), d < max ? cb(`${dayShort(ctx.lang, next)} ›`, `td:${next}`) : cb(" ", NOOP)]);
  if (d !== ctx.today) rows.push([cb(t(ctx, l("Сегодня", "Bugun")), `td:${ctx.today}`)]);
  return screen(lines.join("\n"), ...rows, footer(ctx));
}

// ── Текущий урок ────────────────────────────────────────────────────────────────────────

export async function lessonScreen(ctx: LCtx): Promise<Screen> {
  const today = teacherLessons(ctx, ctx.today);
  const running = today.find((x) => x.start <= ctx.nowHM && ctx.nowHM < x.end);
  const target = running ? { date: ctx.today, lesson: running } : nextLesson(ctx);
  const missing = await missingAttendance(ctx);
  const lines: string[] = [];
  const rows: Btn[][] = [];
  if (!target) lines.push(t(ctx, l("В ближайшие дни уроков нет.", "Yaqin kunlarda dars yo'q.")));
  else {
    const { date, lesson } = target;
    const head = running ? t(ctx, l("Идёт урок", "Dars davom etmoqda")) : t(ctx, l("Следующий урок", "Keyingi dars"));
    lines.push(
      `<b>${head}</b>`,
      "",
      `<b>${esc(subj(ctx, lesson.subjectId))}</b> · ${className(ctx)} · ${t(ctx, l("каб.", "xona"))} ${esc(lesson.room)}`,
      `${esc(fmtDayLong(ctx.lang, date))}, ${periodWord(ctx, lesson.period)}, ${lesson.start}–${lesson.end}`,
      `${t(ctx, l("Учеников в классе", "Sinfdagi o'quvchilar"))}: ${ctx.data.classGroup.students.length}`,
    );
    const hw = await ctx.kv.get<TeacherHomework>(K.hw(ctx.school.slug, date, lesson.period));
    if (hw) lines.push(`${t(ctx, l("Домашнее задание", "Uy vazifasi"))}: ${esc(cut(hw.text, 200))}`);
    if (lessonStarted(ctx, date, lesson)) rows.push([cb(t(ctx, l("Отметить присутствие", "Davomatni belgilash")), `at:${date}:${lesson.period}:0`)]);
    else lines.push("", t(ctx, l("Отметить присутствие можно, когда урок начнётся.", "Davomatni dars boshlangach belgilash mumkin.")));
    rows.push([cb(t(ctx, hw ? l("Изменить домашнее задание", "Uy vazifasini o'zgartirish") : l("Домашнее задание", "Uy vazifasi")), `hw:${date}:${lesson.period}`)]);
  }
  if (missing.length) {
    lines.push("", tr(ctx.lang, { ru: `Не отмечена посещаемость: ${missing.map((x) => `${x.period}-й урок`).join(", ")}.`, uz: `Davomat belgilanmagan: ${missing.map((x) => `${x.period}-dars`).join(", ")}.` }));
    for (const m of missing.slice(0, 3)) rows.push([cb(`${periodWord(ctx, m.period)}: ${t(ctx, l("отметить", "belgilash"))}`, `at:${ctx.today}:${m.period}:0`)]);
  }
  rows.push([app(t(ctx, l("Открыть журнал", "Jurnalni ochish")), cabinetUrl(ctx, "/journal"))]);
  return screen(lines.join("\n"), ...rows, footer(ctx));
}

// ── Посещаемость ────────────────────────────────────────────────────────────────────────

/** Кто отсутствует на уроке: черновик в чате, сохранённое в боте или данные школы за прошлые дни. */
export async function initialAbsent(ctx: LCtx, date: string, period: number): Promise<string[]> {
  const st = ctx.rec.state;
  if (st?.k === "att" && st.date === date && st.period === period) return st.absent;
  const saved = await savedAttendance(ctx, date, period);
  if (saved) return saved.absent;
  if (date < ctx.today) return ctx.data.attendance.filter((a) => a.date === date && a.period === period && (a.status === "absent" || a.status === "excused")).map((a) => a.studentId);
  return [];
}

export function findLesson(ctx: LCtx, date: string, period: number): Lesson | null {
  return teacherLessons(ctx, date).find((x) => x.period === period) ?? null;
}

export async function attendanceScreen(ctx: LCtx, date: string, period: number, page: number): Promise<Screen | null> {
  const lesson = findLesson(ctx, date, period);
  if (!lesson || !lessonStarted(ctx, date, lesson)) return null;
  const absent = await initialAbsent(ctx, date, period);
  ctx.rec.state = { k: "att", date, period, absent, exp: ctx.now + 3600_000 };
  const students = ctx.data.classGroup.students;
  const pg = paginate(students.map((s, i) => ({ s, i })), page);
  const saved = await savedAttendance(ctx, date, period);
  const names = students.filter((s) => absent.includes(s.id)).map(studentShort);
  const lines = [
    `<b>${t(ctx, l("Посещаемость", "Davomat"))}</b> · ${esc(subj(ctx, lesson.subjectId))} · ${className(ctx)}`,
    `${esc(fmtDayLong(ctx.lang, date))}, ${periodWord(ctx, period)} (${lesson.start}–${lesson.end})`,
    "",
    t(ctx, l("Нажмите на ученика, чтобы отметить отсутствие (✗). ✓ — на уроке.", "O'quvchini bosib, yo'qligini belgilang (✗). ✓ — darsda.")),
    names.length ? `${t(ctx, l("Отсутствуют", "Yo'q"))}: ${names.length} — ${esc(names.join(", "))}` : t(ctx, l("Отсутствующих нет.", "Yo'qlar yo'q.")),
    saved ? t(ctx, l("Ранее сохранено в боте. Изменения — после «Сохранить».", "Avval botda saqlangan. O'zgarishlar «Saqlash»dan keyin.")) : t(ctx, l("Ещё не сохранено.", "Hali saqlanmagan.")),
  ];
  const btn = ({ s, i }: { s: Student; i: number }) => cb(`${absent.includes(s.id) ? "✗" : "✓"} ${cut(studentShort(s), 24)}`, `ax:${date}:${period}:${i}:${pg.page}`);
  const grid: Btn[][] = [];
  for (let i = 0; i < pg.items.length; i += 2) grid.push(pg.items.slice(i, i + 2).map(btn));
  return screen(
    lines.join("\n"),
    ...grid,
    pager(`at:${date}:${period}`, pg.page, pg.pages),
    [cb(t(ctx, l("Все на месте", "Hamma joyida")), `aa:${date}:${period}`), cb(t(ctx, l("Сохранить", "Saqlash")), `as:${date}:${period}`)],
    footer(ctx, date === ctx.today ? "l" : `td:${date}`),
  );
}

/** Экран после сохранения посещаемости: шаг домашнего задания. */
export async function afterSaveScreen(ctx: LCtx, date: string, period: number, absent: string[]): Promise<Screen> {
  const lesson = findLesson(ctx, date, period)!;
  const names = ctx.data.classGroup.students.filter((s) => absent.includes(s.id)).map(studentShort);
  const hw = await ctx.kv.get<TeacherHomework>(K.hw(ctx.school.slug, date, period));
  const lines = [
    `<b>${t(ctx, l("Посещаемость сохранена", "Davomat saqlandi"))}</b>`,
    `${esc(subj(ctx, lesson.subjectId))} · ${className(ctx)} · ${dayShort(ctx.lang, date)}, ${periodWord(ctx, period)}`,
    names.length ? `${t(ctx, l("Отсутствуют", "Yo'q"))}: ${names.length} — ${esc(names.join(", "))}` : t(ctx, l("Все на месте.", "Hamma joyida.")),
    "",
    hw
      ? `${t(ctx, l("Домашнее задание уже задано", "Uy vazifasi berilgan"))}: ${esc(cut(hw.text, 200))}\n${t(ctx, l("Отправьте новый текст, чтобы заменить, или оставьте как есть.", "Almashtirish uchun yangi matn yuboring yoki shundayligicha qoldiring."))}`
      : t(ctx, l("Домашнее задание: отправьте текст одним сообщением или нажмите «Без задания».", "Uy vazifasi: matnni bitta xabarda yuboring yoki «Vazifasiz» ni bosing.")),
  ];
  return screen(lines.join("\n"), [cb(t(ctx, hw ? l("Оставить как есть", "Shundayligicha qoldirish") : l("Без задания", "Vazifasiz")), `hn:${date}:${period}`)], footer(ctx));
}

export function homeworkPromptScreen(ctx: LCtx, date: string, period: number): Screen | null {
  const lesson = findLesson(ctx, date, period);
  if (!lesson) return null;
  return screen(
    [
      `<b>${t(ctx, l("Домашнее задание", "Uy vazifasi"))}</b> · ${esc(subj(ctx, lesson.subjectId))} · ${className(ctx)}`,
      `${dayShort(ctx.lang, date)}, ${periodWord(ctx, period)}`,
      "",
      t(ctx, l("Отправьте текст задания одним сообщением (до 1000 символов).", "Vazifa matnini bitta xabarda yuboring (1000 belgigacha).")),
    ].join("\n"),
    [cb(t(ctx, l("Без задания", "Vazifasiz")), `hn:${date}:${period}`)],
    footer(ctx, date === ctx.today ? "l" : `td:${date}`),
  );
}

// ── Отработки ───────────────────────────────────────────────────────────────────────────

export async function teacherWorkoffsScreen(ctx: LCtx, page: number): Promise<Screen> {
  const tid = ctx.data.classGroup.homeroomTeacherId;
  const done = await mapOf<DoneMap>(ctx.kv, K.wo(ctx.school.slug));
  const open = ctx.data.workOffs.filter((w) => w.teacherId === tid && w.status === "open" && !done[w.id]).sort((a, b) => a.due.localeCompare(b.due));
  const pg = paginate(open, page);
  const studentOf = (id: string) => ctx.data.classGroup.students.find((s) => s.id === id);
  const lines = [`<b>${t(ctx, l("Отработки", "Qayta topshirish"))}</b> · ${t(ctx, l("открытые", "ochiq"))}: ${open.length}`];
  if (!open.length) lines.push("", t(ctx, l("Открытых отработок нет.", "Ochiq qayta topshirishlar yo'q.")));
  const btns: Btn[][] = [];
  for (const w of pg.items) {
    const st = studentOf(w.studentId);
    const name = st ? studentShort(st) : w.studentId;
    lines.push("", `<b>${esc(name)}</b> · ${esc(subj(ctx, w.subjectId))} · ${w.reason === "absent" ? t(ctx, l("пропуск", "qoldirilgan")) : t(ctx, l("контрольная", "nazorat ishi"))} ${fmtDay(ctx.lang, w.date, true)}`, `${esc(cut(tr(ctx.lang, w.task), 140))}`, `${t(ctx, l("Срок", "Muddat"))}: ${dayShort(ctx.lang, w.due)} (${dueWords(ctx, w.due)})`);
    btns.push([cb(`✓ ${cut(name, 20)} · ${cut(subj(ctx, w.subjectId), 16)}`, `wd:${w.id}:${pg.page}`)]);
  }
  if (open.length) lines.push("", t(ctx, l("Нажмите «✓», когда ученик выполнил отработку.", "O'quvchi bajarganda «✓» ni bosing.")));
  const undo = ctx.rec.undo?.kind === "wo" ? ctx.rec.undo.id : null;
  return screen(lines.join("\n"), ...btns, undo ? [cb(t(ctx, l("Вернуть последнюю", "Oxirgisini qaytarish")), `wu:${undo}:${pg.page}`)] : null, pager("wt", pg.page, pg.pages), footer(ctx));
}

// ── Справки ─────────────────────────────────────────────────────────────────────────────

export function excuseDates(ctx: { lang: "ru" | "uz" }, e: Pick<Excuse, "from" | "to" | "periods">): string {
  const range = e.from === e.to ? fmtDay(ctx.lang, e.from, true) : `${fmtDay(ctx.lang, e.from, true)} – ${fmtDay(ctx.lang, e.to, true)}`;
  if (!e.periods?.length) return range;
  const p = e.periods.length > 1 ? `${e.periods[0]}–${e.periods[e.periods.length - 1]}` : String(e.periods[0]);
  return `${range}, ${tr(ctx.lang, { ru: `уроки ${p}`, uz: `${p}-darslar` })}`;
}

export async function excusesScreen(ctx: LCtx, page: number): Promise<Screen> {
  const list = await pendingExcuses(ctx);
  const pg = paginate(list, page);
  const by: Record<Excuse["by"], L> = { student: l("ученик", "o'quvchi"), parent: l("родитель", "ota-ona"), curator: l("классный руководитель", "sinf rahbari") };
  const lines = [`<b>${t(ctx, l("Справки на решение", "Hal qilinadigan arizalar"))}</b> · ${className(ctx)} · ${list.length}`];
  if (!list.length) lines.push("", t(ctx, l("Новых справок нет.", "Yangi arizalar yo'q.")));
  const btns: Btn[][] = [];
  for (const e of pg.items) {
    const st = ctx.data.classGroup.students.find((s) => s.id === e.studentId);
    const name = st ? `${st.firstName} ${st.lastName}` : e.studentId;
    lines.push("", `<b>${esc(name)}</b> · ${t(ctx, EXCUSE_TYPE[e.type])} · ${excuseDates(ctx, e)}`, esc(cut(e.details || "—", 200)), `${t(ctx, l("Подал", "Topshirgan"))}: ${t(ctx, by[e.by])}, ${fmtDay(ctx.lang, e.createdAt, true)}${e.document ? ` · ${t(ctx, l("файл", "fayl"))}: ${esc(e.document)}` : ""}`);
    const short = st ? studentShort(st) : "";
    btns.push([cb(`${t(ctx, l("Одобрить", "Tasdiqlash"))}: ${cut(short, 18)}`, `ea:${e.id}:${pg.page}`), cb(`${t(ctx, l("Отклонить", "Rad etish"))}: ${cut(short, 18)}`, `er:${e.id}:${pg.page}`)]);
  }
  return screen(lines.join("\n"), ...btns, pager("e", pg.page, pg.pages), [app(t(ctx, l("Все справки в кабинете", "Barcha arizalar kabinetda")), cabinetUrl(ctx, "/class/excuses"))], footer(ctx));
}

/** Справка по id: из данных школы или поданная в боте. */
export async function findExcuse(ctx: LCtx, id: string): Promise<(Excuse & { chatId?: number }) | null> {
  const fromBot = (await ctx.kv.get<BotExcuse[]>(K.exn(ctx.school.slug))) ?? [];
  return fromBot.find((e) => e.id === id) ?? ctx.data.excuses.find((e) => e.id === id) ?? null;
}
