"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { Dir } from "@/lib/admin/dir";
import { fmtDayWd, fmtRange, norm } from "@/lib/admin/format";
import { EXCUSE_STATUS, EXCUSE_TYPE } from "@/lib/admin/labels";
import type { Excuse } from "@/lib/data/helpers";
import { DEMO_KEYS, useDemoCollection } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import { CsvButton, Dialog, Field, Flash, Select, useAudit, useFlash, useUrlState } from "./client";
import { Badge, EmptyRow } from "./ui";

// Все справки школы с решениями. Общая коллекция DEMO_KEYS.excuses: решение видят ученик,
// родитель и классный руководитель. Обычно решает классный руководитель; администрация — при необходимости.

const BY: Record<Excuse["by"], L> = {
  student: { ru: "ученик", uz: "o'quvchi" },
  parent: { ru: "родитель", uz: "ota-ona" },
  curator: { ru: "кл. руководитель", uz: "sinf rahbari" },
};
const TONE = { pending: "warn", approved: "good", rejected: "bad", cancelled: "muted" } as const;

export default function ExcusesBoard({ seed, students, dir, classIds, root, initial }: { seed: Excuse[]; students: Record<string, { name: string; classId: string }>; dir: Dir; classIds: string[]; root: string; initial: { status: string; q: string; class: string; type: string } }) {
  const t = useT();
  const { lang } = useSchool();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const col = useDemoCollection<Excuse>(DEMO_KEYS.excuses, seed);
  const [f, setF] = useUrlState(initial);
  const [open, setOpen] = useState<Excuse | null>(null);
  const [limit, setLimit] = useState(30);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of col.items) m[e.status] = (m[e.status] ?? 0) + 1;
    return m;
  }, [col.items]);
  const q = norm(f.q);
  const list = col.items
    .filter((e) => !f.status || e.status === f.status)
    .filter((e) => !f.type || e.type === f.type)
    .filter((e) => !f.class || students[e.studentId]?.classId === f.class)
    .filter((e) => !q || norm(students[e.studentId]?.name ?? "").includes(q))
    .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || b.createdAt.localeCompare(a.createdAt));
  const cname = (sid: string) => t(dir.classes[students[sid]?.classId ?? ""]?.name ?? { ru: "", uz: "" });

  const csv = () => [
    [t({ ru: "Ученик", uz: "O'quvchi" }), t({ ru: "Класс", uz: "Sinf" }), t({ ru: "Причина", uz: "Sabab" }), t({ ru: "С", uz: "Dan" }), t({ ru: "По", uz: "Gacha" }), t({ ru: "Подал", uz: "Kim berdi" }), t({ ru: "Статус", uz: "Holat" }), t({ ru: "Комментарий", uz: "Izoh" })],
    ...list.map((e) => [students[e.studentId]?.name ?? e.studentId, cname(e.studentId), t(EXCUSE_TYPE[e.type]), e.from, e.to, t(BY[e.by]), t(EXCUSE_STATUS[e.status]), e.decisionComment ?? ""]),
  ];

  const decide = (e: Excuse, status: "approved" | "rejected", comment: string) => {
    col.update(e.id, { status, decisionComment: comment || undefined, thread: [...e.thread, ...(comment ? [{ from: "curator" as const, text: comment, at: new Date().toISOString().slice(0, 10) }] : [])] });
    const who = students[e.studentId]?.name ?? "";
    audit.write("excuses", status === "approved" ? { ru: `Справка одобрена: ${who}, ${EXCUSE_TYPE[e.type].ru.toLowerCase()}`, uz: `Ariza tasdiqlandi: ${who}, ${EXCUSE_TYPE[e.type].uz.toLowerCase()}` } : { ru: `Справка отклонена: ${who}`, uz: `Ariza rad etildi: ${who}` });
    show(status === "approved" ? t({ ru: "Справка одобрена", uz: "Ariza tasdiqlandi" }) : t({ ru: "Справка отклонена", uz: "Ariza rad etildi" }));
    setOpen(null);
  };

  return (
    <>
      <div className="tabs-row mb-3" role="tablist">
        {(["", "pending", "approved", "rejected"] as const).map((s) => (
          <button key={s || "all"} type="button" role="tab" aria-selected={f.status === s} className="tab" onClick={() => setF({ status: s })}>
            {s ? t(EXCUSE_STATUS[s]) : t({ ru: "Все", uz: "Barchasi" })}
            <span className="ml-1 tabular-nums opacity-70">{s ? (counts[s] ?? 0) : col.items.length}</span>
          </button>
        ))}
      </div>
      <div className="card card-pad mb-4 flex flex-wrap items-end gap-3">
        <label className="relative min-w-[13rem] flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <I.Search size={18} />
          </span>
          <input className="field pl-10" value={f.q} onChange={(e) => setF({ q: e.target.value })} placeholder={t({ ru: "Ученик", uz: "O'quvchi" })} aria-label={t({ ru: "Поиск по ученику", uz: "O'quvchi bo'yicha qidirish" })} />
        </label>
        <Select value={f.class} onChange={(v) => setF({ class: v })} ariaLabel={t({ ru: "Класс", uz: "Sinf" })} className="w-full sm:w-[10rem]">
          <option value="">{t({ ru: "Все классы", uz: "Barcha sinflar" })}</option>
          {classIds.map((c) => (
            <option key={c} value={c}>
              {t(dir.classes[c].name)}
            </option>
          ))}
        </Select>
        <Select value={f.type} onChange={(v) => setF({ type: v })} ariaLabel={t({ ru: "Причина", uz: "Sabab" })} className="w-full sm:w-[13rem]">
          <option value="">{t({ ru: "Любая причина", uz: "Istalgan sabab" })}</option>
          {(Object.keys(EXCUSE_TYPE) as Excuse["type"][]).map((k) => (
            <option key={k} value={k}>
              {t(EXCUSE_TYPE[k])}
            </option>
          ))}
        </Select>
        <CsvButton filename="excuses.csv" rows={csv} />
      </div>

      {list.length ? (
        <ul className="m-0 grid grid-cols-1 list-none gap-2.5 p-0">
          {list.slice(0, limit).map((e) => (
            <li key={e.id} className="card card-pad flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
              <div className="min-w-0 flex-1 basis-[16rem]">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`${root}/students/${e.studentId}`} className="font-semibold hover:underline">
                    {students[e.studentId]?.name ?? e.studentId}
                  </Link>
                  <span className="text-[13px] font-bold text-muted">{cname(e.studentId)}</span>
                </div>
                <div className="text-[13.5px] text-ink-2">
                  {t(EXCUSE_TYPE[e.type])} · {fmtRange(lang, e.from, e.to)}
                  {e.periods?.length ? t({ ru: ` · уроки ${e.periods.join(", ")}`, uz: ` · ${e.periods.join(", ")}-darslar` }) : ""}
                </div>
                <div className="truncate text-[12.5px] text-muted">
                  {t({ ru: "подал", uz: "berdi" })} {t(BY[e.by])}, {fmtDayWd(lang, e.createdAt, true)}
                  {e.document ? ` · ${e.document}` : ""}
                  {e.decisionComment ? ` · «${e.decisionComment}»` : ""}
                </div>
              </div>
              <Badge tone={TONE[e.status]}>{t(EXCUSE_STATUS[e.status])}</Badge>
              <button type="button" className={`btn h-10 ${e.status === "pending" ? "btn-pri" : "btn-sec"}`} onClick={() => setOpen(e)}>
                {e.status === "pending" ? t({ ru: "Рассмотреть", uz: "Ko'rib chiqish" }) : t({ ru: "Открыть", uz: "Ochish" })}
              </button>
            </li>
          ))}
          {list.length > limit && (
            <li className="flex justify-center">
              <button type="button" className="btn btn-sec" onClick={() => setLimit((n) => n + 30)}>
                {t({ ru: `Показать ещё (${list.length - limit})`, uz: `Yana ko'rsatish (${list.length - limit})` })}
              </button>
            </li>
          )}
        </ul>
      ) : (
        <EmptyRow icon={I.FileText}>{t({ ru: "Справок не найдено.", uz: "Arizalar topilmadi." })}</EmptyRow>
      )}

      {open && <ExcuseDialog e={open} name={students[open.studentId]?.name ?? ""} cls={cname(open.studentId)} onClose={() => setOpen(null)} onDecide={decide} />}
      <Flash msg={flash} />
    </>
  );
}

