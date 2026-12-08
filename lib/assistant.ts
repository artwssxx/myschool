import { z } from "zod";
import { average, dayOffReason, fmtAvg, lessonsOn, marksOf, quarterGrade, subjectById } from "@/lib/data";
import { addDays } from "@/lib/data/calendar";
import type { SchoolData } from "@/lib/data/types";
import { fmtDay, plural, tr, weekdayIndex, WEEKDAYS, WEEKDAYS_SHORT, type L, type Lang } from "@/lib/i18n";
import { daysUntil } from "@/lib/library";
import { fivesToNext } from "@/lib/marks";
import { MAX_CHARS, MAX_MESSAGES } from "./assistant-text";
import type { SchoolConfig } from "@/lib/schools/types";

// ИИ-помощник ученика: контекст из данных кабинета (только демо-ученик, без чужих данных),
// ответы по правилам, когда модель не подключена, и запрос к Gemini. Без сети и React — чистые функции.

export { MAX_CHARS, MAX_MESSAGES } from "./assistant-text";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export const AssistantRequest = z.object({
  slug: z.string().min(1).max(64),
  lang: z.enum(["ru", "uz"]),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(MAX_CHARS) }))
    .min(1)
    .max(MAX_MESSAGES),
});
export type AssistantRequest = z.infer<typeof AssistantRequest>;

// ---------- Контекст ----------

export interface CtxLesson {
  period: number;
  start: string;
  end: string;
  subjectId: string;
  subject: L;
  room: string;
}
export interface CtxDay {
  date: string;
  lessons: CtxLesson[];
  /** Почему нет уроков: праздник, каникулы, выходной. */
  off: L | null;
}
export interface CtxSubjectStat {
  subjectId: string;
  subject: L;
  avg: number;
  count: number;
  grade: number;
  toNext: number | null;
  /** Последние темы уроков с оценками. */
  topics: L[];
}
export interface AssistantContext {
  school: L;
  appName: string;
  firstName: string;
  className: L;
  today: string;
  quarter: number;
  /** Две недели от сегодня. */
  days: CtxDay[];
  /** Несданные задания со сроком от сегодня. */
  homework: { subjectId: string; subject: L; due: string; text: L }[];
  /** Средние за текущую четверть, от слабых к сильным. */
  stats: CtxSubjectStat[];
  overall: number | null;
  controls: { subjectId: string; subject: L; date: string; title: L }[];
}

const WEEKEND: L = { ru: "выходной", uz: "dam olish kuni" };

/** Контекст для помощника: только данные ученика, от лица которого открыт кабинет. */
export function buildAssistantContext(school: SchoolConfig, data: SchoolData): AssistantContext {
  const today = data.today;
  const subj = (id: string) => subjectById(data, id);
  const days: CtxDay[] = Array.from({ length: 14 }, (_, i) => {
    const date = addDays(today, i);
    const lessons = lessonsOn(data, date).map((l) => ({
      period: l.period,
      start: l.start,
      end: l.end,
      subjectId: l.subjectId,
      subject: subj(l.subjectId).name,
      room: l.room,
    }));
    return { date, lessons, off: lessons.length ? null : (dayOffReason(date) ?? WEEKEND) };
  });
  const mine = marksOf(data).filter((m) => m.quarter === data.currentQuarter);
  const stats: CtxSubjectStat[] = [];
  for (const s of data.subjects) {
    const ms = mine.filter((m) => m.subjectId === s.id).sort((a, b) => b.date.localeCompare(a.date));
    const avg = average(ms);
    if (avg == null) continue;
    const topics: L[] = [];
    for (const m of ms) if (m.topic && !topics.some((t) => t.ru === m.topic!.ru) && topics.length < 3) topics.push(m.topic);
    stats.push({ subjectId: s.id, subject: s.name, avg, count: ms.length, grade: quarterGrade(avg)!, toNext: fivesToNext(ms), topics });
  }
  stats.sort((a, b) => a.avg - b.avg || a.subjectId.localeCompare(b.subjectId));
  const overall = stats.length ? Math.round((stats.reduce((s, x) => s + x.avg, 0) / stats.length) * 100) / 100 : null;
  return {
    school: school.name,
    appName: school.appName,
    firstName: data.me.firstName,
    className: data.classGroup.name,
    today,
    quarter: data.currentQuarter,
    days,
    homework: data.homework
      .filter((h) => !h.done && h.due >= today)
      .sort((a, b) => a.due.localeCompare(b.due))
      .map((h) => ({ subjectId: h.subjectId, subject: subj(h.subjectId).name, due: h.due, text: h.text })),
    stats,
    overall,
    controls: data.controls
      .filter((c) => c.date > today)
      .map((c) => ({ subjectId: c.subjectId, subject: subj(c.subjectId).name, date: c.date, title: c.title })),
  };
}

