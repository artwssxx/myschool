import { buildAssistantContext, ruleAnswer } from "@/lib/assistant";
import { getSchoolData } from "@/lib/data";
import { nowTashkentHM, todayTashkent } from "@/lib/data/calendar";
import { isLang, tr, type Lang } from "@/lib/i18n";
import type { Kv } from "@/lib/server/kv";
import type { SchoolConfig } from "@/lib/schools/types";
import { getSchool } from "@/schools";
import { staffMenu, summaryScreen, botFeedbackScreen, loansScreen } from "./admin";
import { commandList, ROLE_COMMANDS } from "./commands";
import {
  AI_DAILY_LIMIT,
  AI_EXAMPLES,
  aiLeft,
  aiScreen,
  excuseConfirmScreen,
  excuseDateScreen,
  excuseDays,
  excuseListScreen,
  excuseTextScreen,
  excuseTypeScreen,
  FEEDBACK_DAILY_LIMIT,
  feedbackAskScreen,
  feedbackScreen,
  helpScreen,
  infoListScreen,
  infoPageScreen,
  introScreen,
  logoutConfirmScreen,
  MAX_INPUT,
  personaLabel,
  prefsScreen,
  rolesScreen,
  ROLE_NAME,
  schoolsScreen,
  settingsScreen,
} from "./common";
import {
  attendanceScreen as learnerAttendance,
  controlsScreen,
  dayScreen,
  feedScreen,
  homeworkScreen,
  learnerMenu,
  libraryScreen,
  marksScreen,
  newsItemScreen,
  newsScreen,
  todayScreen,
  workoffsScreen,
} from "./learner";
import { deliver, markBlocked, sendScreen } from "./send";
import { addFeedback, getRec, K, linkedChats, mapOf, newRec, putRec, type AttendanceSave, type BotExcuse, type DoneMap, type ExcuseDecisions, type TeacherHomework } from "./store";
import {
  afterSaveScreen,
  attendanceScreen,
  excuseDates,
  EXCUSE_TYPE,
  findExcuse,
  findLesson,
  homeworkPromptScreen,
  lessonScreen,
  lessonStarted,
  teacherDayScreen,
  teacherMenu,
  teacherOf,
  teacherWorkoffsScreen,
  excusesScreen,
} from "./teacher";
import { isBotRole, type AiTurn, type BotApi, type BotRole, type ChatRec, type ExcuseKind, type Screen, type TgCallbackQuery, type TgMessage, type TgUpdate } from "./types";
import { cb, cut, dayShort, esc, footer, l, markup, miniAppUrl, NOOP, parseMiniAppUrl, screen, t, type Ctx, type LCtx } from "./ui";

// Ядро бота: обработка одного апдейта Telegram. Чистая функция над внедряемыми api и хранилищем —
// весь сценарий проверяется тестами с поддельным api (lib/bot/handler.test.ts).

export interface AssistantQuery {
  school: SchoolConfig;
  lang: Lang;
  role: "student" | "parent";
  messages: AiTurn[];
  today: string;
}
export type AssistantFn = (q: AssistantQuery) => Promise<string>;

export interface BotDeps {
  api: BotApi;
  kv: Kv;
  /** Публичный https-адрес приложения (для кнопок мини-приложения). */
  appUrl: string;
  now?: () => number;
  /** Ответ ИИ-помощника; по умолчанию — ответы по правилам без сети. */
  assistant?: AssistantFn;
}

const STATE_TTL = 3600_000;
const EX_TYPES: ExcuseKind[] = ["illness", "family", "olympiad", "sport", "other"];

/** Ответ без модели: правила по данным кабинета (тот же помощник, что в вебе без ключа). */
export const ruleAssistant: AssistantFn = async ({ school, lang, messages, today }) => {
  const ctx = buildAssistantContext(school, getSchoolData(school, today));
  return ruleAnswer(messages[messages.length - 1]?.content ?? "", ctx, lang);
};

function langOf(rec: ChatRec): Lang {
  if (rec.lang) return rec.lang;
  return rec.tgLang?.toLowerCase().startsWith("uz") ? "uz" : "ru";
}

/** Вывод: правка сообщения с кнопкой или новое сообщение, ответ на нажатие. */
class Out {
  answered = false;
  constructor(
    private api: BotApi,
    private chatId: number,
    private cq?: TgCallbackQuery,
  ) {}

  async send(s: Screen): Promise<void> {
    await sendScreen(this.api, this.chatId, s);
  }

  /** На нажатие — правим сообщение на месте; если нельзя — шлём новое. */
  async show(s: Screen): Promise<void> {
    const msg = this.cq?.message;
    if (!msg) return this.send(s);
    const res = await this.api.call("editMessageText", {
      chat_id: this.chatId,
      message_id: msg.message_id,
      text: s.text,
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
      reply_markup: markup(s.kb),
    });
    if (!res.ok && !/not modified/i.test(res.description)) await this.send(s);
  }

  async answer(text?: string): Promise<void> {
    if (!this.cq || this.answered) return;
    this.answered = true;
    await this.api.call("answerCallbackQuery", { callback_query_id: this.cq.id, ...(text ? { text } : {}) });
  }
}

