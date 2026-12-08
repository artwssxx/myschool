import { getSchoolData, lessonsOn } from "@/lib/data";
import { addDays } from "@/lib/data/calendar";
import type { Excuse } from "@/lib/data/types";
import { fmtDay, tr, type L } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";
import { SCHOOLS } from "@/schools";
import { ROLE_COMMANDS } from "./commands";
import { infoPages } from "./pages";
import { K, mapOf, type BotExcuse, type ExcuseDecisions } from "./store";
import { EXCUSE_TYPE, excuseDates } from "./teacher";
import type { BotRole, Btn, ExcuseKind, Prefs, Screen } from "./types";
import { cb, cut, dayShort, esc, footer, l, screen, t, type Ctx, type LCtx } from "./ui";

// Экраны для всех ролей: выбор школы и роли, знакомство после привязки, настройки, уведомления,
// обратная связь, помощь, ИИ-помощник, информация о школе, справка от родителя (мастер).

export const AI_DAILY_LIMIT = 30;
export const FEEDBACK_DAILY_LIMIT = 10;
export const MAX_INPUT = 1000;

export const ROLE_NAME: Record<BotRole, L> = {
  student: l("Ученик", "O'quvchi"),
  parent: l("Родитель", "Ota-ona"),
  teacher: l("Учитель", "O'qituvchi"),
  admin: l("Администрация", "Ma'muriyat"),
  librarian: l("Библиотекарь", "Kutubxonachi"),
};

/** Кого демо-персона изображает в школе: «Азиз Каримов, 10-Б». */
export function personaLabel(school: SchoolConfig, role: BotRole, lang: "ru" | "uz", today: string): string {
  const data = getSchoolData(school, today);
  const cls = tr(lang, data.classGroup.name);
  const staff = (id: string) => data.staff.find((s) => s.id === id)?.name ?? "";
  switch (role) {
    case "student":
      return `${data.me.firstName} ${data.me.lastName}, ${cls}`;
    case "parent":
      return tr(lang, { ru: `${data.parent.name}, мама ученика ${cls}`, uz: `${data.parent.name}, ${cls} o'quvchisining onasi` });
    case "teacher":
      return tr(lang, { ru: `${staff(data.classGroup.homeroomTeacherId)}, кл. руководитель ${cls}`, uz: `${staff(data.classGroup.homeroomTeacherId)}, ${cls} sinf rahbari` });
    case "admin":
      return tr(lang, { ru: `${staff(data.people.deputyId)}, завуч`, uz: `${staff(data.people.deputyId)}, direktor o'rinbosari` });
    case "librarian":
      return staff(data.people.librarianId);
  }
}

// ── Выбор школы и роли ──────────────────────────────────────────────────────────────────

export function schoolsScreen(ctx: Ctx): Screen {
  const text = [
    `<b>${t(ctx, l("Добро пожаловать!", "Xush kelibsiz!"))}</b>`,
    t(ctx, l("Это бот платформы my.school: расписание, оценки, домашние задания, справки и уведомления вашей школы — прямо в Telegram.", "Bu my.school platformasi boti: maktabingiz jadvali, baholari, uy vazifalari, arizalari va bildirishnomalari — to'g'ridan-to'g'ri Telegramda.")),
    "",
    t(ctx, l("Выберите свою школу:", "Maktabingizni tanlang:")),
  ].join("\n");
  return screen(text, ...SCHOOLS.map((s) => [cb(`${s.appName} — ${tr(ctx.lang, s.name)}`, `o:${s.slug}`)]), [cb(t(ctx, l("Русский / O'zbekcha", "O'zbekcha / Русский")), `lg:${ctx.lang === "ru" ? "uz" : "ru"}`)]);
}

