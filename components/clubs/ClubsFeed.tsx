"use client";

import { useMemo, useState } from "react";
import { Field } from "@/components/flashcards/Dialogs";
import Sheet from "@/components/flashcards/Sheet";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { PageTitle } from "@/components/ui";
import { CATEGORIES, CATEGORY_LABEL, CLUB_KEYS, FEED_TABS, filterClubs, filterEvents, type ClubCategory, type ClubRequests, type FeedTab, type Waitlist } from "@/lib/clubs/clubs";
import type { Club, Feedback, SchoolEvent } from "@/lib/data/helpers";
import { DEMO_KEYS, demoId, useDemoCollection, useDemoState } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import { ClubCard, EventCard, StatusChip } from "./parts";

export interface FeedProps {
  clubs: Club[];
  events: SchoolEvent[];
  leaders: Record<string, string>;
  feedback: Feedback[];
  me: string;
  today: string;
  initial: { tab: FeedTab; cat: ClubCategory | null; q: string };
}

const TAB_LABEL: Record<FeedTab, L> = {
  all: { ru: "Всё", uz: "Hammasi" },
  clubs: { ru: "Кружки", uz: "To'garaklar" },
  events: { ru: "События", uz: "Tadbirlar" },
  mine: { ru: "Мои", uz: "Meniki" },
};

const FB_STATUS: Record<Feedback["status"], { label: L; tone: "good" | "warn" | "muted" | "pri" }> = {
  new: { label: { ru: "На рассмотрении", uz: "Ko'rib chiqilmoqda" }, tone: "muted" },
  in_progress: { label: { ru: "Обсуждается", uz: "Muhokama qilinmoqda" }, tone: "warn" },
  done: { label: { ru: "Одобрено", uz: "Ma'qullandi" }, tone: "good" },
  declined: { label: { ru: "Отклонено", uz: "Rad etildi" }, tone: "muted" },
};

const pill = (on: boolean) =>
  `inline-flex min-h-10 flex-none items-center whitespace-nowrap rounded-btn border px-3.5 text-[13.5px] font-bold ${on ? "border-pri bg-pri text-pri-ink" : "border-line-2 bg-surface text-ink-2 hover:bg-surface-2"}`;

/** «Предложить кружок»: уходит администрации как идея (DEMO_KEYS.feedback). */
function SuggestClub({ open, onClose, onSend }: { open: boolean; onClose: () => void; onSend: (f: { name: string; cat: ClubCategory; about: string; when: string }) => void }) {
  const t = useT();
  const [name, setName] = useState("");
  const [cat, setCat] = useState<ClubCategory>("science");
  const [about, setAbout] = useState("");
  const [when, setWhen] = useState("");
  const [tried, setTried] = useState(false);
  const bad = name.trim().length < 3 || about.trim().length < 10;
  const submit = () => {
    setTried(true);
    if (bad) return;
    onSend({ name: name.trim(), cat, about: about.trim(), when: when.trim() });
    setName("");
    setAbout("");
    setWhen("");
    setTried(false);
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t({ ru: "Предложить кружок", uz: "To'garak taklif qilish" })}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
          <button type="button" className="btn btn-pri" onClick={submit}>
            <I.Send size={16} />
            {t({ ru: "Отправить", uz: "Yuborish" })}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-[14px] text-ink-2">{t({ ru: "Предложение получит администрация школы. Если наберётся группа и найдётся руководитель, кружок появится в ленте.", uz: "Taklifni maktab ma'muriyati oladi. Guruh yig'ilsa va rahbar topilsa, to'garak lentada paydo bo'ladi." })}</p>
        <Field label={t({ ru: "Название", uz: "Nomi" })}>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={t({ ru: "Например: клуб настольных игр", uz: "Masalan: stol o'yinlari klubi" })} aria-invalid={tried && name.trim().length < 3} />
        </Field>
        <Field label={t({ ru: "Направление", uz: "Yo'nalish" })}>
          <select className="field" value={cat} onChange={(e) => setCat(e.target.value as ClubCategory)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(CATEGORY_LABEL[c])}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t({ ru: "Чем будем заниматься", uz: "Nima bilan shug'ullanamiz" })}>
          <textarea className="field min-h-28" value={about} onChange={(e) => setAbout(e.target.value)} maxLength={1000} aria-invalid={tried && about.trim().length < 10} />
        </Field>
        <Field label={t({ ru: "Удобное время (необязательно)", uz: "Qulay vaqt (ixtiyoriy)" })}>
          <input className="field" value={when} onChange={(e) => setWhen(e.target.value)} maxLength={80} placeholder={t({ ru: "Например: пятница после уроков", uz: "Masalan: juma, darslardan keyin" })} />
        </Field>
        {tried && bad && (
          <p className="text-[13px] font-semibold text-bad" role="alert">
            {t({ ru: "Напишите название и пару предложений о кружке.", uz: "Nomini va to'garak haqida bir-ikki gap yozing." })}
          </p>
        )}
      </div>
    </Sheet>
  );
}