// ---------- Ответы по правилам ----------

const T = (lang: Lang, ru: string, uz: string) => (lang === "uz" ? uz : ru);

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ʻʼ’‘`´]/g, "'")
    .replace(/ё/g, "е");
}

const RU_WD = [/понедельн/, /вторник/, /сред[уаы]/, /четверг/, /пятниц/, /суббот/, /воскресен/];
const UZ_WD = [/dushanba/, /seshanba/, /chorshanba/, /payshanba/, /juma/, /(^|[^a-z'])shanba/, /yakshanba/];

/** Названный в вопросе день: смещение от сегодня или день недели (0 — понедельник). */
function namedDay(text: string): { offset: number } | { weekday: number } | null {
  const t = norm(text);
  if (/послезавтра|indinga/.test(t)) return { offset: 2 };
  if (/завтра|ertaga/.test(t)) return { offset: 1 };
  if (/сегодня|bugun/.test(t)) return { offset: 0 };
  for (let wd = 0; wd < 7; wd++) if (RU_WD[wd].test(t) || UZ_WD[wd].test(t)) return { weekday: wd };
  return null;
}

/** Дата из вопроса: «сегодня», «завтра», «в пятницу» (ближайшая). null — день не назван. */
export function detectDate(text: string, today: string): string | null {
  const d = namedDay(text);
  if (!d) return null;
  if ("offset" in d) return addDays(today, d.offset);
  for (let i = 0; i < 7; i++) if (weekdayIndex(addDays(today, i)) === d.weekday) return addDays(today, i);
  return null;
}

/** Предмет, названный в вопросе (по началу слова: «алгебре», «fizikadan»). */
export function detectSubject(text: string, ctx: AssistantContext): string | null {
  const t = norm(text);
  const names = new Map<string, L>();
  for (const d of ctx.days) for (const l of d.lessons) names.set(l.subjectId, l.subject);
  for (const s of ctx.stats) names.set(s.subjectId, s.subject);
  for (const c of ctx.controls) names.set(c.subjectId, c.subject);
  for (const [id, name] of names) {
    for (const n of [name.ru, name.uz]) {
      const word = norm(n).split(/\s+/)[0];
      const stem = word.slice(0, Math.max(4, Math.min(6, word.length - 2)));
      if (stem.length >= 4 && t.includes(stem)) return id;
    }
  }
  return null;
}

function weekday(lang: Lang, date: string): string {
  return WEEKDAYS[lang][weekdayIndex(date)].toLowerCase();
}

/** «на завтра, 9 декабря (среда)» / «ertaga, 9-dekabr (chorshanba)». */
function dayLabel(lang: Lang, date: string, today: string): string {
  const base = `${fmtDay(lang, date)} (${weekday(lang, date)})`;
  if (date === today) return T(lang, `сегодня, ${base}`, `bugun, ${base}`);
  if (date === addDays(today, 1)) return T(lang, `завтра, ${base}`, `ertaga, ${base}`);
  return base;
}

function nextSchoolDate(ctx: AssistantContext, from: string, includeSelf: boolean): CtxDay | null {
  return ctx.days.find((d) => (includeSelf ? d.date >= from : d.date > from) && d.lessons.length > 0) ?? null;
}

function lessonLine(lang: Lang, l: CtxLesson): string {
  return `${l.period}. ${l.start}–${l.end} ${tr(lang, l.subject)}, ${T(lang, `каб. ${l.room}`, `${l.room}-xona`)}`;
}

/** Когда в названный день уроков нет — пояснение и ближайший учебный день. */
function resolveSchoolDay(lang: Lang, ctx: AssistantContext, date: string): { day: CtxDay | null; note: string } {
  const day = ctx.days.find((d) => d.date === date) ?? null;
  if (!day) return { day: null, note: "" };
  if (day.lessons.length) return { day, note: "" };
  const next = nextSchoolDate(ctx, date, false);
  const why = day.off ? tr(lang, day.off) : "";
  const note = T(
    lang,
    `${cap(dayLabel(lang, date, ctx.today))} уроков нет${why ? ` — ${why}` : ""}.`,
    `${cap(dayLabel(lang, date, ctx.today))} dars yo'q${why ? ` — ${why}` : ""}.`,
  );
  return { day: next, note };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function homeworkAnswer(lang: Lang, ctx: AssistantContext, text: string): string {
  const subjectId = detectSubject(text, ctx);
  const date = detectDate(text, ctx.today);
  const bySubj = ctx.homework.filter((h) => !subjectId || h.subjectId === subjectId);
  const out: string[] = [];
  if (date) {
    const { day, note } = resolveSchoolDay(lang, ctx, date);
    if (note) out.push(note);
    const target = day?.date ?? date;
    const list = bySubj.filter((h) => h.due === target);
    if (list.length) {
      out.push(T(lang, `Задания на ${dayLabel(lang, target, ctx.today)}:`, `${cap(dayLabel(lang, target, ctx.today))} uchun vazifalar:`));
      for (const h of list) out.push(`- ${tr(lang, h.subject)}: ${tr(lang, h.text)}`);
      out.push(
        "",
        T(
          lang,
          "Начните с самого трудного, пока свежая голова. Застрянете — спросите, разберём по шагам.",
          "Eng qiyinidan boshlang, bosh hali tiniqligida. Qiynalsangiz — so'rang, bosqichma-bosqich ko'rib chiqamiz.",
        ),
      );
    } else {
      out.push(
        T(
          lang,
          `На ${dayLabel(lang, target, ctx.today)} несданных заданий нет.`,
          `${cap(dayLabel(lang, target, ctx.today))} uchun topshirilmagan vazifa yo'q.`,
        ),
      );
      const later = bySubj.find((h) => h.due > target);
      if (later)
        out.push(
          T(
            lang,
            `Следующее: ${tr(lang, later.subject)} к ${fmtDay(lang, later.due)} — ${tr(lang, later.text)}.`,
            `Keyingisi: ${tr(lang, later.subject)}, ${fmtDay(lang, later.due)}gacha — ${tr(lang, later.text)}.`,
          ),
        );
    }
    return out.join("\n");
  }
  if (!bySubj.length) return T(lang, "Несданных заданий нет — всё сделано.", "Topshirilmagan vazifalar yo'q — hammasi bajarilgan.");
  out.push(T(lang, "Несданные задания, ближайшие сверху:", "Topshirilmagan vazifalar, eng yaqinlari yuqorida:"));
  for (const h of bySubj.slice(0, 8)) out.push(`- ${fmtDay(lang, h.due)}, ${tr(lang, h.subject)}: ${tr(lang, h.text)}`);
  if (bySubj.length > 8)
    out.push(T(lang, `И ещё ${bySubj.length - 8} — в разделе «Домашние задания».`, `Yana ${bySubj.length - 8} ta — «Uy vazifalari» bo'limida.`));
  return out.join("\n");
}

