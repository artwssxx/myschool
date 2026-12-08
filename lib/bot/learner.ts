import { average, dayOffReason, fmtAvg, lessonsOn, marksOf, nextSchoolDay, quarterGrade, subjectById, teacherName } from "@/lib/data";
import { addDays, isHoliday } from "@/lib/data/calendar";
import type { Lesson } from "@/lib/data/types";
import { fmtDay, fmtDayLong, tr, type L } from "@/lib/i18n";
import { getLibrary } from "@/lib/library/catalog";
import { isOpen } from "@/lib/library/logic";
import { MARK_KIND, overallAverage } from "@/lib/marks";
import type { ModuleKey } from "@/lib/schools/types";
import { K, mapOf, teacherHomework, type DoneMap } from "./store";
import type { Btn, Screen } from "./types";
import { app, cabinetUrl, cb, cut, dayRel, dayShort, dueWords, esc, footer, l, NOOP, pager, paginate, screen, t, type LCtx } from "./ui";

// Экраны ученика и родителя (родитель видит то же про ребёнка): сегодня, расписание, оценки,
// домашка, отработки, контрольные, посещаемость, библиотека, новости, уведомления.

const isParent = (ctx: LCtx) => ctx.role === "parent";
const subj = (ctx: LCtx, id: string) => tr(ctx.lang, subjectById(ctx.data, id).name);

/** Строка урока: «1. 08:00–08:45 · Алгебра · каб. 104». */
function lessonLine(ctx: LCtx, ls: Lesson, withTeacher = false): string {
  const room = t(ctx, l("каб.", "xona"));
  const teacher = withTeacher ? ` · ${esc(teacherName(ctx.data, ls.teacherId))}` : "";
  return `${ls.period}. ${ls.start}–${ls.end} · <b>${esc(subj(ctx, ls.subjectId))}</b> · ${room} ${esc(ls.room)}${teacher}`;
}

/** Короткая строка о дне для меню: что сегодня и когда ближайшие уроки. */
export function dayStatus(ctx: LCtx, lessons: Lesson[]): string {
  if (!lessons.length) {
    const reason = dayOffReason(ctx.today) ?? l("выходной", "dam olish kuni");
    const next = nextSchoolDay(ctx.data, ctx.today);
    const nl = lessonsOn(ctx.data, next);
    const nextText = nl.length
      ? ctx.lang === "ru"
        ? ` Ближайшие уроки — ${dayRel(ctx, next)}, с ${nl[0].start}.`
        : ` Keyingi darslar — ${dayRel(ctx, next)}, ${nl[0].start} dan.`
      : "";
    return `${t(ctx, l("Сегодня уроков нет", "Bugun dars yo'q"))} — ${esc(tr(ctx.lang, reason))}.${nextText}`;
  }
  const now = lessons.find((x) => x.start <= ctx.nowHM && ctx.nowHM < x.end);
  if (now) return ctx.lang === "ru" ? `Сейчас ${now.period}-й урок: ${esc(subj(ctx, now.subjectId))}, каб. ${esc(now.room)}.` : `Hozir ${now.period}-dars: ${esc(subj(ctx, now.subjectId))}, ${esc(now.room)}-xona.`;
  const next = lessons.find((x) => x.start > ctx.nowHM);
  if (next) return ctx.lang === "ru" ? `Сегодня ${lessons.length} ур. Следующий в ${next.start}: ${esc(subj(ctx, next.subjectId))}.` : `Bugun ${lessons.length} ta dars. Keyingisi ${next.start} da: ${esc(subj(ctx, next.subjectId))}.`;
  return t(ctx, l("Уроки на сегодня закончились.", "Bugungi darslar tugadi."));
}

// ── Меню ─────────────────────────────────────────────────────────────────────────────────

