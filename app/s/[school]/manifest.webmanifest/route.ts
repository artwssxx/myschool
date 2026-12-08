import { PWA_ROLES, PWA_ROOT, themeColors, type PwaRole } from "@/components/pwa/pwa-config";
import { getLang, schoolBase } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { getSchool } from "@/schools";

// Манифест приложения школы: имя и цвета из темы, значок — логотип школы, область — адрес школы.
// ?role=parent|teacher — стартовая страница кабинета родителя или учителя (ставится как отдельное приложение).
export async function GET(req: Request, { params }: { params: Promise<{ school: string }> }) {
  const school = getSchool((await params).school);
  if (!school) return new Response("Not found", { status: 404 });
  const [lang, base] = await Promise.all([getLang(), schoolBase(school.slug)]);
  const roleParam = new URL(req.url).searchParams.get("role");
  const role: PwaRole = PWA_ROLES.find((r) => r === roleParam) ?? "student";
  const c = themeColors(school);
  const root = `${base}/${PWA_ROOT[role]}`;
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  const roleName = role === "parent" ? t({ ru: "родителям", uz: "ota-onalar" }) : role === "teacher" ? t({ ru: "учителям", uz: "o'qituvchilar" }) : "";
  const icon = (size: number, maskable = false) => ({ src: `${base}/install/icon/${size}${maskable ? "?maskable=1" : ""}`, sizes: `${size}x${size}`, type: "image/png", purpose: maskable ? "maskable" : "any" });
  const shortcuts =
    role === "parent"
      ? [
          { name: t({ ru: "Оценки", uz: "Baholar" }), url: `${root}/marks` },
          { name: t({ ru: "Посещаемость", uz: "Davomat" }), url: `${root}/attendance` },
          { name: t({ ru: "Домашние задания", uz: "Uy vazifalari" }), url: `${root}/homework` },
        ]
      : role === "teacher"
        ? [{ name: t({ ru: "Журнал", uz: "Jurnal" }), url: `${root}` }]
        : [
            { name: t({ ru: "Расписание", uz: "Dars jadvali" }), url: `${root}/timetable` },
            { name: t({ ru: "Домашние задания", uz: "Uy vazifalari" }), url: `${root}/homework` },
            { name: t({ ru: "Оценки", uz: "Baholar" }), url: `${root}/marks` },
          ];
  const manifest = {
    id: root,
    name: roleName ? `${school.appName} · ${roleName}` : `${school.appName} — ${tr(lang, school.name)}`,
    short_name: school.appName,
    description: tr(lang, school.motto),
    lang,
    dir: "ltr",
    start_url: `${root}?source=pwa`,
    scope: `${base}/`,
    display: "standalone",
    orientation: "portrait",
    background_color: c.bg,
    theme_color: c.pri,
    categories: ["education"],
    icons: [{ src: `/api/schools/${school.slug}/logo.svg`, sizes: "any", type: "image/svg+xml", purpose: "any" }, icon(192), icon(512), icon(512, true)],
    shortcuts: shortcuts.map((s) => ({ ...s, icons: [{ src: `${base}/install/icon/96`, sizes: "96x96", type: "image/png" }] })),
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