interface H {
  ctx: Ctx;
  out: Out;
  deps: BotDeps;
}

function linked(ctx: Ctx): LCtx | null {
  const link = ctx.rec.link;
  if (!link) return null;
  const school = getSchool(link.slug);
  if (!school || !isBotRole(link.role)) return null;
  return { ...ctx, school, data: getSchoolData(school, ctx.today), role: link.role };
}

async function menuScreen(c: LCtx): Promise<Screen> {
  if (c.role === "student" || c.role === "parent") return learnerMenu(c);
  if (c.role === "teacher") return teacherMenu(c);
  return staffMenu(c);
}

/** Восстановить привязку по кнопке меню чата (если запись пропала из хранилища). */
export async function recoverLink(api: BotApi, chatId: number): Promise<{ slug: string; role: BotRole; lang?: Lang } | null> {
  const res = await api.call<{ type: string; web_app?: { url: string } }>("getChatMenuButton", { chat_id: chatId });
  if (!res.ok || res.result.type !== "web_app" || !res.result.web_app?.url) return null;
  const p = parseMiniAppUrl(res.result.web_app.url);
  if (!p || !getSchool(p.slug) || !isBotRole(p.role)) return null;
  return { slug: p.slug, role: p.role, lang: isLang(p.lang) ? p.lang : undefined };
}

/** Кнопка меню чата и список команд — по роли и языку. */
async function applyChatSetup(c: LCtx): Promise<void> {
  await c.api.call("setChatMenuButton", {
    chat_id: c.rec.chatId,
    menu_button: { type: "web_app", text: t(c, l("Кабинет", "Kabinet")), web_app: { url: miniAppUrl(c.appUrl, c.school.slug, c.role, c.lang) } },
  });
  await c.api.call("setMyCommands", { commands: commandList(ROLE_COMMANDS[c.role], c.lang), scope: { type: "chat", chat_id: c.rec.chatId } });
}

export async function handleUpdate(update: TgUpdate, deps: BotDeps): Promise<void> {
  const now = deps.now?.() ?? Date.now();
  const nowIso = new Date(now).toISOString();

  if (update.my_chat_member) {
    const m = update.my_chat_member;
    if (m.chat.type !== "private") return;
    const rec = await getRec(deps.kv, m.chat.id);
    if (!rec) return;
    rec.blocked = m.new_chat_member.status === "kicked";
    await putRec(deps.kv, rec, nowIso);
    return;
  }

  const cq = update.callback_query;
  const msg = update.message;
  const chat = msg?.chat ?? cq?.message?.chat;
  const from = msg?.from ?? cq?.from;
  if (!chat || chat.type !== "private" || !from || from.is_bot) {
    if (cq) await deps.api.call("answerCallbackQuery", { callback_query_id: cq.id });
    return;
  }

  let rec = await getRec(deps.kv, chat.id);
  if (!rec) {
    rec = newRec(chat.id, from, nowIso);
    const restored = await recoverLink(deps.api, chat.id);
    if (restored) {
      rec.link = { slug: restored.slug, role: restored.role, at: nowIso };
      if (restored.lang) rec.lang = restored.lang;
    }
  }
  rec.name = from.first_name;
  rec.username = from.username;
  rec.tgLang = from.language_code;
  rec.blocked = false;
  if (rec.state && rec.state.exp < now) rec.state = undefined;

  const ctx: Ctx = { rec, lang: langOf(rec), kv: deps.kv, api: deps.api, appUrl: deps.appUrl.replace(/\/$/, ""), now, today: todayTashkent(now), nowHM: nowTashkentHM(now) };
  const out = new Out(deps.api, chat.id, cq);
  const h: H = { ctx, out, deps };
  try {
    if (cq) await onCallback(h, cq.data ?? "");
    else if (msg) await onMessage(h, msg);
  } finally {
    if (cq) await out.answer();
    await putRec(deps.kv, rec, nowIso);
  }
}

// ── Сообщения ───────────────────────────────────────────────────────────────────────────

