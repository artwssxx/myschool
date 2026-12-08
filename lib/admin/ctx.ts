import "server-only";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { adminData } from "./school";

// Контекст страниц администрации: школа, язык, ссылки, данные и сводка всей школы.
export async function adminCtx(params: SchoolParams) {
  const ctx = await schoolCtx(params);
  const sch = { slug: ctx.school.slug, weekDays: ctx.school.weekDays, kind: ctx.school.kind };
  const ad = adminData(ctx.data, sch);
  const root = `${ctx.base}/admin`;
  return { ...ctx, sch, ad, root };
}