function weakAnswer(lang: Lang, ctx: AssistantContext): string {
  if (!ctx.stats.length)
    return T(lang, `Оценок за ${ctx.quarter} четверть пока нет — судить рано.`, `${ctx.quarter}-chorak uchun hali baholar yo'q — xulosa qilishga erta.`);
  const weak = ctx.stats.filter((s) => s.avg < 4.5).slice(0, 3);
  if (!weak.length)
    return T(
      lang,
      `Слабых предметов нет: по всем предметам средний балл 4,5 и выше. Так держать!`,
      `Zaif fanlar yo'q: barcha fanlardan o'rtacha ball 4,5 va undan yuqori. Barakalla!`,
    );
  const out = [T(lang, `По оценкам за ${ctx.quarter} четверть слабее всего:`, `${ctx.quarter}-chorak baholari bo'yicha eng zaif fanlar:`)];
  for (const s of weak) {
    const extra =
      s.toNext != null && s.toNext <= 5
        ? T(
            lang,
            `, до «${s.grade + 1}» не хватает ${s.toNext} ${plural(s.toNext, "пятёрки", "пятёрок", "пятёрок")}`,
            `, «${s.grade + 1}» uchun yana ${s.toNext} ta «5» kerak`,
          )
        : "";
    out.push(`- ${tr(lang, s.subject)} — ${fmtAvg(s.avg)}${extra}`);
  }
  const w = weak[0];
  const topics = w.topics.map((t) => `«${tr(lang, t)}»`).join(", ");
  const many = w.topics.length > 1;
  out.push(
    "",
    T(
      lang,
      `С чего начать: ${tr(lang, w.subject)} — по 20–30 минут в день. ${topics ? `Повторите ${many ? "темы" : "тему"} ${topics} и разберите` : "Разберите"} ошибки из последних работ. Могу составить и план подготовки к контрольной.`,
      `Nimadan boshlash kerak: ${tr(lang, w.subject)} — kuniga 20–30 daqiqa. ${topics ? `${topics} ${many ? "mavzularini" : "mavzusini"} takrorlang va ` : ""}oxirgi ishlardagi xatolarni tahlil qiling. Nazorat ishiga tayyorgarlik rejasini ham tuzib bera olaman.`,
    ),
  );
  return out.join("\n");
}

