import { describe, expect, it, vi } from "vitest";
import { getSchoolData, lessonsOn } from "@/lib/data";
import { addDays } from "@/lib/data/calendar";
import { SCHOOLS } from "@/schools";
import { handleUpdate, type BotDeps } from "./handler";
import { homeworkItems, openHomework } from "./learner";
import { getRec, K, type AttendanceSave, type BotExcuse, type TeacherHomework } from "./store";
import { fakeApi, msg, newKv, press, shown, tashkent, type Call } from "./testkit";
import type { BotRole } from "./types";

const APP = "https://my.example";
const DEC8 = tashkent("2026-12-08", "12:00"); // вторник, День Конституции — уроков нет

function setup(now = DEC8, opts: Parameters<typeof fakeApi>[0] = {}) {
  const { api, calls } = fakeApi(opts);
  const kv = newKv();
  const assistant = vi.fn(async () => "Ответ помощника");
  let t = now;
  const deps: BotDeps = { api, kv, appUrl: APP, now: () => t, assistant };
  const run = async (u: Parameters<typeof handleUpdate>[0]) => {
    const from = calls.length;
    await handleUpdate(u, deps);
    return calls.slice(from);
  };
  return { api, calls, kv, deps, run, assistant, setNow: (v: number) => (t = v) };
}

const last = (cs: Call[]) => shown(cs).at(-1)!;
const datas = (cs: Call[]) => shown(cs).flatMap((s) => s.buttons.map((b) => b.data).filter(Boolean) as string[]);

describe("привязка", () => {
  it("/start → школа → роль → привязка, кнопка меню и команды чата", async () => {
    const { run, kv } = setup();
    let out = await run(msg("/start"));
    expect(last(out).text).toContain("Выберите свою школу");
    expect(datas(out)).toEqual(expect.arrayContaining(SCHOOLS.map((s) => `o:${s.slug}`)));

    out = await run(press("o:chinor"));
    expect(last(out).method).toBe("editMessageText");
    expect(last(out).text).toContain("Кто вы?");
    expect(datas(out)).toEqual(expect.arrayContaining(["o:chinor:student", "o:chinor:parent", "o:chinor:teacher", "o:chinor:admin", "ip:chinor"]));

    out = await run(press("o:chinor:student"));
    const menuBtn = out.find((c) => c.method === "setChatMenuButton")!;
    expect(menuBtn.params).toMatchObject({ chat_id: 501, menu_button: { type: "web_app", web_app: { url: `${APP}/s/chinor/tg?r=student&l=ru` } } });
    const cmds = out.find((c) => c.method === "setMyCommands")!;
    expect(cmds.params.scope).toEqual({ type: "chat", chat_id: 501 });
    expect((cmds.params.commands as { command: string }[]).map((c) => c.command)).toContain("homework");
    const s = shown(out);
    expect(s[0].text).toContain("Готово!");
    expect(s[1].text).toContain("my.chinor");
    expect((await getRec(kv, 501))!.link).toMatchObject({ slug: "chinor", role: "student" });
  });

  it("ссылка /start s_<slug>_<role> привязывает сразу; язык — из language_code", async () => {
    const { run, kv } = setup();
    const out = await run(msg("/start s_kelajak_parent", 502, "uz"));
    expect((await getRec(kv, 502))!.link).toMatchObject({ slug: "kelajak", role: "parent" });
    const menu = last(out);
    expect(menu.text).toContain("Assalomu alaykum");
    expect(menu.buttons.map((b) => b.text)).toContain("Ariza");
    expect(menu.buttons.find((b) => b.url)?.url).toBe(`${APP}/s/kelajak/parent`);
  });

  it("ссылка s_<slug> — сразу выбор роли; повторная ссылка на другую роль — с подтверждением", async () => {
    const { run, kv } = setup();
    let out = await run(msg("/start s_quyosh"));
    expect(last(out).text).toContain("Кто вы?");
    await run(press("o:quyosh:student"));
    out = await run(msg("/start s_quyosh_teacher"));
    expect(last(out).text).toContain("Войти как учитель");
    expect((await getRec(kv, 501))!.link!.role).toBe("student");
    await run(press("o:quyosh:teacher"));
    expect((await getRec(kv, 501))!.link!.role).toBe("teacher");
  });

  it("выход — с подтверждением, кнопка меню сбрасывается", async () => {
    const { run, kv } = setup();
    await run(msg("/start s_chinor_student"));
    let out = await run(press("st:out"));
    expect(last(out).text).toContain("Выйти из бота?");
    expect((await getRec(kv, 501))!.link).toBeDefined();
    out = await run(press("st:bye"));
    expect(out.find((c) => c.method === "setChatMenuButton")!.params.menu_button).toEqual({ type: "default" });
    expect(out.some((c) => c.method === "deleteMyCommands")).toBe(true);
    expect((await getRec(kv, 501))!.link).toBeUndefined();
  });

  it("потерянная запись восстанавливается по кнопке меню чата", async () => {
    const { run, kv } = setup(DEC8, { menuButtons: { 777: { type: "web_app", text: "Kabinet", web_app: { url: `${APP}/s/quyosh/tg?r=teacher&l=uz` } } } });
    const out = await run(msg("/menu", 777));
    expect((await getRec(kv, 777))!.link).toMatchObject({ slug: "quyosh", role: "teacher" });
    expect(last(out).text).toContain("sinf rahbari");
  });

  it("смена языка в настройках меняет команды и кнопку меню", async () => {
    const { run, kv } = setup();
    await run(msg("/start s_chinor_student"));
    const out = await run(press("lg:uz"));
    expect((await getRec(kv, 501))!.lang).toBe("uz");
    expect(last(out).text).toContain("Sozlamalar");
    expect(out.find((c) => c.method === "setChatMenuButton")!.params).toMatchObject({ menu_button: { web_app: { url: `${APP}/s/chinor/tg?r=student&l=uz` } } });
  });

  it("гость видит информационные страницы школы без привязки", async () => {
    const { run } = setup();
    await run(msg("/start s_chinor"));
    let out = await run(press("ip:chinor"));
    expect(last(out).text).toContain("Что вас интересует");
    out = await run(press("ip:chinor:2"));
    expect(last(out).text).toContain("Расписание звонков");
    expect(last(out).text).toContain("08:00–08:45");
  });
});

