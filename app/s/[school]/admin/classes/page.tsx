import type { Metadata } from "next";
import { I } from "@/components/icons";
import ClassesBoard from "@/components/admin/ClassesBoard";
import { Tile } from "@/components/admin/ui";
import { PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { num, one, pct, type SearchParams } from "@/lib/admin/format";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { tr, type L } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Классы", uz: "Sinflar" }) };
}

export default async function AdminClasses({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data, school, ad, root } = await adminCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const sizes = ad.classes.map((c) => c.size);
  const avg = ad.students.filter((s) => s.avg != null);
  return (
    <>
      <PageTitle>{t({ ru: "Классы", uz: "Sinflar" })}</PageTitle>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={I.Layers} tone="pri" value={ad.classes.length} label={t({ ru: "Классов", uz: "Sinflar" })} hint={t({ ru: `параллели ${Math.min(...school.grades)}–${Math.max(...school.grades)}`, uz: `${Math.min(...school.grades)}–${Math.max(...school.grades)} parallellar` })} />
        <Tile icon={I.Users} value={ad.students.length} label={t({ ru: "Учеников", uz: "O'quvchilar" })} hint={t({ ru: `в классе ${Math.min(...sizes)}–${Math.max(...sizes)}`, uz: `sinfda ${Math.min(...sizes)}–${Math.max(...sizes)}` })} />
        <Tile icon={I.Award} value={num(avg.reduce((a, s) => a + (s.avg ?? 0), 0) / Math.max(1, avg.length))} label={t({ ru: "Средний балл", uz: "O'rtacha baho" })} href={`${root}/reports?tab=academic`} />
        <Tile icon={I.Chart} value={pct(ad.classes.reduce((a, c) => a + c.attendance * c.size, 0) / Math.max(1, ad.students.length))} label={t({ ru: "Посещаемость за четверть", uz: "Chorak davomati" })} href={`${root}/reports`} />
      </div>
      <ClassesBoard
        key={JSON.stringify(sp)}
        classes={ad.classes}
        students={ad.students.map((s) => ({ id: s.id, firstName: s.firstName, lastName: s.lastName, classId: s.classId }))}
        teachers={data.staff.filter((s) => s.roles.includes("teacher")).map((s) => ({ id: s.id, name: s.name })).sort((a, b) => a.name.localeCompare(b.name))}
        grades={[...school.grades].sort((a, b) => a - b)}
        root={root}
        initial={{ grade: one(sp.grade) ?? "", open: one(sp.open) ?? "", archived: one(sp.archived) ?? "" }}
      />
    </>
  );
}