export function rolesScreen(ctx: Ctx, school: SchoolConfig): Screen {
  const roles: BotRole[] = ["student", "parent", "teacher", "admin"];
  const linked = ctx.rec.link;
  const text = [
    `<b>${esc(tr(ctx.lang, school.name))}</b> · ${esc(school.appName)}`,
    "",
    linked
      ? tr(ctx.lang, {
          ru: `Сейчас вы вошли как: ${ROLE_NAME[linked.role].ru.toLowerCase()} в ${linked.slug === school.slug ? "этой школе" : SCHOOLS.find((s) => s.slug === linked.slug)?.appName ?? linked.slug}. Выберите новую роль — привязка заменится.`,
          uz: `Hozir siz ${linked.slug === school.slug ? "shu maktabda" : SCHOOLS.find((s) => s.slug === linked.slug)?.appName ?? linked.slug} ${ROLE_NAME[linked.role].uz.toLowerCase()} sifatida kirgansiz. Yangi rolni tanlang — bog'lanish almashadi.`,
        })
      : t(ctx, l("Кто вы?", "Siz kimsiz?")),
    school.demo ? `\n${t(ctx, l("Демо: настоящих аккаунтов пока нет — вы войдёте как демо-персона школы.", "Demo: haqiqiy hisoblar hali yo'q — siz maktabning demo-shaxsi sifatida kirasiz."))}` : "",
  ].join("\n");
  return screen(
    text,
    ...roles.map((r) => [cb(`${t(ctx, ROLE_NAME[r])} — ${cut(personaLabel(school, r, ctx.lang, ctx.today), 40)}`, `o:${school.slug}:${r}`)]),
    [cb(t(ctx, l("Я гость — информация о школе", "Men mehmonman — maktab haqida")), `ip:${school.slug}`)],
    linked ? [cb(t(ctx, l("Оставить как есть", "Shundayligicha qoldirish")), "m")] : [cb(t(ctx, l("‹ Другая школа", "‹ Boshqa maktab")), "o")],
  );
}

/** Знакомство после привязки. */
export function introScreen(ctx: LCtx): Screen {
  const who = personaLabel(ctx.school, ctx.role, ctx.lang, ctx.today);
  const learner = ctx.role === "student" || ctx.role === "parent";
  const lines = [
    `<b>${t(ctx, l("Готово!", "Tayyor!"))}</b> ${tr(ctx.lang, { ru: `Вы вошли в ${esc(ctx.school.appName)} как ${ROLE_NAME[ctx.role].ru.toLowerCase()}: ${esc(who)}.`, uz: `Siz ${esc(ctx.school.appName)} ga ${ROLE_NAME[ctx.role].uz.toLowerCase()} sifatida kirdingiz: ${esc(who)}.` })}`,
    "",
    t(ctx, l("Что умеет бот:", "Bot nimalar qila oladi:")),
  ];
  if (learner)
    lines.push(
      t(ctx, l("• Сегодня и расписание, оценки за неделю, домашка и контрольные.", "• Bugungi darslar va jadval, haftalik baholar, uy vazifalari va nazorat ishlari.")),
      t(ctx, l("• Вечерняя сводка на завтра около 19:00 — включается в «Настройках».", "• Soat 19:00 atrofida ertangi kun xulosasi — «Sozlamalar»da yoqiladi.")),
      t(ctx, l("• Просто напишите вопрос — ответит ИИ-помощник.", "• Savolingizni yozing — AI yordamchi javob beradi.")),
    );
  else if (ctx.role === "teacher")
    lines.push(
      t(ctx, l("• Уроки на сегодня и текущий урок.", "• Bugungi darslar va joriy dars.")),
      t(ctx, l("• Отметка присутствия кнопками и домашнее задание сразу после урока.", "• Davomatni tugmalar bilan belgilash va darsdan keyin uy vazifasi.")),
      t(ctx, l("• Отработки и справки класса — одобрить или отклонить.", "• Qayta topshirishlar va sinf arizalari — tasdiqlash yoki rad etish.")),
    );
  else lines.push(t(ctx, l("• Сводка школы, новости и обращения; рассылки — в кабинете.", "• Maktab xulosasi, yangiliklar va murojaatlar; xabar tarqatish — kabinetda.")));
  lines.push(
    "",
    tr(ctx.lang, { ru: `Кнопка «Кабинет» слева от поля ввода открывает ${esc(ctx.school.appName)} прямо в Telegram.`, uz: `Kiritish maydoni chapidagi «Kabinet» tugmasi ${esc(ctx.school.appName)} ni Telegramning o'zida ochadi.` }),
  );
  return screen(lines.join("\n"));
}

// ── Настройки и уведомления ─────────────────────────────────────────────────────────────

