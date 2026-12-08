// Детерминированные хеши и случайности для курсов: перемешивание вариантов, демо-прогресс
// одноклассников, коды сертификатов. Чистые функции — работают и на сервере, и в браузере.

/** FNV-1a, 32 бита. */
export function fnv1a(str: string, seed = 2166136261): number {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Генератор mulberry32 от строки. */
export function seeded(seed: string): () => number {
  let a = fnv1a(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Перемешать копию массива (Фишер — Йейтс) детерминированно от seed. */
export function shuffled<T>(arr: readonly T[], seed: string): T[] {
  const r = seeded(seed);
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Перемешать так, чтобы порядок точно отличался от исходного (для «упорядочить» и «сопоставить»:
 * иначе ответ виден сразу). Для одного элемента — как есть.
 */
export function shuffledNotIdentity<T>(arr: readonly T[], seed: string): T[] {
  if (arr.length < 2) return [...arr];
  for (let k = 0; k < 8; k++) {
    const s = shuffled(arr, k ? `${seed}#${k}` : seed);
    if (s.some((x, i) => x !== arr[i])) return s;
  }
  return [...arr.slice(1), arr[0]];
}

const B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford: без I, L, O, U

/** n символов base32 из строки (два независимых хеша — 64 бита). */
export function code32(str: string, n = 8): string {
  let a = fnv1a(str);
  let b = fnv1a(str, 0x9747b28c ^ a);
  let out = "";
  for (let i = 0; i < n; i++) {
    const src = i % 2 ? b : a;
    out += B32[src & 31];
    if (i % 2) b = Math.floor(b / 32);
    else a = Math.floor(a / 32);
  }
  return out;
}

/** Хеш кода приглашения для сравнения в браузере (сам код не передаём). */
export function inviteHash(code: string): string {
  return code32(`invite:${normalizeCode(code)}`, 10);
}

/** «js-olymp » → «JS-OLYMP»: регистр, пробелы и тире не важны для ввода кода. */
export function normalizeCode(code: string): string {
  return code.toUpperCase().replace(/[\s_–—]+/g, "-").replace(/[^A-Z0-9-]/g, "").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