/** Лента кружков и мероприятий: вкладки, направления, поиск; состояние — в адресе. */
export default function ClubsFeed({ clubs: clubSeed, events: eventSeed, leaders, feedback, me, today, initial }: FeedProps) {
  const t = useT();
  const { base } = useSchool();
  const clubsCol = useDemoCollection<Club>(DEMO_KEYS.clubs, clubSeed);
  const eventsCol = useDemoCollection<SchoolEvent>(DEMO_KEYS.events, eventSeed);
  const fbCol = useDemoCollection<Feedback>(DEMO_KEYS.feedback, feedback);
  const [requests] = useDemoState<ClubRequests>(CLUB_KEYS.requests, {});
  const [waitlist] = useDemoState<Waitlist>(CLUB_KEYS.waitlist, {});
  const [proposals, setProposals] = useDemoState<string[]>(CLUB_KEYS.proposals, []);
  const [tab, setTab] = useState<FeedTab>(initial.tab);
  const [cat, setCat] = useState<ClubCategory | null>(initial.cat);
  const [q, setQ] = useState(initial.q);
  const [suggest, setSuggest] = useState(false);
  const [sent, setSent] = useState(false);
  const app = `${base}/app/clubs`;

  const sync = (next: { tab?: FeedTab; cat?: ClubCategory | null; q?: string }) => {
    const u = new URL(window.location.href);
    const v = { tab, cat, q, ...next };
    if (v.tab !== "all") u.searchParams.set("tab", v.tab);
    else u.searchParams.delete("tab");
    if (v.cat) u.searchParams.set("cat", v.cat);
    else u.searchParams.delete("cat");
    if (v.q.trim()) u.searchParams.set("q", v.q.trim());
    else u.searchParams.delete("q");
    window.history.replaceState(null, "", u.toString());
  };

  const mine = tab === "mine";
  const clubs = useMemo(() => filterClubs(clubsCol.items, { q, cat, mine, leaders }), [clubsCol.items, q, cat, mine, leaders]);
  const events = useMemo(() => filterEvents(eventsCol.items, { q, today, cat, clubs: clubsCol.items, mine: false }).filter((e) => !mine || e.going || waitlist[e.id]), [eventsCol.items, q, today, cat, clubsCol.items, mine, waitlist]);
  const pendingClubs = useMemo(() => (mine ? filterClubs(clubsCol.items.filter((c) => !c.joined && requests[c.id]), { q, cat, leaders }) : []), [mine, clubsCol.items, requests, q, cat, leaders]);
  const myProposals = useMemo(() => fbCol.items.filter((f) => proposals.includes(f.id)).sort((a, b) => b.date.localeCompare(a.date)), [fbCol.items, proposals]);
  const clubName = (id?: string) => clubsCol.items.find((c) => c.id === id)?.name;

  const showClubs = tab !== "events";
  const showEvents = tab !== "clubs";
  const nothing = (showClubs ? clubs.length + pendingClubs.length : 0) + (showEvents ? events.length : 0) === 0;

  const send = (f: { name: string; cat: ClubCategory; about: string; when: string }) => {
    const id = demoId("fb");
    const label = t(CATEGORY_LABEL[f.cat]);
    fbCol.add({
      id,
      from: me,
      role: "student",
      kind: "idea",
      title: t({ ru: `Новый кружок: ${f.name}`, uz: `Yangi to'garak: ${f.name}` }),
      text: `${f.about}\n${t({ ru: "Направление", uz: "Yo'nalish" })}: ${label}${f.when ? `\n${t({ ru: "Удобное время", uz: "Qulay vaqt" })}: ${f.when}` : ""}`,
      date: today,
      status: "new",
    });
    setProposals((p) => [id, ...p]);
    setSuggest(false);
    setSent(true);
  };

  const eventsBlock = showEvents && events.length > 0 && (
    <section className="mb-7">
      <h2 className="mb-2 px-1 text-[16px] font-bold text-ink">{mine ? t({ ru: "Мои мероприятия", uz: "Mening tadbirlarim" }) : t({ ru: "Ближайшие события", uz: "Yaqin tadbirlar" })}</h2>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {events.map((e) => {
          const name = clubName(e.clubId);
          return (
            <li key={e.id}>
              <EventCard ev={e} href={`${app}/event/${e.id}`} waiting={!e.going ? waitlist[e.id]?.pos : undefined} clubName={name ? t(name) : undefined} />
            </li>
          );
        })}
      </ul>
    </section>
  );

  const clubsBlock = showClubs && clubs.length + pendingClubs.length > 0 && (
    <section className="mb-7">
      <h2 className="mb-2 px-1 text-[16px] font-bold text-ink">{mine ? t({ ru: "Мои кружки", uz: "Mening to'garaklarim" }) : t({ ru: "Кружки", uz: "To'garaklar" })}</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[...clubs, ...pendingClubs].map((c) => (
          <li key={c.id}>
            <ClubCard club={c} leader={leaders[c.leaderId]} pending={!c.joined && !!requests[c.id]} href={`${app}/${c.id}`} />
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <>
      <PageTitle
        actions={
          <button type="button" className="btn btn-sec" onClick={() => setSuggest(true)}>
            <I.Plus size={18} />
            {t({ ru: "Предложить кружок", uz: "To'garak taklif qilish" })}
          </button>
        }
      >
        {t({ ru: "Кружки и события", uz: "To'garaklar va tadbirlar" })}
      </PageTitle>

      {sent && (
        <div className="mb-4 flex items-start gap-2 rounded-field bg-good-soft px-3.5 py-3 text-[14px] text-good" role="status">
          <I.CheckCircle size={18} className="mt-0.5 flex-none" />
          <span className="flex-1">{t({ ru: "Предложение отправлено. Ответ администрации появится во вкладке «Мои».", uz: "Taklif yuborildi. Ma'muriyat javobi «Meniki» bo'limida paydo bo'ladi." })}</span>
          <button type="button" onClick={() => setSent(false)} className="-m-1 flex h-8 w-8 flex-none items-center justify-center rounded-btn" aria-label={t({ ru: "Скрыть", uz: "Yashirish" })}>
            <I.Close size={16} />
          </button>
        </div>
      )}

      <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="tabs-row" role="tablist">
          {FEED_TABS.map((x) => (
            <button
              key={x}
              type="button"
              role="tab"
              aria-selected={tab === x}
              className="tab min-h-10"
              onClick={() => {
                setTab(x);
                sync({ tab: x });
              }}
            >
              {t(TAB_LABEL[x])}
            </button>
          ))}
        </div>
        <label className="relative block lg:ml-auto lg:w-[320px]">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <I.Search size={18} />
          </span>
          <input
            type="search"
            className="field !pl-10"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              sync({ q: e.target.value });
            }}
            placeholder={t({ ru: "Кружок, событие, учитель", uz: "To'garak, tadbir, o'qituvchi" })}
            aria-label={t({ ru: "Поиск", uz: "Qidiruv" })}
          />
        </label>
      </div>
      <div className="tabs-row mb-5" aria-label={t({ ru: "Направления", uz: "Yo'nalishlar" })}>
        <button type="button" aria-pressed={!cat} onClick={() => (setCat(null), sync({ cat: null }))} className={pill(!cat)}>
          {t({ ru: "Все направления", uz: "Barcha yo'nalishlar" })}
        </button>
        {CATEGORIES.map((c) => (
          <button key={c} type="button" aria-pressed={cat === c} onClick={() => (setCat(cat === c ? null : c), sync({ cat: cat === c ? null : c }))} className={pill(cat === c)}>
            {t(CATEGORY_LABEL[c])}
          </button>
        ))}
      </div>

      {mine ? (
        <>
          {clubsBlock}
          {eventsBlock}
        </>
      ) : (
        <>
          {eventsBlock}
          {clubsBlock}
        </>
      )}

      {nothing && (
        <div className="card card-pad mb-7 text-center">
          <p className="text-[15px] text-ink-2">
            {mine && !q && !cat
              ? t({ ru: "Вы пока не записаны ни в один кружок и ни на одно событие.", uz: "Siz hali hech qaysi to'garak yoki tadbirga yozilmagansiz." })
              : t({ ru: "Ничего не нашлось. Попробуйте другой запрос или направление.", uz: "Hech narsa topilmadi. Boshqa so'rov yoki yo'nalishni sinab ko'ring." })}
          </p>
          {mine && !q && !cat ? (
            <button type="button" className="btn btn-sec mt-3" onClick={() => (setTab("all"), sync({ tab: "all" }))}>
              {t({ ru: "Смотреть все кружки", uz: "Barcha to'garaklarni ko'rish" })}
            </button>
          ) : (
            <button type="button" className="btn btn-sec mt-3" onClick={() => (setQ(""), setCat(null), sync({ q: "", cat: null }))}>
              {t({ ru: "Сбросить фильтры", uz: "Filtrlarni tozalash" })}
            </button>
          )}
        </div>
      )}

      {mine && myProposals.length > 0 && (
        <section className="mb-7">
          <h2 className="mb-2 px-1 text-[16px] font-bold text-ink">{t({ ru: "Мои предложения", uz: "Mening takliflarim" })}</h2>
          <ul className="flex flex-col gap-2">
            {myProposals.map((f) => (
              <li key={f.id} className="card flex flex-col gap-1.5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[15px] font-bold text-ink">{f.title}</span>
                  <StatusChip tone={FB_STATUS[f.status].tone}>{t(FB_STATUS[f.status].label)}</StatusChip>
                </div>
                <p className="whitespace-pre-wrap text-[13.5px] text-ink-2">{f.text}</p>
                {f.reply && (
                  <p className="rounded-field bg-surface-2 px-3 py-2 text-[13.5px] text-ink">
                    <span className="font-bold">{t({ ru: "Ответ школы: ", uz: "Maktab javobi: " })}</span>
                    {f.reply}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <SuggestClub open={suggest} onClose={() => setSuggest(false)} onSend={send} />
    </>
  );
}
