// Простая цветовая математика в sRGB: смешивание, яркость, контраст по WCAG.

export type RGB = [number, number, number];

export const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function hexToRgb(hex: string): RGB {
  if (!HEX_RE.test(hex)) throw new Error(`Bad color ${hex}`);
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

export function rgbToHex([r, g, b]: RGB): string {
  const h = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Смесь: amount = доля цвета b (0..1). */
export function mix(a: string, b: string, amount: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex([x[0] + (y[0] - x[0]) * amount, x[1] + (y[1] - x[1]) * amount, x[2] + (y[2] - x[2]) * amount]);
}

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Цвет текста поверх фона: белый или почти чёрный — что контрастнее. */
export function inkOn(bg: string, dark = "#0b0f19", light = "#ffffff"): string {
  return contrast(bg, light) >= contrast(bg, dark) ? light : dark;
}

/**
 * Сдвигает цвет к чёрному или белому, пока контраст с фоном не станет не меньше target.
 * Нужен, чтобы бренд-цвет можно было использовать для текста и ссылок в обеих темах.
 */
export function ensureContrast(color: string, bg: string, target = 4.5): string {
  if (contrast(color, bg) >= target) return color;
  const toward = luminance(bg) > 0.4 ? "#000000" : "#ffffff";
  for (let i = 1; i <= 20; i++) {
    const c = mix(color, toward, i * 0.05);
    if (contrast(c, bg) >= target) return c;
  }
  return toward;
}

/** Полупрозрачный цвет: rgba(...). */
export function alpha(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