describe("ученик", () => {
  it("«Сегодня» в праздник честно говорит, что уроков нет, и ведёт на завтра", async () => {
    const { run } = setup();
    await run(msg("/start s_chinor_student"));
    const out = await run(msg("/today"));
    const s = last(out);
    expect(s.text).toContain("День Конституции");
    expect(s.text).toContain("Завтра, среда, 9 декабря");
    expect(s.buttons.map((b) => b.data)).toContain("d:2026-12-09");
    const day = last(await run(press("d:2026-12-09")));
    expect(day.text).toContain("Среда, 9 декабря");
    expect(day.buttons.map((b) => b.data)).toEqual(expect.arrayContaining(["d:2026-12-08", "d:2026-12-10"]));
  });

  it("главное меню: группы, «Назад»/«Меню» на подэкранах, «Открыть кабинет»", async () => {
    const { run } = setup();
    const out = await run(msg("/start s_chinor_student"));
    const menu = last(out);
    const labels = menu.buttons.map((b) => b.text);
    for (const x of ["— Учёба —", "Сегодня", "Расписание", "Оценки", "Домашка", "Отработки", "Контрольные", "Посещаемость", "ИИ-помощник", "Библиотека", "Новости", "Уведомления", "Настройки", "Обратная связь", "Помощь", "Открыть кабинет"]) expect(labels).toContain(x);
    expect(menu.buttons.at(-1)!.url).toBe(`${APP}/s/chinor/app`);
    const news = last(await run(press("n:0")));
    const id = news.buttons.find((b) => b.data?.startsWith("ni:"))!.data!;
    const item = last(await run(press(id)));
    expect(item.buttons.map((b) => b.data)).toEqual(["n:0", "m"]);
  });

  it("оценки: последние 7 дней и прогноз четвертной", async () => {
    const { run } = setup();
    await run(msg("/start s_chinor_student"));
    const s = last(await run(msg("/marks")));
    expect(s.text).toContain("Последние 7 дней");
    expect(s.text).toContain("2-я четверть: средний балл и прогноз");
    expect(s.text).toMatch(/\d,\d\d → [2-5]/);
  });

  it("домашка: просроченные первыми, «✓» убирает задание, «Вернуть» возвращает", async () => {
    const { run, kv, deps } = setup();
    await run(msg("/start s_chinor_student"));
    let s = last(await run(msg("/homework")));
    const done = s.buttons.filter((b) => b.data?.startsWith("hd:"));
    expect(done.length).toBeGreaterThan(0);
    const id = done[0].data!.split(":")[1];
    s = last(await run(press(done[0].data!)));
    expect(s.buttons.some((b) => b.data?.startsWith(`hd:${id}:`))).toBe(false);
    expect((await getRec(kv, 501))!.hwDone).toContain(id);
    const undo = s.buttons.find((b) => b.data?.startsWith("hu:"))!;
    s = last(await run(press(undo.data!)));
    expect(s.buttons.some((b) => b.data?.startsWith(`hd:${id}:`))).toBe(true);

    // Порядок: сначала просроченные.
    const data = getSchoolData("chinor", "2026-12-08");
    const rec = (await getRec(kv, 501))!;
    const items = openHomework(await homeworkItems({ rec, lang: "ru", kv, api: deps.api, appUrl: APP, now: DEC8, today: data.today, nowHM: "12:00", school: SCHOOLS[0], data, role: "student" }), data.today);
    const firstFuture = items.findIndex((h) => h.due >= data.today);
    expect(items.slice(firstFuture).every((h) => h.due >= data.today)).toBe(true);
  });

  it("свободный текст → ИИ-помощник; лимит в день; /new очищает историю", async () => {
    const { run, kv, assistant } = setup();
    await run(msg("/start s_chinor_student"));
    const out = await run(msg("Что задали на завтра?"));
    expect(out.some((c) => c.method === "sendChatAction")).toBe(true);
    expect(last(out).text).toContain("Ответ помощника");
    expect(assistant).toHaveBeenCalledWith(expect.objectContaining({ role: "student", lang: "ru", messages: [{ role: "user", content: "Что задали на завтра?" }] }));
    const rec = (await getRec(kv, 501))!;
    rec.ai = { day: "2026-12-08", count: 30, history: [] };
    await kv.set(K.chat(501), rec);
    const limited = last(await run(msg("Ещё вопрос")));
    expect(limited.text).toContain("вопросы закончились");
    expect(assistant).toHaveBeenCalledTimes(1);
  });

  it("команда сбрасывает недовведённый ввод", async () => {
    const { run, kv, assistant } = setup();
    await run(msg("/start s_chinor_student"));
    await run(press("fb"));
    await run(press("fb:idea"));
    expect((await getRec(kv, 501))!.state?.k).toBe("fb");
    await run(msg("/menu"));
    expect((await getRec(kv, 501))!.state).toBeUndefined();
    await run(msg("Просто вопрос"));
    expect(assistant).toHaveBeenCalledTimes(1);
    expect(await kv.get(K.fb("chinor"))).toBeNull();
  });

  it("обратная связь: вид → текст → сохранено для администрации", async () => {
    const { run, kv } = setup();
    await run(msg("/start s_chinor_student"));
    await run(press("fb:problem"));
    const s = last(await run(msg("В расписании неправильный кабинет")));
    expect(s.text).toContain("Спасибо");
    const list = (await kv.get<{ kind: string; text: string }[]>(K.fb("chinor")))!;
    expect(list[0]).toMatchObject({ kind: "problem", text: "В расписании неправильный кабинет" });
  });

  it("настройки уведомлений переключаются", async () => {
    const { run, kv } = setup();
    await run(msg("/start s_chinor_student"));
    await run(press("np:digest"));
    await run(press("np:below"));
    const p = (await getRec(kv, 501))!.prefs;
    expect(p.digest).toBe(false);
    expect(p.below).toBe(5);
  });

  it("устаревшая кнопка — уведомление и актуальное меню", async () => {
    const { run } = setup();
    await run(msg("/start s_chinor_student"));
    const out = await run(press("zz:1"));
    expect(out.find((c) => c.method === "answerCallbackQuery")!.params.text).toContain("устарела");
    expect(last(out).text).toContain("my.chinor");
  });
});

