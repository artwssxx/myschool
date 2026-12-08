import { getSchoolData, lessonsOn, subjectById } from "@/lib/data";
import { addDays, nowTashkentHM, todayTashkent } from "@/lib/data/calendar";
import { fmtDayLong, tr, type Lang } from "@/lib/i18n";
import type { Kv } from "@/lib/server/kv";
import { getSchool } from "@/schools";
import { homeworkItems } from "./learner";
import { deliver, type DeliveryStats } from "./send";
import { linkedChats } from "./store";
import { missingAttendance } from "./teacher";
import type { BotApi, ChatRec, Screen } from "./types";
import { cb, cut, dayShort, dueWords, esc, l, screen, t, type LCtx } from "./ui";

// Вечерние уведомления (cron раз в день, ~19:00 по Ташкенту):
//   ученику и родителю — сводка на завтра (уроки, домашка к завтра, контрольные в ближайшие 3 дня)
//   и новые оценки за день (с порогом «ниже …»); напоминание о контрольных — если сводка выключена;
//   учителю — уроки сегодня, где не отмечена посещаемость.

export interface DigestDeps {
  api: BotApi;
  kv: Kv;
  appUrl: string;
  now?: () => number;
  pauseMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

function chatCtx(rec: ChatRec, deps: DigestDeps, now: number): LCtx | null {
  const school = rec.link && getSchool(rec.link.slug);
  if (!school || !rec.link) return null;
  const lang: Lang = rec.lang ?? (rec.tgLang?.toLowerCase().startsWith("uz") ? "uz" : "ru");
  const today = todayTashkent(now);
  return { rec, lang, kv: deps.kv, api: deps.api, appUrl: deps.appUrl, now, today, nowHM: nowTashkentHM(now), school, data: getSchoolData(school, today), role: rec.link.role };
}

/** Вечернее сообщение ученику или родителю; null — сказать нечего. */
export async function learnerDigest(c: LCtx): Promise<Screen | null> {
  const p = c.rec.prefs;
  const tomorrow = addDays(c.today, 1);
  const lessons = lessonsOn(c.data, tomorrow);
  const subj = (id: string) => esc(tr(c.lang, subjectById(c.data, id).name));
  const controls = c.data.controls.filter((x) => x.date > c.today && x.date <= addDays(c.today, 3));
  const sections: string[] = [];

  if (p.digest && lessons.length) {
    const lines = [`<b>${t(c, l("Завтра", "Ertaga"))}, ${esc(fmtDayLong(c.lang, tomorrow).toLowerCase())}</b>`];
    for (const ls of lessons) lines.push(`${ls.period}. ${ls.start} · ${subj(ls.subjectId)} · ${t(c, l("каб.", "xona"))} ${esc(ls.room)}`);
    const hw = (await homeworkItems(c)).filter((h) => h.due === tomorrow && !h.done);
    lines.push("", `<b>${t(c, l("Домашка к завтра", "Ertangi uy vazifasi"))}</b>`);
    if (hw.length) for (const h of hw) lines.push(`${subj(h.subjectId)}: ${esc(cut(h.text, 140))}`);
    else lines.push(t(c, l("Ничего не задано.", "Hech narsa berilmagan.")));
    if (controls.length) {
      lines.push("", `<b>${t(c, l("Контрольные в ближайшие 3 дня", "Yaqin 3 kundagi nazorat ishlari"))}</b>`);
      for (const x of controls) lines.push(`${dayShort(c.lang, x.date)} (${dueWords(c, x.date)}) — ${esc(tr(c.lang, x.title))}`);
    }
    sections.push(lines.join("\n"));
  } else if (p.controls && controls.length) {
    const lines = [`<b>${t(c, l("Скоро контрольные", "Tez orada nazorat ishlari"))}</b>`];
    for (const x of controls) lines.push(`${dayShort(c.lang, x.date)} (${dueWords(c, x.date)}) — ${esc(tr(c.lang, x.title))}`);
    sections.push(lines.join("\n"));
  }

  if (p.marks) {
    const marks = c.data.marks.filter((m) => m.studentId === c.data.me.id && m.date === c.today && (p.below === 0 || m.value < p.below));
    if (marks.length) {
      const lines = [`<b>${t(c, l("Новые оценки сегодня", "Bugungi yangi baholar"))}</b>`];
      for (const m of marks) lines.push(`${m.value} · ${subj(m.subjectId)}${m.topic ? ` — ${esc(tr(c.lang, m.topic))}` : ""}`);
      sections.push(lines.join("\n"));
    }
  }
  if (!sections.length) return null;
  const who = c.role === "parent" ? tr(c.lang, { ru: ` · ${esc(c.data.me.firstName)}`, uz: ` · ${esc(c.data.me.firstName)}` }) : "";
  return screen(`<b>${esc(c.school.appName)}</b>${who} · ${t(c, l("вечерняя сводка", "kechki xulosa"))}\n\n${sections.join("\n\n")}`, [cb(t(c, l("Меню", "Menyu")), "m")]);
}

/** Напоминание учителю: уроки сегодня без посещаемости. */
export async function teacherDigest(c: LCtx): Promise<Screen | null> {
  if (!c.rec.prefs.attendance) return null;
  const missing = await missingAttendance(c);
  if (!missing.length) return null;
  const cls = tr(c.lang, c.data.classGroup.name);
  const lines = [
    `<b>${esc(c.school.appName)}</b> · ${t(c, l("не отмечена посещаемость", "davomat belgilanmagan"))}`,
    "",
    ...missing.map((x) => `${tr(c.lang, { ru: `${x.period}-й урок`, uz: `${x.period}-dars` })}, ${x.start} · ${esc(tr(c.lang, subjectById(c.data, x.subjectId).name))} · ${esc(cls)}`),
  ];
  return screen(lines.join("\n"), ...missing.slice(0, 4).map((x) => [cb(tr(c.lang, { ru: `Отметить ${x.period}-й урок`, uz: `${x.period}-darsni belgilash` }), `at:${c.today}:${x.period}:0`)]), [cb(t(c, l("Меню", "Menyu")), "m")]);
}

export async function digestFor(rec: ChatRec, deps: DigestDeps, now: number): Promise<Screen | null> {
  const c = chatCtx(rec, deps, now);
  if (!c) return null;
  if (c.role === "student" || c.role === "parent") return learnerDigest(c);
  if (c.role === "teacher") return teacherDigest(c);
  return null;
}

/** Разослать вечерние сообщения всем привязанным чатам. */
export async function runDigest(deps: DigestDeps): Promise<DeliveryStats & { chats: number }> {
  const now = deps.now?.() ?? Date.now();
  const chats = await linkedChats(deps.kv);
  const stats = await deliver(deps.api, deps.kv, chats, (r) => digestFor(r, deps, now), { pauseMs: deps.pauseMs ?? 60, sleep: deps.sleep, nowIso: new Date(now).toISOString() });
  return { chats: chats.length, ...stats };
}