function daysWord(lang: Lang, n: number): string {
  return T(lang, `${n} ${plural(n, "день", "дня", "дней")}`, `${n} kun`);
}

function controlsAnswer(lang: Lang, ctx: AssistantContext): string {
  if (!ctx.controls.length) return T(lang, "Ближайших контрольных в календаре нет.", "Kalendarda yaqin nazorat ishlari yo'q.");
  const out = [T(lang, "Ближайшие контрольные:", "Yaqin nazorat ishlari:")];
  for (const c of ctx.controls.slice(0, 5)) {
    const n = daysUntil(ctx.today, c.date);
    out.push(`- ${fmtDay(lang, c.date)} (${weekday(lang, c.date)}), ${tr(lang, c.subject)} — ${T(lang, `через ${daysWord(lang, n)}`, `${n} kundan keyin`)}`);
  }
  out.push(
    "",
    T(lang, "Попросите «план подготовки к контрольной» — распишу по дням.", "«Nazorat ishiga tayyorgarlik rejasi»ni so'rang — kunlar bo'yicha tuzib beraman."),
  );
  return out.join("\n");
}

const PLAN_STEPS: ((topics: string) => L)[] = [
  (topics) => ({
    ru: `повторите теорию${topics ? ` (${topics})` : ""}, выпишите главные правила и формулы на одну страницу`,
    uz: `nazariyani takrorlang${topics ? ` (${topics})` : ""}, asosiy qoida va formulalarni bir sahifaga yozib chiqing`,
  }),
  () => ({
    ru: "сделайте 5–6 типовых заданий из учебника и отметьте те, что вызвали трудности",
    uz: "darslikdan 5–6 ta odatiy topshiriqni bajaring va qiyin bo'lganlarini belgilang",
  }),
  () => ({
    ru: "разберите ошибки в отмеченных заданиях; если не получается — спросите учителя",
    uz: "belgilangan topshiriqlardagi xatolarni tahlil qiling; tushunmasangiz — ustozdan so'rang",
  }),
  () => ({
    ru: "пробный вариант: несколько заданий на время, как на контрольной",
    uz: "sinov varianti: nazorat ishidagidek bir nechta topshiriqni vaqtga bajaring",
  }),
  () => ({ ru: "лёгкое повторение конспекта и сон вовремя, без новых тем", uz: "konspektni yengil takrorlang va o'z vaqtida uxlang, yangi mavzularsiz" }),
  (topics) => ({
    ru: `повторите главное${topics ? ` (${topics})` : ""}, сделайте 3–4 типовых задания и ложитесь спать вовремя`,
    uz: `asosiy narsalarni takrorlang${topics ? ` (${topics})` : ""}, 3–4 ta odatiy topshiriqni bajaring va o'z vaqtida uxlang`,
  }),
];
const PLAN_PICK: Record<number, number[]> = { 1: [5], 2: [1, 4], 3: [0, 1, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4] };