describe("родитель: справка классному руководителю", () => {
  it("мастер: тип → дата → пояснение → отправлено; учитель решает в боте, родитель получает ответ", async () => {
    const { run, kv } = setup();
    await run(msg("/start s_chinor_teacher", 601));
    await run(msg("/start s_chinor_parent", 602));
    await run(press("ex", 602));
    let s = last(await run(press("ex:n", 602)));
    expect(s.text).toContain("шаг 1 из 3");
    s = last(await run(press("ex:t:illness", 602)));
    const date = s.buttons.find((b) => b.data?.startsWith("ex:d:2026-12-09"))!.data!;
    s = last(await run(press(date, 602)));
    expect(s.text).toContain("шаг 3 из 3");
    s = last(await run(msg("Температура, будем у врача", 602)));
    expect(s.text).toContain("Проверьте справку");
    const out = await run(press("ex:ok", 602));
    expect(shown(out)[0].text).toContain("Справка отправлена");
    const list = (await kv.get<BotExcuse[]>(K.exn("chinor")))!;
    expect(list[0]).toMatchObject({ type: "illness", from: "2026-12-09", details: "Температура, будем у врача", by: "parent", status: "pending", chatId: 602 });
    // Уведомление классному руководителю с кнопками решения.
    const toTeacher = shown(out).find((x) => x.chatId === 601)!;
    expect(toTeacher.text).toContain("Новая справка");
    expect(toTeacher.buttons.map((b) => b.data)).toEqual([`ea:${list[0].id}:0`, `er:${list[0].id}:0`]);

    const dec = await run(press(`ea:${list[0].id}:0`, 601));
    expect(shown(dec).find((x) => x.chatId === 602)!.text).toContain("Справка одобрена");
    const teacherList = last(dec);
    expect(teacherList.buttons.some((b) => b.data === `ea:${list[0].id}:0`)).toBe(false);
  });
});

