import type { Metadata } from "next";
import { DeskOverview } from "@/components/library/desk/Overview";
import { PageTitle } from "@/components/ui";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { dayOffReason } from "@/lib/data/helpers";
import { fmtDay, fmtDayLong, tr } from "@/lib/i18n";
import { isOpenDay, nextOpenDay } from "@/lib/library/logic";

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const { lang } = await schoolCtx(params);
  return { title: tr(lang, { ru: "Библиотека — обзор", uz: "Kutubxona — umumiy" }) };
}

export default async function DeskHome({ params }: { params: SchoolParams }) {
  const { lang, data } = await schoolCtx(params);
  const off = dayOffReason(data.today);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Библиотека", uz: "Kutubxona" })}</PageTitle>
      <p className="-mt-3 mb-5 flex flex-wrap items-center gap-2 text-[14px] text-muted">
        {fmtDayLong(lang, data.today)}
        {!isOpenDay(data.today) && (
          <span className="rounded-chip bg-warn-soft px-2.5 py-1 text-[13px] font-semibold leading-snug text-warn">
            {tr(lang, { ru: "Библиотека сегодня не работает", uz: "Kutubxona bugun ishlamaydi" })}
            {off ? ` (${tr(lang, off)})` : ""}
            {tr(lang, { ru: `, открываемся ${fmtDay(lang, nextOpenDay(data.today))}`, uz: `, ${fmtDay(lang, nextOpenDay(data.today))} ochilamiz` })}
          </span>
        )}
      </p>
      <DeskOverview />
    </>
  );
}