export function learnerMenu(ctx: LCtx): Screen {
  const { data, school } = ctx;
  const on = (m: ModuleKey) => school.modules.includes(m);
  const lessons = lessonsOn(data, ctx.today);
  const me = data.me;
  const unread = data.notifications.filter((n) => n.to === (isParent(ctx) ? data.parent.id : me.id) && !n.read).length;
  const hello = isParent(ctx)
    ? tr(ctx.lang, { ru: `Здравствуйте, ${esc(data.parent.name.split(" ")[0])}! ${esc(me.firstName)}, ${data.classGroup.name.ru} класс.`, uz: `Assalomu alaykum, ${esc(data.parent.name.split(" ")[0])}! ${esc(me.firstName)}, ${data.classGroup.name.uz}-sinf.` })
    : tr(ctx.lang, { ru: `Привет, ${esc(me.firstName)}! ${data.classGroup.name.ru} класс.`, uz: `Salom, ${esc(me.firstName)}! ${data.classGroup.name.uz}-sinf.` });
  const lines = [`<b>${esc(school.appName)}</b> · ${esc(tr(ctx.lang, school.name))}`, hello, dayStatus(ctx, lessons)];
  if (unread) lines.push(ctx.lang === "ru" ? `Непрочитанных уведомлений: ${unread}.` : `O'qilmagan bildirishnomalar: ${unread}.`);
  lines.push("", t(ctx, on("assistant") ? l("Выберите раздел или просто напишите вопрос — ответит ИИ-помощник.", "Bo'limni tanlang yoki savolingizni yozing — AI yordamchi javob beradi.") : l("Выберите раздел.", "Bo'limni tanlang.")));

  const rows: Btn[][] = [];
  const pairs = (items: (Btn | false)[]) => {
    const list = items.filter((x): x is Btn => !!x);
    for (let i = 0; i < list.length; i += 2) rows.push(list.slice(i, i + 2));
  };
  rows.push([cb(t(ctx, l("— Учёба —", "— O'qish —")), NOOP)]);
  pairs([
    on("today") && cb(t(ctx, l("Сегодня", "Bugun")), "t"),
    on("timetable") && cb(t(ctx, l("Расписание", "Dars jadvali")), `d:${ctx.today}`),
    on("marks") && cb(t(ctx, l("Оценки", "Baholar")), "g:0"),
    on("homework") && cb(t(ctx, l("Домашка", "Uy vazifasi")), "h:0"),
    on("workoffs") && cb(t(ctx, l("Отработки", "Qayta topshirish")), "w:0"),
    on("exams") && cb(t(ctx, l("Контрольные", "Nazorat ishlari")), "c"),
    on("attendance") && cb(t(ctx, isParent(ctx) ? l("Пропуски", "Davomat") : l("Посещаемость", "Davomat")), "a"),
    isParent(ctx) && on("excuses") && cb(t(ctx, l("Справка", "Ariza")), "ex"),
  ]);
  const tools = [on("assistant") && cb(t(ctx, l("ИИ-помощник", "AI yordamchi")), "ai"), !isParent(ctx) && on("library") && cb(t(ctx, l("Библиотека", "Kutubxona")), "lb")];
  if (tools.some(Boolean)) {
    rows.push([cb(t(ctx, l("— Инструменты —", "— Vositalar —")), NOOP)]);
    pairs(tools);
  }
  rows.push([cb(t(ctx, l("— Школа —", "— Maktab —")), NOOP)]);
  pairs([on("news") && cb(t(ctx, l("Новости", "Yangiliklar")), "n:0"), isParent(ctx) && cb(t(ctx, l("О школе", "Maktab haqida")), `ip:${school.slug}`)]);
  rows.push([cb(t(ctx, l("— Аккаунт —", "— Hisob —")), NOOP)]);
  pairs([
    cb(t(ctx, l("Уведомления", "Bildirishnomalar")), "nf:0"),
    cb(t(ctx, l("Настройки", "Sozlamalar")), "st"),
    cb(t(ctx, l("Обратная связь", "Fikr-mulohaza")), "fb"),
    cb(t(ctx, l("Помощь", "Yordam")), "hp"),
  ]);
  rows.push([app(t(ctx, l("Открыть кабинет", "Kabinetni ochish")), cabinetUrl(ctx))]);
  return { text: lines.join("\n"), kb: rows };
}

// ── Сегодня и расписание ────────────────────────────────────────────────────────────────