async function onMessage(h: H, msg: TgMessage): Promise<void> {
  const { ctx, out } = h;
  const text = msg.text?.trim();
  if (!text) {
    const c = linked(ctx);
    await out.send(screen(t(ctx, l("Я понимаю только текст. Выберите раздел в меню.", "Men faqat matnni tushunaman. Menyudan bo'limni tanlang.")), [cb(t(ctx, l("Меню", "Menyu")), c ? "m" : "o")]));
    return;
  }
  const cmd = /^\/([a-z_]+)(?:@\w+)?(?:\s+(.*))?$/i.exec(text);
  if (cmd) {
    ctx.rec.state = undefined;
    await onCommand(h, cmd[1].toLowerCase(), (cmd[2] ?? "").trim());
    return;
  }
  const st = ctx.rec.state;
  const c = linked(ctx);
  if (st && c) {
    if (st.k === "fb") return saveFeedback(h, c, st.kind, text);
    if (st.k === "hw") return saveHomework(h, c, st.date, st.period, text);
    if (st.k === "ex" && st.step === "text" && st.type && st.date) {
      const details = cut(text, 500);
      ctx.rec.state = { ...st, details, step: "confirm", exp: ctx.now + STATE_TTL };
      await out.send(excuseConfirmScreen(c, st.type, st.date, details));
      return;
    }
    if (st.k === "ex" || st.k === "att") {
      await out.send(screen(t(ctx, l("Я жду выбор кнопкой выше. Чтобы прервать — /cancel.", "Yuqoridagi tugma bilan tanlashingizni kutyapman. To'xtatish — /cancel.")), [cb(t(ctx, l("Отмена", "Bekor qilish")), "x")]));
      return;
    }
  }
  if (!c) {
    await out.send(schoolsScreen(ctx));
    return;
  }
  if (c.role === "student" || c.role === "parent") return askAi(h, c, text);
  await out.send(
    screen(
      t(ctx, l("ИИ-помощник в боте работает для учеников и родителей. Уроки — /lesson, всё остальное — в меню.", "Botdagi AI yordamchi o'quvchilar va ota-onalar uchun. Darslar — /lesson, qolgani — menyuda.")),
      [cb(t(ctx, l("Меню", "Menyu")), "m")],
    ),
  );
}

async function onCommand(h: H, cmd: string, arg: string): Promise<void> {
  const { ctx, out } = h;
  if (cmd === "start") return onStart(h, arg);
  const c = linked(ctx);
  if (cmd === "cancel") {
    await out.send(screen(t(ctx, l("Отменено.", "Bekor qilindi.")), [cb(t(ctx, l("Меню", "Menyu")), c ? "m" : "o")]));
    return;
  }
  if (!c) {
    if (cmd === "help")
      await out.send(screen(t(ctx, l("Это бот платформы my.school. Нажмите /start и выберите свою школу.", "Bu my.school platformasi boti. /start ni bosing va maktabingizni tanlang.")), [cb(t(ctx, l("Выбрать школу", "Maktabni tanlash")), "o")]));
    else await out.send(schoolsScreen(ctx));
    return;
  }
  const learner = c.role === "student" || c.role === "parent";
  switch (cmd) {
    case "menu":
      return out.send(await menuScreen(c));
    case "today":
      if (learner) return out.send(todayScreen(c));
      if (c.role === "teacher") return out.send(await teacherDayScreen(c, c.today));
      break;
    case "marks":
      if (learner) return out.send(marksScreen(c, 0));
      break;
    case "homework":
      if (learner) return out.send(await homeworkScreen(c, 0));
      break;
    case "workoffs":
      if (c.role === "student") return out.send(await workoffsScreen(c, 0));
      if (c.role === "teacher") return out.send(await teacherWorkoffsScreen(c, 0));
      break;
    case "lesson":
      if (c.role === "teacher") return out.send(await lessonScreen(c));
      break;
    case "excuses":
      if (c.role === "teacher") return out.send(await excusesScreen(c, 0));
      break;
    case "excuse":
      if (learner) return out.send(await excuseListScreen(c));
      break;
    case "settings":
      return out.send(settingsScreen(c));
    case "feedback":
      return out.send(feedbackScreen(c));
    case "help":
      return out.send(helpScreen(c));
    case "new":
      if (learner) {
        if (c.rec.ai) c.rec.ai.history = [];
        return out.send(screen(t(c, l("Начинаем новый разговор. Напишите вопрос.", "Yangi suhbatni boshlaymiz. Savolingizni yozing.")), footer(c)));
      }
      break;
  }
  await out.send(screen(t(ctx, l("Такой команды нет. Выберите раздел:", "Bunday buyruq yo'q. Bo'limni tanlang:")), [cb(t(ctx, l("Меню", "Menyu")), "m"), cb(t(ctx, l("Помощь", "Yordam")), "hp")]));
}

async function onStart(h: H, payload: string): Promise<void> {
  const { ctx, out } = h;
  const m = /^s_([a-z0-9-]+?)(?:_([a-z]+))?$/.exec(payload);
  const school = m ? getSchool(m[1]) : undefined;
  const role = m?.[2];
  if (school && role && isBotRole(role)) {
    const cur = ctx.rec.link;
    if (cur && cur.slug === school.slug && cur.role === role) return out.send(await menuScreen(linked(ctx)!));
    if (cur) {
      const curSchool = getSchool(cur.slug);
      await out.send(
        screen(
          tr(ctx.lang, {
            ru: `Сейчас вы вошли как ${ROLE_NAME[cur.role].ru.toLowerCase()} в ${esc(curSchool?.appName ?? cur.slug)}. Войти как ${ROLE_NAME[role].ru.toLowerCase()} (${esc(personaLabel(school, role, "ru", ctx.today))}) в ${esc(school.appName)}?`,
            uz: `Hozir siz ${esc(curSchool?.appName ?? cur.slug)} da ${ROLE_NAME[cur.role].uz.toLowerCase()} sifatida kirgansiz. ${esc(school.appName)} ga ${ROLE_NAME[role].uz.toLowerCase()} (${esc(personaLabel(school, role, "uz", ctx.today))}) sifatida kirilsinmi?`,
          }),
          [cb(t(ctx, l("Да, войти", "Ha, kirish")), `o:${school.slug}:${role}`), cb(t(ctx, l("Оставить как есть", "Shundayligicha qoldirish")), "m")],
        ),
      );
      return;
    }
    return doLink(h, school, role);
  }
  if (school) return out.send(rolesScreen(ctx, school));
  const c = linked(ctx);
  if (c) return out.send(await menuScreen(c));
  await out.send(schoolsScreen(ctx));
}

