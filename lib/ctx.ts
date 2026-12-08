import "server-only";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { getSchool } from "@/schools";
import { getSchoolData } from "@/lib/data";
import { isLang, LANG_COOKIE, type Lang } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";

/** Язык из cookie (по умолчанию русский). */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(v) ? v : "ru";
}

/**
 * Префикс ссылок школы: «/s/<slug>», а на своём поддомене или домене школы — пустой
 * (middleware ставит заголовок x-ms-base).
 */
export async function schoolBase(slug: string): Promise<string> {
  return (await headers()).get("x-ms-base") === "domain" ? "" : `/s/${slug}`;
}

export type SchoolParams = Promise<{ school: string }>;

/** Всё, что нужно странице школы: конфиг, язык, префикс ссылок и данные. */
export async function schoolCtx(params: SchoolParams) {
  const { school: slug } = await params;
  const school = getSchool(slug);
  if (!school) notFound();
  const [lang, base] = await Promise.all([getLang(), schoolBase(slug)]);
  return { school, lang, base, data: getSchoolData(school) };
}

/** Безопасная для клиента часть конфига (без лишнего): сейчас — весь конфиг, он публичный. */
export function publicSchool(s: SchoolConfig): SchoolConfig {
  return s;
}