function ExcuseDialog({ e, name, cls, onClose, onDecide }: { e: Excuse; name: string; cls: string; onClose: () => void; onDecide: (e: Excuse, s: "approved" | "rejected", c: string) => void }) {
  const t = useT();
  const { lang } = useSchool();
  const [comment, setComment] = useState("");
  const pending = e.status === "pending";
  return (
    <Dialog
      open
      onClose={onClose}
      title={`${name} · ${cls}`}
      footer={
        pending ? (
          <>
            <button type="button" className="btn btn-ghost text-bad" disabled={!comment.trim()} onClick={() => onDecide(e, "rejected", comment.trim())}>
              <I.Close size={17} />
              {t({ ru: "Отклонить", uz: "Rad etish" })}
            </button>
            <button type="button" className="btn btn-pri" onClick={() => onDecide(e, "approved", comment.trim())}>
              <I.Check size={17} />
              {t({ ru: "Одобрить", uz: "Tasdiqlash" })}
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-sec" onClick={onClose}>
            {t({ ru: "Закрыть", uz: "Yopish" })}
          </button>
        )
      }
    >
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[14.5px]">
        <dt className="text-muted">{t({ ru: "Причина", uz: "Sabab" })}</dt>
        <dd className="m-0">{t(EXCUSE_TYPE[e.type])}</dd>
        <dt className="text-muted">{t({ ru: "Даты", uz: "Sanalar" })}</dt>
        <dd className="m-0">{fmtRange(lang, e.from, e.to)}</dd>
        <dt className="text-muted">{t({ ru: "Подробности", uz: "Tafsilotlar" })}</dt>
        <dd className="m-0">{e.details}</dd>
        {e.document && (
          <>
            <dt className="text-muted">{t({ ru: "Документ", uz: "Hujjat" })}</dt>
            <dd className="m-0 flex items-center gap-1.5">
              <I.FileText size={16} />
              {e.document}
            </dd>
          </>
        )}
        <dt className="text-muted">{t({ ru: "Статус", uz: "Holat" })}</dt>
        <dd className="m-0">
          <Badge tone={TONE[e.status]}>{t(EXCUSE_STATUS[e.status])}</Badge>
        </dd>
        {e.decisionComment && (
          <>
            <dt className="text-muted">{t({ ru: "Решение", uz: "Qaror" })}</dt>
            <dd className="m-0">{e.decisionComment}</dd>
          </>
        )}
      </dl>
      {e.thread.length > 0 && (
        <ul className="m-0 mt-4 grid grid-cols-1 list-none gap-2 p-0">
          {e.thread.map((m, i) => (
            <li key={i} className="rounded-field bg-surface-2 px-3 py-2 text-[14px]">
              <span className="block text-[12px] font-bold uppercase tracking-wide text-muted">{t(BY[m.from])} · {fmtDayWd(lang, m.at, true)}</span>
              {m.text}
            </li>
          ))}
        </ul>
      )}
      {pending && (
        <div className="mt-4">
          <Field label={t({ ru: "Комментарий", uz: "Izoh" })} hint={t({ ru: "Обязателен при отказе. Его увидят ученик и родитель.", uz: "Rad etishda majburiy. Uni o'quvchi va ota-ona ko'radi." })}>
            <textarea className="field min-h-[5rem] py-2.5" value={comment} onChange={(ev) => setComment(ev.target.value)} maxLength={300} />
          </Field>
        </div>
      )}
    </Dialog>
  );
}