async function doLink(h: H, school: SchoolConfig, role: BotRole): Promise<void> {
  const { ctx, out } = h;
  const prev = ctx.rec.link;
  if (prev?.slug !== school.slug) {
    ctx.rec.hwDone = [];
    ctx.rec.ai = undefined;
  }
  ctx.rec.link = { slug: school.slug, role, at: new Date(ctx.now).toISOString() };
  ctx.rec.guest = undefined;
  ctx.rec.state = undefined;
  ctx.rec.undo = undefined;
  const c = linked(ctx)!;
  await applyChatSetup(c);
  await out.show(introScreen(c));
  await out.send(await menuScreen(c));
}

// ── Нажатия кнопок ──────────────────────────────────────────────────────────────────────

async function onCallback(h: H, data: string): Promise<void> {
  const { ctx, out } = h;
  if (data === NOOP) return;
  const st = ctx.rec.state;
  if (st) {
    const keep = (st.k === "ex" && data.startsWith("ex:")) || (st.k === "att" && /^(at|ax|aa|as):/.test(data)) || (st.k === "hw" && data.startsWith("hn:"));
    if (!keep) ctx.rec.state = undefined;
  }
  const [cmd, ...args] = data.split(":");

  // Без привязки: выбор школы, роли, язык, информация о школе.
  if (cmd === "o") {
    if (!args.length) return out.show(schoolsScreen(ctx));
    const school = getSchool(args[0]);
    if (!school) return stale(h);
    if (args[1] && isBotRole(args[1])) return doLink(h, school, args[1]);
    ctx.rec.guest = school.slug;
    return out.show(rolesScreen(ctx, school));
  }
  if (cmd === "lg" && (args[0] === "ru" || args[0] === "uz")) {
    ctx.rec.lang = args[0];
    ctx.lang = args[0];
    const c = linked(ctx);
    await out.answer(args[0] === "ru" ? "Язык: русский" : "Til: o'zbekcha");
    if (c) {
      await applyChatSetup(c);
      return out.show(settingsScreen(c));
    }
    return out.show(schoolsScreen(ctx));
  }
  if (cmd === "ip") {
    const school = getSchool(args[0] ?? "");
    if (!school) return stale(h);
    if (args[1] == null) return out.show(await infoListScreen(ctx, school));
    const s = await infoPageScreen(ctx, school, Number(args[1]));
    return s ? out.show(s) : stale(h);
  }

  const c = linked(ctx);
  if (!c) {
    await out.answer(t(ctx, l("Сначала выберите школу", "Avval maktabni tanlang")));
    return out.show(schoolsScreen(ctx));
  }
  const learner = c.role === "student" || c.role === "parent";
  const num = (i: number) => Number(args[i] ?? 0) || 0;

  switch (cmd) {
    case "m":
      return out.show(await menuScreen(c));
    case "x":
      await out.answer(t(c, l("Отменено", "Bekor qilindi")));
      return out.show(await menuScreen(c));
    case "st":
      if (args[0] === "out") return out.show(logoutConfirmScreen(c));
      if (args[0] === "bye") return logout(h, c);
      return out.show(settingsScreen(c));
    case "np":
      if (args[0]) togglePref(c, args[0]);
      return out.show(prefsScreen(c));
    case "fb":
      if (args[0] === "idea" || args[0] === "problem" || args[0] === "other") {
        ctx.rec.state = { k: "fb", kind: args[0], exp: ctx.now + STATE_TTL };
        return out.show(feedbackAskScreen(c, args[0]));
      }
      return out.show(feedbackScreen(c));
    case "hp":
      return out.show(helpScreen(c));
    case "nf": {
      const person = c.role === "parent" ? c.data.parent.id : c.role === "student" ? c.data.me.id : c.role === "teacher" ? teacherOf(c).id : c.role === "admin" ? c.data.people.deputyId : c.data.people.librarianId;
      return out.show(feedScreen(c, num(0), person));
    }
    case "n":
      return out.show(newsScreen(c, num(0)));
    case "ni": {
      const s = newsItemScreen(c, args[0] ?? "", num(1));
      return s ? out.show(s) : stale(h);
    }
  }

  if (learner) {
    switch (cmd) {
      case "t":
        return out.show(todayScreen(c));
      case "d":
        return /^\d{4}-\d{2}-\d{2}$/.test(args[0] ?? "") ? out.show(dayScreen(c, args[0])) : stale(h);
      case "g":
        return out.show(marksScreen(c, num(0)));
      case "h":
        return out.show(await homeworkScreen(c, num(0)));
      case "hd":
      case "hu": {
        if (c.role !== "student" || !args[0]) return stale(h);
        const done = new Set(c.rec.hwDone ?? []);
        if (cmd === "hd") {
          done.add(args[0]);
          c.rec.undo = { kind: "hw", id: args[0] };
          await out.answer(t(c, l("Отмечено как сделанное", "Bajarildi deb belgilandi")));
        } else {
          done.delete(args[0]);
          c.rec.undo = undefined;
          await out.answer(t(c, l("Возвращено в открытые", "Ochiqlarga qaytarildi")));
        }
        c.rec.hwDone = [...done].slice(-300);
        return out.show(await homeworkScreen(c, num(1)));
      }
      case "w":
        return out.show(await workoffsScreen(c, num(0)));
      case "c":
        return out.show(controlsScreen(c));
      case "a":
        return out.show(learnerAttendance(c));
      case "lb":
        return out.show(libraryScreen(c));
      case "ai":
        return out.show(aiScreen(c));
      case "aq": {
        const q = AI_EXAMPLES[num(0)];
        if (!q) return stale(h);
        await out.answer();
        return askAi(h, c, t(c, q));
      }
      case "ex":
        return excuseFlow(h, c, args);
    }
  }

  if (c.role === "teacher") {
    switch (cmd) {
      case "td":
        return /^\d{4}-\d{2}-\d{2}$/.test(args[0] ?? "") ? out.show(await teacherDayScreen(c, args[0])) : stale(h);
      case "l":
        return out.show(await lessonScreen(c));
      case "at": {
        const s = await attendanceScreen(c, args[0] ?? "", num(1), num(2));
        return s ? out.show(s) : stale(h);
      }
      case "ax":
      case "aa": {
        const date = args[0] ?? "";
        const period = num(1);
        const s0 = await attendanceScreen(c, date, period, 0);
        if (!s0) return stale(h);
        const draft = c.rec.state?.k === "att" ? c.rec.state : null;
        if (!draft) return stale(h);
        if (cmd === "aa") draft.absent = [];
        else {
          const student = c.data.classGroup.students[num(2)];
          if (!student) return stale(h);
          draft.absent = draft.absent.includes(student.id) ? draft.absent.filter((x) => x !== student.id) : [...draft.absent, student.id];
        }
        const s = await attendanceScreen(c, date, period, cmd === "ax" ? num(3) : 0);
        return out.show(s!);
      }
      case "as":
        return saveAttendance(h, c, args[0] ?? "", num(1));
      case "hw": {
        const s = homeworkPromptScreen(c, args[0] ?? "", num(1));
        if (!s) return stale(h);
        ctx.rec.state = { k: "hw", date: args[0], period: num(1), exp: ctx.now + STATE_TTL };
        return out.show(s);
      }
      case "hn": {
        ctx.rec.state = undefined;
        await out.answer(t(c, l("Готово", "Tayyor")));
        return out.show(screen(t(c, l("Готово. Урок закрыт.", "Tayyor. Dars yopildi.")), [cb(t(c, l("Уроки этого дня", "Shu kungi darslar")), `td:${args[0] ?? c.today}`)], footer(c)));
      }
      case "wt":
        return out.show(await teacherWorkoffsScreen(c, num(0)));
      case "wd":
      case "wu": {
        const id = args[0] ?? "";
        const w = c.data.workOffs.find((x) => x.id === id && x.teacherId === c.data.classGroup.homeroomTeacherId);
        if (!w) return stale(h);
        const map = await mapOf<DoneMap>(c.kv, K.wo(c.school.slug));
        if (cmd === "wd") {
          map[id] = { at: new Date(c.now).toISOString() };
          c.rec.undo = { kind: "wo", id };
          await out.answer(t(c, l("Отработка выполнена", "Qayta topshirish bajarildi")));
        } else {
          delete map[id];
          c.rec.undo = undefined;
          await out.answer(t(c, l("Возвращено в открытые", "Ochiqlarga qaytarildi")));
        }
        await c.kv.set(K.wo(c.school.slug), map);
        return out.show(await teacherWorkoffsScreen(c, num(1)));
      }
      case "e":
        return out.show(await excusesScreen(c, num(0)));
      case "ea":
      case "er":
        return decideExcuse(h, c, args[0] ?? "", cmd === "ea" ? "approved" : "rejected", num(1));
    }
  }

  if (c.role === "admin") {
    switch (cmd) {
      case "sm":
        return out.show(await summaryScreen(c));
      case "fl":
        return out.show(await botFeedbackScreen(c, num(0)));
    }
  }
  if (c.role === "librarian" && cmd === "lbs") return out.show(loansScreen(c));

  return stale(h);
}

