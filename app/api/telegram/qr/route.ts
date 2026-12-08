import QR from "qrcode";
import { isBotRole } from "@/lib/bot/types";
import { telegramStartLink } from "@/lib/brand";
import { getSchool } from "@/schools";

// QR-код ссылки на бота для карточки «Подключить Telegram» (клиентский компонент берёт его как <img>).
// Только ссылка t.me на бота платформы — произвольный текст сюда не передать.

export async function GET(req: Request) {
  const u = new URL(req.url);
  const school = getSchool(u.searchParams.get("school") ?? "");
  const role = u.searchParams.get("role");
  const link = school && isBotRole(role) ? telegramStartLink(`s_${school.slug}_${role}`) : null;
  if (!link) return new Response("not found", { status: 404 });
  const svg = await QR.toString(link, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } });
  return new Response(svg, { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=86400" } });
}