describe("учитель: посещаемость и домашнее задание", () => {
  const data = getSchoolData("chinor", "2026-12-09");
  const tid = data.classGroup.homeroomTeacherId;
  const lesson = lessonsOn(data, "2026-12-09").find((l) => l.teacherId === tid)!;

  it("у классного руководителя есть уроки 9 декабря", () => {
    expect(lesson).toBeDefined();
  });

  it("«Сегодня» 8 декабря: уроков нет и следующий урок", async () => {
    const { run } = setup();
    await run(msg("/start s_chinor_teacher"));
    const s = last(await run(msg("/today")));
    expect(s.text).toContain("День Конституции");
    expect(s.text).toContain("Следующий урок");
  });

  it("отметка: ✗ по ученикам, «Все на месте», «Сохранить» → шаг домашки → текст сохранён и виден ученику", async () => {
    const now = tashkent("2026-12-09", lesson.end);
    const { run, kv, setNow } = setup(now);
    await run(msg("/start s_chinor_teacher", 601));
    let s = last(await run(msg("/lesson", 601)));
    // Урок закончился, посещаемость не отмечена.
    expect(s.text).toContain("Не отмечена посещаемость");
    s = last(await run(press(`at:2026-12-09:${lesson.period}:0`, 601)));
    expect(s.text).toContain("Посещаемость");
    expect(s.buttons.filter((b) => b.data?.startsWith("ax:")).length).toBe(8);
    const s0 = data.classGroup.students[0];
    s = last(await run(press(`ax:2026-12-09:${lesson.period}:0:0`, 601)));
    expect(s.text).toContain("Отсутствуют: 1");
    expect(s.buttons.find((b) => b.data === `ax:2026-12-09:${lesson.period}:0:0`)!.text.startsWith("✗")).toBe(true);
    await run(press(`aa:2026-12-09:${lesson.period}`, 601));
    await run(press(`ax:2026-12-09:${lesson.period}:0:0`, 601));
    await run(press(`ax:2026-12-09:${lesson.period}:9:1`, 601));
    s = last(await run(press(`as:2026-12-09:${lesson.period}`, 601)));
    expect(s.text).toContain("Посещаемость сохранена");
    const saved = (await kv.get<AttendanceSave>(K.att("chinor", "2026-12-09", lesson.period)))!;
    expect(saved.absent).toEqual([s0.id, data.classGroup.students[9].id]);
    expect((await getRec(kv, 601))!.state).toMatchObject({ k: "hw", period: lesson.period });

    s = last(await run(msg("Параграф 12, задачи 1–5", 601)));
    expect(s.text).toContain("Домашнее задание сохранено");
    const hw = (await kv.get<TeacherHomework>(K.hw("chinor", "2026-12-09", lesson.period)))!;
    expect(hw.text).toBe("Параграф 12, задачи 1–5");

    // Ученик видит задание в «Домашке».
    await run(msg("/start s_chinor_student", 602));
    const hwScreen = last(await run(msg("/homework", 602)));
    const all = hwScreen.text + (await run(press("h:1", 602)).then((o) => last(o).text)) + (await run(press("h:2", 602)).then((o) => last(o).text));
    expect(all).toContain("Параграф 12, задачи 1–5");

    // Урок отмечен: напоминание учителю больше не нужно.
    setNow(tashkent("2026-12-09", "19:00"));
    s = last(await run(msg("/today", 601)));
    expect(s.text).toContain("посещаемость отмечена");
  });

  it("родителю приходит уведомление о пропуске ребёнка", async () => {
    const { run } = setup(tashkent("2026-12-09", lesson.end));
    await run(msg("/start s_chinor_parent", 602));
    await run(msg("/start s_chinor_teacher", 601));
    const idx = data.classGroup.students.findIndex((s) => s.id === data.me.id);
    await run(press(`at:2026-12-09:${lesson.period}:0`, 601));
    await run(press(`ax:2026-12-09:${lesson.period}:${idx}:${Math.floor(idx / 8)}`, 601));
    const out = await run(press(`as:2026-12-09:${lesson.period}`, 601));
    const toParent = shown(out).find((x) => x.chatId === 602)!;
    expect(toParent.text).toContain(data.me.firstName);
    expect(toParent.text).toContain("отсутствует");
  });

  it("на урок, который ещё не начался, отметку открыть нельзя", async () => {
    const { run } = setup(tashkent("2026-12-09", "07:00"));
    await run(msg("/start s_chinor_teacher", 601));
    const out = await run(press(`at:2026-12-09:${lesson.period}:0`, 601));
    expect(out.find((c) => c.method === "answerCallbackQuery")!.params.text).toContain("устарела");
  });

  it("отработки: отметить выполненной и вернуть", async () => {
    const { run, kv } = setup();
    await run(msg("/start s_chinor_teacher", 601));
    const s = last(await run(msg("/workoffs", 601)));
    const btn = s.buttons.find((b) => b.data?.startsWith("wd:"));
    if (!btn) return; // у этого учителя нет открытых отработок
    const id = btn.data!.split(":")[1];
    const after = last(await run(press(btn.data!, 601)));
    expect(after.buttons.some((b) => b.data?.startsWith(`wd:${id}:`))).toBe(false);
    expect(await kv.get<Record<string, unknown>>(K.wo("chinor"))).toHaveProperty(id);
    await run(press(after.buttons.find((b) => b.data?.startsWith("wu:"))!.data!, 601));
    expect(await kv.get<Record<string, unknown>>(K.wo("chinor"))).not.toHaveProperty(id);
  });
});