/** Кнопка устарела или не для этой роли: сообщаем и показываем меню. */
async function stale(h: H): Promise<void> {
  const { ctx, out } = h;
  await out.answer(t(ctx, l("Кнопка устарела — вот актуальное меню", "Tugma eskirgan — mana joriy menyu")));
  const c = linked(ctx);
  await out.show(c ? await menuScreen(c) : schoolsScreen(ctx));
}

function togglePref(c: LCtx, key: string): void {
  const p = c.rec.prefs;
  if (key === "below") {
    const order: (0 | 3 | 4 | 5)[] = [0, 5, 4, 3];
    p.below = order[(order.indexOf(p.below) + 1) % order.length];
  } else if (key === "marks" || key === "digest" || key === "controls" || key === "absence" || key === "attendance") p[key] = !p[key];
}

async function logout(h: H, c: LCtx): Promise<void> {
  const { ctx, out } = h;
  const appName = c.school.appName;
  ctx.rec.link = undefined;
  ctx.rec.state = undefined;
  ctx.rec.undo = undefined;
  await ctx.api.call("setChatMenuButton", { chat_id: ctx.rec.chatId, menu_button: { type: "default" } });
  await ctx.api.call("deleteMyCommands", { scope: { type: "chat", chat_id: ctx.rec.chatId } });
  await out.show(screen(tr(ctx.lang, { ru: `Вы вышли из ${esc(appName)}. Уведомления больше не придут. Войти снова — /start.`, uz: `Siz ${esc(appName)} dan chiqdingiz. Bildirishnomalar endi kelmaydi. Qayta kirish — /start.` }), [cb(t(ctx, l("Выбрать школу", "Maktabni tanlash")), "o")]));
}

