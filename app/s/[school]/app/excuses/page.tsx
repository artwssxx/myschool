import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ExcuseCenter from "@/components/excuses/ExcuseCenter";
import { I } from "@/components/icons";
import { isISODate, one, type SearchParams } from "@/components/student/format";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { teacherName } from "@/lib/data";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Справки", uz: "Arizalar" }) };
}

export default async function ExcusesPage({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("excuses")) notFound();
  // ?new=2026-12-03&periods=2,3 — открыть форму справки на пропуск (ссылка из посещаемости).
  const sp = await searchParams;
  const newDate = one(sp.new);
  const periods = (one(sp.periods) ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= data.bells.length);
  const initial = isISODate(newDate) && newDate <= data.today ? { from: newDate, periods: periods.length ? periods : undefined } : undefined;
  const seed = data.excuses.filter((e) => e.studentId === data.me.id);
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  return (
    <div className="max-w-[860px]">
      <PageTitle>{t({ ru: "Справки", uz: "Arizalar" })}</PageTitle>
      <p className="-mt-2 mb-5 max-w-[640px] text-[15px] text-ink-2">
        {t({
          ru: "Если пропускаете уроки по уважительной причине — подайте справку. Классный руководитель её рассмотрит, и пропуски станут уважительными.",
          uz: "Darslarni uzrli sabab bilan qoldirsangiz — ariza bering. Sinf rahbari uni ko'rib chiqadi va qoldirilgan darslar sababli hisoblanadi.",
        })}
      </p>
      <ExcuseCenter key={initial ? `new-${initial.from}` : "list"} studentId={data.me.id} by="student" seed={seed} today={data.today} periods={data.bells.length} curatorName={teacherName(data, data.classGroup.homeroomTeacherId)} initial={initial} />
      {school.modules.includes("attendance") && (
        <Link href={`${base}/app/attendance`} className="mt-5 inline-flex min-h-10 items-center gap-1.5 text-[14px] font-bold text-pri-text hover:underline">
          <I.CheckCircle size={16} />
          {t({ ru: "Мои пропуски", uz: "Qoldirgan darslarim" })}
          <I.ChevronRight size={15} />
        </Link>
      )}
    </div>
  );
}