export function settingsScreen(ctx: LCtx): Screen {
  const lines = [
    `<b>${t(ctx, l("Настройки", "Sozlamalar"))}</b>`,
    "",
    `${t(ctx, l("Школа", "Maktab"))}: ${esc(ctx.school.appName)} — ${esc(tr(ctx.lang, ctx.school.name))}`,
    `${t(ctx, l("Вы вошли как", "Siz kirgansiz"))}: ${t(ctx, ROLE_NAME[ctx.role]).toLowerCase()} (${esc(personaLabel(ctx.school, ctx.role, ctx.lang, ctx.today))})`,
    `${t(ctx, l("Язык", "Til"))}: ${ctx.lang === "ru" ? "Русский" : "O'zbekcha"}`,
  ];
  return screen(
    lines.join("\n"),
    [cb(`${ctx.lang === "ru" ? "✓ " : ""}Русский`, "lg:ru"), cb(`${ctx.lang === "uz" ? "✓ " : ""}O'zbekcha`, "lg:uz")],
    [cb(t(ctx, l("Уведомления", "Bildirishnomalar")), "np")],
    [cb(t(ctx, l("Сменить роль или школу", "Rol yoki maktabni almashtirish")), `o:${ctx.school.slug}`)],
    [cb(t(ctx, l("Выйти", "Chiqish")), "st:out")],
    footer(ctx),
  );
}

export function logoutConfirmScreen(ctx: LCtx): Screen {
  return screen(
    t(ctx, l("Выйти из бота? Уведомления и вечерняя сводка перестанут приходить, кнопка «Кабинет» исчезнет. Привязать снова можно командой /start.", "Botdan chiqasizmi? Bildirishnomalar va kechki xulosa kelmay qoladi, «Kabinet» tugmasi yo'qoladi. Qayta ulash — /start buyrug'i.")),
    [cb(t(ctx, l("Да, выйти", "Ha, chiqish")), "st:bye"), cb(t(ctx, l("Отмена", "Bekor qilish")), "st")],
  );
}

const onOff = (ctx: Ctx, v: boolean) => t(ctx, v ? l("вкл", "yoq") : l("выкл", "o'ch"));

export const BELOW_LABEL: Record<Prefs["below"], L> = {
  0: l("все оценки", "barcha baholar"),
  5: l("только ниже 5", "faqat 5 dan past"),
  4: l("только ниже 4", "faqat 4 dan past"),
  3: l("только двойки", "faqat ikkilar"),
};

export function prefsScreen(ctx: LCtx): Screen {
  const p = ctx.rec.prefs;
  const lines = [`<b>${t(ctx, l("Уведомления", "Bildirishnomalar"))}</b>`, ""];
  const rows: Btn[][] = [];
  if (ctx.role === "student" || ctx.role === "parent") {
    lines.push(
      t(ctx, l("Вечерняя сводка приходит около 19:00 по Ташкенту: уроки на завтра, домашка к завтра и контрольные в ближайшие три дня. В ней же — новые оценки за день.", "Kechki xulosa Toshkent vaqti bilan 19:00 atrofida keladi: ertangi darslar, ertaga uy vazifasi va yaqin uch kundagi nazorat ishlari. Unda kunlik yangi baholar ham bo'ladi.")),
    );
    rows.push(
      [cb(`${t(ctx, l("Новые оценки", "Yangi baholar"))}: ${onOff(ctx, p.marks)}`, "np:marks")],
      [cb(`${t(ctx, l("Присылать", "Yuborish"))}: ${t(ctx, BELOW_LABEL[p.below])}`, "np:below")],
      [cb(`${t(ctx, l("Вечерняя сводка на завтра", "Ertangi kun xulosasi"))}: ${onOff(ctx, p.digest)}`, "np:digest")],
      [cb(`${t(ctx, l("Напоминать о контрольных", "Nazorat ishlari eslatmasi"))}: ${onOff(ctx, p.controls)}`, "np:controls")],
    );
    if (ctx.role === "parent") rows.push([cb(`${t(ctx, l("Пропуски ребёнка", "Farzandning qoldirgan darslari"))}: ${onOff(ctx, p.absence)}`, "np:absence")]);
  } else if (ctx.role === "teacher") {
    lines.push(t(ctx, l("Около 19:00 бот напомнит об уроках, где не отмечена посещаемость.", "Soat 19:00 atrofida bot davomati belgilanmagan darslarni eslatadi.")));
    rows.push([cb(`${t(ctx, l("Напоминать отметить посещаемость", "Davomatni eslatish"))}: ${onOff(ctx, p.attendance)}`, "np:attendance")]);
  } else {
    lines.push(t(ctx, l("Рассылки администрации приходят всем привязанным пользователям. Своих напоминаний у этой роли нет.", "Ma'muriyat xabarlari barcha ulangan foydalanuvchilarga keladi. Bu rolning o'z eslatmalari yo'q.")));
  }
  return screen(lines.join("\n"), ...rows, footer(ctx, "st"));
}