// ── Ввод текста ─────────────────────────────────────────────────────────────────────────

async function saveFeedback(h: H, c: LCtx, kind: "idea" | "problem" | "other", text: string): Promise<void> {
  const { ctx, out } = h;
  if (text.length > MAX_INPUT) {
    await out.send(screen(tr(c.lang, { ru: `Слишком длинно: до ${MAX_INPUT} символов. Сократите и отправьте ещё раз.`, uz: `Juda uzun: ${MAX_INPUT} belgigacha. Qisqartirib, qayta yuboring.` }), [cb(t(c, l("Отмена", "Bekor qilish")), "x")]));
    return;
  }
  const fb = ctx.rec.fb?.day === c.today ? ctx.rec.fb : { day: c.today, count: 0 };
  ctx.rec.state = undefined;
  if (fb.count >= FEEDBACK_DAILY_LIMIT) {
    await out.send(screen(tr(c.lang, { ru: `На сегодня отправлено максимум обращений (${FEEDBACK_DAILY_LIMIT}). Попробуйте завтра.`, uz: `Bugun uchun maksimal murojaatlar yuborildi (${FEEDBACK_DAILY_LIMIT}). Ertaga urinib ko'ring.` }), footer(c)));
    return;
  }
  ctx.rec.fb = { day: c.today, count: fb.count + 1 };
  const from = c.role === "student" ? `${c.data.me.firstName} ${c.data.me.lastName}` : c.role === "parent" ? c.data.parent.name : personaLabel(c.school, c.role, "ru", c.today);
  await addFeedback(c.kv, c.school.slug, {
    id: `fbt-${c.now.toString(36)}`,
    chatId: c.rec.chatId,
    from,
    role: c.role === "student" ? "student" : c.role === "parent" ? "parent" : "teacher",
    kind,
    title: cut(text, 60),
    text,
    date: c.today,
    status: "new",
  });
  await out.send(screen(tr(c.lang, { ru: `Спасибо! Сообщение передано администрации ${esc(c.school.shortName)}.`, uz: `Rahmat! Xabar ${esc(c.school.shortName)} ma'muriyatiga yuborildi.` }), footer(c)));
}

async function saveHomework(h: H, c: LCtx, date: string, period: number, text: string): Promise<void> {
  const { ctx, out } = h;
  const lesson = findLesson(c, date, period);
  if (!lesson) {
    ctx.rec.state = undefined;
    return stale(h);
  }
  if (text.length > MAX_INPUT) {
    await out.send(screen(tr(c.lang, { ru: `Слишком длинно: до ${MAX_INPUT} символов.`, uz: `Juda uzun: ${MAX_INPUT} belgigacha.` }), [cb(t(c, l("Без задания", "Vazifasiz")), `hn:${date}:${period}`)]));
    return;
  }
  const hw: TeacherHomework = { date, period, subjectId: lesson.subjectId, text, at: new Date(c.now).toISOString() };
  await c.kv.set(K.hw(c.school.slug, date, period), hw);
  ctx.rec.state = undefined;
  await out.send(
    screen(
      `<b>${t(c, l("Домашнее задание сохранено", "Uy vazifasi saqlandi"))}</b>\n${esc(cut(text, 300))}\n\n${t(c, l("Ученики увидят его в разделе «Домашка» бота.", "O'quvchilar uni botning «Uy vazifasi» bo'limida ko'radi."))}`,
      [cb(t(c, l("Уроки этого дня", "Shu kungi darslar")), `td:${date}`)],
      footer(c),
    ),
  );
}

// ── Посещаемость ────────────────────────────────────────────────────────────────────────

