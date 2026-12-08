import type { Metadata } from "next";
import { notFound } from "next/navigation";
import WorkOffList from "@/components/student/WorkOffList";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Отработки", uz: "Qayta topshirish" }) };
}

export default async function WorkOffsPage({ params }: { params: SchoolParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("workoffs")) notFound();
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  return (
    <div className="max-w-[860px]">
      <PageTitle>{t({ ru: "Отработки", uz: "Qayta topshirish" })}</PageTitle>
      <p className="-mt-2 mb-5 max-w-[640px] text-[15px] text-ink-2">
        {t({
          ru: "Отработку назначает учитель за пропуск без уважительной причины или за «2» по контрольной. Сдайте задание до срока — учитель закроет отработку, и баллы рейтинга вернутся.",
          uz: "Qayta topshirishni o'qituvchi sababsiz qoldirilgan dars yoki nazorat ishidan «2» uchun belgilaydi. Topshiriqni muddatigacha topshiring — o'qituvchi uni yopadi va reyting ballari qaytadi.",
        })}
      </p>
      <WorkOffList
        seed={data.workOffs.filter((w) => w.studentId === data.me.id)}
        studentId={data.me.id}
        subjects={data.subjects}
        teachers={Object.fromEntries(data.staff.map((s) => [s.id, s.name]))}
        today={data.today}
        dayHref={`${base}/app/timetable?view=day&day=`}
        mailHref={school.modules.includes("messages") ? `${base}/app/messages?compose=1&to=` : undefined}
      />
    </div>
  );
}
