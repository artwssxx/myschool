"use client";

import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { addDays, todayTashkent, type Excuse, type ExcuseType } from "@/lib/data/helpers";
import { demoId, DEMO_KEYS, useDemoCollection } from "@/lib/demo-store";
import { fmtDay, type L } from "@/lib/i18n";

type Icon = (p: { size?: number }) => React.ReactNode;

export const EXCUSE_TYPES: { key: ExcuseType; label: L; icon: Icon; needsDoc: boolean; hint: L }[] = [
  { key: "illness", label: { ru: "Болезнь", uz: "Kasallik" }, icon: I.Activity, needsDoc: true, hint: { ru: "Нужна справка от врача (форма 095/у)", uz: "Shifokor ma'lumotnomasi kerak (095/u shakli)" } },
  { key: "family", label: { ru: "Семейные обстоятельства", uz: "Oilaviy sabablar" }, icon: I.Users, needsDoc: false, hint: { ru: "Коротко объясните причину", uz: "Sababni qisqacha tushuntiring" } },
  { key: "olympiad", label: { ru: "Олимпиада", uz: "Olimpiada" }, icon: I.Trophy, needsDoc: true, hint: { ru: "Приложите приглашение или вызов", uz: "Taklifnoma yoki chaqiruvni biriktiring" } },
  { key: "sport", label: { ru: "Соревнования", uz: "Musobaqa" }, icon: I.Award, needsDoc: false, hint: { ru: "Укажите, какие соревнования", uz: "Qaysi musobaqa ekanini yozing" } },
  { key: "other", label: { ru: "Другое", uz: "Boshqa" }, icon: I.FileText, needsDoc: false, hint: { ru: "Опишите причину подробно", uz: "Sababni batafsil yozing" } },
];

export const EXCUSE_STATUS: Record<Excuse["status"], { label: L; tone: string }> = {
  pending: { label: { ru: "На рассмотрении", uz: "Ko'rib chiqilmoqda" }, tone: "bg-warn-soft text-warn" },
  approved: { label: { ru: "Одобрена", uz: "Tasdiqlangan" }, tone: "bg-good-soft text-good" },
  rejected: { label: { ru: "Отклонена", uz: "Rad etilgan" }, tone: "bg-bad-soft text-bad" },
  cancelled: { label: { ru: "Отменена", uz: "Bekor qilingan" }, tone: "bg-surface-2 text-muted ring-1 ring-inset ring-line" },
};

const BY_LABEL: Record<Excuse["by"], L> = {
  student: { ru: "ученик", uz: "o'quvchi" },
  parent: { ru: "родитель", uz: "ota-ona" },
  curator: { ru: "классный руководитель", uz: "sinf rahbari" },
};

/** «12 декабря» или «12–14 декабря». */
function rangeLabel(lang: "ru" | "uz", from: string, to: string): string {
  if (from === to) return fmtDay(lang, from);
  if (from.slice(0, 7) === to.slice(0, 7)) return `${Number(from.slice(8))}–${fmtDay(lang, to)}`;
  return `${fmtDay(lang, from)} – ${fmtDay(lang, to)}`;
}