function planAnswer(lang: Lang, ctx: AssistantContext, text: string): string {
  if (!ctx.controls.length) {
    const weak = ctx.stats[0];
    return T(
      lang,
      `Ближайших контрольных в календаре нет.${weak ? ` Хорошее время подтянуть предмет «${tr(lang, weak.subject)}» — сейчас средний ${fmtAvg(weak.avg)}.` : ""}`,
      `Kalendarda yaqin nazorat ishlari yo'q.${weak ? ` «${tr(lang, weak.subject)}» fanini yaxshilash uchun yaxshi vaqt — hozir o'rtacha ${fmtAvg(weak.avg)}.` : ""}`,
    );
  }
  const subjectId = detectSubject(text, ctx);
  const c = ctx.controls.find((x) => x.subjectId === subjectId) ?? ctx.controls[0];
  const left = Math.max(1, daysUntil(ctx.today, c.date));
  const stat = ctx.stats.find((s) => s.subjectId === c.subjectId);
  const topics = (stat?.topics ?? []).map((t) => `«${tr(lang, t)}»`).join(", ");
  const picks = PLAN_PICK[Math.min(5, left)];
  const out = [
    left === 1
      ? T(lang, `${tr(lang, c.title)}: уже завтра, ${fmtDay(lang, c.date)}.`, `${tr(lang, c.title)}: ertaga, ${fmtDay(lang, c.date)}.`)
      : T(
          lang,
          `${tr(lang, c.title)}: ${fmtDay(lang, c.date)} (${weekday(lang, c.date)}), через ${daysWord(lang, left)}.`,
          `${tr(lang, c.title)}: ${fmtDay(lang, c.date)} (${weekday(lang, c.date)}), ${left} kundan keyin.`,
        ),
  ];
  if (stat) out.push(T(lang, `Ваш средний балл по предмету — ${fmtAvg(stat.avg)}.`, `Fan bo'yicha o'rtacha ballingiz — ${fmtAvg(stat.avg)}.`));
  out.push("", T(lang, "План:", "Reja:"));
  picks.forEach((step, i) => {
    const date = i < picks.length - 1 ? addDays(ctx.today, i) : addDays(c.date, -1);
    const when = date === ctx.today ? T(lang, "Сегодня", "Bugun") : `${WEEKDAYS_SHORT[lang][weekdayIndex(date)]}, ${fmtDay(lang, date)}`;
    out.push(`- ${when}: ${tr(lang, PLAN_STEPS[step](topics))}`);
  });
  if (ctx.controls.length > 1 && !subjectId) {
    const others = ctx.controls
      .slice(1, 3)
      .map((x) => `${tr(lang, x.subject)} (${fmtDay(lang, x.date)})`)
      .join(", ");
    out.push("", T(lang, `Дальше: ${others}. Назовите предмет — составлю план для него.`, `Keyingilari: ${others}. Fanni ayting — unga ham reja tuzaman.`));
  }
  return out.join("\n");
}

function timetableAnswer(lang: Lang, ctx: AssistantContext, text: string): string {
  const asked = detectDate(text, ctx.today);
  let note = "";
  let day: CtxDay | null;
  if (asked) {
    const r = resolveSchoolDay(lang, ctx, asked);
    day = r.day;
    note = r.note;
  } else {
    day = nextSchoolDate(ctx, ctx.today, true);
  }
  if (!day) return T(lang, "В ближайшие две недели уроков нет — каникулы.", "Yaqin ikki hafta ichida dars yo'q — ta'til.");
  const out: string[] = [];
  if (note) out.push(T(lang, `${note} Ближайший учебный день:`, `${note} Eng yaqin o'quv kuni:`));
  out.push(T(lang, `Уроки на ${dayLabel(lang, day.date, ctx.today)}:`, `${cap(dayLabel(lang, day.date, ctx.today))} darslari:`));
  for (const l of day.lessons) out.push(lessonLine(lang, l));
  const due = ctx.homework.filter((h) => h.due === day!.date);
  if (due.length)
    out.push(
      "",
      T(
        lang,
        `Несданных заданий к этому дню: ${due.length}. Спросите «что задали» — покажу.`,
        `Shu kunga topshirilmagan vazifalar: ${due.length} ta. «Nima vazifa berilgan» deb so'rang — ko'rsataman.`,
      ),
    );
  return out.join("\n");
}

