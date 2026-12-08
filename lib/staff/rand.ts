// Детерминированные случайные числа для демо-данных кабинета учителя: тот же сид — те же значения.
// Свой генератор, чтобы не тянуть демо-генератор школы (lib/data/demo.ts) в клиентский код.

export function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Поток чисел [0, 1) по сиду. */
export function rand(seed: string): () => number {
  let a = hashStr(seed);
  return () => {
    a = (a + 0x9e3779b9) | 0;
    let t = a ^ (a >>> 16);
    t = Math.imul(t, 0x21f0aaad);
    t ^= t >>> 15;
    t = Math.imul(t, 0x735a2d97);
    t ^= t >>> 15;
    return (t >>> 0) / 4294967296;
  };
}

/** Одно число [0, 1) по сиду. */
export function chance(seed: string): number {
  return rand(seed)();
}

export function pickOf<T>(r: () => number, arr: T[]): T {
  return arr[Math.floor(r() * arr.length)];
}