// ── Обратная связь, помощь, ИИ-помощник ─────────────────────────────────────────────────

export function feedbackScreen(ctx: LCtx): Screen {
  return screen(
    [
      `<b>${t(ctx, l("Обратная связь", "Fikr-mulohaza"))}</b>`,
      "",
      tr(ctx.lang, { ru: `Предложите идею или сообщите о проблеме — сообщение получит администрация ${esc(ctx.school.shortName)}.`, uz: `G'oya taklif qiling yoki muammo haqida xabar bering — xabarni ${esc(ctx.school.shortName)} ma'muriyati oladi.` }),
    ].join("\n"),
    [cb(t(ctx, l("Идея", "G'oya")), "fb:idea"), cb(t(ctx, l("Проблема", "Muammo")), "fb:problem")],
    [cb(t(ctx, l("Другое", "Boshqa")), "fb:other")],
    footer(ctx),
  );
}

export function feedbackAskScreen(ctx: LCtx, kind: "idea" | "problem" | "other"): Screen {
  const what = { idea: l("Опишите идею", "G'oyani yozing"), problem: l("Опишите проблему: что случилось и где", "Muammoni yozing: nima bo'ldi va qayerda"), other: l("Напишите сообщение", "Xabarni yozing") }[kind];
  return screen(`${t(ctx, what)} ${tr(ctx.lang, { ru: `одним сообщением (до ${MAX_INPUT} символов).`, uz: `bitta xabarda (${MAX_INPUT} belgigacha).` })}`, [cb(t(ctx, l("Отмена", "Bekor qilish")), "x")]);
}

export function helpScreen(ctx: LCtx): Screen {
  const cmds = ROLE_COMMANDS[ctx.role].map((c) => `/${c.command} — ${esc(tr(ctx.lang, c.description))}`);
  const learner = ctx.role === "student" || ctx.role === "parent";
  const lines = [
    `<b>${tr(ctx.lang, { ru: `Бот ${esc(ctx.school.appName)}`, uz: `${esc(ctx.school.appName)} boti` })}</b>`,
    t(ctx, l("Пользуйтесь кнопками под сообщениями или командами:", "Xabarlar ostidagi tugmalar yoki buyruqlardan foydalaning:")),
    "",
    ...cmds,
    "",
    learner ? t(ctx, l("Любой другой текст — вопрос ИИ-помощнику.", "Boshqa har qanday matn — AI yordamchiga savol.")) : "",
    t(ctx, l("/cancel прерывает начатый шаг. Кнопка «Кабинет» слева от поля ввода открывает кабинет школы.", "/cancel boshlangan qadamni to'xtatadi. Kiritish maydoni chapidagi «Kabinet» tugmasi maktab kabinetini ochadi.")),
  ].filter((x, i, a) => x || a[i - 1]);
  return screen(lines.join("\n"), footer(ctx));
}

export const AI_EXAMPLES: L[] = [
  l("Что задали на завтра?", "Ertaga nima vazifa berilgan?"),
  l("Какие предметы подтянуть?", "Qaysi fanlarni kuchaytirish kerak?"),
  l("Когда контрольные?", "Nazorat ishlari qachon?"),
];

export function aiLeft(ctx: Ctx): number {
  const ai = ctx.rec.ai;
  return AI_DAILY_LIMIT - (ai && ai.day === ctx.today ? ai.count : 0);
}

