"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { dayKey } from "@/lib/flashcards/srs";
import { streakStats } from "@/lib/flashcards/stats";
import type { Deck, FlashSeed } from "@/lib/flashcards/types";
import { plural, type L } from "@/lib/i18n";
import { GetSharedDialog, ImportDialog, MergeDialog, SettingsDialog } from "./Dialogs";
import Heatmap, { HeatLegend } from "./Heatmap";
import { useFlash, useNow } from "./useFlash";
import { PageTitle } from "@/components/ui";

export const SOURCE_LABEL: Record<Deck["source"], L> = {
  ready: { ru: "Готовая", uz: "Tayyor" },
  own: { ru: "Своя", uz: "O'zimniki" },
  copied: { ru: "По ссылке", uz: "Havola orqali" },
  notebook: { ru: "Из конспекта", uz: "Konspektdan" },
  merged: { ru: "Объединённая", uz: "Birlashtirilgan" },
  import: { ru: "Импорт", uz: "Import" },
};

/** Число с цветом: новые — бренд, в изучении — тревожный, к повторению — зелёный; ноль — серый. */
export function Count({ n, tone }: { n: number; tone: "new" | "learn" | "due" }) {
  const cls = !n ? "text-muted opacity-60" : tone === "new" ? "text-acc-text" : tone === "learn" ? "text-bad" : "text-good";
  return <span className={`font-extrabold tabular-nums ${cls}`}>{n}</span>;
}

type Dlg = null | "import" | "merge" | "shared" | "settings";

