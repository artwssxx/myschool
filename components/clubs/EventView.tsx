"use client";

import Link from "next/link";
import { useState } from "react";
import Sheet from "@/components/flashcards/Sheet";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { CLUB_KEYS, placesLeft, waitlistPosition, type Waitlist } from "@/lib/clubs/clubs";
import type { Club, SchoolEvent } from "@/lib/data/helpers";
import { DEMO_KEYS, useDemoCollection, useDemoState } from "@/lib/demo-store";
import { fmtDayLong } from "@/lib/i18n";
import { CategoryBadge, DateBlock, FillBar, placesLabel, StatusChip } from "./parts";

export interface EventViewProps {
  eventId: string;
  events: SchoolEvent[];
  clubs: Club[];
  /** QR билета — рисуется на сервере (components/QrCode.tsx). */
  qr: React.ReactNode;
  ticket: string;
  icsHref: string;
  googleHref: string;
  me: string;
  className: string;
  today: string;
}

/** Мероприятие: запись и отмена, места и лист ожидания, билет с QR, добавление в календарь. */
export default function EventView({ eventId, events, clubs, qr, ticket, icsHref, googleHref, me, className, today }: EventViewProps) {
  const t = useT();
  const { lang, base } = useSchool();
  const col = useDemoCollection<SchoolEvent>(DEMO_KEYS.events, events);
  const clubCol = useDemoCollection<Club>(DEMO_KEYS.clubs, clubs);
  const [waitlist, setWaitlist] = useDemoState<Waitlist>(CLUB_KEYS.waitlist, {});
  const [cancelling, setCancelling] = useState(false);
  const ev = col.items.find((e) => e.id === eventId);
  if (!ev) return null;
  const app = `${base}/app/clubs`;
  const club = clubCol.items.find((c) => c.id === ev.clubId);
  const left = placesLeft(ev);
  const wait = !ev.going ? waitlist[ev.id] : undefined;
  const past = ev.date < today;

  const register = () => col.update(ev.id, { going: true, registered: Math.min(ev.capacity, ev.registered + 1) });
  const cancel = () => {
    col.update(ev.id, { going: false, registered: Math.max(0, ev.registered - 1) });
    setCancelling(false);
  };
  const joinWait = () => setWaitlist((w) => ({ ...w, [ev.id]: { at: new Date().toISOString(), pos: waitlistPosition(ev.id) } }));
  const leaveWait = () =>
    setWaitlist((w) => {
      const { [ev.id]: _drop, ...rest } = w;
      return rest;
    });

  const calendar = (
    <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
      <a href={icsHref} className="btn btn-sec flex-1" download>
        <I.Calendar size={17} />
        {t({ ru: "Добавить в календарь", uz: "Taqvimga qo'shish" })}
      </a>
      <a href={googleHref} target="_blank" rel="noopener noreferrer" className="btn btn-ghost flex-1">
        <I.External size={16} />
        Google {t({ ru: "Календарь", uz: "Taqvim" })}
      </a>
    </div>
  );

  const action = (
    <div className="card flex flex-col gap-3 p-4">
      <div className="flex items-center gap-2">
        <FillBar value={ev.registered} max={ev.capacity} />
        <span className="flex-none text-[13px] font-semibold tabular-nums text-ink-2">
          {ev.registered}/{ev.capacity}
        </span>
      </div>
      <div className="text-[13.5px] text-muted">{placesLabel(lang, left)}</div>
      {past ? (
        <StatusChip tone="muted">{t({ ru: "Событие прошло", uz: "Tadbir o'tib ketdi" })}</StatusChip>
      ) : ev.going ? (
        <>
          <StatusChip tone="good">
            <I.CheckCircle size={14} />
            {t({ ru: "Вы записаны", uz: "Siz yozildingiz" })}
          </StatusChip>
          <button type="button" className="btn btn-ghost w-full text-bad" onClick={() => setCancelling(true)}>
            {t({ ru: "Отменить запись", uz: "Yozilishni bekor qilish" })}
          </button>
        </>
      ) : wait ? (
        <>
          <p className="rounded-field bg-warn-soft px-3 py-2 text-[13.5px] text-warn">
            {t({ ru: `Вы в листе ожидания: ${wait.pos}-й. Если кто-то откажется, место перейдёт к вам, и придёт уведомление.`, uz: `Siz kutish ro'yxatidasiz: ${wait.pos}-o'rin. Kimdir voz kechsa, joy sizga o'tadi va bildirishnoma keladi.` })}
          </p>
          <button type="button" className="btn btn-sec w-full" onClick={leaveWait}>
            {t({ ru: "Выйти из листа ожидания", uz: "Kutish ro'yxatidan chiqish" })}
          </button>
        </>
      ) : left === 0 ? (
        <>
          <button type="button" className="btn btn-pri w-full" onClick={joinWait}>
            <I.Clock size={17} />
            {t({ ru: "Встать в лист ожидания", uz: "Kutish ro'yxatiga yozilish" })}
          </button>
          <p className="text-[12.5px] text-muted">{t({ ru: "Все места заняты. Если кто-то отменит запись, место получит первый в очереди.", uz: "Barcha joylar band. Kimdir yozilishni bekor qilsa, joyni navbatdagi birinchi kishi oladi." })}</p>
        </>
      ) : (
        <button type="button" className="btn btn-pri w-full" onClick={register}>
          <I.Check size={18} />
          {t({ ru: "Записаться", uz: "Yozilish" })}
        </button>
      )}
      {!past && calendar}
    </div>
  );

  return (
    <>
      <Link href={app} className="mb-3 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ChevronLeft size={17} />
        {t({ ru: "Кружки и события", uz: "To'garaklar va tadbirlar" })}
      </Link>
      <header className="mb-5 flex items-start gap-3">
        <DateBlock date={ev.date} big />
        <div className="min-w-0">
          <h1 className="h-display break-words text-[26px] leading-tight text-ink sm:text-[30px]">{t(ev.title)}</h1>
          <p className="mt-1 text-[14px] text-muted">
            {fmtDayLong(lang, ev.date)}, {ev.time}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="flex flex-col gap-5">
          <div className="lg:hidden">{action}</div>

          {ev.going && !past && (
            <section className="card overflow-hidden" aria-label={t({ ru: "Билет", uz: "Chipta" })}>
              <div className="flex items-center justify-between gap-2 bg-pri px-4 py-2.5 text-pri-ink">
                <span className="flex items-center gap-2 text-[14px] font-bold">
                  <I.Qr size={17} />
                  {t({ ru: "Ваш билет", uz: "Chiptangiz" })}
                </span>
                <span className="font-mono text-[13px] font-bold tracking-wider">{ticket}</span>
              </div>
              <div className="flex flex-col items-center gap-4 p-4 sm:flex-row sm:items-start">
                <div className="flex-none rounded-field bg-surface p-2 text-ink ring-1 ring-line">{qr}</div>
                <dl className="grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[14px]">
                  <dt className="text-muted">{t({ ru: "Участник", uz: "Ishtirokchi" })}</dt>
                  <dd className="font-semibold text-ink">
                    {me}, {className}
                  </dd>
                  <dt className="text-muted">{t({ ru: "Когда", uz: "Qachon" })}</dt>
                  <dd className="text-ink">
                    {fmtDayLong(lang, ev.date)}, {ev.time}
                  </dd>
                  <dt className="text-muted">{t({ ru: "Где", uz: "Qayerda" })}</dt>
                  <dd className="text-ink">{t(ev.place)}</dd>
                  <dt className="text-muted">{t({ ru: "Код", uz: "Kod" })}</dt>
                  <dd className="font-mono font-bold text-ink">{ticket}</dd>
                </dl>
              </div>
              <p className="border-t border-line px-4 py-2.5 text-[12.5px] text-muted">{t({ ru: "Покажите QR-код на входе. Билет откроется и без интернета, если страница уже открывалась.", uz: "Kirishda QR-kodni ko'rsating. Sahifa avval ochilgan bo'lsa, chipta internetsiz ham ochiladi." })}</p>
            </section>
          )}

          <section className="card card-pad">
            <h2 className="mb-2 text-[16px] font-bold text-ink">{t({ ru: "О событии", uz: "Tadbir haqida" })}</h2>
            <p className="text-[15px] leading-relaxed text-ink-2">{t(ev.about)}</p>
            <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <I.Pin size={19} className="mt-0.5 flex-none text-muted" />
                <div>
                  <dt className="text-[12.5px] font-bold uppercase tracking-wide text-muted">{t({ ru: "Место", uz: "Joy" })}</dt>
                  <dd className="text-[15px] text-ink">{t(ev.place)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <I.Users size={19} className="mt-0.5 flex-none text-muted" />
                <div>
                  <dt className="text-[12.5px] font-bold uppercase tracking-wide text-muted">{t({ ru: "Для кого", uz: "Kim uchun" })}</dt>
                  <dd className="text-[15px] text-ink">{t(ev.audience)}</dd>
                </div>
              </div>
            </dl>
          </section>

          {club && (
            <Link href={`${app}/${club.id}`} className="card flex items-center gap-3 p-4 hover:bg-surface-2">
              <CategoryBadge cat={club.category} size={40} />
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-bold uppercase tracking-wide text-muted">{t({ ru: "Организатор", uz: "Tashkilotchi" })}</div>
                <div className="text-[15px] font-bold text-ink">{t(club.name)}</div>
              </div>
              <I.ChevronRight size={18} className="text-muted" />
            </Link>
          )}
        </div>
        <aside className="hidden lg:sticky lg:top-20 lg:block">{action}</aside>
      </div>

      <Sheet
        open={cancelling}
        onClose={() => setCancelling(false)}
        title={t({ ru: "Отменить запись?", uz: "Yozilish bekor qilinsinmi?" })}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setCancelling(false)}>
              {t({ ru: "Не отменять", uz: "Bekor qilmaslik" })}
            </button>
            <button type="button" className="btn btn-pri" onClick={cancel}>
              {t({ ru: "Отменить запись", uz: "Yozilishni bekor qilish" })}
            </button>
          </>
        }
      >
        <p className="text-[14.5px] text-ink-2">{t({ ru: "Билет перестанет действовать, а место перейдёт следующему в листе ожидания.", uz: "Chipta amal qilmaydi, joy esa kutish ro'yxatidagi keyingi kishiga o'tadi." })}</p>
      </Sheet>
    </>
  );
}
