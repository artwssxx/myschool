"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { demoId } from "@/lib/demo-store";
import type { Excuse, ExcuseType } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";
import { commentRequired, decide, EXCUSE_STATUS_LABEL, EXCUSE_TYPE_LABEL, EXCUSE_TYPES, excuseDays, needsDocument, releaseErrors, releaseExcuse, reply, splitExcuses, type ExcuseDecision, type ReleaseInput } from "@/lib/staff/excuses";
import { fmtDayWd, fmtRange } from "@/lib/staff/format";
import { DemoNote, EmptyNote, Pill, type Tone } from "./bits";
import { useExcuses } from "./store";

// Справки класса для классного руководителя: решения с комментарием, переписка, освобождение ученика.

const STATUS_TONE: Record<Excuse["status"], Tone> = { pending: "warn", approved: "good", rejected: "bad", cancelled: "muted" };
const BY: Record<Excuse["by"], L> = {
  student: { ru: "подал ученик", uz: "o'quvchi yubordi" },
  parent: { ru: "подал родитель", uz: "ota-ona yubordi" },
  curator: { ru: "освобождение от классного руководителя", uz: "sinf rahbari ozod qilgan" },
};
const WHO: Record<Excuse["thread"][number]["from"], L> = {
  student: { ru: "Ученик", uz: "O'quvchi" },
  parent: { ru: "Родитель", uz: "Ota-ona" },
  curator: { ru: "Вы", uz: "Siz" },
};

export default function ExcusesDesk({ seed, students, today, periods, tab, release }: { seed: Excuse[]; students: { id: string; name: string }[]; today: string; periods: number; tab: "pending" | "resolved"; release: string | null }) {
  const { base, lang } = useSchool();
  const t = useT();
  const col = useExcuses(seed);
  const ids = new Set(students.map((s) => s.id));
  const name = (id: string) => students.find((s) => s.id === id)?.name ?? id;
  const { pending, resolved } = splitExcuses(col.items.filter((e) => ids.has(e.studentId)));
  const list = tab === "pending" ? pending : resolved;
  const [form, setForm] = useState(!!release);
  const [flash, setFlash] = useState<string | null>(null);
  const href = (tb: "pending" | "resolved") => `${base}/staff/class/excuses${tb === "resolved" ? "?tab=resolved" : ""}`;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="tabs-row" aria-label={t({ ru: "Справки", uz: "Arizalar" })}>
          <Link href={href("pending")} aria-current={tab === "pending" ? "page" : undefined} className="tab" scroll={false}>
            {t({ ru: "На рассмотрении", uz: "Ko'rib chiqilmoqda" })}
            {pending.length > 0 && <span className="ml-1.5 rounded-full bg-warn-soft px-1.5 text-[12px] font-extrabold tabular-nums text-warn">{pending.length}</span>}
          </Link>
          <Link href={href("resolved")} aria-current={tab === "resolved" ? "page" : undefined} className="tab" scroll={false}>
            {t({ ru: "Решённые", uz: "Hal qilingan" })} <span className="ml-1 tabular-nums opacity-70">{resolved.length}</span>
          </Link>
        </nav>
        {!form && (
          <button type="button" className="btn btn-pri" onClick={() => setForm(true)}>
            <I.Plus size={18} />
            {t({ ru: "Освободить ученика", uz: "O'quvchini ozod qilish" })}
          </button>
        )}
      </div>

      {flash && (
        <p role="status" className="flex items-center gap-2 rounded-btn bg-good-soft px-3 py-2 text-[14px] font-semibold text-good">
          <I.CheckCircle size={17} />
          {flash}
        </p>
      )}

      {form && (
        <ReleaseForm
          students={students}
          today={today}
          periods={periods}
          initialStudent={release ?? ""}
          onSave={(inp) => {
            col.add(releaseExcuse(inp, demoId("ex"), today));
            setForm(false);
            setFlash(t({ ru: `${name(inp.studentId)} освобождён(а): пропуски в эти дни — уважительные.`, uz: `${name(inp.studentId)} ozod qilindi: bu kunlardagi qoldirishlar — sababli.` }));
          }}
          onCancel={() => setForm(false)}
        />
      )}

      {!col.ready ? (
        <div className="card card-pad text-muted">{t({ ru: "Загрузка…", uz: "Yuklanmoqda…" })}</div>
      ) : list.length === 0 ? (
        <div className="card card-pad">
          <EmptyNote title={tab === "pending" ? t({ ru: "Новых справок нет", uz: "Yangi arizalar yo'q" }) : t({ ru: "Решённых справок пока нет", uz: "Hali hal qilingan arizalar yo'q" })}>
            {tab === "pending" ? t({ ru: "Когда ученик или родитель подаст справку, она появится здесь, а вам придёт уведомление.", uz: "O'quvchi yoki ota-ona ariza yuborganda, u shu yerda paydo bo'ladi va sizga bildirishnoma keladi." }) : null}
          </EmptyNote>
        </div>
      ) : (
        <ul className="grid gap-3">
          {list.map((e) => (
            <ExcuseCard
              key={e.id}
              e={e}
              name={name(e.studentId)}
              today={today}
              onPatch={(p, msg) => {
                col.update(e.id, p);
                if (msg) setFlash(msg);
              }}
            />
          ))}
        </ul>
      )}
      <DemoNote lang={lang}>{t({ ru: "Демо: решения сохраняются в этом браузере; ученик и родитель видят статус и комментарий в своих кабинетах.", uz: "Demo: qarorlar shu brauzerda saqlanadi; o'quvchi va ota-ona holat va izohni o'z kabinetlarida ko'radi." })}</DemoNote>
    </div>
  );
}