// Справки ученика или родителя: список со статусами, новая справка (тип, даты, весь день или уроки,
// пояснение, файл-имя), переписка с классным руководителем, отмена. Данные —
// useDemoCollection(DEMO_KEYS.excuses, seed): классный руководитель решает на том же ключе.
// Необязательные: today (по умолчанию — сегодня по Ташкенту), periods — сколько уроков в дне,
// curatorName — имя классного руководителя для подписи.
export default function ExcuseCenter({
  studentId,
  by,
  seed,
  today: todayProp,
  periods = 7,
  curatorName,
  initial,
}: {
  studentId: string;
  by: "student" | "parent";
  seed: Excuse[];
  today?: string;
  periods?: number;
  curatorName?: string;
  /** Открыть форму сразу, с датами и уроками (например, из пропуска в посещаемости). */
  initial?: { from: string; to?: string; periods?: number[] };
}) {
  const t = useT();
  const { lang } = useSchool();
  const today = todayProp ?? todayTashkent();
  const col = useDemoCollection<Excuse>(DEMO_KEYS.excuses, seed);
  const [form, setForm] = useState(!!initial);
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const [flash, setFlash] = useState<string | null>(null);

  const mine = useMemo(
    () =>
      col.items
        .filter((e) => e.studentId === studentId)
        .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || b.createdAt.localeCompare(a.createdAt) || b.from.localeCompare(a.from) || a.id.localeCompare(b.id)),
    [col.items, studentId],
  );
  const pending = mine.filter((e) => e.status === "pending").length;
  const list = filter === "pending" ? mine.filter((e) => e.status === "pending") : filter === "done" ? mine.filter((e) => e.status !== "pending") : mine;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="tabs-row" role="group" aria-label={t({ ru: "Фильтр справок", uz: "Arizalar filtri" })}>
          {(
            [
              ["all", { ru: "Все", uz: "Barchasi" }, mine.length],
              ["pending", { ru: "На рассмотрении", uz: "Ko'rib chiqilmoqda" }, pending],
              ["done", { ru: "Решённые", uz: "Hal qilingan" }, mine.length - pending],
            ] as const
          ).map(([k, label, n]) => (
            <button key={k} type="button" className="tab" aria-selected={filter === k} onClick={() => setFilter(k)}>
              {t(label)} <span className="ml-1 tabular-nums opacity-70">{n}</span>
            </button>
          ))}
        </div>
        {!form && (
          <button type="button" className="btn btn-pri" onClick={() => { setForm(true); setFlash(null); }}>
            <I.Plus size={17} />
            {t({ ru: "Новая справка", uz: "Yangi ariza" })}
          </button>
        )}
      </div>

      {flash && (
        <div className="flex items-center gap-2 rounded-card bg-good-soft px-4 py-3 text-[14px] font-semibold text-good" role="status">
          <I.CheckCircle size={18} />
          {flash}
        </div>
      )}

      {form && (
        <NewExcuse
          today={today}
          periods={periods}
          curatorName={curatorName}
          initial={initial}
          onCancel={() => setForm(false)}
          onSubmit={(e) => {
            col.add({ ...e, id: demoId("ex"), studentId, status: "pending", createdAt: today, by, thread: [] });
            setForm(false);
            setFilter("all");
            setFlash(t({ ru: "Справка отправлена классному руководителю", uz: "Ariza sinf rahbariga yuborildi" }));
          }}
        />
      )}

      {list.length ? (
        <ul className="flex flex-col gap-3">
          {list.map((e) => (
            <ExcuseItem key={e.id} e={e} by={by} lang={lang} curatorName={curatorName} onUpdate={(patch) => col.update(e.id, patch)} today={today} />
          ))}
        </ul>
      ) : (
        <section className="card card-pad">
          <div className="flex flex-col items-start gap-2 py-1 text-[15px] text-muted">
            <I.FileText size={22} />
            {filter === "pending" ? t({ ru: "Справок на рассмотрении нет", uz: "Ko'rib chiqilayotgan arizalar yo'q" }) : t({ ru: "Справок пока нет. Если пропускаете уроки по уважительной причине — подайте справку, и пропуск не будет считаться прогулом.", uz: "Hozircha arizalar yo'q. Darsni uzrli sabab bilan qoldirsangiz — ariza bering, shunda dars sababsiz hisoblanmaydi." })}
          </div>
        </section>
      )}
    </div>
  );
}

