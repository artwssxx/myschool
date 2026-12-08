import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import StudentsBrowser from "@/components/admin/StudentsBrowser";
import { Tile } from "@/components/admin/ui";
import { PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { one, type SearchParams } from "@/lib/admin/format";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { tr, type L } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Ученики", uz: "O'quvchilar" }) };
}

export default async function AdminStudents({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, ad, root } = await adminCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const rows = ad.students.map(({ id, firstName, lastName, classId, avg, attendance, telegram, risk, login }) => ({ id, firstName, lastName, classId, avg, attendance, telegram, risk, login }));
  const classes = ad.classes.map((c) => ({ id: c.id, name: c.name, grade: c.grade }));
  const linked = ad.students.filter((s) => s.telegram).length;
  const risk = ad.students.filter((s) => s.risk.length).length;

  return (
    <>
      <PageTitle
        actions={
          <Link href={`${root}/students/import`} className="btn btn-pri">
            <I.Upload size={18} />
            {t({ ru: "Импорт из CSV", uz: "CSV dan import" })}
          </Link>
        }
      >
        {t({ ru: "Ученики", uz: "O'quvchilar" })}
      </PageTitle>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={I.Users} tone="pri" value={ad.students.length} label={t({ ru: "Учеников в школе", uz: "Maktabdagi o'quvchilar" })} hint={t({ ru: `${ad.classes.length} классов`, uz: `${ad.classes.length} ta sinf` })} />
        <Tile icon={I.Telegram} tone="acc" value={`${Math.round((linked / ad.students.length) * 100)}%`} label={t({ ru: "Привязали Telegram", uz: "Telegramni ulagan" })} hint={t({ ru: `${linked} учеников`, uz: `${linked} ta o'quvchi` })} href={`${root}/students?tg=no`} />
        <Tile icon={I.Alert} tone="bad" value={risk} label={t({ ru: "В зоне риска", uz: "Xavf guruhida" })} hint={t({ ru: "двойки, низкий средний, пропуски", uz: "ikkilar, past o'rtacha, qoldirishlar" })} href={`${root}/students?risk=1`} />
        <Tile icon={I.Upload} value="CSV" label={t({ ru: "Импорт и выгрузка", uz: "Import va eksport" })} hint={t({ ru: "новые, переводы, ошибки", uz: "yangilar, o'tkazishlar, xatolar" })} href={`${root}/students/import`} />
      </div>
      <StudentsBrowser
        key={JSON.stringify(sp)}
        rows={rows}
        classes={classes}
        root={root}
        initial={{ q: one(sp.q) ?? "", class: one(sp.class) ?? "", tg: one(sp.tg) ?? "", risk: one(sp.risk) ?? "" }}
      />
    </>
  );
}