describe("все экраны: callback_data ≤ 64 байт, текст ≤ 4096 символов, без undefined/NaN", () => {
  const SKIP = /^(st:bye|o:|lg:)/;
  for (const school of SCHOOLS) {
    for (const role of ["student", "parent", "teacher", "admin", "librarian"] as BotRole[]) {
      it(`${school.slug} / ${role}`, async () => {
        const data = getSchoolData(school, "2026-12-09");
        const lesson = lessonsOn(data, "2026-12-09").find((l) => l.teacherId === data.classGroup.homeroomTeacherId);
        const now = tashkent("2026-12-09", lesson?.end ?? "13:00");
        const { run } = setup(now);
        const queue = datas(await run(msg(`/start s_${school.slug}_${role}`)));
        const seen = new Set<string>();
        let steps = 0;
        while (queue.length && steps < 140) {
          const d = queue.shift()!;
          if (seen.has(d) || d === "_" || SKIP.test(d)) continue;
          seen.add(d);
          steps++;
          const out = await run(press(d));
          for (const s of shown(out)) {
            expect(s.text.length, d).toBeLessThanOrEqual(4096);
            expect(s.text, d).not.toMatch(/undefined|NaN|\[object/);
            for (const b of s.buttons) {
              if (b.data) {
                expect(Buffer.byteLength(b.data, "utf8"), b.data).toBeLessThanOrEqual(64);
                if (!seen.has(b.data)) queue.push(b.data);
              }
              expect(b.text.length).toBeGreaterThan(0);
            }
          }
        }
        expect(steps).toBeGreaterThan(5);
      });
    }
  }
});

describe("блокировка", () => {
  it("my_chat_member kicked → чат помечен, member → снова активен", async () => {
    const { run, kv } = setup();
    await run(msg("/start s_chinor_student"));
    await run({ update_id: 1, my_chat_member: { chat: { id: 501, type: "private" }, from: { id: 501, first_name: "A" }, date: 0, new_chat_member: { status: "kicked" } } });
    expect((await getRec(kv, 501))!.blocked).toBe(true);
    await run({ update_id: 2, my_chat_member: { chat: { id: 501, type: "private" }, from: { id: 501, first_name: "A" }, date: 0, new_chat_member: { status: "member" } } });
    expect((await getRec(kv, 501))!.blocked).toBe(false);
  });

  it("групповые чаты игнорируются", async () => {
    const { run } = setup();
    const out = await run({ update_id: 3, message: { message_id: 1, date: 0, chat: { id: -100, type: "group" }, from: { id: 5, first_name: "A" }, text: "/start" } });
    expect(shown(out)).toHaveLength(0);
  });
});

it("дата завтра в демо — учебный день", () => {
  expect(lessonsOn(getSchoolData("chinor", "2026-12-08"), addDays("2026-12-08", 1)).length).toBeGreaterThan(0);
});