function ExcuseItem({ e, by, lang, curatorName, onUpdate, today }: { e: Excuse; by: "student" | "parent"; lang: "ru" | "uz"; curatorName?: string; onUpdate: (p: Partial<Excuse>) => void; today: string }) {
  const t = useT();
  const type = EXCUSE_TYPES.find((x) => x.key === e.type) ?? EXCUSE_TYPES[4];
  const st = EXCUSE_STATUS[e.status];
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [confirm, setConfirm] = useState(false);
  const who = (f: Excuse["thread"][number]["from"]) => (f === by ? t({ ru: "Вы", uz: "Siz" }) : f === "curator" ? curatorName ?? t({ ru: "Классный руководитель", uz: "Sinf rahbari" }) : t(BY_LABEL[f]).replace(/^./, (c) => c.toUpperCase()));
  return (
    <li className="card card-pad">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-chip bg-acc-soft text-acc-text">
          <type.icon size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[16px] font-bold text-ink">{t(type.label)}</span>
            <span className={`chip ${st.tone}`}>{t(st.label)}</span>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[14px] text-ink-2">
            <span className="inline-flex items-center gap-1.5"><I.Calendar size={15} />{rangeLabel(lang, e.from, e.to)}</span>
            <span>{e.periods?.length ? t({ ru: `уроки: ${e.periods.join(", ")}`, uz: `darslar: ${e.periods.join(", ")}` }) : t({ ru: "весь день", uz: "kun bo'yi" })}</span>
          </div>
        </div>
      </div>
      <p className="mt-3 whitespace-pre-line text-[15px] text-ink [overflow-wrap:anywhere]">{e.details}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-muted">
        {e.document && <span className="chip max-w-full bg-surface-2 text-ink-2"><I.FileText size={13} /><span className="truncate">{e.document}</span></span>}
        <span>{t({ ru: `Подал(а): ${BY_LABEL[e.by].ru}, ${fmtDay("ru", e.createdAt)}`, uz: `Topshirgan: ${BY_LABEL[e.by].uz}, ${fmtDay("uz", e.createdAt)}` })}</span>
      </div>
      {e.decisionComment && (
        <div className={`mt-3 rounded-field px-3.5 py-2.5 text-[14px] ${e.status === "rejected" ? "bg-bad-soft text-bad" : "bg-surface-2 text-ink-2"}`}>
          <span className="font-bold">{curatorName ?? t({ ru: "Классный руководитель", uz: "Sinf rahbari" })}: </span>
          {e.decisionComment}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-ghost px-3" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <I.Mail size={16} />
          {t({ ru: "Переписка", uz: "Yozishma" })}
          {e.thread.length > 0 && <span className="tabular-nums text-muted">{e.thread.length}</span>}
          <I.ChevronDown size={15} className={open ? "rotate-180" : ""} />
        </button>
        {e.status === "pending" && e.by === by && !confirm && (
          <button type="button" className="btn btn-ghost px-3 text-bad" onClick={() => setConfirm(true)}>
            <I.Close size={16} />
            {t({ ru: "Отменить справку", uz: "Arizani bekor qilish" })}
          </button>
        )}
        {confirm && (
          <span className="flex flex-wrap items-center gap-2 rounded-btn bg-bad-soft px-3 py-1.5 text-[14px] text-bad">
            {t({ ru: "Отменить справку?", uz: "Ariza bekor qilinsinmi?" })}
            <button type="button" className="btn btn-sec min-h-9 px-3" onClick={() => { onUpdate({ status: "cancelled" }); setConfirm(false); }}>
              {t({ ru: "Да, отменить", uz: "Ha, bekor qilish" })}
            </button>
            <button type="button" className="btn btn-ghost min-h-9 px-3" onClick={() => setConfirm(false)}>
              {t({ ru: "Нет", uz: "Yo'q" })}
            </button>
          </span>
        )}
      </div>

      {open && (
        <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
          {e.thread.length ? (
            <ol className="flex flex-col gap-2">
              {e.thread.map((m, i) => (
                <li key={i} className={`max-w-[92%] rounded-field px-3.5 py-2.5 ${m.from === by ? "self-end bg-pri-soft" : "self-start bg-surface-2"}`}>
                  <div className="text-[12px] font-bold text-muted">{who(m.from)} · {fmtDay(lang, m.at)}</div>
                  <p className="text-[14px] text-ink [overflow-wrap:anywhere]">{m.text}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-[14px] text-muted">{t({ ru: "Сообщений пока нет. Можно задать вопрос классному руководителю.", uz: "Hozircha xabarlar yo'q. Sinf rahbariga savol berishingiz mumkin." })}</p>
          )}
          {e.status !== "cancelled" && (
            <form
              className="flex gap-2"
              onSubmit={(ev) => {
                ev.preventDefault();
                if (!msg.trim()) return;
                onUpdate({ thread: [...e.thread, { from: by, text: msg.trim(), at: today }] });
                setMsg("");
              }}
            >
              <label className="sr-only" htmlFor={`ex-msg-${e.id}`}>{t({ ru: "Сообщение", uz: "Xabar" })}</label>
              <input id={`ex-msg-${e.id}`} className="field min-w-0 flex-1" value={msg} onChange={(ev) => setMsg(ev.target.value)} placeholder={t({ ru: "Написать классному руководителю…", uz: "Sinf rahbariga yozish…" })} />
              <button type="submit" className="btn btn-pri w-[44px] flex-none px-0" disabled={!msg.trim()} aria-label={t({ ru: "Отправить", uz: "Yuborish" })}>
                <I.Send size={17} />
              </button>
            </form>
          )}
        </div>
      )}
    </li>
  );
}

function NewExcuse({
  today,
  periods,
  curatorName,
  initial,
  onCancel,
  onSubmit,
}: {
  today: string;
  periods: number;
  curatorName?: string;
  initial?: { from: string; to?: string; periods?: number[] };
  onCancel: () => void;
  onSubmit: (e: Pick<Excuse, "type" | "from" | "to" | "periods" | "details" | "document">) => void;
}) {
  const t = useT();
  const [type, setType] = useState<ExcuseType>("illness");
  const [from, setFrom] = useState(initial?.from ?? today);
  const [to, setTo] = useState(initial?.to ?? initial?.from ?? today);
  const [whole, setWhole] = useState(!initial?.periods?.length);
  const [sel, setSel] = useState<number[]>(initial?.periods ?? []);
  const [details, setDetails] = useState("");
  const [doc, setDoc] = useState("");
  const [tried, setTried] = useState(false);
  const meta = EXCUSE_TYPES.find((x) => x.key === type)!;
  const errors = {
    dates: !from || !to || to < from ? t({ ru: "Дата «по» не может быть раньше даты «с»", uz: "«Gacha» sanasi «dan» sanasidan oldin bo'lishi mumkin emas" }) : from < addDays(today, -30) ? t({ ru: "Справку можно подать не позже чем через 30 дней", uz: "Arizani 30 kundan kechiktirmay berish mumkin" }) : null,
    lessons: !whole && !sel.length ? t({ ru: "Отметьте уроки или выберите «весь день»", uz: "Darslarni belgilang yoki «kun bo'yi»ni tanlang" }) : null,
    details: !details.trim() ? t({ ru: "Напишите пояснение", uz: "Izoh yozing" }) : null,
    doc: meta.needsDoc && !doc ? t({ ru: "Для этого типа нужен документ", uz: "Bu tur uchun hujjat kerak" }) : null,
  };
  const bad = Object.values(errors).some(Boolean);
  const err = (k: keyof typeof errors) => tried && errors[k] && <span className="text-[13px] font-semibold text-bad">{errors[k]}</span>;

  return (
    <form
      className="card card-pad flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (bad) return;
        onSubmit({ type, from, to, periods: whole ? undefined : [...sel].sort((a, b) => a - b), details: details.trim(), document: doc || undefined });
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="h-display text-[22px]">{t({ ru: "Новая справка", uz: "Yangi ariza" })}</h2>
          <p className="mt-1 text-[14px] text-muted">
            {curatorName
              ? t({ ru: `Её рассмотрит классный руководитель — ${curatorName}`, uz: `Uni sinf rahbari — ${curatorName} ko'rib chiqadi` })
              : t({ ru: "Её рассмотрит классный руководитель", uz: "Uni sinf rahbari ko'rib chiqadi" })}
          </p>
        </div>
        <button type="button" onClick={onCancel} className="flex h-10 w-10 flex-none items-center justify-center rounded-btn border border-line-2 text-ink-2 hover:bg-surface-2" aria-label={t({ ru: "Закрыть", uz: "Yopish" })}>
          <I.Close size={18} />
        </button>
      </div>

      <fieldset>
        <legend className="mb-2 text-[13px] font-bold text-ink-2">{t({ ru: "Причина", uz: "Sabab" })}</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {EXCUSE_TYPES.map((x) => (
            <label key={x.key} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-field border px-3 py-2 ${type === x.key ? "border-pri bg-pri-soft" : "border-line-2 hover:bg-surface-2"}`}>
              <input type="radio" name="excuse-type" value={x.key} checked={type === x.key} onChange={() => setType(x.key)} className="sr-only" />
              <span className={type === x.key ? "text-pri-text" : "text-muted"}><x.icon size={18} /></span>
              <span className="min-w-0 flex-1 text-[14px] font-semibold text-ink">{t(x.label)}</span>
              {x.needsDoc && <span className="chip bg-surface-2 text-ink-2">{t({ ru: "с документом", uz: "hujjat bilan" })}</span>}
            </label>
          ))}
        </div>
        <p className="mt-2 text-[13px] text-muted">{t(meta.hint)}</p>
      </fieldset>

      <div className="grid grid-cols-2 gap-3 sm:max-w-[420px]">
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-bold text-ink-2">{t({ ru: "С", uz: "Dan" })}</span>
          <input type="date" className="field" value={from} onChange={(e) => { setFrom(e.target.value); if (to < e.target.value) setTo(e.target.value); }} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-bold text-ink-2">{t({ ru: "По", uz: "Gacha" })}</span>
          <input type="date" className="field" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>
      {err("dates")}

      <fieldset>
        <legend className="mb-2 text-[13px] font-bold text-ink-2">{t({ ru: "Какие уроки", uz: "Qaysi darslar" })}</legend>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="tab border-line-2" aria-selected={whole} onClick={() => setWhole(true)}>{t({ ru: "Весь день", uz: "Kun bo'yi" })}</button>
          <button type="button" className="tab border-line-2" aria-selected={!whole} onClick={() => setWhole(false)}>{t({ ru: "Отдельные уроки", uz: "Alohida darslar" })}</button>
        </div>
        {!whole && (
          <div className="mt-3 flex flex-wrap gap-2">
            {Array.from({ length: periods }, (_, i) => i + 1).map((p) => {
              const on = sel.includes(p);
              return (
                <label key={p} className={`flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-btn border px-3 text-[15px] font-extrabold tabular-nums ${on ? "border-transparent bg-ink text-surface" : "border-line-2 text-ink-2 hover:bg-surface-2"}`}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => setSel(on ? sel.filter((x) => x !== p) : [...sel, p])} />
                  <span aria-hidden="true">{p}</span>
                  <span className="sr-only">{t({ ru: `${p}-й урок`, uz: `${p}-dars` })}</span>
                </label>
              );
            })}
          </div>
        )}
        {err("lessons")}
      </fieldset>

      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold text-ink-2">{t({ ru: "Пояснение", uz: "Izoh" })}</span>
        <textarea className="field min-h-[100px]" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={600} placeholder={t(meta.hint)} />
        {err("details")}
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold text-ink-2">
          {t({ ru: "Документ", uz: "Hujjat" })} {!meta.needsDoc && <span className="font-semibold text-muted">{t({ ru: "(необязательно)", uz: "(ixtiyoriy)" })}</span>}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <label className="btn btn-sec cursor-pointer">
            <I.Upload size={16} />
            {doc ? t({ ru: "Заменить файл", uz: "Faylni almashtirish" }) : t({ ru: "Выбрать файл", uz: "Fayl tanlash" })}
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,.heic" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setDoc(f.name); e.target.value = ""; }} />
          </label>
          {doc && (
            <span className="chip max-w-full bg-surface-2 text-ink-2">
              <I.FileText size={13} />
              <span className="truncate">{doc}</span>
              <button type="button" className="-mr-1 flex h-6 w-6 items-center justify-center rounded-full hover:bg-surface" onClick={() => setDoc("")} aria-label={t({ ru: "Убрать файл", uz: "Faylni olib tashlash" })}>
                <I.Close size={12} />
              </button>
            </span>
          )}
        </div>
        {err("doc")}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
        <span className="mr-auto text-[12.5px] text-muted">{t({ ru: "Демо: сохраняется в этом браузере, файл не загружается.", uz: "Demo: shu brauzerda saqlanadi, fayl yuklanmaydi." })}</span>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>{t({ ru: "Отмена", uz: "Bekor qilish" })}</button>
        <button type="submit" className="btn btn-pri">
          <I.Send size={16} />
          {t({ ru: "Отправить", uz: "Yuborish" })}
        </button>
      </div>
    </form>
  );
}
