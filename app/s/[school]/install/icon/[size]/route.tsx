import { ImageResponse } from "next/og";
import { themeColors } from "@/components/pwa/pwa-config";
import { logoSvg } from "@/lib/theme/logo";
import { getSchool } from "@/schools";

const SIZES = [96, 180, 192, 512];

// Значок приложения PNG из логотипа школы (для Android, iPhone и ярлыков). ?maskable=1 — с полями безопасной зоны.
export async function GET(req: Request, { params }: { params: Promise<{ school: string; size: string }> }) {
  const { school: slug, size: raw } = await params;
  const school = getSchool(slug);
  const size = Number(raw);
  if (!school || !SIZES.includes(size)) return new Response("Not found", { status: 404 });
  const maskable = new URL(req.url).searchParams.get("maskable") === "1";
  const c = themeColors(school);
  // Буквы логотипа рисуем поверх картинки: у рендера SVG нет шрифтов, и <text> внутри SVG пропал бы.
  const full = logoSvg(school.theme, 40);
  const m = /<text[^>]*\sy="([\d.]+)"[^>]*font-size="([\d.]+)"[^>]*fill="([^"]+)"[^>]*>([^<]*)<\/text>/.exec(full);
  const svg = full.replace(/<text[\s\S]*?<\/text>/g, "");
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  const inner = Math.round(size * (maskable ? 0.62 : 0.84));
  const k = inner / 40;
  const off = (size - inner) / 2;
  const letters = m ? m[4].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'") : "";
  const fs = m ? Number(m[2]) * k : 0;
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", background: c.bg, borderRadius: maskable ? 0 : Math.round(size * 0.22), position: "relative" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={inner} height={inner} alt="" />
        {m && letters && (
          <div style={{ position: "absolute", left: 0, top: off + Number(m[1]) * k - fs * 0.86, width: size, display: "flex", justifyContent: "center", fontSize: fs, lineHeight: 1, fontWeight: 700, color: m[3] }}>{letters}</div>
        )}
      </div>
    ),
    { width: size, height: size, headers: { "cache-control": "public, max-age=86400" } },
  );
}
