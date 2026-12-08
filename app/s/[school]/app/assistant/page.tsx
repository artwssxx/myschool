import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import { AssistantChat } from "@/components/student/AssistantChat";
import { Card, PageTitle } from "@/components/ui";
import { buildAssistantContext } from "@/lib/assistant";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "ИИ-помощник", uz: "AI yordamchi" }) };
}

export default async function AssistantPage({ params, searchParams }: { params: SchoolParams; searchParams: Promise<{ q?: string | string[] }> }) {
  const { school, lang, data } = await schoolCtx(params);
  const q = (await searchParams).q;
  const initialQuestion = typeof q === "string" ? q.trim().slice(0, 300) : undefined;
  if (!school.modules.includes("assistant")) notFound();
  const ctx = buildAssistantContext(school, data);
  const aiOn = !!process.env.GEMINI_API_KEY;
  const lessonDays = ctx.days.filter((d) => d.lessons.length).length;

  const knows: { icon: (p: { size?: number }) => React.ReactNode; text: string }[] = [
    { icon: I.Calendar, text: tr(lang, { ru: `Расписание: ${lessonDays} учебных дней впереди`, uz: `Dars jadvali: oldinda ${lessonDays} ta o'quv kuni` }) },
    { icon: I.Pencil, text: tr(lang, { ru: `Несданные задания: ${ctx.homework.length}`, uz: `Topshirilmagan vazifalar: ${ctx.homework.length} ta` }) },
    { icon: I.Chart, text: tr(lang, { ru: `Ваши оценки за ${ctx.quarter} четверть`, uz: `${ctx.quarter}-chorakdagi baholaringiz` }) },
    { icon: I.Clock, text: tr(lang, { ru: `Ближайшие контрольные: ${ctx.controls.length}`, uz: `Yaqin nazorat ishlari: ${ctx.controls.length} ta` }) },
  ];

  return (
    <>
      <PageTitle>{tr(lang, { ru: "ИИ-помощник", uz: "AI yordamchi" })}</PageTitle>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
        <AssistantChat firstName={data.me.firstName} aiOn={aiOn} initialQuestion={initialQuestion} />
        <Card as="div">
          <div className="text-[14px] font-bold text-ink-2">{tr(lang, { ru: "Помощник видит", uz: "Yordamchi ko'radi" })}</div>
          <ul className="mt-3 flex flex-col gap-2.5">
            {knows.map((k) => (
              <li key={k.text} className="flex items-center gap-2.5 text-[14px] text-ink-2">
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-chip bg-surface-2 text-muted">
                  <k.icon size={16} />
                </span>
                {k.text}
              </li>
            ))}
          </ul>
          <p className="mt-4 flex gap-2 border-t border-line pt-3 text-[12.5px] leading-snug text-muted">
            <span className="mt-px flex-none">
              <I.Lock size={15} />
            </span>
            {tr(lang, { ru: "Оценки и данные одноклассников помощнику недоступны.", uz: "Sinfdoshlarning baholari va ma'lumotlari yordamchiga ko'rinmaydi." })}
          </p>
          {!aiOn && (
            <p className="mt-3 flex gap-2 text-[12.5px] leading-snug text-muted">
              <span className="mt-px flex-none">
                <I.Info size={15} />
              </span>
              {tr(lang, {
                ru: "В демо-версии ИИ не подключён: помощник отвечает на вопросы о расписании, заданиях, оценках и контрольных.",
                uz: "Demo versiyada sun'iy intellekt ulanmagan: yordamchi dars jadvali, vazifalar, baholar va nazorat ishlari haqidagi savollarga javob beradi.",
              })}
            </p>
          )}
        </Card>
      </div>
    </>
  );
}