export function aiScreen(ctx: LCtx): Screen {
  const who = ctx.role === "parent" ? tr(ctx.lang, { ru: `ребёнка (${esc(ctx.data.me.firstName)})`, uz: `farzandingiz (${esc(ctx.data.me.firstName)})` }) : t(ctx, l("ваши", "sizning"));
  const lines = [
    `<b>${t(ctx, l("ИИ-помощник", "AI yordamchi"))}</b>`,
    "",
    tr(ctx.lang, {
      ru: `Просто напишите вопрос в этот чат. Помощник видит расписание, оценки и задания ${who} и не делает домашку за ученика — помогает разобраться.`,
      uz: `Savolingizni shu chatga yozing. Yordamchi ${who} jadval, baho va vazifalarini ko'radi va uy vazifasini o'quvchi o'rniga bajarmaydi — tushunishga yordam beradi.`,
    }),
    "",
    tr(ctx.lang, { ru: `Осталось сегодня: ${aiLeft(ctx)} из ${AI_DAILY_LIMIT}. /new — начать новый разговор.`, uz: `Bugun qoldi: ${AI_DAILY_LIMIT} tadan ${aiLeft(ctx)}. /new — yangi suhbat.` }),
  ];
  return screen(lines.join("\n"), ...AI_EXAMPLES.map((q, i) => [cb(t(ctx, q), `aq:${i}`)]), footer(ctx));
}

// ── Информация о школе ──────────────────────────────────────────────────────────────────

export async function infoListScreen(ctx: Ctx, school: SchoolConfig): Promise<Screen> {
  const data = getSchoolData(school, ctx.today);
  const { pages } = await infoPages(ctx.kv, school, data.bells);
  const linked = ctx.rec.link?.slug === school.slug;
  return screen(
    `<b>${esc(tr(ctx.lang, school.name))}</b>\n${esc(tr(ctx.lang, school.motto))}\n\n${t(ctx, l("Что вас интересует?", "Sizni nima qiziqtiradi?"))}`,
    ...pages.map((p, i) => [cb(cut(tr(ctx.lang, p.title), 50), `ip:${school.slug}:${i}`)]),
    linked ? footer(ctx) : [cb(t(ctx, l("Войти: выбрать роль", "Kirish: rolni tanlash")), `o:${school.slug}`)],
  );
}

export async function infoPageScreen(ctx: Ctx, school: SchoolConfig, idx: number): Promise<Screen | null> {
  const data = getSchoolData(school, ctx.today);
  const { pages } = await infoPages(ctx.kv, school, data.bells);
  const p = pages[idx];
  if (!p) return null;
  const linked = ctx.rec.link?.slug === school.slug;
  return screen(`<b>${esc(tr(ctx.lang, p.title))}</b>\n\n${esc(tr(ctx.lang, p.body))}`, linked ? footer(ctx, `ip:${school.slug}`) : [cb(t(ctx, l("‹ Назад", "‹ Orqaga")), `ip:${school.slug}`)]);
}

// ── Справка от родителя ─────────────────────────────────────────────────────────────────

const STATUS: Record<Excuse["status"], L> = {
  pending: l("на рассмотрении", "ko'rib chiqilmoqda"),
  approved: l("одобрена", "tasdiqlandi"),
  rejected: l("отклонена", "rad etildi"),
  cancelled: l("отозвана", "bekor qilindi"),
};

