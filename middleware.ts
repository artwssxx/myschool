import { NextResponse, type NextRequest } from "next/server";
import { SCHOOLS } from "@/schools";

// Поддомены и свои домены школ: chinor.myschool.uz/app → /s/chinor/app.
// Заголовок x-ms-base=domain говорит страницам строить ссылки без префикса /s/<slug>.

const ROOT = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "myschool.uz").toLowerCase();

function slugForHost(host: string): string | null {
  const h = host.toLowerCase().replace(/:\d+$/, "");
  const custom = SCHOOLS.find((s) => s.domains?.some((d) => d.toLowerCase() === h));
  if (custom) return custom.slug;
  if (h.endsWith(`.${ROOT}`)) {
    const sub = h.slice(0, -(ROOT.length + 1));
    if (sub && sub !== "www" && SCHOOLS.some((s) => s.slug === sub)) return sub;
  }
  return null;
}

export function middleware(req: NextRequest) {
  const slug = slugForHost(req.headers.get("host") ?? "");
  if (!slug) return NextResponse.next();
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/") || pathname.startsWith("/_next/") || pathname.startsWith(`/s/${slug}`)) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = `/s/${slug}${pathname === "/" ? "" : pathname}`;
  const headers = new Headers(req.headers);
  headers.set("x-ms-base", "domain");
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
