import { NextResponse } from "next/server";
import { getSchool } from "@/schools";
import { PRODUCT } from "@/lib/brand";
import { FONT_FAMILIES } from "@/lib/theme/fonts";
import { themeVars } from "@/lib/theme/engine";

// Публичный бренд школы для внешних сервисов (UniHelper красит раздел поступления в стиль школы).
// Только данные оформления — никаких персональных данных. CORS открыт: это витрина.

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" };

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const school = getSchool(slug);
  if (!school) return NextResponse.json({ error: "not_found" }, { status: 404, headers: CORS });
  const origin = new URL(req.url).origin;
  const th = school.theme;
  const light = themeVars(th, "light");
  const dark = themeVars(th, "dark");
  const pick = (v: Record<string, string>) => ({
    primary: v["--pri"],
    primaryInk: v["--pri-ink"],
    primarySoft: v["--pri-soft"],
    primaryText: v["--pri-text"],
    accent: v["--acc"],
    accentSoft: v["--acc-soft"],
    accentText: v["--acc-text"],
    bg: v["--bg"],
    surface: v["--surface"],
    text: v["--text"],
    muted: v["--muted"],
  });
  return NextResponse.json(
    {
      version: 1,
      slug: school.slug,
      name: school.name,
      shortName: school.shortName,
      appName: school.appName,
      portalUrl: `${origin}/s/${school.slug}/app`,
      logoUrl: `${origin}/api/schools/${school.slug}/logo.svg`,
      admission: school.admission.enabled,
      scheme: th.scheme,
      radius: th.radius,
      font: { heading: FONT_FAMILIES[th.headingFont], body: FONT_FAMILIES[th.bodyFont] },
      colors: { light: pick(light), dark: pick(dark) },
      poweredBy: PRODUCT.name,
    },
    { headers: { ...CORS, "Cache-Control": "public, s-maxage=600, stale-while-revalidate=86400" } },
  );
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