export function todayScreen(ctx: LCtx): Screen {
  const lessons = lessonsOn(ctx.data, ctx.today);
  const head = `<b>${t(ctx, l("Сегодня", "Bugun"))}, ${esc(fmtDayLong(ctx.lang, ctx.today).toLowerCase())}</b>`;
  if (!lessons.length) {
    const reason = dayOffReason(ctx.today) ?? l("выходной", "dam olish kuni");
    const next = nextSchoolDay(ctx.data, ctx.today);
    const nl = lessonsOn(ctx.data, next);
    const tomorrow = addDays(ctx.today, 1);
    const isTomorrow = next === tomorrow;
    const lines = [head, tr(ctx.lang, { ru: `Уроков нет: ${esc(reason.ru)}.`, uz: `Dars yo'q: ${esc(reason.uz)}.` })];
    if (nl.length)
      lines.push(
        "",
        tr(ctx.lang, {
          ru: `${isTomorrow ? `Завтра, ${esc(fmtDayLong("ru", next).toLowerCase())}` : `Ближайший учебный день — ${esc(fmtDayLong("ru", next).toLowerCase())}`}: ${nl.length} ур., первый в ${nl[0].start} (${esc(subj(ctx, nl[0].subjectId))}).`,
          uz: `${isTomorrow ? `Ertaga, ${esc(fmtDayLong("uz", next).toLowerCase())}` : `Keyingi o'quv kuni — ${esc(fmtDayLong("uz", next).toLowerCase())}`}: ${nl.length} ta dars, birinchisi ${nl[0].start} da (${esc(subj(ctx, nl[0].subjectId))}).`,
        }),
      );
    const label = isTomorrow ? t(ctx, l("Расписание на завтра", "Ertangi jadval")) : `${t(ctx, l("Расписание", "Jadval"))}: ${dayShort(ctx.lang, next)}`;
    return screen(lines.join("\n"), nl.length ? [cb(label, `d:${next}`)] : null, footer(ctx));
  }
  const hwToday = ctx.data.homework.filter((h) => h.due === ctx.today);
  const lines = [head, ""];
  for (const ls of lessons) {
    const now = ls.start <= ctx.nowHM && ctx.nowHM < ls.end;
    const past = ls.end <= ctx.nowHM;
    lines.push(`${lessonLine(ctx, ls)}${now ? t(ctx, l(" — идёт сейчас", " — hozir")) : past ? t(ctx, l(" — прошёл", " — o'tdi")) : ""}`);
  }
  if (hwToday.length) lines.push("", ctx.lang === "ru" ? `Домашка к сегодняшним урокам: ${hwToday.length}.` : `Bugungi darslarga uy vazifasi: ${hwToday.length} ta.`);
  const ctl = ctx.data.controls.find((c) => c.date === ctx.today);
  if (ctl) lines.push(`${t(ctx, l("Сегодня контрольная", "Bugun nazorat ishi"))}: ${esc(tr(ctx.lang, ctl.title))}`);
  const tomorrow = nextSchoolDay(ctx.data, ctx.today);
  return screen(
    lines.join("\n"),
    [cb(t(ctx, l("Расписание на завтра", "Ertangi jadval")), `d:${tomorrow}`)],
    [app(t(ctx, l("Открыть в кабинете", "Kabinetda ochish")), cabinetUrl(ctx, isParent(ctx) ? "/timetable" : ""))],
    footer(ctx),
  );
}

/** Расписание дня с листанием по дням (на две недели назад и месяц вперёд). */
export function dayScreen(ctx: LCtx, date: string): Screen {
  const min = addDays(ctx.today, -14);
  const max = addDays(ctx.today, 31);
  const d = date < min ? min : date > max ? max : date;
  const lessons = lessonsOn(ctx.data, d);
  const rel = d === ctx.today || d === addDays(ctx.today, 1) || d === addDays(ctx.today, -1) ? ` (${dayRel(ctx, d)})` : "";
  const lines = [`<b>${esc(fmtDayLong(ctx.lang, d))}</b>${rel}`, ""];
  if (!lessons.length) {
    const reason = dayOffReason(d) ?? l("Выходной", "Dam olish kuni");
    lines.push(tr(ctx.lang, { ru: `Уроков нет: ${esc(reason.ru)}.`, uz: `Dars yo'q: ${esc(reason.uz)}.` }));
  } else {
    for (const ls of lessons) lines.push(lessonLine(ctx, ls, true));
    const ctl = ctx.data.controls.filter((c) => c.date === d);
    for (const c of ctl) lines.push("", `${t(ctx, l("Контрольная", "Nazorat ishi"))}: ${esc(tr(ctx.lang, c.title))}`);
    const due = ctx.data.homework.filter((h) => h.due === d);
    if (due.length) {
      lines.push("", `<b>${t(ctx, l("Задано к этому дню", "Shu kunga berilgan"))}</b>`);
      for (const h of due) lines.push(`${esc(subj(ctx, h.subjectId))}: ${esc(cut(tr(ctx.lang, h.text), 120))}`);
    }
  }
  const prev = addDays(d, -1);
  const next = addDays(d, 1);
  return screen(
    lines.join("\n"),
    [d > min ? cb(`‹ ${dayShort(ctx.lang, prev)}`, `d:${prev}`) : cb(" ", NOOP), d < max ? cb(`${dayShort(ctx.lang, next)} ›`, `d:${next}`) : cb(" ", NOOP)],
    d !== ctx.today ? [cb(t(ctx, l("Сегодня", "Bugun")), `d:${ctx.today}`)] : null,
    footer(ctx),
  );
}

