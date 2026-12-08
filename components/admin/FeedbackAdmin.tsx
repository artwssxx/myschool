"use client";

import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDayWd } from "@/lib/admin/format";
import { FEEDBACK_KIND, FEEDBACK_ROLE, FEEDBACK_STATUS } from "@/lib/admin/labels";
import type { Feedback } from "@/lib/data/helpers";
import { DEMO_KEYS, useDemoCollection } from "@/lib/demo-store";
import { Field, Flash, Select, useAudit, useFlash, useUrlState } from "./client";
import { Avatar, Badge, EmptyRow } from "./ui";

// Обратная связь: статусы и ответы. Общая коллекция DEMO_KEYS.feedback — автор видит ответ у себя.

const TONE = { new: "acc", in_progress: "pri", done: "good", declined: "muted" } as const;
const STATUSES: Feedback["status"][] = ["new", "in_progress", "done", "declined"];

export default function FeedbackAdmin({ seed, initial }: { seed: Feedback[]; initial: { status: string } }) {
  const t = useT();
  const col = useDemoCollection<Feedback>(DEMO_KEYS.feedback, seed);
  const [f, setF] = useUrlState(initial);
  const list = col.items.filter((x) => !f.status || x.status === f.status).sort((a, b) => Number(b.status === "new") - Number(a.status === "new") || b.date.localeCompare(a.date));
  const count = (s: string) => col.items.filter((x) => x.status === s).length;
  return (
    <>
      <div className="tabs-row mb-4" role="tablist">
        <button type="button" role="tab" aria-selected={!f.status} className="tab" onClick={() => setF({ status: "" })}>
          {t({ ru: "Все", uz: "Barchasi" })}
          <span className="ml-1 tabular-nums opacity-70">{col.items.length}</span>
        </button>
        {STATUSES.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={f.status === s} className="tab" onClick={() => setF({ status: s })}>
            {t(FEEDBACK_STATUS[s])}
            <span className="ml-1 tabular-nums opacity-70">{count(s)}</span>
          </button>
        ))}
      </div>
      {list.length ? (
        <ul className="m-0 grid grid-cols-1 list-none gap-3 p-0">
          {list.map((x) => (
            <Item key={x.id} x={x} onSave={(p) => col.update(x.id, p)} />
          ))}
        </ul>
      ) : (
        <EmptyRow icon={I.Inbox}>{t({ ru: "Обращений нет.", uz: "Murojaatlar yo'q." })}</EmptyRow>
      )}
    </>
  );
}

function Item({ x, onSave }: { x: Feedback; onSave: (p: Partial<Feedback>) => void }) {
  const t = useT();
  const { lang } = useSchool();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const [open, setOpen] = useState(x.status === "new");
  const [reply, setReply] = useState(x.reply ?? "");
  const [status, setStatus] = useState<Feedback["status"]>(x.status === "new" ? "in_progress" : x.status);
  const dirty = reply.trim() !== (x.reply ?? "") || status !== x.status;
  return (
    <li className="card card-pad min-w-0">
      <div className="flex flex-wrap items-start gap-3">
        <Avatar name={x.from} size={38} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{x.from}</span>
            <span className="text-[13px] text-muted">
              {t(FEEDBACK_ROLE[x.role])} · {fmtDayWd(lang, x.date, true)}
            </span>
          </div>
          <h2 className="mb-1 mt-1 text-[16px] font-bold text-ink">{x.title}</h2>
          <p className="m-0 whitespace-pre-line text-[14.5px] leading-relaxed text-ink-2">{x.text}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={x.kind === "problem" ? "warn" : "muted"}>{t(FEEDBACK_KIND[x.kind])}</Badge>
          <Badge tone={TONE[x.status]}>{t(FEEDBACK_STATUS[x.status])}</Badge>
        </div>
      </div>
      {x.reply && !open && (
        <div className="mt-3 rounded-field bg-surface-2 px-3 py-2 text-[14px]">
          <span className="block text-[12px] font-bold uppercase tracking-wide text-muted">{t({ ru: "Ответ школы", uz: "Maktab javobi" })}</span>
          {x.reply}
        </div>
      )}
      {open ? (
        <div className="mt-3 grid gap-3 border-t border-line pt-3">
          <Field label={t({ ru: "Ответ автору", uz: "Muallifga javob" })} hint={t({ ru: "Автор увидит ответ в своём кабинете.", uz: "Muallif javobni o'z kabinetida ko'radi." })}>
            <textarea className="field min-h-[5.5rem] py-2.5" value={reply} onChange={(e) => setReply(e.target.value)} maxLength={1000} />
          </Field>
          <div className="flex flex-wrap items-end gap-2">
            <Field label={t({ ru: "Статус", uz: "Holat" })} className="w-full sm:w-[14rem]">
              <Select value={status} onChange={(v) => setStatus(v as Feedback["status"])} ariaLabel={t({ ru: "Статус", uz: "Holat" })}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(FEEDBACK_STATUS[s])}
                  </option>
                ))}
              </Select>
            </Field>
            <button
              type="button"
              className="btn btn-pri"
              disabled={!dirty && x.status !== "new"}
              onClick={() => {
                onSave({ reply: reply.trim() || undefined, status });
                audit.write("feedback", { ru: `Ответ на обращение «${x.title}» (${FEEDBACK_STATUS[status].ru.toLowerCase()})`, uz: `«${x.title}» murojaatiga javob (${FEEDBACK_STATUS[status].uz.toLowerCase()})` });
                show(t({ ru: "Сохранено, автор увидит ответ", uz: "Saqlandi, muallif javobni ko'radi" }));
                setOpen(false);
              }}
            >
              <I.Send size={17} />
              {t({ ru: "Сохранить", uz: "Saqlash" })}
            </button>
            {x.status !== "new" && (
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
                {t({ ru: "Свернуть", uz: "Yig'ish" })}
              </button>
            )}
          </div>
        </div>
      ) : (
        <button type="button" className="btn btn-sec mt-3 h-10" onClick={() => setOpen(true)}>
          <I.Pencil size={16} />
          {x.reply ? t({ ru: "Изменить ответ", uz: "Javobni o'zgartirish" }) : t({ ru: "Ответить", uz: "Javob berish" })}
        </button>
      )}
      <Flash msg={flash} />
    </li>
  );
}