function ExcuseCard({ e, name, today, onPatch }: { e: Excuse; name: string; today: string; onPatch: (p: Partial<Excuse>, flash?: string) => void }) {
  const { lang } = useSchool();
  const t = useT();
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const days = excuseDays(e);
  const missingDoc = needsDocument(e.type) && !e.document;

  const act = (d: ExcuseDecision) => {
    const p = decide(e, d, text, today);
    if (!p) {
      setErr(commentRequired(d) ? t({ ru: "Напишите комментарий — ученик и родитель увидят причину.", uz: "Izoh yozing — o'quvchi va ota-ona sababni ko'radi." }) : t({ ru: "Это действие сейчас недоступно.", uz: "Bu amal hozir mavjud emas." }));
      return;
    }
    setErr(null);
    setText("");
    onPatch(p, d === "approve" ? t({ ru: `Справка ${name} одобрена: пропуски стали уважительными.`, uz: `${name} arizasi tasdiqlandi: qoldirishlar sababli bo'ldi.` }) : d === "reject" ? t({ ru: `Справка ${name} отклонена.`, uz: `${name} arizasi rad etildi.` }) : t({ ru: `Справка ${name} отозвана.`, uz: `${name} arizasi bekor qilindi.` }));
  };
  const send = () => {
    const p = reply(e, text, today);
    if (!p) {
      setErr(t({ ru: "Напишите сообщение.", uz: "Xabar yozing." }));
      return;
    }
    setErr(null);
    setText("");
    onPatch(p);
  };

  return (
    <li className="card overflow-hidden">
      <div className="grid gap-2 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[16px] font-bold">{name}</div>
            <div className="text-[13px] text-muted">
              {t(BY[e.by])} · {fmtDayWd(lang, e.createdAt, true)}
            </div>
          </div>
          <Pill tone={STATUS_TONE[e.status]}>{t(EXCUSE_STATUS_LABEL[e.status])}</Pill>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Pill tone="pri">{t(EXCUSE_TYPE_LABEL[e.type])}</Pill>
          <Pill tone="muted" icon={I.Calendar}>
            {fmtRange(lang, e.from, e.to)}
            {days > 1 ? ` · ${t({ ru: `${days} дн.`, uz: `${days} kun` })}` : ""}
          </Pill>
          <Pill tone="muted">{e.periods?.length ? t({ ru: `уроки: ${e.periods.join(", ")}`, uz: `darslar: ${e.periods.join(", ")}` }) : t({ ru: "весь день", uz: "butun kun" })}</Pill>
          {e.document ? (
            <Pill tone="muted" icon={I.FileText} title={t({ ru: "Файл (демо — без загрузки)", uz: "Fayl (demo — yuklab olinmaydi)" })}>
              {e.document}
            </Pill>
          ) : (
            missingDoc && <Pill tone="warn" icon={I.Alert}>{t({ ru: "нет документа", uz: "hujjat yo'q" })}</Pill>
          )}
        </div>
        {e.details && <p className="text-[14.5px] [overflow-wrap:anywhere]">{e.details}</p>}
        {e.decisionComment && e.status !== "pending" && (
          <p className="text-[13.5px] text-muted">
            {t({ ru: "Комментарий к решению", uz: "Qarorga izoh" })}: «{e.decisionComment}»
          </p>
        )}
      </div>

      {e.thread.length > 0 && (
        <ul className="grid gap-1.5 border-t border-line bg-surface-2 px-4 py-3">
          {e.thread.map((m, i) => (
            <li key={i} className={`max-w-[85%] rounded-btn px-3 py-2 text-[14px] ${m.from === "curator" ? "justify-self-end bg-pri-soft text-ink" : "justify-self-start bg-surface"}`}>
              <div className="text-[11.5px] font-bold text-muted">
                {t(WHO[m.from])} · {fmtDayWd(lang, m.at, true)}
              </div>
              <div className="[overflow-wrap:anywhere]">{m.text}</div>
            </li>
          ))}
        </ul>
      )}

      {e.status !== "cancelled" && (
        <div className="grid gap-2 border-t border-line p-4">
          <textarea className="field min-h-[64px] py-2 text-[14px]" value={text} maxLength={1000} onChange={(ev) => setText(ev.target.value)} placeholder={t({ ru: "Комментарий к решению или вопрос ученику", uz: "Qarorga izoh yoki o'quvchiga savol" })} aria-label={t({ ru: "Комментарий", uz: "Izoh" })} />
          {err && (
            <p role="alert" className="text-[13px] font-semibold text-bad">
              {err}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {(e.status === "pending" || e.status === "rejected") && (
              <button type="button" className="btn btn-pri" onClick={() => act("approve")}>
                <I.Check size={17} />
                {t({ ru: "Одобрить", uz: "Tasdiqlash" })}
              </button>
            )}
            {e.status === "pending" && (
              <button type="button" className="btn btn-sec text-bad" onClick={() => act("reject")}>
                <I.Close size={17} />
                {t({ ru: "Отклонить", uz: "Rad etish" })}
              </button>
            )}
            {e.status === "approved" && (
              <button type="button" className="btn btn-sec text-bad" onClick={() => act("revoke")}>
                <I.Repeat size={17} />
                {t({ ru: "Отозвать", uz: "Bekor qilish" })}
              </button>
            )}
            <button type="button" className="btn btn-ghost" onClick={send}>
              <I.Send size={17} />
              {t({ ru: "Ответить", uz: "Javob berish" })}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function ReleaseForm({ students, today, periods, initialStudent, onSave, onCancel }: { students: { id: string; name: string }[]; today: string; periods: number; initialStudent: string; onSave: (x: ReleaseInput) => void; onCancel: () => void }) {
  const t = useT();
  const [x, setX] = useState<ReleaseInput>({ studentId: initialStudent, type: "family", from: today, to: today, periods: [], reason: "" });
  const [whole, setWhole] = useState(true);
  const [tried, setTried] = useState(false);
  const input = { ...x, periods: whole ? [] : x.periods };
  const errors = releaseErrors(input);
  const noPeriods = !whole && x.periods.length === 0;
  const set = (p: Partial<ReleaseInput>) => setX((c) => ({ ...c, ...p }));
  const label = "grid gap-1 text-[12.5px] font-bold uppercase tracking-wider text-muted";
  const field = "field text-[15px] font-semibold normal-case tracking-normal text-ink";

  return (
    <form
      className="card card-pad grid gap-3"
      onSubmit={(ev) => {
        ev.preventDefault();
        setTried(true);
        if (!errors.length && !noPeriods) onSave(input);
      }}
    >
      <div>
        <h2 className="text-[16px] font-bold">{t({ ru: "Освободить ученика", uz: "O'quvchini ozod qilish" })}</h2>
        <p className="text-[13.5px] text-muted">{t({ ru: "Справка сразу одобрена: пропуски в эти дни считаются уважительными, учителя видят отметку в журнале.", uz: "Ariza darhol tasdiqlanadi: bu kunlardagi qoldirishlar sababli hisoblanadi, o'qituvchilar jurnalda belgini ko'radi." })}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>
          {t({ ru: "Ученик", uz: "O'quvchi" })}
          <select className={field} value={x.studentId} onChange={(e) => set({ studentId: e.target.value })}>
            <option value="">{t({ ru: "Выберите ученика", uz: "O'quvchini tanlang" })}</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          {t({ ru: "Причина", uz: "Sabab" })}
          <select className={field} value={x.type} onChange={(e) => set({ type: e.target.value as ExcuseType })}>
            {EXCUSE_TYPES.map((k) => (
              <option key={k} value={k}>
                {t(EXCUSE_TYPE_LABEL[k])}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          {t({ ru: "С", uz: "Dan" })}
          <input type="date" className={field} value={x.from} onChange={(e) => set({ from: e.target.value, to: x.to < e.target.value ? e.target.value : x.to })} />
        </label>
        <label className={label}>
          {t({ ru: "По", uz: "Gacha" })}
          <input type="date" className={field} value={x.to} min={x.from} onChange={(e) => set({ to: e.target.value })} />
        </label>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Уроки", uz: "Darslar" })}</legend>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={whole} onClick={() => setWhole(true)} className={`min-h-10 rounded-btn border px-3 text-[14px] font-bold ${whole ? "border-ink bg-ink text-surface" : "border-line text-ink-2"}`}>
            {t({ ru: "Весь день", uz: "Butun kun" })}
          </button>
          <button type="button" aria-pressed={!whole} onClick={() => setWhole(false)} className={`min-h-10 rounded-btn border px-3 text-[14px] font-bold ${!whole ? "border-ink bg-ink text-surface" : "border-line text-ink-2"}`}>
            {t({ ru: "Отдельные уроки", uz: "Alohida darslar" })}
          </button>
        </div>
        {!whole && (
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: periods }, (_, i) => i + 1).map((p) => {
              const on = x.periods.includes(p);
              return (
                <button key={p} type="button" aria-pressed={on} onClick={() => set({ periods: on ? x.periods.filter((q) => q !== p) : [...x.periods, p] })} className={`h-10 w-10 rounded-full text-[14px] font-extrabold tabular-nums ${on ? "bg-pri text-pri-ink" : "bg-surface-2 text-ink-2"}`}>
                  {p}
                </button>
              );
            })}
          </div>
        )}
      </fieldset>
      <label className={label}>
        {t({ ru: "Пояснение", uz: "Izoh" })}
        <textarea className={`${field} min-h-[64px] font-normal`} value={x.reason} maxLength={1000} onChange={(e) => set({ reason: e.target.value })} placeholder={t({ ru: "Например: городская олимпиада по математике", uz: "Masalan: shahar matematika olimpiadasi" })} />
      </label>
      {tried && (errors.length > 0 || noPeriods) && (
        <p role="alert" className="text-[13.5px] font-semibold text-bad">
          {[
            errors.includes("student") && t({ ru: "Выберите ученика", uz: "O'quvchini tanlang" }),
            errors.includes("dates") && t({ ru: "Проверьте даты", uz: "Sanalarni tekshiring" }),
            noPeriods && t({ ru: "Отметьте уроки", uz: "Darslarni belgilang" }),
            errors.includes("reason") && t({ ru: "Напишите пояснение", uz: "Izoh yozing" }),
          ]
            .filter(Boolean)
            .join(". ")}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-pri">
          <I.Check size={17} />
          {t({ ru: "Освободить", uz: "Ozod qilish" })}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          {t({ ru: "Отмена", uz: "Bekor qilish" })}
        </button>
      </div>
    </form>
  );
}
