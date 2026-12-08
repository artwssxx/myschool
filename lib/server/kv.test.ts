import { describe, expect, it, vi } from "vitest";
import { memoryKv, supabaseKv } from "./kv";

describe("memoryKv", () => {
  it("get/set/del/list по префиксу; значения копируются", async () => {
    const kv = memoryKv();
    const v = { a: 1, list: [1] };
    await kv.set("tg:chat:2", v);
    await kv.set("tg:chat:1", { a: 0 });
    await kv.set("tg:att:x", true);
    v.list.push(2);
    expect(await kv.get("tg:chat:2")).toEqual({ a: 1, list: [1] });
    expect((await kv.list("tg:chat:")).map((e) => e.key)).toEqual(["tg:chat:1", "tg:chat:2"]);
    await kv.del("tg:chat:1");
    expect(await kv.get("tg:chat:1")).toBeNull();
  });
});

describe("supabaseKv (PostgREST)", () => {
  it("запросы: ключ service_role в заголовках, upsert, like по префиксу", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      if (init.method === "GET" && url.includes("key=eq.")) return new Response(JSON.stringify([{ value: { x: 1 } }]));
      if (init.method === "GET") return new Response(JSON.stringify([{ key: "tg:chat:1", value: 1 }, { key: "tg:chatty", value: 2 }]));
      return new Response(null, { status: 201 });
    });
    const kv = supabaseKv("https://db.example.co/", "service-key", fetchMock as unknown as typeof fetch);
    expect(kv.backend).toBe("supabase");
    expect(await kv.get("tg:chat:1")).toEqual({ x: 1 });
    expect(calls[0].url).toBe("https://db.example.co/rest/v1/ms_kv?key=eq.tg%3Achat%3A1&select=value");
    expect((calls[0].init.headers as Record<string, string>).apikey).toBe("service-key");
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe("Bearer service-key");

    await kv.set("tg:chat:1", { y: 2 });
    expect(calls[1].init.method).toBe("POST");
    expect((calls[1].init.headers as Record<string, string>).prefer).toContain("resolution=merge-duplicates");
    expect(JSON.parse(calls[1].init.body as string)).toMatchObject({ key: "tg:chat:1", value: { y: 2 } });

    const list = await kv.list("tg:chat:");
    expect(list).toEqual([{ key: "tg:chat:1", value: 1 }]);
    expect(calls[2].url).toContain("key=like.tg%3Achat%3A*");

    await kv.del("tg:chat:1");
    expect(calls[3].init.method).toBe("DELETE");
  });

  it("ошибка базы — исключение без ключа в тексте", async () => {
    const kv = supabaseKv("https://db.example.co", "service-key", (async () => new Response("no", { status: 500 })) as unknown as typeof fetch);
    await expect(kv.get("a")).rejects.toThrow(/500/);
    await expect(kv.get("a")).rejects.not.toThrow(/service-key/);
  });
});
