import { describe, expect, it } from "vitest";
import { getSchoolData, lessonsOn } from "@/lib/data";
import { audienceChats, sendBroadcast } from "./broadcast";
import { runDigest } from "./digest";
import { handleUpdate, type BotDeps } from "./handler";
import { getRec, K } from "./store";
import { fakeApi, msg, newKv, shown, tashkent } from "./testkit";

async function linkAll(deps: BotDeps, links: [number, string][]) {
  for (const [id, payload] of links) await handleUpdate(msg(`/start ${payload}`, id), deps);
}

describe("вечерняя сводка (cron)", () => {
  it("8 декабря в 19:00: ученику и родителю — уроки на завтра, домашка и контрольные; учителю в праздник — ничего", async () => {
    const now = tashkent("2026-12-08", "19:00");
    const { api, calls } = fakeApi();
    const kv = newKv();
    const deps = { api, kv, appUrl: "https://my.example", now: () => now };
    await linkAll(deps, [[1, "s_chinor_student"], [2, "s_chinor_parent"], [3, "s_chinor_teacher"], [4, "s_chinor_admin"]]);
    const from = calls.length;
    const sleeps: number[] = [];
    const stats = await runDigest({ ...deps, sleep: async (ms) => void sleeps.push(ms) });
    const sent = shown(calls.slice(from));
    expect(stats).toMatchObject({ chats: 4, sent: 2, blocked: 0, failed: 0 });
    const student = sent.find((s) => s.chatId === 1)!;
    expect(student.text).toContain("вечерняя сводка");
    expect(student.text).toContain("Завтра, среда, 9 декабря");
    expect(student.text).toContain("Домашка к завтра");
    const data = getSchoolData("chinor", "2026-12-08");
    for (const l of lessonsOn(data, "2026-12-09")) expect(student.text).toContain(`${l.period}. ${l.start}`);
    const soon = data.controls.filter((c) => c.date > "2026-12-08" && c.date <= "2026-12-11");
    if (soon.length) expect(student.text).toContain("Контрольные в ближайшие 3 дня");
    expect(sent.find((s) => s.chatId === 2)!.text).toContain(data.me.firstName);
    expect(sent.some((s) => s.chatId === 3 || s.chatId === 4)).toBe(false);
    expect(sleeps).toEqual([60]); // пауза между сообщениями
  });

  it("выключенная сводка не приходит; заблокировавший бота помечается и пропускается", async () => {
    const now = tashkent("2026-12-08", "19:00");
    const { api, calls } = fakeApi({ failSend: { 2: 403 } });
    const kv = newKv();
    const deps = { api, kv, appUrl: "https://my.example", now: () => now };
    await linkAll(deps, [[1, "s_kelajak_student"], [2, "s_kelajak_student"]]);
    const rec = (await getRec(kv, 1))!;
    rec.prefs = { ...rec.prefs, digest: false, controls: false, marks: false };
    await kv.set(K.chat(1), rec);
    let stats = await runDigest({ ...deps, sleep: async () => {} });
    expect(stats).toMatchObject({ sent: 0, blocked: 1, skipped: 1 });
    expect((await getRec(kv, 2))!.blocked).toBe(true);
    const before = calls.length;
    stats = await runDigest({ ...deps, sleep: async () => {} });
    expect(stats).toMatchObject({ sent: 0, blocked: 0, skipped: 2 });
    expect(calls.slice(before).filter((c) => c.method === "sendMessage")).toHaveLength(0);
  });

  it("9 декабря в 19:00: учителю — уроки без посещаемости с кнопками отметки", async () => {
    const now = tashkent("2026-12-09", "19:00");
    const { api, calls } = fakeApi();
    const kv = newKv();
    const deps = { api, kv, appUrl: "https://my.example", now: () => now };
    await linkAll(deps, [[3, "s_chinor_teacher"]]);
    const from = calls.length;
    await runDigest({ ...deps, sleep: async () => {} });
    const s = shown(calls.slice(from)).find((x) => x.chatId === 3)!;
    expect(s.text).toContain("не отмечена посещаемость");
    expect(s.buttons.some((b) => b.data?.startsWith("at:2026-12-09:"))).toBe(true);
  });

  it("429 — ждём retry_after и пробуем ещё раз", async () => {
    const now = tashkent("2026-12-08", "19:00");
    const { api } = fakeApi({ failSend: { 1: 429 } });
    const kv = newKv();
    const deps = { api, kv, appUrl: "https://my.example", now: () => now };
    await handleUpdate(msg("/start s_chinor_student", 5), deps);
    await handleUpdate(msg("/start s_chinor_student", 1), deps);
    const sleeps: number[] = [];
    const stats = await runDigest({ ...deps, sleep: async (ms) => void sleeps.push(ms) });
    expect(sleeps).toContain(1000);
    expect(stats.failed).toBe(1);
    expect(stats.sent).toBe(1);
  });
});

describe("рассылки", () => {
  it("аудитория по ролям и классу; «себе» — только администрации", async () => {
    const now = tashkent("2026-12-08", "12:00");
    const { api, calls } = fakeApi();
    const kv = newKv();
    const deps = { api, kv, appUrl: "https://my.example", now: () => now };
    await linkAll(deps, [[1, "s_chinor_student"], [2, "s_chinor_parent"], [3, "s_chinor_teacher"], [4, "s_chinor_admin"], [5, "s_kelajak_student"]]);
    const data = getSchoolData("chinor", "2026-12-08");
    expect((await audienceChats(kv, "chinor", "all", undefined, data)).map((r) => r.chatId)).toEqual([1, 2, 3, 4]);
    expect((await audienceChats(kv, "chinor", "parents", undefined, data)).map((r) => r.chatId)).toEqual([2]);
    expect((await audienceChats(kv, "chinor", "class", data.classGroup.id, data)).map((r) => r.chatId)).toEqual([1, 2]);
    const other = data.classes.find((c) => c.id !== data.classGroup.id)!;
    expect(await audienceChats(kv, "chinor", "class", other.id, data)).toHaveLength(0);

    const school = (await import("@/schools")).getSchool("chinor")!;
    let from = calls.length;
    const self = await sendBroadcast({ api, kv, school, data, audience: "all", text: "Проверка <b>", mode: "self", now, sleep: async () => {} });
    expect(self).toMatchObject({ recipients: 1, sent: 1 });
    expect(shown(calls.slice(from))[0]).toMatchObject({ chatId: 4 });
    expect(shown(calls.slice(from))[0].text).toContain("Проверка &lt;b&gt;");
    expect(await kv.get(K.bc("chinor"))).toBeNull();

    from = calls.length;
    const all = await sendBroadcast({ api, kv, school, data, audience: "teachers", text: "Педсовет в 15:00", mode: "all", now, sleep: async () => {} });
    expect(all).toMatchObject({ recipients: 1, sent: 1 });
    expect(shown(calls.slice(from)).map((s) => s.chatId)).toEqual([3]);
    expect((await kv.get<unknown[]>(K.bc("chinor")))!).toHaveLength(1);
  });
});
