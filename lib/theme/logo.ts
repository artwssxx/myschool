import type { SchoolTheme } from "@/lib/schools/types";
import { inkOn, mix } from "./color";

// Знак школы в SVG: форма из темы, цвета бренда, буквы внутри. Один код рисует логотип
// в интерфейсе (components/school/Logo.tsx) и отдаёт его другим сервисам (/api/schools/<slug>/logo.svg).

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function logoSvg(theme: SchoolTheme, size = 40): string {
  const p = theme.primary;
  const a = theme.accent;
  const ink = inkOn(p);
  const letters = esc(theme.logo.initials.slice(0, 3));
  const fs = letters.length > 1 ? 15 : 19;
  const text = (y = 25.5, fill = ink) =>
    `<text x="20" y="${y}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${fs}" fill="${fill}">${letters}</text>`;
  let body: string;
  switch (theme.logo.mark) {
    case "shield":
      body = `<path d="M20 2 35 7v12c0 9.5-6.4 16.4-15 19C11.4 35.4 5 28.5 5 19V7z" fill="${p}"/><path d="M20 5.5 32 9.6v9.6c0 7.6-5 13.2-12 15.4-7-2.2-12-7.8-12-15.4V9.6z" fill="none" stroke="${a}" stroke-width="1.6"/>${text(25)}`;
      break;
    case "circle":
      body = `<circle cx="20" cy="20" r="18" fill="${p}"/><circle cx="20" cy="20" r="14.5" fill="none" stroke="${a}" stroke-width="1.6"/>${text()}`;
      break;
    case "hex":
      body = `<path d="M20 2 36 11v18L20 38 4 29V11z" fill="${p}"/>${text()}`;
      break;
    case "leaf":
      body = `<path d="M6 34C6 16 16 6 34 6c0 18-10 28-28 28z" fill="${p}"/><path d="M8 32 26 14" stroke="${a}" stroke-width="2" stroke-linecap="round"/>`;
      break;
    case "star":
      body = `<path d="m20 2 5.3 11 12 1.6-8.8 8.4 2.2 12L20 29.3 9.3 35l2.2-12-8.8-8.4 12-1.6z" fill="${p}"/>${text(26)}`;
      break;
    case "book":
      body = `<path d="M4 8c6-2 11-1.2 16 2 5-3.2 10-4 16-2v24c-6-2-11-1.2-16 2-5-3.2-10-4-16-2z" fill="${p}"/><path d="M20 10v24" stroke="${a}" stroke-width="2"/>`;
      break;
    case "sun": {
      const rays = Array.from({ length: 12 }, (_, i) => {
        const ang = (i * Math.PI) / 6;
        const x1 = 20 + Math.cos(ang) * 14;
        const y1 = 20 + Math.sin(ang) * 14;
        const x2 = 20 + Math.cos(ang) * 19;
        const y2 = 20 + Math.sin(ang) * 19;
        return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${a}" stroke-width="2.6" stroke-linecap="round"/>`;
      }).join("");
      body = `${rays}<circle cx="20" cy="20" r="11.5" fill="${p}"/>${text(25.5, inkOn(p))}`;
      break;
    }
    case "chip":
    default: {
      const pins = [12, 20, 28]
        .map((v) => `<path d="M${v} 2v5M${v} 33v5M2 ${v}h5M33 ${v}h5" stroke="${a}" stroke-width="2.4" stroke-linecap="round"/>`)
        .join("");
      body = `${pins}<rect x="7" y="7" width="26" height="26" rx="6" fill="${p}"/><rect x="10" y="10" width="20" height="20" rx="4" fill="none" stroke="${mix(p, ink, 0.35)}" stroke-width="1"/>${text(25.5)}`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 40 40" role="img">${body}</svg>`;
}
