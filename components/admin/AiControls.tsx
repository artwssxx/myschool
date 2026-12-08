"use client";

import { useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import { norm } from "@/lib/admin/format";
import { AI_LIMIT_DEFAULTS, AI_ROLES, type AiRole } from "@/lib/admin/seed";
import { useDemoState } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import { Field, Flash, useAudit, useFlash } from "./client";
import { ADMIN_KEYS } from "./keys";
import { AI_ROLE_LABEL } from "@/lib/admin/labels";
import { Badge, EmptyRow } from "./ui";

// Лимиты ИИ по ролям и отключение ИИ отдельным ученикам. Демо: ADMIN_KEYS.ai.


interface AiSettings {
  limits?: Partial<Record<AiRole, number>>;
  off?: { id: string; reason: string; at: string }[];
}
const NONE: AiSettings = {};

export function AiLimits() {
  const t = useT();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const [s, setS] = useDemoState<AiSettings>(ADMIN_KEYS.ai, NONE);
  const cur = { ...AI_LIMIT_DEFAULTS, ...(s.limits ?? {}) };
  const [form, setForm] = useState<Record<AiRole, number>>(cur);
  const dirty = AI_ROLES.some((r) => form[r] !== cur[r]);
  return (
    <section className="card card-pad min-w-0">
      <h2 className="mb-1 mt-0 text-[15px] font-bold text-ink-2">{t({ ru: "Лимит запросов в день на человека", uz: "Bir kishiga kunlik so'rovlar limiti" })}</h2>
      <p className="mb-3 mt-0 text-[13px] text-muted">{t({ ru: "0 — без ограничения. При исчерпании помощник предложит вернуться завтра.", uz: "0 — cheklovsiz. Limit tugaganda yordamchi ertaga qaytishni taklif qiladi." })}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {AI_ROLES.map((r) => (
          <Field key={r} label={t(AI_ROLE_LABEL[r])}>
            <input type="number" min={0} max={500} inputMode="numeric" className="field tabular-nums" value={form[r]} onChange={(e) => setForm({ ...form, [r]: Math.max(0, Math.min(500, Number(e.target.value) || 0)) })} />
          </Field>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-pri"
          disabled={!dirty}
          onClick={() => {
            setS((x) => ({ ...x, limits: form }));
            const changed = AI_ROLES.filter((r) => form[r] !== cur[r]);
            for (const r of changed) audit.write("ai", { ru: `Лимит ИИ «${AI_ROLE_LABEL[r].ru}»: ${form[r] || "без ограничения"} в день`, uz: `«${AI_ROLE_LABEL[r].uz}» AI limiti: kuniga ${form[r] || "cheklovsiz"}` });
            show(t({ ru: "Лимиты сохранены (демо)", uz: "Limitlar saqlandi (demo)" }));
          }}
        >
          <I.Check size={17} />
          {t({ ru: "Сохранить", uz: "Saqlash" })}
        </button>
        {s.limits && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setS((x) => ({ ...x, limits: undefined }));
              setForm(AI_LIMIT_DEFAULTS);
            }}
          >
            <I.Repeat size={17} />
            {t({ ru: "По умолчанию", uz: "Standart" })}
          </button>
        )}
      </div>
      <Flash msg={flash} />
    </section>
  );
}

export function AiStudentOff({ students, classes }: { students: { id: string; name: string; classId: string }[]; classes: Record<string, L> }) {
  const t = useT();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const [s, setS] = useDemoState<AiSettings>(ADMIN_KEYS.ai, NONE);
  const [q, setQ] = useState("");
  const [reason, setReason] = useState("");
  const off = s.off ?? [];
  const offIds = new Set(off.map((x) => x.id));
  const nq = norm(q);
  const found = nq.length >= 2 ? students.filter((x) => !offIds.has(x.id) && norm(x.name).includes(nq)).slice(0, 6) : [];
  const byId = new Map(students.map((x) => [x.id, x]));
  return (
    <section className="card card-pad min-w-0">
      <h2 className="mb-1 mt-0 text-[15px] font-bold text-ink-2">{t({ ru: "Отключить ИИ ученику", uz: "O'quvchiga AI ni o'chirish" })}</h2>
      <p className="mb-3 mt-0 text-[13px] text-muted">{t({ ru: "Например, на время контрольной или по просьбе родителей. Остальные разделы кабинета работают.", uz: "Masalan, nazorat ishi vaqtida yoki ota-ona iltimosiga ko'ra. Kabinetning boshqa bo'limlari ishlaydi." })}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <input className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t({ ru: "Фамилия или имя", uz: "Familiya yoki ism" })} aria-label={t({ ru: "Поиск ученика", uz: "O'quvchini qidirish" })} />
        <input className="field" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t({ ru: "Причина (видна только администрации)", uz: "Sabab (faqat ma'muriyatga ko'rinadi)" })} maxLength={100} aria-label={t({ ru: "Причина", uz: "Sabab" })} />
      </div>
      {found.length > 0 && (
        <ul className="m-0 mt-2 grid grid-cols-1 list-none gap-1 p-0">
          {found.map((x) => (
            <li key={x.id} className="flex items-center gap-2 rounded-field bg-surface-2 px-3 py-1.5">
              <span className="min-w-0 flex-1 truncate text-[14px]">
                {x.name} <span className="text-muted">{t(classes[x.classId] ?? { ru: "", uz: "" })}</span>
              </span>
              <button
                type="button"
                className="btn btn-sec h-10 px-3 text-[13.5px]"
                onClick={() => {
                  setS((v) => ({ ...v, off: [...(v.off ?? []), { id: x.id, reason: reason.trim(), at: new Date().toISOString().slice(0, 10) }] }));
                  audit.write("ai", { ru: `ИИ отключён ученику: ${x.name}`, uz: `O'quvchiga AI o'chirildi: ${x.name}` });
                  show(t({ ru: "ИИ отключён (демо)", uz: "AI o'chirildi (demo)" }));
                  setQ("");
                  setReason("");
                }}
              >
                <I.Lock size={15} />
                {t({ ru: "Отключить", uz: "O'chirish" })}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        {off.length ? (
          <ul className="m-0 grid grid-cols-1 list-none gap-1.5 p-0">
            {off.map((x) => {
              const st = byId.get(x.id);
              return (
                <li key={x.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line pb-1.5 text-[14px] last:border-0">
                  <span className="min-w-0 flex-1">
                    <b>{st?.name ?? x.id}</b> <span className="text-muted">{st ? t(classes[st.classId] ?? { ru: "", uz: "" }) : ""}</span>
                    {x.reason && <span className="block text-[12.5px] text-muted">{x.reason}</span>}
                  </span>
                  <Badge tone="warn">{t({ ru: "ИИ выключен", uz: "AI o'chirilgan" })}</Badge>
                  <button
                    type="button"
                    className="btn btn-ghost h-10 px-3 text-[13.5px]"
                    onClick={() => {
                      setS((v) => ({ ...v, off: (v.off ?? []).filter((y) => y.id !== x.id) }));
                      audit.write("ai", { ru: `ИИ снова включён ученику: ${st?.name ?? x.id}`, uz: `O'quvchiga AI qayta yoqildi: ${st?.name ?? x.id}` });
                    }}
                  >
                    {t({ ru: "Включить", uz: "Yoqish" })}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyRow>{t({ ru: "У всех учеников ИИ включён.", uz: "Barcha o'quvchilarda AI yoqilgan." })}</EmptyRow>
        )}
      </div>
      <Flash msg={flash} />
    </section>
  );
}