function marksAnswer(lang: Lang, ctx: AssistantContext, text: string): string {
  if (!ctx.stats.length) return T(lang, `Оценок за ${ctx.quarter} четверть пока нет.`, `${ctx.quarter}-chorak uchun hali baholar yo'q.`);
  const subjectId = detectSubject(text, ctx);
  const one = ctx.stats.find((s) => s.subjectId === subjectId);
  if (one)
    return T(
      lang,
      `${tr(lang, one.subject)}: средний балл ${fmtAvg(one.avg)} (${one.count} ${plural(one.count, "оценка", "оценки", "оценок")}), четвертная сейчас выходит «${one.grade}».`,
      `${tr(lang, one.subject)}: o'rtacha ball ${fmtAvg(one.avg)} (${one.count} ta baho), chorak bahosi hozircha «${one.grade}».`,
    );
  const best = [...ctx.stats].reverse().slice(0, 3);
  const out = [
    T(lang, `Средний балл за ${ctx.quarter} четверть — ${fmtAvg(ctx.overall)}.`, `${ctx.quarter}-chorak bo'yicha o'rtacha ball — ${fmtAvg(ctx.overall)}.`),
    T(lang, "Лучше всего:", "Eng yaxshi natijalar:"),
  ];
  for (const s of best) out.push(`- ${tr(lang, s.subject)} — ${fmtAvg(s.avg)}`);
  const low = ctx.stats[0];
  if (low.avg < 4.5)
    out.push(
      T(lang, `Ниже всего — ${tr(lang, low.subject).toLowerCase()} (${fmtAvg(low.avg)}).`, `Eng pasti — ${tr(lang, low.subject)} (${fmtAvg(low.avg)}).`),
    );
  return out.join("\n");
}

function capabilities(lang: Lang): string {
  return T(
    lang,
    "- что задали на завтра или на любой день\n- какие предметы подтянуть\n- план подготовки к контрольной\n- расписание на любой день недели",
    "- ertaga yoki istalgan kunga nima vazifa berilgan\n- qaysi fanlarni yaxshilash kerak\n- nazorat ishiga tayyorgarlik rejasi\n- haftaning istalgan kuni uchun dars jadvali",
  );
}

function greetingAnswer(lang: Lang, ctx: AssistantContext): string {
  return (
    T(
      lang,
      `Привет, ${ctx.firstName}! Я помощник ${ctx.appName}. По данным кабинета могу подсказать:`,
      `Salom, ${ctx.firstName}! Men ${ctx.appName} yordamchisiman. Kabinet ma'lumotlari bo'yicha yordam bera olaman:`,
    ) +
    "\n" +
    capabilities(lang)
  );
}

function pythagorasAnswer(lang: Lang): string {
  return T(
    lang,
    "Теорема Пифагора: в прямоугольном треугольнике квадрат гипотенузы равен сумме квадратов катетов: c² = a² + b².\n- Гипотенуза c — сторона напротив прямого угла, самая длинная.\n- Катеты a и b — стороны, которые образуют прямой угол.\n\nПример: катеты 3 и 4. Тогда c² = 9 + 16 = 25, значит c = 5.\n\nПопробуйте сами: катеты 6 и 8. Сначала найдите сумму их квадратов, потом извлеките корень. Что получилось?",
    "Pifagor teoremasi: to'g'ri burchakli uchburchakda gipotenuza kvadrati katetlar kvadratlarining yig'indisiga teng: c² = a² + b².\n- Gipotenuza c — to'g'ri burchak qarshisidagi eng uzun tomon.\n- a va b katetlar — to'g'ri burchakni hosil qiluvchi tomonlar.\n\nMisol: katetlar 3 va 4. Unda c² = 9 + 16 = 25, demak c = 5.\n\nO'zingiz sinab ko'ring: katetlar 6 va 8. Avval ularning kvadratlari yig'indisini toping, keyin ildizdan chiqaring. Nima chiqdi?",
  );
}

