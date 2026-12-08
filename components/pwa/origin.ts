import "server-only";
import { headers } from "next/headers";

/** Адрес сайта, с которого пришёл запрос (для QR-кодов и ссылок «поделиться»): учитывает прокси и свои домены школ. */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000").split(",")[0].trim();
  const fwd = h.get("x-forwarded-proto")?.split(",")[0].trim();
  const proto = fwd ?? (/^(localhost|127\.|\[::1\])/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}