// ── Оценки ───────────────────────────────────────────────────────────────────────────────

export function marksScreen(ctx: LCtx, page: number): Screen {
  const { data } = ctx;
  const since = addDays(ctx.today, -6);
  const mine = marksOf(data, data.me.id);
  const recent = mine.filter((m) => m.date >= since && m.date <= ctx.today).sort((a, b) => b.date.localeCompare(a.date) || a.subjectId.localeCompare(b.subjectId));
  const pg = paginate(recent, page);
  const q = data.currentQuarter;
  const lines = [`<b>${t(ctx, l("Оценки", "Baholar"))}</b>${isParent(ctx) ? ` · ${esc(data.me.firstName)}` : ""}`, "", `<b>${t(ctx, l("Последние 7 дней", "So'nggi 7 kun"))}</b>`];
  if (!recent.length) lines.push(t(ctx, l("За последние 7 дней оценок нет.", "So'nggi 7 kunda baho yo'q.")));
  for (const m of pg.items) lines.push(`${m.value} · ${esc(subj(ctx, m.subjectId))} · ${tr(ctx.lang, MARK_KIND[m.kind])} · ${dayShort(ctx.lang, m.date)}`);

  const quarterMarks = mine.filter((m) => m.quarter === q);
  const rows: string[] = [];
  for (const s of data.subjects) {
    const ms = quarterMarks.filter((m) => m.subjectId === s.id);
    const avg = average(ms);
    if (avg == null) continue;
    rows.push(`${esc(tr(ctx.lang, s.name))}: ${fmtAvg(avg)} → ${quarterGrade(avg)}`);
  }
  lines.push("", `<b>${tr(ctx.lang, { ru: `${q}-я четверть: средний балл и прогноз`, uz: `${q}-chorak: o'rtacha baho va prognoz` })}</b>`);
  if (rows.length) {
    lines.push(...rows);
    lines.push(`${t(ctx, l("Общий средний", "Umumiy o'rtacha"))}: ${fmtAvg(overallAverage(quarterMarks))}`);
  } else lines.push(t(ctx, l("В этой четверти оценок пока нет.", "Bu chorakda hali baho yo'q.")));
  return screen(lines.join("\n"), pager("g", pg.page, pg.pages), [app(t(ctx, l("Все оценки в кабинете", "Barcha baholar kabinetda")), cabinetUrl(ctx, "/marks"))], footer(ctx));
}

// ── Домашние задания ────────────────────────────────────────────────────────────────────

export interface HwItem {
  id: string;
  subjectId: string;
  due: string;
  text: string;
  done: boolean;
  /** Задано учителем в боте. */
  fromBot?: boolean;
}

/** Домашка класса: из данных школы и заданная учителем в боте; отметки «сделано» — из чата ученика. */
export async function homeworkItems(ctx: LCtx): Promise<HwItem[]> {
  const done = new Set(ctx.rec.hwDone ?? []);
  const items: HwItem[] = ctx.data.homework.map((h) => ({ id: h.id, subjectId: h.subjectId, due: h.due, text: tr(ctx.lang, h.text), done: h.done || (!isParent(ctx) && done.has(h.id)) }));
  for (const th of await teacherHomework(ctx.kv, ctx.school.slug)) {
    let due = th.date;
    for (let i = 1; i < 15; i++) {
      const d = addDays(th.date, i);
      if (lessonsOn(ctx.data, d).some((x) => x.subjectId === th.subjectId)) {
        due = d;
        break;
      }
    }
    const id = `tg-${th.date}-${th.period}`;
    items.push({ id, subjectId: th.subjectId, due, text: th.text, done: !isParent(ctx) && done.has(id), fromBot: true });
  }
  return items;
}

/** Открытые задания: просроченные первыми, затем по сроку. */
export function openHomework(items: HwItem[], today: string): HwItem[] {
  const open = items.filter((h) => !h.done && h.due >= addDays(today, -14));
  return open.sort((a, b) => Number(b.due < today) - Number(a.due < today) || a.due.localeCompare(b.due) || a.subjectId.localeCompare(b.subjectId));
}

export async function homeworkScreen(ctx: LCtx, page: number): Promise<Screen> {
  const open = openHomework(await homeworkItems(ctx), ctx.today);
  const pg = paginate(open, page);
  const lines = [`<b>${t(ctx, l("Домашние задания", "Uy vazifalari"))}</b>${isParent(ctx) ? ` · ${esc(ctx.data.me.firstName)}` : ""} · ${t(ctx, l("открытые", "ochiq"))}: ${open.length}`];
  if (!open.length) lines.push("", t(ctx, l("Открытых заданий нет. Молодец!", "Ochiq vazifalar yo'q. Barakalla!")));
  const btns: Btn[][] = [];
  for (const h of pg.items) {
    const overdue = h.due < ctx.today;
    const when = overdue
      ? tr(ctx.lang, { ru: `просрочено, срок был ${fmtDay("ru", h.due, true)}`, uz: `muddati o'tgan: ${fmtDay("uz", h.due, true)}` })
      : `${t(ctx, l("до", "muddat"))} ${dayShort(ctx.lang, h.due)} (${dueWords(ctx, h.due)})`;
    lines.push("", `<b>${esc(subj(ctx, h.subjectId))}</b> · ${when}`, esc(cut(h.text, 200)));
    if (!isParent(ctx)) btns.push([cb(`✓ ${cut(subj(ctx, h.subjectId), 22)} · ${dayShort(ctx.lang, h.due)}`, `hd:${h.id}:${pg.page}`)]);
  }
  if (!isParent(ctx) && open.length) lines.push("", t(ctx, l("Нажмите «✓», когда задание сделано.", "Vazifa bajarilgach «✓» ni bosing.")));
  const undo = ctx.rec.undo?.kind === "hw" ? ctx.rec.undo.id : null;
  return screen(
    lines.join("\n"),
    ...btns,
    undo ? [cb(t(ctx, l("Вернуть последнее", "Oxirgisini qaytarish")), `hu:${undo}:${pg.page}`)] : null,
    pager("h", pg.page, pg.pages),
    [app(t(ctx, l("Открыть в кабинете", "Kabinetda ochish")), cabinetUrl(ctx, "/homework"))],
    footer(ctx),
  );
}

// ── Отработки ───────────────────────────────────────────────────────────────────────────

export async function workoffsScreen(ctx: LCtx, page: number): Promise<Screen> {
  const done = await mapOf<DoneMap>(ctx.kv, K.wo(ctx.school.slug));
  const open = ctx.data.workOffs.filter((w) => w.studentId === ctx.data.me.id && w.status === "open" && !done[w.id]).sort((a, b) => a.due.localeCompare(b.due));
  const pg = paginate(open, page);
  const lines = [`<b>${t(ctx, l("Отработки", "Qayta topshirish"))}</b> · ${t(ctx, l("открытые", "ochiq"))}: ${open.length}`];
  if (!open.length) lines.push("", t(ctx, l("Открытых отработок нет.", "Ochiq qayta topshirishlar yo'q.")));
  for (const w of pg.items) {
    const reason = w.reason === "absent" ? tr(ctx.lang, { ru: `пропуск ${fmtDay("ru", w.date, true)}, ${w.period}-й урок`, uz: `${fmtDay("uz", w.date, true)}, ${w.period}-dars qoldirilgan` }) : tr(ctx.lang, { ru: `контрольная ${fmtDay("ru", w.date, true)}`, uz: `${fmtDay("uz", w.date, true)} nazorat ishi` });
    lines.push(
      "",
      `<b>${esc(subj(ctx, w.subjectId))}</b> · ${reason}`,
      `${t(ctx, l("Учитель", "O'qituvchi"))}: ${esc(teacherName(ctx.data, w.teacherId))}`,
      `${t(ctx, l("Задание", "Topshiriq"))}: ${esc(cut(tr(ctx.lang, w.task), 200))}`,
      `${t(ctx, l("Срок", "Muddat"))}: ${dayShort(ctx.lang, w.due)} (${dueWords(ctx, w.due)})`,
    );
  }
  return screen(lines.join("\n"), pager("w", pg.page, pg.pages), footer(ctx));
}

// ── Контрольные ─────────────────────────────────────────────────────────────────────────

export function controlsScreen(ctx: LCtx): Screen {
  const list = ctx.data.controls.filter((c) => c.date >= ctx.today);
  const lines = [`<b>${t(ctx, l("Контрольные", "Nazorat ishlari"))}</b>`, ""];
  if (!list.length) lines.push(t(ctx, l("В ближайшие две недели контрольных нет.", "Yaqin ikki haftada nazorat ishlari yo'q.")));
  for (const c of list) lines.push(`<b>${dayShort(ctx.lang, c.date)}</b> (${dueWords(ctx, c.date)}) — ${esc(tr(ctx.lang, c.title))}`);
  return screen(lines.join("\n"), [app(t(ctx, l("Открыть в кабинете", "Kabinetda ochish")), cabinetUrl(ctx, isParent(ctx) ? "" : "/exams"))], footer(ctx));
}

// ── Посещаемость ────────────────────────────────────────────────────────────────────────

export function attendanceStats(ctx: LCtx) {
  const { data } = ctx;
  const q = data.quarters.find((x) => x.n === data.currentQuarter) ?? data.quarters[0];
  const to = ctx.today < q.end ? ctx.today : q.end;
  let lessons = 0;
  for (let d = q.start; d <= to; d = addDays(d, 1)) lessons += lessonsOn(data, d).filter((x) => d < ctx.today || x.end <= ctx.nowHM).length;
  const recs = data.attendance.filter((a) => a.studentId === data.me.id && a.date >= q.start && a.date <= to);
  const absent = recs.filter((a) => a.status === "absent").length;
  const excused = recs.filter((a) => a.status === "excused").length;
  const late = recs.filter((a) => a.status === "late").length;
  const pct = lessons ? Math.round(((lessons - absent - excused) / lessons) * 1000) / 10 : 100;
  return { quarter: q.n, lessons, absent, excused, late, pct, recent: recs.filter((a) => a.status !== "late").sort((a, b) => b.date.localeCompare(a.date) || b.period - a.period).slice(0, 6) };
}

export function attendanceScreen(ctx: LCtx): Screen {
  const s = attendanceStats(ctx);
  const lines = [
    `<b>${t(ctx, isParent(ctx) ? l("Пропуски", "Davomat") : l("Посещаемость", "Davomat"))}</b> · ${tr(ctx.lang, { ru: `${s.quarter}-я четверть`, uz: `${s.quarter}-chorak` })}`,
    "",
    tr(ctx.lang, {
      ru: `Уроков прошло: ${s.lessons}\nБез уважительной причины: ${s.absent}\nПо уважительной причине: ${s.excused}\nОпозданий: ${s.late}\nПрисутствие: ${String(s.pct).replace(".", ",")}%`,
      uz: `O'tgan darslar: ${s.lessons}\nSababsiz: ${s.absent}\nSababli: ${s.excused}\nKechikishlar: ${s.late}\nQatnashish: ${String(s.pct).replace(".", ",")}%`,
    }),
  ];
  if (s.recent.length) {
    lines.push("", `<b>${t(ctx, l("Последние пропуски", "So'nggi qoldirilgan darslar"))}</b>`);
    for (const a of s.recent) {
      const why = a.status === "excused" ? t(ctx, l("уважительная", "sababli")) : t(ctx, l("без причины", "sababsiz"));
      lines.push(`${dayShort(ctx.lang, a.date)} · ${esc(subj(ctx, a.subjectId))}, ${tr(ctx.lang, { ru: `${a.period}-й урок`, uz: `${a.period}-dars` })} — ${why}`);
    }
  }
  return screen(
    lines.join("\n"),
    isParent(ctx) && ctx.school.modules.includes("excuses") ? [cb(t(ctx, l("Подать справку", "Ariza topshirish")), "ex:n")] : null,
    [app(t(ctx, l("Открыть в кабинете", "Kabinetda ochish")), cabinetUrl(ctx, "/attendance"))],
    footer(ctx),
  );
}

// ── Библиотека ──────────────────────────────────────────────────────────────────────────

export function libraryScreen(ctx: LCtx): Screen {
  // Тот же фонд и те же выдачи, что в библиотеке на сайте (lib/library).
  const w = getLibrary(ctx.school, ctx.data);
  const loans = w.loans.filter((x) => x.readerId === w.me.readerId && isOpen(x)).sort((a, b) => a.due.localeCompare(b.due));
  const lines = [`<b>${t(ctx, l("Библиотека: мои книги", "Kutubxona: kitoblarim"))}</b>`, ""];
  if (!loans.length) lines.push(t(ctx, l("Взятых книг нет.", "Olingan kitoblar yo'q.")));
  for (const loan of loans) {
    const e = w.editions.find((x) => x.id === loan.editionId);
    if (!e) continue;
    const late = loan.due < ctx.today;
    lines.push(`«${esc(e.title)}» — ${esc(e.authors.join(", "))}`, `${late ? t(ctx, l("Срок прошёл", "Muddat o'tdi")) : t(ctx, l("Вернуть до", "Qaytarish muddati"))}: ${dayShort(ctx.lang, loan.due)} (${dueWords(ctx, loan.due)})`, "");
  }
  return screen(lines.join("\n").trimEnd(), [app(t(ctx, l("Каталог и бронь", "Katalog va bron")), cabinetUrl(ctx, "/library"))], footer(ctx));
}

// ── Новости ─────────────────────────────────────────────────────────────────────────────

export function newsScreen(ctx: LCtx, page: number): Screen {
  const pg = paginate(ctx.data.news, page);
  const lines = [`<b>${t(ctx, l("Новости школы", "Maktab yangiliklari"))}</b>`, "", t(ctx, l("Выберите новость:", "Yangilikni tanlang:"))];
  return screen(
    lines.join("\n"),
    ...pg.items.map((n) => [cb(`${fmtDay(ctx.lang, n.date, true)} · ${cut(tr(ctx.lang, n.title), 48)}`, `ni:${n.id}:${pg.page}`)]),
    pager("n", pg.page, pg.pages),
    footer(ctx),
  );
}

export function newsItemScreen(ctx: LCtx, id: string, page: number): Screen | null {
  const n = ctx.data.news.find((x) => x.id === id);
  if (!n) return null;
  return screen(`<b>${esc(tr(ctx.lang, n.title))}</b>\n${esc(fmtDayLong(ctx.lang, n.date))}\n\n${esc(tr(ctx.lang, n.body))}`, footer(ctx, `n:${page}`));
}

// ── Уведомления (лента) ─────────────────────────────────────────────────────────────────

export function feedScreen(ctx: LCtx, page: number, personId: string): Screen {
  const items = ctx.data.notifications.filter((n) => n.to === personId).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const pg = paginate(items, page);
  const lines = [`<b>${t(ctx, l("Уведомления", "Bildirishnomalar"))}</b>`];
  if (!items.length) lines.push("", t(ctx, l("Уведомлений пока нет.", "Hozircha bildirishnoma yo'q.")));
  for (const n of pg.items) lines.push("", `${n.read ? "" : "• "}<b>${esc(tr(ctx.lang, n.title))}</b>`, `${esc(cut(tr(ctx.lang, n.body), 160))}`, `${dayShort(ctx.lang, n.date)}, ${n.time}`);
  return screen(lines.join("\n"), pager("nf", pg.page, pg.pages), [cb(t(ctx, l("Настроить уведомления", "Bildirishnomalarni sozlash")), "np")], footer(ctx));
}

/** Есть ли уроки в этот день (для мастеров и сводок). */
export function isSchoolDay(ctx: LCtx, date: string): boolean {
  return !isHoliday(date) && lessonsOn(ctx.data, date).length > 0;
}

export const LABELS: Record<string, L> = {
  done: l("Отмечено как сделанное", "Bajarildi deb belgilandi"),
  undone: l("Возвращено в открытые", "Ochiqlarga qaytarildi"),
};