export default function FlashHome({ seed }: { seed: FlashSeed }) {
  const t = useT();
  const { lang, base } = useSchool();
  const flash = useFlash(seed);
  const now = useNow(seed.now);
  const today = dayKey(now);
  const [dlg, setDlg] = useState<Dlg>(null);
  const st = streakStats(flash.log, today);
  const todayLog = flash.log[today];
  const minutes = todayLog ? Math.max(1, Math.round(todayLog.ms / 60_000)) : 0;
  const path = `${base}/app/flashcards`;

  const totals = flash.decks.reduce(
    (a, d) => {
      const c = flash.countsFor(d, now);
      return { fresh: a.fresh + c.fresh, learning: a.learning + c.learning, review: a.review + c.review };
    },
    { fresh: 0, learning: 0, review: 0 },
  );
  const dueAll = totals.learning + totals.review;
  const firstDue = flash.decks.find((d) => {
    const c = flash.countsFor(d, now);
    return c.review + c.learning > 0;
  });

  const close = () => setDlg(null);
  return (
    <>
      <PageTitle
        actions={
          <Link href={`${path}/new`} className="btn btn-pri">
            <I.Plus size={18} />
            {t({ ru: "Создать колоду", uz: "To'plam yaratish" })}
          </Link>
        }
      >
        {t({ ru: "Карточки", uz: "Kartochkalar" })}
      </PageTitle>
      <div className="mb-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <button type="button" className="btn btn-sec" onClick={() => setDlg("import")}>
          <I.Upload size={17} />
          {t({ ru: "Импорт", uz: "Import" })}
        </button>
        <button type="button" className="btn btn-sec" onClick={() => setDlg("merge")} disabled={flash.decks.length < 2}>
          <I.Layers size={17} />
          {t({ ru: "Объединить", uz: "Birlashtirish" })}
        </button>
        <button type="button" className="btn btn-sec" onClick={() => setDlg("shared")}>
          <I.Link size={17} />
          {t({ ru: "По ссылке", uz: "Havola orqali" })}
        </button>
        <button type="button" className="btn btn-sec" onClick={() => setDlg("settings")}>
          <I.Settings size={18} />
          {t({ ru: "Настройки", uz: "Sozlamalar" })}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <section className="card card-pad flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[13px] font-bold text-muted">{t({ ru: "Сегодня", uz: "Bugun" })}</div>
              <div className="mt-1 text-[16px] font-bold text-ink">
                {todayLog
                  ? t({ ru: `${todayLog.reviews} ${plural(todayLog.reviews, "ответ", "ответа", "ответов")} за ${minutes} мин`, uz: `${minutes} daqiqada ${todayLog.reviews} ta javob` })
                  : t({ ru: "Ещё не занимались", uz: "Hali shug'ullanilmagan" })}
              </div>
              {dueAll + totals.fresh > 0 ? (
                <div className="mt-1 text-[14px] text-ink-2">
                  {t({ ru: "Ждут:", uz: "Kutmoqda:" })} <Count n={totals.fresh} tone="new" /> {t({ ru: "новых", uz: "yangi" })} · <Count n={totals.learning} tone="learn" /> {t({ ru: "в изучении", uz: "o'rganilmoqda" })} ·{" "}
                  <Count n={totals.review} tone="due" /> {t({ ru: "к повторению", uz: "takrorlashga" })}
                </div>
              ) : (
                <div className="mt-1 text-[14px] text-ink-2">{t({ ru: "На сегодня всё повторено.", uz: "Bugun uchun hammasi takrorlandi." })}</div>
              )}
            </div>
            <div className="flex-none text-right">
              <div className="h-display text-[34px] tabular-nums text-pri-text">{st.current}</div>
              <div className="text-[12px] font-semibold text-muted">{lang === "ru" ? plural(st.current, "день подряд", "дня подряд", "дней подряд") : "kun ketma-ket"}</div>
            </div>
          </div>
          {!st.studiedToday && st.current > 0 && (
            <div className="flex items-center gap-2 rounded-field bg-warn-soft px-3 py-2 text-[13.5px] font-semibold text-warn">
              <I.Alert size={16} />
              {t({ ru: "Позанимайтесь сегодня, чтобы не прервать серию.", uz: "Ketma-ketlik uzilmasligi uchun bugun shug'ullaning." })}
            </div>
          )}
          {firstDue && (
            <Link href={`${path}/${firstDue.id}/study`} className="btn btn-pri self-start">
              <I.Play size={17} />
              {t({ ru: `Повторить: ${firstDue.title}`, uz: `Takrorlash: ${firstDue.title}` })}
            </Link>
          )}
        </section>

        <section className="card card-pad min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[14px] font-bold text-ink-2">{t({ ru: "Занятия за полгода", uz: "Yarim yillik mashg'ulotlar" })}</h2>
            <HeatLegend />
          </div>
          <Heatmap log={flash.log} today={today} />
          <dl className="mt-4 grid grid-cols-3 gap-3 text-[13px]">
            <div>
              <dt className="font-semibold text-muted">{t({ ru: "Дней с занятиями", uz: "Mashg'ulot kunlari" })}</dt>
              <dd className="text-[18px] font-extrabold tabular-nums text-ink">{st.daysLearned}</dd>
            </div>
            <div>
              <dt className="font-semibold text-muted">{t({ ru: "Лучшая серия", uz: "Eng uzun ketma-ketlik" })}</dt>
              <dd className="text-[18px] font-extrabold tabular-nums text-ink">{st.longest}</dd>
            </div>
            <div>
              <dt className="font-semibold text-muted">{t({ ru: "В среднем в день", uz: "Kuniga o'rtacha" })}</dt>
              <dd className="text-[18px] font-extrabold tabular-nums text-ink">{st.avg}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="mt-6">
        <div className="mb-2 flex items-end justify-between gap-3 px-1">
          <h2 className="text-[16px] font-bold text-ink">{t({ ru: "Колоды", uz: "To'plamlar" })}</h2>
          <div className="flex gap-2.5 text-[11.5px] font-bold sm:hidden" aria-hidden="true">
            <span className="text-acc-text">{t({ ru: "новые", uz: "yangi" })}</span>
            <span className="text-bad">{t({ ru: "изучаю", uz: "o'rganish" })}</span>
            <span className="text-good">{t({ ru: "повторить", uz: "takrorlash" })}</span>
          </div>
        </div>
        {flash.decks.length ? (
          <div className="card overflow-hidden">
            <div className="hidden grid-cols-[minmax(0,1fr)_72px_72px_88px_24px] gap-2 border-b border-line px-5 py-2.5 text-[12px] font-bold uppercase tracking-wide text-muted sm:grid">
              <span>{t({ ru: "Колода", uz: "To'plam" })}</span>
              <span className="text-right">{t({ ru: "Новые", uz: "Yangi" })}</span>
              <span className="text-right">{t({ ru: "Изучаю", uz: "O'rganish" })}</span>
              <span className="text-right">{t({ ru: "Повторить", uz: "Takrorlash" })}</span>
              <span />
            </div>
            <ul className="divide-y divide-line">
              {flash.decks.map((d) => {
                const c = flash.countsFor(d, now);
                return (
                  <li key={d.id}>
                    <Link href={`${path}/${d.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-3.5 hover:bg-surface-2 sm:grid-cols-[minmax(0,1fr)_72px_72px_88px_24px] sm:gap-2 sm:px-5">
                      <div className="min-w-0">
                        <div className="truncate text-[15px] font-bold text-ink">{d.title}</div>
                        <div className="truncate text-[12.5px] text-muted">
                          {t(SOURCE_LABEL[d.source])} · {t({ ru: `${d.cards.length} ${plural(d.cards.length, "карточка", "карточки", "карточек")}`, uz: `${d.cards.length} ta kartochka` })}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-[15px] sm:contents">
                        <span className="sm:text-right" title={t({ ru: "Новые", uz: "Yangi" })}>
                          <Count n={c.fresh} tone="new" />
                        </span>
                        <span className="sm:text-right" title={t({ ru: "Изучаю", uz: "O'rganish" })}>
                          <Count n={c.learning} tone="learn" />
                        </span>
                        <span className="sm:text-right" title={t({ ru: "Повторить", uz: "Takrorlash" })}>
                          <Count n={c.review} tone="due" />
                        </span>
                        <span className="hidden text-muted sm:block">
                          <I.ChevronRight size={18} />
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <div className="card card-pad text-[15px] text-muted">
            {t({ ru: "Колод пока нет. Создайте колоду, импортируйте файл или сделайте карточки из конспекта.", uz: "Hozircha to'plamlar yo'q. To'plam yarating, fayl import qiling yoki konspektdan kartochkalar yarating." })}
          </div>
        )}
        <p className="mt-3 flex items-start gap-2 px-1 text-[12.5px] text-muted">
          <span className="mt-0.5 flex-none">
            <I.Info size={14} />
          </span>
          {t({
            ru: "Готовые колоды собраны из тем ваших уроков. Цифры: новые / в изучении / к повторению на сегодня. Прогресс пока хранится на этом устройстве.",
            uz: "Tayyor to'plamlar darslaringiz mavzularidan yig'ilgan. Raqamlar: bugungi yangi / o'rganilayotgan / takrorlash. Natijalar hozircha shu qurilmada saqlanadi.",
          })}
        </p>
      </section>

      <ImportDialog open={dlg === "import"} onClose={close} flash={flash} today={today} />
      <MergeDialog open={dlg === "merge"} onClose={close} flash={flash} today={today} />
      <GetSharedDialog open={dlg === "shared"} onClose={close} flash={flash} today={today} />
      <SettingsDialog open={dlg === "settings"} onClose={close} flash={flash} />
    </>
  );
}
