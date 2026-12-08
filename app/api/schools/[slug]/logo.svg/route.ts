import { getSchool } from "@/schools";
import { logoSvg } from "@/lib/theme/logo";

// Логотип школы картинкой SVG (для вкладки браузера и UniHelper).
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const school = getSchool((await params).slug);
  if (!school) return new Response("not found", { status: 404 });
  return new Response(logoSvg(school.theme, 64), {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "Access-Control-Allow-Origin": "*",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
