"use client";

import Link from "next/link";
import { useState } from "react";
import { Field } from "@/components/flashcards/Dialogs";
import Sheet from "@/components/flashcards/Sheet";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { CATEGORY_LABEL, CLUB_KEYS, placesLeft, type ClubRequests, type Waitlist } from "@/lib/clubs/clubs";
import type { Club, SchoolEvent } from "@/lib/data/helpers";
import { DEMO_KEYS, useDemoCollection, useDemoState } from "@/lib/demo-store";
import { fmtDay } from "@/lib/i18n";
import { CategoryBadge, EventCard, FillBar, membersLabel, StatusChip } from "./parts";

export interface ClubViewProps {
  clubId: string;
  clubs: Club[];
  events: SchoolEvent[];
  leader: { name: string; sub: string; writeHref: string | null };
  /** Демо-список участников (имя и класс) — первые из них показываются. */
  members: { name: string; cls: string }[];
  me: string;
  today: string;
}

/** Страница кружка: о кружке, руководитель, расписание, участники, вступление и выход. */
export default function ClubView({ clubId, clubs, events: eventSeed, leader, members, me, today }: ClubViewProps) {
  const t = useT();
  const { lang, base } = useSchool();
  const col = useDemoCollection<Club>(DEMO_KEYS.clubs, clubs);
  const evCol = useDemoCollection<SchoolEvent>(DEMO_KEYS.events, eventSeed);
  const [requests, setRequests] = useDemoState<ClubRequests>(CLUB_KEYS.requests, {});
  const [waitlist] = useDemoState<Waitlist>(CLUB_KEYS.waitlist, {});
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const club = col.items.find((c) => c.id === clubId);
  if (!club) return null;
  const app = `${base}/app/clubs`;
  const left = placesLeft(club);
  const pending = !club.joined && requests[club.id];
  const clubEvents = evCol.items.filter((e) => e.clubId === club.id && e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const others = Math.max(0, club.members - (club.joined ? 1 : 0));
  const shown = members.slice(0, Math.min(others, 8));

  const join = () => {
    col.update(club.id, { joined: true, members: Math.min(club.capacity, club.members + 1) });
    setFlash(t({ ru: "Вы в кружке. Расписание — ниже, первое занятие по расписанию.", uz: "Siz to'garakdasiz. Jadval quyida, birinchi mashg'ulot jadval bo'yicha." }));
  };
  const request = () => {
    setRequests((r) => ({ ...r, [club.id]: { date: today } }));
    setAsking(false);
    setNote("");
    setFlash(t({ ru: "Заявка отправлена руководителю.", uz: "Ariza rahbarga yuborildi." }));
  };
  const cancelRequest = () =>
    setRequests((r) => {
      const { [club.id]: _drop, ...rest } = r;
      return rest;
    });
  const leave = () => {
    col.update(club.id, { joined: false, members: Math.max(0, club.members - 1) });
    setLeaving(false);
    setFlash(null);
  };

  const action = (
    <div className="card flex flex-col gap-3 p-4">
      <div className="flex items-center gap-2">
        <FillBar value={club.members} max={club.capacity} />
        <span className="flex-none text-[13px] font-semibold tabular-nums text-ink-2">
          {club.members}/{club.capacity}
        </span>
      </div>
      <div className="text-[13.5px] text-muted">
        {membersLabel(lang, club.members)} · {left ? t({ ru: `свободно мест: ${left}`, uz: `bo'sh joylar: ${left}` }) : t({ ru: "мест нет", uz: "joy yo'q" })}
      </div>
      {club.joined ? (
        <>
          <StatusChip tone="good">
            <I.CheckCircle size={14} />
            {t({ ru: "Вы участник кружка", uz: "Siz to'garak a'zosisiz" })}
          </StatusChip>
          <button type="button" className="btn btn-ghost w-full text-bad" onClick={() => setLeaving(true)}>
            <I.Logout size={17} />
            {t({ ru: "Выйти из кружка", uz: "To'garakdan chiqish" })}
          </button>
        </>
      ) : pending ? (
        <>
          <p className="rounded-field bg-warn-soft px-3 py-2 text-[13.5px] text-warn">
            {t({ ru: `Заявка отправлена ${fmtDay(lang, pending.date)}. Руководитель ответит в течение недели.`, uz: `Ariza ${fmtDay(lang, pending.date)} yuborilgan. Rahbar bir hafta ichida javob beradi.` })}
          </p>
          <button type="button" className="btn btn-sec w-full" onClick={cancelRequest}>
            {t({ ru: "Отозвать заявку", uz: "Arizani qaytarib olish" })}
          </button>
        </>
      ) : left === 0 ? (
        <button type="button" className="btn btn-sec w-full" disabled>
          {t({ ru: "Мест нет", uz: "Joy yo'q" })}
        </button>
      ) : club.joinMode === "open" ? (
        <button type="button" className="btn btn-pri w-full" onClick={join}>
          <I.Plus size={18} />
          {t({ ru: "Вступить", uz: "A'zo bo'lish" })}
        </button>
      ) : (
        <>
          <button type="button" className="btn btn-pri w-full" onClick={() => setAsking(true)}>
            <I.Send size={17} />
            {t({ ru: "Подать заявку", uz: "Ariza berish" })}
          </button>
          <p className="text-[12.5px] text-muted">{t({ ru: "В этот кружок принимают по заявке: руководитель смотрит, есть ли место в группе.", uz: "Bu to'garakka ariza orqali qabul qilinadi: rahbar guruhda joy borligini ko'radi." })}</p>
        </>
      )}
      {flash && (
        <p className="text-[13.5px] font-semibold text-good" role="status">
          {flash}
        </p>
      )}
    </div>
  );

  return (
    <>
      <Link href={app} className="mb-3 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ChevronLeft size={17} />
        {t({ ru: "Кружки и события", uz: "To'garaklar va tadbirlar" })}
      </Link>
      <header className="mb-5 flex items-start gap-3">
        <CategoryBadge cat={club.category} size={52} />
        <div className="min-w-0">
          <h1 className="h-display break-words text-[26px] leading-tight text-ink sm:text-[30px]">{t(club.name)}</h1>
          <p className="mt-1 text-[14px] text-muted">
            {t(CATEGORY_LABEL[club.category])} · {club.joinMode === "open" ? t({ ru: "свободный вход", uz: "erkin a'zolik" }) : t({ ru: "по заявке", uz: "ariza orqali" })}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="flex flex-col gap-5">
          <div className="lg:hidden">{action}</div>
          <section className="card card-pad">
            <h2 className="mb-2 text-[16px] font-bold text-ink">{t({ ru: "О кружке", uz: "To'garak haqida" })}</h2>
            <p className="text-[15px] leading-relaxed text-ink-2">{t(club.about)}</p>
            <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <I.Clock size={19} className="mt-0.5 flex-none text-muted" />
                <div>
                  <dt className="text-[12.5px] font-bold uppercase tracking-wide text-muted">{t({ ru: "Расписание", uz: "Jadval" })}</dt>
                  <dd className="text-[15px] text-ink">{t(club.schedule)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <I.Pin size={19} className="mt-0.5 flex-none text-muted" />
                <div>
                  <dt className="text-[12.5px] font-bold uppercase tracking-wide text-muted">{t({ ru: "Где", uz: "Qayerda" })}</dt>
                  <dd className="text-[15px] text-ink">{/^\d|^[A-Z]/.test(club.room) ? `${t({ ru: "Кабинет", uz: "Xona" })} ${club.room}` : club.room}</dd>
                </div>
              </div>
            </dl>
          </section>

          <section className="card card-pad">
            <h2 className="mb-3 text-[16px] font-bold text-ink">{t({ ru: "Руководитель", uz: "Rahbar" })}</h2>
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-pri-soft text-[15px] font-bold text-pri-text">
                {leader.name
                  .split(" ")
                  .slice(0, 2)
                  .map((x) => x[0])
                  .join("")}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-bold text-ink">{leader.name}</div>
                <div className="text-[13px] text-muted">{leader.sub}</div>
              </div>
              {leader.writeHref && (
                <Link href={leader.writeHref} className="btn btn-sec">
                  <I.Mail size={17} />
                  {t({ ru: "Написать", uz: "Yozish" })}
                </Link>
              )}
            </div>
          </section>

          <section className="card card-pad">
            <h2 className="mb-3 text-[16px] font-bold text-ink">
              {t({ ru: "Участники", uz: "A'zolar" })} <span className="font-semibold text-muted">{club.members}</span>
            </h2>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {club.joined && (
                <li className="flex items-center gap-2.5 rounded-field bg-pri-soft px-3 py-2">
                  <I.User size={17} className="text-pri-text" />
                  <span className="text-[14px] font-bold text-ink">
                    {me} <span className="font-semibold text-muted">· {t({ ru: "вы", uz: "siz" })}</span>
                  </span>
                </li>
              )}
              {shown.map((m) => (
                <li key={m.name} className="flex items-center gap-2.5 rounded-field bg-surface-2 px-3 py-2">
                  <I.User size={17} className="text-muted" />
                  <span className="min-w-0 truncate text-[14px] text-ink">
                    {m.name} <span className="text-muted">· {m.cls}</span>
                  </span>
                </li>
              ))}
            </ul>
            {others > shown.length && <p className="mt-2 text-[13px] text-muted">{t({ ru: `и ещё ${others - shown.length}`, uz: `va yana ${others - shown.length} kishi` })}</p>}
          </section>

          {clubEvents.length > 0 && (
            <section>
              <h2 className="mb-2 px-1 text-[16px] font-bold text-ink">{t({ ru: "События кружка", uz: "To'garak tadbirlari" })}</h2>
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {clubEvents.map((e) => (
                  <li key={e.id}>
                    <EventCard ev={e} href={`${app}/event/${e.id}`} waiting={!e.going ? waitlist[e.id]?.pos : undefined} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="hidden lg:sticky lg:top-20 lg:block">{action}</aside>
      </div>

      <Sheet
        open={asking}
        onClose={() => setAsking(false)}
        title={t({ ru: "Заявка в кружок", uz: "To'garakka ariza" })}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setAsking(false)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button type="button" className="btn btn-pri" onClick={request}>
              {t({ ru: "Отправить", uz: "Yuborish" })}
            </button>
          </>
        }
      >
        <Field label={t({ ru: "Пара слов о себе (необязательно)", uz: "O'zingiz haqingizda bir-ikki so'z (ixtiyoriy)" })} hint={t({ ru: "Например, чем уже занимались и почему хотите в кружок.", uz: "Masalan, nima bilan shug'ullangansiz va nega to'garakka qo'shilmoqchisiz." })}>
          <textarea className="field min-h-28" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </Field>
      </Sheet>

      <Sheet
        open={leaving}
        onClose={() => setLeaving(false)}
        title={t({ ru: "Выйти из кружка?", uz: "To'garakdan chiqilsinmi?" })}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setLeaving(false)}>
              {t({ ru: "Остаться", uz: "Qolish" })}
            </button>
            <button type="button" className="btn btn-pri" onClick={leave}>
              {t({ ru: "Выйти", uz: "Chiqish" })}
            </button>
          </>
        }
      >
        <p className="text-[14.5px] text-ink-2">
          {club.joinMode === "request"
            ? t({ ru: "Место освободится для других. Вернуться можно будет только по новой заявке.", uz: "Joy boshqalar uchun bo'shaydi. Qaytish faqat yangi ariza orqali mumkin bo'ladi." })
            : t({ ru: "Место освободится для других. Вернуться можно в любой момент, если будут места.", uz: "Joy boshqalar uchun bo'shaydi. Joy bo'lsa, istalgan vaqtda qaytish mumkin." })}
        </p>
      </Sheet>
    </>
  );
}