async function saveAttendance(h: H, c: LCtx, date: string, period: number): Promise<void> {
  const { ctx, out } = h;
  const lesson = findLesson(c, date, period);
  const draft = c.rec.state?.k === "att" && c.rec.state.date === date && c.rec.state.period === period ? c.rec.state : null;
  if (!lesson || !lessonStarted(c, date, lesson) || !draft) return stale(h);
  const absent = draft.absent.filter((id) => c.data.classGroup.students.some((s) => s.id === id));
  const save: AttendanceSave = { absent, at: new Date(c.now).toISOString(), by: teacherOf(c).id };
  await c.kv.set(K.att(c.school.slug, date, period), save);
  ctx.rec.state = { k: "hw", date, period, exp: c.now + STATE_TTL };
  await out.answer(t(c, l("Сохранено", "Saqlandi")));
  await out.show(await afterSaveScreen(c, date, period, absent));

  // Родителям демо-ученика — о пропуске сразу (если включено).
  if (absent.includes(c.data.me.id)) {
    const subject = tr(c.lang, c.data.subjects.find((s) => s.id === lesson.subjectId)!.name);
    const parents = (await linkedChats(c.kv, c.school.slug)).filter((r) => r.link!.role === "parent" && r.prefs.absence && r.chatId !== c.rec.chatId);
    await deliver(c.api, c.kv, parents, (r) => {
      const lang: Lang = r.lang ?? (r.tgLang?.startsWith("uz") ? "uz" : "ru");
      const subj = tr(lang, c.data.subjects.find((s) => s.id === lesson.subjectId)!.name) || subject;
      return screen(
        tr(lang, {
          ru: `<b>${esc(c.school.appName)}</b>: ${esc(c.data.me.firstName)} отсутствует на уроке «${esc(subj)}» (${dayShort("ru", date)}, ${period}-й урок).\nЕсли причина уважительная — подайте справку.`,
          uz: `<b>${esc(c.school.appName)}</b>: ${esc(c.data.me.firstName)} «${esc(subj)}» darsida yo'q (${dayShort("uz", date)}, ${period}-dars).\nSabab uzrli bo'lsa — ariza topshiring.`,
        }),
        [cb(tr(lang, { ru: "Подать справку", uz: "Ariza topshirish" }), "ex:n")],
      );
    }, { pauseMs: 0 });
  }
}

// ── Справки ─────────────────────────────────────────────────────────────────────────────

async function excuseFlow(h: H, c: LCtx, args: string[]): Promise<void> {
  const { ctx, out } = h;
  const st = ctx.rec.state?.k === "ex" ? ctx.rec.state : null;
  const exp = ctx.now + STATE_TTL;
  if (!c.school.modules.includes("excuses")) return stale(h);
  switch (args[0]) {
    case undefined:
      return out.show(await excuseListScreen(c));
    case "n":
      ctx.rec.state = { k: "ex", step: "type", exp };
      return out.show(excuseTypeScreen(c));
    case "t": {
      const type = args[1] as ExcuseKind;
      if (!EX_TYPES.includes(type)) return stale(h);
      ctx.rec.state = { k: "ex", step: "date", type, exp };
      return out.show(excuseDateScreen(c, type));
    }
    case "d": {
      const date = args[1] ?? "";
      if (!st?.type || !excuseDays(c).includes(date)) return stale(h);
      ctx.rec.state = { k: "ex", step: "text", type: st.type, date, exp };
      return out.show(excuseTextScreen(c));
    }
    case "s":
      if (!st?.type || !st.date) return stale(h);
      ctx.rec.state = { k: "ex", step: "confirm", type: st.type, date: st.date, details: "", exp };
      return out.show(excuseConfirmScreen(c, st.type, st.date, ""));
    case "ok": {
      if (!st?.type || !st.date || st.step !== "confirm") return stale(h);
      const ex: BotExcuse = {
        id: `exb-${c.now.toString(36)}`,
        studentId: c.data.me.id,
        type: st.type,
        from: st.date,
        to: st.date,
        details: st.details ?? "",
        status: "pending",
        createdAt: c.today,
        by: c.role === "parent" ? "parent" : "student",
        thread: [],
        chatId: c.rec.chatId,
      };
      const list = (await c.kv.get<BotExcuse[]>(K.exn(c.school.slug))) ?? [];
      list.unshift(ex);
      await c.kv.set(K.exn(c.school.slug), list.slice(0, 200));
      ctx.rec.state = undefined;
      const hr = teacherOf(c);
      await out.answer(t(c, l("Отправлено", "Yuborildi")));
      await out.show(
        screen(
          tr(c.lang, { ru: `<b>Справка отправлена</b> классному руководителю (${esc(hr.name)}). Решение придёт сюда.`, uz: `<b>Ariza yuborildi</b> sinf rahbariga (${esc(hr.name)}). Qaror shu yerga keladi.` }),
          [cb(t(c, l("Мои справки", "Arizalarim")), "ex")],
          footer(c),
        ),
      );
      // Классному руководителю, если он привязан к боту.
      const teachers = (await linkedChats(c.kv, c.school.slug)).filter((r) => r.link!.role === "teacher" && r.chatId !== c.rec.chatId);
      await deliver(c.api, c.kv, teachers, (r) => {
        const lang: Lang = r.lang ?? (r.tgLang?.startsWith("uz") ? "uz" : "ru");
        const name = `${c.data.me.firstName} ${c.data.me.lastName}`;
        return screen(
          `<b>${tr(lang, { ru: "Новая справка", uz: "Yangi ariza" })}</b>\n${esc(name)} · ${tr(lang, EXCUSE_TYPE[ex.type])} · ${excuseDates({ lang }, ex)}\n${esc(ex.details || "—")}`,
          [cb(`${tr(lang, { ru: "Одобрить", uz: "Tasdiqlash" })}`, `ea:${ex.id}:0`), cb(`${tr(lang, { ru: "Отклонить", uz: "Rad etish" })}`, `er:${ex.id}:0`)],
        );
      }, { pauseMs: 0 });
      return;
    }
  }
  return stale(h);
}

