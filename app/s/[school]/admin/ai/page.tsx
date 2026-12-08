import type { Metadata } from "next";
import { I } from "@/components/icons";
import { AiLimits, AiStudentOff } from "@/components/admin/AiControls";
import { AI_ROLE_LABEL } from "@/lib/admin/labels";
import { Bars, Columns, DemoNote, Tile } from "@/components/admin/ui";
import { CardHead, PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { fmtDayWd } from "@/lib/admin/format";
import { AI_ROLES, AI_SECTIONS, aiUsage } from "@/lib/admin/seed";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { fmtDay, tr, type L } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "ИИ: лимиты и расход", uz: "AI: limitlar va sarf" }) };
}

export default async function AdminAi({ params }: { params: SchoolParams }) {
  const { lang, data, school, ad } = await adminCtx(params);
  const t = (s: L) => tr(lang, s);
  const days = aiUsage(school.slug, data.today, school.weekDays, ad.students.length, 30);
  const total = (d: (typeof days)[number]) => AI_ROLES.reduce((a, r) => a + d.byRole[r], 0);
  const sum = days.reduce((a, d) => a + total(d), 0);
  const last14 = days.slice(-14);
  const byRole = AI_ROLES.map((r) => ({ r, n: days.reduce((a, d) => a + d.byRole[r], 0) })).sort((a, b) => b.n - a.n);
  const today = days[days.length - 1];
  const fmt = (n: number) => n.toLocaleString("ru-RU");
  // Ориентировочная стоимость: ~1 500 токенов на запрос, условная цена — только для порядка величины.
  const tokens = sum * 1500;
  return (
    <>
      <PageTitle>{t({ ru: "ИИ: лимиты и расход", uz: "AI: limitlar va sarf" })}</PageTitle>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={I.Sparkles} tone="pri" value={fmt(sum)} label={t({ ru: "Запросов за 30 дней", uz: "30 kunda so'rovlar" })} />
        <Tile icon={I.Activity} value={fmt(today ? total(today) : 0)} label={t({ ru: "Сегодня", uz: "Bugun" })} hint={fmtDayWd(lang, data.today, true)} />
        <Tile icon={I.Users} value={fmt(Math.round(byRole.find((x) => x.r === "student")!.n / 30 / Math.max(1, ad.students.length) * 10) / 10)} label={t({ ru: "Запросов в день на ученика", uz: "O'quvchiga kunlik so'rovlar" })} />
        <Tile icon={I.Database} value={t({ ru: `${fmt(Math.round(tokens / 1e6))} млн`, uz: `${fmt(Math.round(tokens / 1e6))} mln` })} label={t({ ru: "Токенов (оценка)", uz: "Tokenlar (taxminan)" })} hint={t({ ru: "≈1 500 на запрос", uz: "so'rovga ≈1 500" })} />
      </div>
      <div className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="card card-pad min-w-0">
          <CardHead icon={I.Chart} title={t({ ru: "Запросов в день, последние 2 недели", uz: "Kunlik so'rovlar, oxirgi 2 hafta" })} />
          <Columns label={t({ ru: "Запросы по дням", uz: "Kunlar bo'yicha so'rovlar" })} items={last14.map((d) => ({ key: d.date, label: fmtDay(lang, d.date, true).replace(/\s.*/, ""), sub: fmtDay(lang, d.date, true).replace(/^\S+\s/, ""), value: total(d) }))} format={fmt} height={170} />
          <p className="mb-0 mt-2 text-[12.5px] text-muted">{t({ ru: "В выходные и праздники запросов меньше.", uz: "Dam olish va bayram kunlari so'rovlar kamroq." })}</p>
        </section>
        <section className="card card-pad min-w-0">
          <CardHead icon={I.Users} title={t({ ru: "По ролям за 30 дней", uz: "30 kunda rollar bo'yicha" })} />
          <Bars label={t({ ru: "Запросы по ролям", uz: "Rollar bo'yicha so'rovlar" })} items={byRole.map((x) => ({ key: x.r, label: t(AI_ROLE_LABEL[x.r]), value: x.n }))} format={fmt} />
        </section>
      </div>
      <div className="mb-4 grid gap-4 xl:grid-cols-2">
        <section className="card card-pad min-w-0">
          <CardHead icon={I.Grid} title={t({ ru: "О чём спрашивают", uz: "Nima haqida so'rashadi" })} />
          <Bars label={t({ ru: "Разделы", uz: "Bo'limlar" })} items={AI_SECTIONS.map((x) => ({ key: x.key, label: t(x.label), value: Math.round(x.share * 1000) / 10 }))} format={(v) => `${String(v).replace(".", ",")}%`} max={40} />
        </section>
        <AiLimits />
      </div>
      <AiStudentOff students={ad.students.map((s) => ({ id: s.id, name: `${s.lastName} ${s.firstName}`, classId: s.classId }))} classes={Object.fromEntries(ad.classes.map((c) => [c.id, c.name]))} />
      <div className="mt-4">
        <DemoNote>{t({ ru: "Расход — демонстрационные цифры. В рабочей версии считается по журналу запросов помощника; лимиты и отключение применяет сервер.", uz: "Sarf — namoyish uchun raqamlar. Ishchi versiyada yordamchi so'rovlari jurnali bo'yicha hisoblanadi; limitlar va o'chirishni server qo'llaydi." })}</DemoNote>
      </div>
    </>
  );
}