export async function excuseListScreen(ctx: LCtx): Promise<Screen> {
  const me = ctx.data.me;
  const decided = await mapOf<ExcuseDecisions>(ctx.kv, K.exd(ctx.school.slug));
  const fromBot = ((await ctx.kv.get<BotExcuse[]>(K.exn(ctx.school.slug))) ?? []).filter((e) => e.studentId === me.id);
  const list = [...fromBot, ...ctx.data.excuses.filter((e) => e.studentId === me.id)]
    .map((e) => ({ ...e, status: decided[e.id]?.status ?? e.status }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.from.localeCompare(a.from))
    .slice(0, 6);
  const hr = ctx.data.staff.find((s) => s.id === ctx.data.classGroup.homeroomTeacherId)?.name ?? "";
  const lines = [`<b>${t(ctx, l("Справки", "Arizalar"))}</b> · ${esc(me.firstName)}`, tr(ctx.lang, { ru: `Решает классный руководитель: ${esc(hr)}.`, uz: `Sinf rahbari hal qiladi: ${esc(hr)}.` })];
  if (!list.length) lines.push("", t(ctx, l("Справок пока нет.", "Hozircha ariza yo'q.")));
  for (const e of list) lines.push("", `<b>${t(ctx, EXCUSE_TYPE[e.type])}</b> · ${excuseDates(ctx, e)} — ${t(ctx, STATUS[e.status])}`, esc(cut(e.details || "—", 120)));
  return screen(lines.join("\n"), [cb(t(ctx, l("Подать справку", "Ariza topshirish")), "ex:n")], footer(ctx));
}

const EX_TYPES: ExcuseKind[] = ["illness", "family", "olympiad", "sport", "other"];

export function excuseTypeScreen(ctx: LCtx): Screen {
  return screen(
    `<b>${t(ctx, l("Справка", "Ariza"))}</b> · ${t(ctx, l("шаг 1 из 3", "1-qadam (3 tadan)"))}\n\n${t(ctx, l("Причина отсутствия:", "Qatnashmaslik sababi:"))}`,
    ...[EX_TYPES.slice(0, 2), EX_TYPES.slice(2, 4), EX_TYPES.slice(4)].map((row) => row.map((k) => cb(t(ctx, EXCUSE_TYPE[k]), `ex:t:${k}`))),
    [cb(t(ctx, l("Отмена", "Bekor qilish")), "x")],
  );
}

/** Дни для справки: два прошедших учебных дня, сегодня (если учебный) и пять следующих. */
export function excuseDays(ctx: LCtx): string[] {
  const past: string[] = [];
  for (let i = 1; i < 20 && past.length < 2; i++) {
    const d = addDays(ctx.today, -i);
    if (lessonsOn(ctx.data, d).length) past.unshift(d);
  }
  const future: string[] = [];
  for (let i = 0; i < 30 && future.length < 5; i++) {
    const d = addDays(ctx.today, i);
    if (lessonsOn(ctx.data, d).length) future.push(d);
  }
  return [...past, ...future];
}

export function excuseDateScreen(ctx: LCtx, type: ExcuseKind): Screen {
  const days = excuseDays(ctx);
  const rows: Btn[][] = [];
  for (let i = 0; i < days.length; i += 2) rows.push(days.slice(i, i + 2).map((d) => cb(d === ctx.today ? `${t(ctx, l("Сегодня", "Bugun"))}, ${fmtDay(ctx.lang, d, true)}` : dayShort(ctx.lang, d), `ex:d:${d}`)));
  return screen(
    `<b>${t(ctx, l("Справка", "Ariza"))}</b> · ${t(ctx, l("шаг 2 из 3", "2-qadam (3 tadan)"))}\n${t(ctx, EXCUSE_TYPE[type])}\n\n${t(ctx, l("За какой день?", "Qaysi kun uchun?"))}`,
    ...rows,
    [cb(t(ctx, l("Отмена", "Bekor qilish")), "x")],
  );
}

export function excuseTextScreen(ctx: LCtx): Screen {
  return screen(
    `<b>${t(ctx, l("Справка", "Ariza"))}</b> · ${t(ctx, l("шаг 3 из 3", "3-qadam (3 tadan)"))}\n\n${t(ctx, l("Напишите пояснение одним сообщением — например, «Температура, будем у врача».", "Izohni bitta xabarda yozing — masalan, «Isitmasi bor, shifokorga boramiz»."))}`,
    [cb(t(ctx, l("Без пояснения", "Izohsiz")), "ex:s")],
    [cb(t(ctx, l("Отмена", "Bekor qilish")), "x")],
  );
}

export function excuseConfirmScreen(ctx: LCtx, type: ExcuseKind, date: string, details: string): Screen {
  const hr = ctx.data.staff.find((s) => s.id === ctx.data.classGroup.homeroomTeacherId)?.name ?? "";
  return screen(
    [
      `<b>${t(ctx, l("Проверьте справку", "Arizani tekshiring"))}</b>`,
      "",
      `${t(ctx, l("Ученик", "O'quvchi"))}: ${esc(ctx.data.me.firstName)} ${esc(ctx.data.me.lastName)}`,
      `${t(ctx, l("Причина", "Sabab"))}: ${t(ctx, EXCUSE_TYPE[type])}`,
      `${t(ctx, l("День", "Kun"))}: ${dayShort(ctx.lang, date)}`,
      `${t(ctx, l("Пояснение", "Izoh"))}: ${esc(details || "—")}`,
      "",
      tr(ctx.lang, { ru: `Отправить классному руководителю (${esc(hr)})?`, uz: `Sinf rahbariga (${esc(hr)}) yuborilsinmi?` }),
    ].join("\n"),
    [cb(t(ctx, l("Отправить", "Yuborish")), "ex:ok"), cb(t(ctx, l("Отмена", "Bekor qilish")), "x")],
  );
}
