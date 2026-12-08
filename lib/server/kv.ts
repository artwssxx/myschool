// Ключ-значение для серверной части (Telegram-бот, рассылки, страницы для гостей).
// Бэкенд — Supabase PostgREST (таблица ms_kv, см. supabase/migrations/0001_kv.sql), если заданы
// SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY; иначе — память процесса (локально и в тестах).
// В памяти на Vercel данные живут до перезапуска функции — админ-страница бота говорит об этом прямо.

export type KvBackend = "supabase" | "memory";

export interface KvEntry<T> {
  key: string;
  value: T;
}

export interface Kv {
  readonly backend: KvBackend;
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  del(key: string): Promise<void>;
  /** Все записи, ключ которых начинается с prefix, по порядку ключей. */
  list<T>(prefix: string): Promise<KvEntry<T>[]>;
}

const clone = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));

/** Хранилище в памяти. Значения копируются, как при записи в базу: снаружи их не изменить. */
export function memoryKv(store: Map<string, unknown> = new Map()): Kv {
  return {
    backend: "memory",
    async get<T>(key: string) {
      return store.has(key) ? clone(store.get(key) as T) : null;
    },
    async set<T>(key: string, value: T) {
      store.set(key, clone(value));
    },
    async del(key: string) {
      store.delete(key);
    },
    async list<T>(prefix: string) {
      return [...store.keys()]
        .filter((k) => k.startsWith(prefix))
        .sort()
        .map((key) => ({ key, value: clone(store.get(key) as T) }));
    },
  };
}

const PAGE = 1000;

/** Хранилище в Supabase через PostgREST (ключ service_role — только на сервере). */
export function supabaseKv(url: string, serviceKey: string, fetchImpl: typeof fetch = fetch, table = "ms_kv"): Kv {
  const root = `${url.replace(/\/$/, "")}/rest/v1/${table}`;
  const headers = (extra: Record<string, string> = {}) => ({
    apikey: serviceKey,
    authorization: `Bearer ${serviceKey}`,
    "content-type": "application/json",
    ...extra,
  });
  const req = async (path: string, init: RequestInit & { headers?: Record<string, string> }) => {
    const res = await fetchImpl(`${root}${path}`, { ...init, headers: headers(init.headers), cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`kv ${init.method ?? "GET"} failed: ${res.status}`);
    return res;
  };
  const eq = (key: string) => `key=eq.${encodeURIComponent(key)}`;
  return {
    backend: "supabase",
    async get<T>(key: string) {
      const rows = (await (await req(`?${eq(key)}&select=value`, { method: "GET" })).json()) as { value: T }[];
      return rows[0]?.value ?? null;
    },
    async set<T>(key: string, value: T) {
      await req("", {
        method: "POST",
        headers: { prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ key, value, updated_at: new Date().toISOString() }),
      });
    },
    async del(key: string) {
      await req(`?${eq(key)}`, { method: "DELETE", headers: { prefer: "return=minimal" } });
    },
    async list<T>(prefix: string) {
      // В LIKE «*» — любые символы (PostgREST), «%» и «_» экранируем; лишнее отсекаем ниже.
      const pattern = prefix.replace(/[\\%_*]/g, (c) => `\\${c}`) + "*";
      const out: KvEntry<T>[] = [];
      for (let offset = 0; offset < 50 * PAGE; offset += PAGE) {
        const q = `?key=like.${encodeURIComponent(pattern)}&select=key,value&order=key.asc&limit=${PAGE}&offset=${offset}`;
        const rows = (await (await req(q, { method: "GET" })).json()) as KvEntry<T>[];
        out.push(...rows.filter((r) => r.key.startsWith(prefix)));
        if (rows.length < PAGE) break;
      }
      return out;
    },
  };
}

type G = typeof globalThis & { __msKvMemory?: Map<string, unknown> };

/** Хранилище по окружению. Память — общая на процесс (переживает горячую перезагрузку в dev). */
export function getKv(): Kv {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) return supabaseKv(url, key);
  const g = globalThis as G;
  g.__msKvMemory ??= new Map();
  return memoryKv(g.__msKvMemory);
}

export function kvBackend(): KvBackend {
  return process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? "supabase" : "memory";
}
