// Ученический билет: код для QR и проверка контрольной цифры (вход, библиотека, столовая).

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Контрольная цифра по Луну для строки цифр. */
export function luhnDigit(digits: string): number {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 0) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return (10 - (sum % 10)) % 10;
}

/** «CHI-482913-7»: три буквы школы, шесть цифр ученика, контрольная цифра. */
export function studentCardCode(slug: string, studentId: string): string {
  const prefix = slug.replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase().padEnd(3, "X");
  const num = String(hash(`${slug}:${studentId}:card`) % 1_000_000).padStart(6, "0");
  return `${prefix}-${num}-${luhnDigit(num)}`;
}

/** Код билета написан без ошибки (контрольная цифра сходится). */
export function isCardCode(code: string): boolean {
  const m = /^([A-Z]{3})-(\d{6})-(\d)$/.exec(code.trim().toUpperCase());
  return !!m && luhnDigit(m[2]) === Number(m[3]);
}
