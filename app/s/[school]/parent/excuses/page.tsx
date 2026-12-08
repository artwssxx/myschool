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

// Справки от родителя: болезнь, семейные обстоятельства, олимпиада. ?new=YYYY-MM-DD&periods=2,3 — сразу форма.
export default async function ParentExcuses({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("excuses")) notFound();
  const sp = await searchParams;
  const newDate = one(sp.new);
  const periods = (one(sp.periods) ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= data.bells.length);
  // Родитель может предупредить и заранее (до месяца вперёд), не только задним числом.
  const initial = isISODate(newDate) ? { from: newDate, periods: periods.length ? periods : undefined } : undefined;
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  return (
    <div className="max-w-[860px]">
      <PageTitle>{t({ ru: "Справки", uz: "Arizalar" })}</PageTitle>
      <p className="-mt-2 mb-5 max-w-[640px] text-[15px] text-ink-2">
        {t({
          ru: `Сообщите классному руководителю, почему ${data.me.firstName} пропускает или пропустит уроки. После решения пропуски станут уважительными.`,
          uz: `${data.me.firstName} nima sababdan darslarni qoldirgani yoki qoldirishini sinf rahbariga xabar bering. Qaror chiqqach, qoldirilgan darslar sababli hisoblanadi.`,
        })}
      </p>
      <ExcuseCenter
        key={initial ? `new-${initial.from}` : "list"}
        studentId={data.me.id}
        by="parent"
        seed={data.excuses.filter((e) => e.studentId === data.me.id)}
        today={data.today}
        periods={data.bells.length}
        curatorName={teacherName(data, data.classGroup.homeroomTeacherId)}
        initial={initial}
      />
      {school.modules.includes("attendance") && (
        <Link href={`${base}/parent/attendance`} className="mt-5 inline-flex min-h-10 items-center gap-1.5 text-[14px] font-bold text-pri-text hover:underline">
          <I.CheckCircle size={16} />
          {t({ ru: "Пропуски ребёнка", uz: "Farzandning qoldirgan darslari" })}
          <I.ChevronRight size={15} />
        </Link>
      )}
    </div>
  );
}