async function decideExcuse(h: H, c: LCtx, id: string, status: "approved" | "rejected", page: number): Promise<void> {
  const { out } = h;
  const ex = await findExcuse(c, id);
  if (!ex) return stale(h);
  const decided = await mapOf<ExcuseDecisions>(c.kv, K.exd(c.school.slug));
  const already = decided[id];
  if (!already && ex.status === "pending") {
    decided[id] = { status, at: new Date(c.now).toISOString() };
    await c.kv.set(K.exd(c.school.slug), decided);
    await out.answer(t(c, status === "approved" ? l("Справка одобрена", "Ariza tasdiqlandi") : l("Справка отклонена", "Ariza rad etildi")));
    // Сообщить подавшему: чату из бота или привязанным ученику и родителю демо-ученика.
    const chats = ex.chatId
      ? (await linkedChats(c.kv, c.school.slug)).filter((r) => r.chatId === ex.chatId)
      : ex.studentId === c.data.me.id
        ? (await linkedChats(c.kv, c.school.slug)).filter((r) => r.link!.role === "student" || r.link!.role === "parent")
        : [];
    await deliver(c.api, c.kv, chats.filter((r) => r.chatId !== c.rec.chatId), (r) => {
      const lang: Lang = r.lang ?? (r.tgLang?.startsWith("uz") ? "uz" : "ru");
      const what = `${tr(lang, EXCUSE_TYPE[ex.type])}, ${excuseDates({ lang }, ex)}`;
      return screen(
        status === "approved"
          ? tr(lang, { ru: `<b>Справка одобрена</b> классным руководителем: ${esc(what)}.`, uz: `<b>Ariza tasdiqlandi</b> (sinf rahbari): ${esc(what)}.` })
          : tr(lang, { ru: `<b>Справка отклонена</b> классным руководителем: ${esc(what)}. Подробности — у классного руководителя.`, uz: `<b>Ariza rad etildi</b> (sinf rahbari): ${esc(what)}. Batafsil — sinf rahbaridan.` }),
      );
    }, { pauseMs: 0 });
  } else await out.answer(t(c, l("Решение уже принято", "Qaror allaqachon qabul qilingan")));
  return out.show(await excusesScreen(c, page));
}

// ── ИИ-помощник ─────────────────────────────────────────────────────────────────────────

async function askAi(h: H, c: LCtx, text: string): Promise<void> {
  const { out, deps } = h;
  if (!c.school.modules.includes("assistant")) {
    await out.send(screen(t(c, l("ИИ-помощник в этой школе выключен.", "Bu maktabda AI yordamchi o'chirilgan.")), footer(c)));
    return;
  }
  if (aiLeft(c) <= 0) {
    await out.send(screen(tr(c.lang, { ru: `На сегодня вопросы закончились (${AI_DAILY_LIMIT} в день). Завтра можно снова.`, uz: `Bugungi savollar tugadi (kuniga ${AI_DAILY_LIMIT} ta). Ertaga yana mumkin.` }), footer(c)));
    return;
  }
  const ai = c.rec.ai && c.rec.ai.day === c.today ? c.rec.ai : { day: c.today, count: 0, history: c.rec.ai?.history ?? [] };
  const messages: AiTurn[] = [...ai.history, { role: "user" as const, content: cut(text, 2000) }].slice(-10);
  await c.api.call("sendChatAction", { chat_id: c.rec.chatId, action: "typing" });
  let reply: string;
  try {
    reply = await (deps.assistant ?? ruleAssistant)({ school: c.school, lang: c.lang, role: c.role as "student" | "parent", messages, today: c.today });
  } catch {
    await out.send(screen(t(c, l("Не получилось ответить. Попробуйте ещё раз чуть позже.", "Javob berib bo'lmadi. Birozdan keyin qayta urinib ko'ring.")), footer(c)));
    return;
  }
  c.rec.ai = { day: c.today, count: ai.count + 1, history: [...messages, { role: "assistant" as const, content: reply }].slice(-10) };
  const left = AI_DAILY_LIMIT - c.rec.ai.count;
  await out.send(screen(`${esc(reply)}\n\n<i>${tr(c.lang, { ru: `Осталось вопросов сегодня: ${left}. /new — новый разговор.`, uz: `Bugun qolgan savollar: ${left}. /new — yangi suhbat.` })}</i>`, footer(c)));
}

export { markBlocked };