function notConnectedAnswer(lang: Lang, explain: boolean): string {
  const head = T(
    lang,
    "В демо-версии ИИ не подключён, поэтому на свободные вопросы я пока не отвечаю. По данным кабинета могу подсказать:",
    "Demo versiyada sun'iy intellekt ulanmagan, shuning uchun erkin savollarga hozircha javob bermayman. Kabinet ma'lumotlari bo'yicha yordam bera olaman:",
  );
  const hint = explain
    ? T(
        lang,
        "Как разобраться в теме самому:\n- найдите определение в учебнике и перескажите своими словами\n- разберите пример из параграфа по шагам\n- решите похожее задание и сверьтесь с ответом\n- застряли — запишите, на каком шаге, и спросите учителя",
        "Mavzuni o'zingiz tushunib olish uchun:\n- darslikdan ta'rifni toping va o'z so'zlaringiz bilan aytib bering\n- paragrafdagi misolni bosqichma-bosqich tahlil qiling\n- o'xshash topshiriqni yeching va javob bilan solishtiring\n- qiynalsangiz — qaysi bosqichda to'xtaganingizni yozib, ustozdan so'rang",
      )
    : "";
  return `${head}\n${capabilities(lang)}${hint ? `\n\n${hint}` : ""}`;
}

export type Intent = "pythagoras" | "plan" | "homework" | "weak" | "controls" | "marks" | "timetable" | "greeting" | "explain" | "other";

export function detectIntent(text: string): Intent {
  const t = norm(text);
  if (/пифагор|pifagor/.test(t)) return "pythagoras";
  const control = /контрольн|nazorat|экзамен|imtihon/.test(t);
  if (/план|подготов|reja|tayyor/.test(t) && (control || /тест/.test(t))) return "plan";
  if (/задан|задали|задают|домашк|домашн|д\/з|(^|[^а-я])дз([^а-я]|$)|vazifa|topshiriq/.test(t)) return "homework";
  if (/слаб|подтян|хуже|отста|проблемн|zaif|qiyin|orqada|yaxshila/.test(t)) return "weak";
  if (control) return "controls";
  if (/оценк|средн|балл|успеваем|baho|o'rtacha|ball/.test(t)) return "marks";
  if (/расписан|урок|занят|jadval|dars/.test(t) || namedDay(t)) return "timetable";
  if (/^(привет|здравств|добрый|салом|salom|assalom|hi\b|hello)|что ты умеешь|что умеешь|nima qila olasan|nimalar qila/.test(t)) return "greeting";
  if (/объясни|что такое|как реш|почему|помоги|tushuntir|nima degani|qanday|nega|yordam/.test(t)) return "explain";
  return "other";
}

/** Ответ без модели: по данным кабинета или подсказка, что ИИ не подключён. */
export function ruleAnswer(text: string, ctx: AssistantContext, lang: Lang): string {
  switch (detectIntent(text)) {
    case "pythagoras":
      return pythagorasAnswer(lang);
    case "plan":
      return planAnswer(lang, ctx, text);
    case "homework":
      return homeworkAnswer(lang, ctx, text);
    case "weak":
      return weakAnswer(lang, ctx);
    case "controls":
      return controlsAnswer(lang, ctx);
    case "marks":
      return marksAnswer(lang, ctx, text);
    case "timetable":
      return timetableAnswer(lang, ctx, text);
    case "greeting":
      return greetingAnswer(lang, ctx);
    case "explain":
      return notConnectedAnswer(lang, true);
    default:
      return notConnectedAnswer(lang, false);
  }
}

// ---------- Модель (Gemini) ----------

/** Данные кабинета текстом для системной инструкции модели. */
export function contextText(ctx: AssistantContext, lang: Lang): string {
  const L = (s: L) => tr(lang, s);
  const lines: string[] = [];
  lines.push(`Сегодня: ${ctx.today} (${WEEKDAYS.ru[weekdayIndex(ctx.today)]}). Идёт ${ctx.quarter}-я четверть.`);
  lines.push("Расписание на ближайшие дни:");
  for (const d of ctx.days.slice(0, 8)) {
    const head = `${d.date} (${WEEKDAYS.ru[weekdayIndex(d.date)]})`;
    lines.push(
      d.lessons.length
        ? `- ${head}: ${d.lessons.map((l) => `${l.period}) ${l.start} ${L(l.subject)}`).join("; ")}`
        : `- ${head}: уроков нет (${d.off ? d.off.ru : "выходной"})`,
    );
  }
  lines.push("Несданные домашние задания:");
  if (ctx.homework.length) for (const h of ctx.homework.slice(0, 15)) lines.push(`- срок ${h.due}, ${L(h.subject)}: ${L(h.text)}`);
  else lines.push("- нет");
  lines.push(`Средние баллы ученика за четверть (пятибалльная шкала, контрольные весят вдвое), от слабых к сильным; общий ${ctx.overall ?? "—"}:`);
  if (ctx.stats.length)
    for (const s of ctx.stats)
      lines.push(
        `- ${L(s.subject)}: ${s.avg} (${s.count} оценок, четвертная сейчас ${s.grade})${s.topics.length ? `; последние темы: ${s.topics.map(L).join(", ")}` : ""}`,
      );
  else lines.push("- оценок пока нет");
  lines.push("Ближайшие контрольные:");
  if (ctx.controls.length) for (const c of ctx.controls) lines.push(`- ${c.date}: ${L(c.title)}`);
  else lines.push("- нет");
  return lines.join("\n");
}

export function systemPrompt(ctx: AssistantContext, lang: Lang): string {
  return [
    `Ты — дружелюбный помощник по учёбе в школе «${ctx.school.ru}» (кабинет ${ctx.appName}). Ты разговариваешь с учеником ${ctx.className.ru} класса по имени ${ctx.firstName}.`,
    "Правила:",
    `- Отвечай на языке ученика: ${lang === "uz" ? "узбекский, латиница (o', g', sh, ch)" : "русский"}. Если ученик пишет на другом языке, отвечай на нём.`,
    "- Коротко: 2–8 предложений или короткий список. Только обычный текст: списки через «- », без Markdown, заголовков, таблиц и жирного шрифта.",
    "- Объясняй и направляй по шагам, задавай наводящие вопросы. Не делай домашнее задание за ученика целиком и не пиши готовые сочинения и ответы на контрольные — помоги прийти к решению самому.",
    "- На вопросы о расписании, заданиях, оценках и контрольных отвечай по данным кабинета ниже. Не выдумывай того, чего в данных нет. Об оценках других учеников ты ничего не знаешь.",
    "- Если вопрос не об учёбе или небезопасен — мягко верни разговор к учёбе; при серьёзных проблемах посоветуй обратиться к классному руководителю, школьному психологу или родителям.",
    "",
    "Данные кабинета:",
    contextText(ctx, lang),
  ].join("\n");
}

/** История для модели: начинается с вопроса ученика, без повторов ролей, не длиннее лимита. */
export function normalizeTurns(messages: ChatMessage[]): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const m of messages.slice(-MAX_MESSAGES)) {
    const content = m.content.slice(0, MAX_CHARS);
    if (!out.length && m.role !== "user") continue;
    const last = out[out.length - 1];
    if (last && last.role === m.role) last.content += `\n\n${content}`;
    else out.push({ role: m.role, content });
  }
  return out;
}

export function geminiBody(ctx: AssistantContext, lang: Lang, messages: ChatMessage[]) {
  return {
    systemInstruction: { parts: [{ text: systemPrompt(ctx, lang) }] },
    contents: normalizeTurns(messages).map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
    generationConfig: { temperature: 0.6, maxOutputTokens: 900, thinkingConfig: { thinkingBudget: 0 } },
  };
}

/** Текст ответа Gemini или null, если ответа нет (блокировка, пустой ответ). */
export function parseGemini(json: unknown): string | null {
  const parts = (json as { candidates?: { content?: { parts?: { text?: unknown }[] } }[] })?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return null;
  const text = parts
    .map((p) => (typeof p?.text === "string" ? p.text : ""))
    .join("")
    .trim();
  return text || null;
}

// ---------- Ограничение частоты ----------

/** Простое ограничение частоты в памяти процесса: не больше limit запросов за окно. */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; reset: number }>();
  return {
    check(key: string, now = Date.now()): { ok: boolean; retryAfter: number } {
      if (hits.size > 5000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
      const h = hits.get(key);
      if (!h || h.reset <= now) {
        hits.set(key, { count: 1, reset: now + windowMs });
        return { ok: true, retryAfter: 0 };
      }
      if (h.count >= limit) return { ok: false, retryAfter: Math.ceil((h.reset - now) / 1000) };
      h.count++;
      return { ok: true, retryAfter: 0 };
    },
  };
}
