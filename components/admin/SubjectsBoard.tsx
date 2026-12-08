"use client";

import { Fragment, useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import { demoId, useDemoState } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import { CsvButton, Dialog, Field, Flash, useAudit, useFlash } from "./client";
import { ADMIN_KEYS } from "./keys";
import { Badge, DemoNote } from "./ui";

// Предметы: названия ru/uz, короткие имена, часы в неделю по параллелям (план и факт по расписанию),
// деление на группы. Правки — демо (ADMIN_KEYS.subjects).

export interface SubjectRow {
  id: string;
  name: L;
  short: L;
  color: string;
  plan: Record<number, number>;
  fact: Record<number, number>;
  teachers: number;
  split: boolean;
}

interface SubjectPatch {
  id: string;
  name?: L;
  short?: L;
  plan?: Record<number, number>;
  split?: boolean;
  groups?: number;
  created?: boolean;
  color?: string;
}

const NO_PATCH: Record<string, SubjectPatch> = {};

export default function SubjectsBoard({ subjects, grades }: { subjects: SubjectRow[]; grades: number[] }) {
  const t = useT();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const [patches, setPatches] = useDemoState<Record<string, SubjectPatch>>(ADMIN_KEYS.subjects, NO_PATCH);
  const [edit, setEdit] = useState<SubjectRow | null>(null);

  const rows: (SubjectRow & { groups: number; created?: boolean; changed: boolean })[] = [
    ...subjects.map((s) => {
      const p = patches[s.id];
      return { ...s, name: p?.name ?? s.name, short: p?.short ?? s.short, plan: { ...s.plan, ...(p?.plan ?? {}) }, split: p?.split ?? s.split, groups: p?.groups ?? 2, changed: !!p };
    }),
    ...Object.values(patches)
      .filter((p) => p.created && p.name)
      .map((p) => ({ id: p.id, name: p.name!, short: p.short ?? p.name!, color: p.color ?? "var(--line-2)", plan: p.plan ?? {}, fact: {}, teachers: 0, split: !!p.split, groups: p.groups ?? 2, created: true, changed: true })),
  ];
  const total = (g: number) => rows.reduce((a, r) => a + (r.plan[g] ?? 0), 0);
  const totalFact = (g: number) => rows.reduce((a, r) => a + (r.fact[g] ?? 0), 0);
  const mismatch = rows.filter((r) => grades.some((g) => (r.plan[g] ?? 0) !== (r.fact[g] ?? 0) && !r.created)).length;

  const csv = () => [
    [t({ ru: "Предмет", uz: "Fan" }), "RU", "UZ", ...grades.map((g) => t({ ru: `${g} кл.`, uz: `${g}-sinf` })), t({ ru: "Группы", uz: "Guruhlar" })],
    ...rows.map((r) => [t(r.name), r.name.ru, r.name.uz, ...grades.map((g) => r.plan[g] ?? 0), r.split ? r.groups : 1]),
  ];

  return (
    <>
      <div className="card card-pad mb-4 flex flex-wrap items-center gap-3">
        <p className="m-0 min-w-0 flex-1 text-[14px] text-ink-2">
          {mismatch
            ? t({ ru: `У ${mismatch} предм. часы в расписании расходятся с учебным планом — отмечены цветом.`, uz: `${mismatch} ta fanda jadvaldagi soatlar o'quv rejasidan farq qiladi — rang bilan belgilangan.` })
            : t({ ru: "Расписание совпадает с учебным планом.", uz: "Jadval o'quv rejasiga mos." })}
        </p>
        <CsvButton filename="curriculum.csv" rows={csv} />
        <button
          type="button"
          className="btn btn-pri"
          onClick={() => setEdit({ id: "", name: { ru: "", uz: "" }, short: { ru: "", uz: "" }, color: "", plan: {}, fact: {}, teachers: 0, split: false })}
        >
          <I.Plus size={17} />
          {t({ ru: "Новый предмет", uz: "Yangi fan" })}
        </button>
      </div>

      <section className="card mb-4 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-[14px]">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 border-b border-line bg-surface px-3 py-2.5 text-left text-[12px] font-bold uppercase tracking-wide text-muted">{t({ ru: "Предмет", uz: "Fan" })}</th>
                {grades.map((g) => (
                  <th key={g} className="border-b border-line px-2 py-2.5 text-center text-[12px] font-bold text-muted">
                    {g}
                  </th>
                ))}
                <th className="border-b border-line px-3 py-2.5 text-left text-[12px] font-bold uppercase tracking-wide text-muted">{t({ ru: "Группы", uz: "Guruhlar" })}</th>
                <th className="border-b border-line px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-surface-2">
                  <td className="sticky left-0 z-10 border-b border-line bg-surface px-3 py-2">
                    <span className="flex items-center gap-2.5">
                      <span className="h-3 w-3 flex-none rounded-full" style={{ background: r.color }} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block font-semibold">{t(r.name)}</span>
                        <span className="block text-[12px] text-muted">
                          {r.short.ru} / {r.short.uz}
                          {r.teachers ? ` · ${t({ ru: `учителей ${r.teachers}`, uz: `${r.teachers} o'qituvchi` })}` : ""}
                        </span>
                      </span>
                    </span>
                  </td>
                  {grades.map((g) => {
                    const plan = r.plan[g] ?? 0;
                    const fact = r.fact[g] ?? 0;
                    const off = !r.created && plan !== fact;
                    return (
                      <td key={g} className="border-b border-line px-1 py-2 text-center tabular-nums">
                        <span
                          className={`inline-flex min-w-[2rem] flex-col items-center rounded-[6px] px-1 py-0.5 ${off ? "bg-warn-soft font-bold text-warn" : plan ? "text-ink" : "text-muted"}`}
                          title={t({ ru: `План ${plan} ч, по расписанию ${fact} ч`, uz: `Reja ${plan} soat, jadvalda ${fact} soat` })}
                        >
                          {plan || "·"}
                          {off && <span className="text-[10.5px] font-semibold">{t({ ru: `факт ${fact}`, uz: `fakt ${fact}` })}</span>}
                        </span>
                      </td>
                    );
                  })}
                  <td className="border-b border-line px-3 py-2">{r.split ? <Badge tone="pri">{t({ ru: `${r.groups} группы`, uz: `${r.groups} guruh` })}</Badge> : <span className="text-[13px] text-muted">{t({ ru: "весь класс", uz: "butun sinf" })}</span>}</td>
                  <td className="border-b border-line px-3 py-2 text-right">
                    <button type="button" className="btn btn-ghost h-10 w-10 px-0" onClick={() => setEdit(r)} aria-label={t({ ru: `Изменить: ${t(r.name)}`, uz: `Tahrirlash: ${t(r.name)}` })}>
                      <I.Pencil size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              <tr>
                <td className="sticky left-0 z-10 bg-surface px-3 py-2.5 font-bold">{t({ ru: "Всего часов", uz: "Jami soat" })}</td>
                {grades.map((g) => (
                  <td key={g} className={`px-1 py-2.5 text-center font-bold tabular-nums ${total(g) !== totalFact(g) ? "text-warn" : ""}`}>
                    {total(g)}
                  </td>
                ))}
                <td colSpan={2} />
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <DemoNote>
        {t({
          ru: "Часы — уроков в неделю на класс. «Факт» считается по действующему расписанию. Деление на группы: урок идёт параллельно у двух учителей (язык, информатика). Правки плана хранятся в браузере и не перестраивают расписание.",
          uz: "Soatlar — sinf uchun haftalik darslar. «Fakt» amaldagi jadval bo'yicha hisoblanadi. Guruhlarga bo'lish: dars ikki o'qituvchida parallel o'tadi (til, informatika). Reja o'zgarishlari brauzerda saqlanadi va jadvalni qayta qurmaydi.",
        })}
      </DemoNote>

      {edit && (
        <SubjectDialog
          s={edit}
          grades={grades}
          init={patches[edit.id]}
          onClose={() => setEdit(null)}
          onSave={(p) => {
            const id = edit.id || demoId("subj");
            setPatches((m) => ({ ...m, [id]: { ...(m[id] ?? {}), ...p, id, ...(edit.id ? {} : { created: true }) } }));
            audit.write("subjects", edit.id ? { ru: `Предмет «${p.name?.ru ?? edit.name.ru}»: обновлён учебный план`, uz: `«${p.name?.uz ?? edit.name.uz}» fani: o'quv rejasi yangilandi` } : { ru: `Добавлен предмет «${p.name?.ru}»`, uz: `«${p.name?.uz}» fani qo'shildi` });
            show(t({ ru: "Сохранено", uz: "Saqlandi" }));
            setEdit(null);
          }}
          onReset={
            patches[edit.id]
              ? () => {
                  setPatches((m) => {
                    const next = { ...m };
                    delete next[edit.id];
                    return next;
                  });
                  setEdit(null);
                }
              : undefined
          }
        />
      )}
      <Flash msg={flash} />
    </>
  );
}

function SubjectDialog({ s, grades, init, onClose, onSave, onReset }: { s: SubjectRow & { groups?: number }; grades: number[]; init?: SubjectPatch; onClose: () => void; onSave: (p: SubjectPatch) => void; onReset?: () => void }) {
  const t = useT();
  const [name, setName] = useState<L>(s.name);
  const [short, setShort] = useState<L>(s.short);
  const [plan, setPlan] = useState<Record<number, number>>(s.plan);
  const [split, setSplit] = useState(s.split);
  const [groups, setGroups] = useState(s.groups ?? init?.groups ?? 2);
  const valid = name.ru.trim() && name.uz.trim();
  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={s.id ? t(s.name) : t({ ru: "Новый предмет", uz: "Yangi fan" })}
      footer={
        <>
          {onReset && (
            <button type="button" className="btn btn-ghost mr-auto" onClick={onReset}>
              <I.Repeat size={17} />
              {t({ ru: "Вернуть как было", uz: "Avvalgi holatga" })}
            </button>
          )}
          <button type="button" className="btn btn-sec" onClick={onClose}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
          <button
            type="button"
            className="btn btn-pri"
            disabled={!valid}
            onClick={() => onSave({ id: s.id, name: { ru: name.ru.trim(), uz: name.uz.trim() }, short: { ru: short.ru.trim() || name.ru.trim(), uz: short.uz.trim() || name.uz.trim() }, plan, split, groups })}
          >
            <I.Check size={17} />
            {t({ ru: "Сохранить", uz: "Saqlash" })}
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t({ ru: "Название (рус.)", uz: "Nomi (rus.)" })}>
            <input className="field" value={name.ru} onChange={(e) => setName({ ...name, ru: e.target.value })} />
          </Field>
          <Field label={t({ ru: "Название (узб.)", uz: "Nomi (o'zb.)" })}>
            <input className="field" value={name.uz} onChange={(e) => setName({ ...name, uz: e.target.value })} />
          </Field>
          <Field label={t({ ru: "Коротко (рус.)", uz: "Qisqa (rus.)" })} hint={t({ ru: "Для сетки расписания, до 8 символов", uz: "Jadval to'ri uchun, 8 belgigacha" })}>
            <input className="field" maxLength={8} value={short.ru} onChange={(e) => setShort({ ...short, ru: e.target.value })} />
          </Field>
          <Field label={t({ ru: "Коротко (узб.)", uz: "Qisqa (o'zb.)" })}>
            <input className="field" maxLength={8} value={short.uz} onChange={(e) => setShort({ ...short, uz: e.target.value })} />
          </Field>
        </div>
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Часов в неделю по параллелям", uz: "Parallellar bo'yicha haftalik soatlar" })}</legend>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {grades.map((g) => (
              <Fragment key={g}>
                <label className="grid gap-1 text-center">
                  <span className="text-[12.5px] font-bold text-muted">{t({ ru: `${g} кл.`, uz: `${g}-sinf` })}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={8}
                    className="field px-1 text-center tabular-nums"
                    value={plan[g] ?? 0}
                    onChange={(e) => setPlan({ ...plan, [g]: Math.max(0, Math.min(8, Number(e.target.value) || 0)) })}
                  />
                </label>
              </Fragment>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[14.5px]">
            <input type="checkbox" className="h-5 w-5 accent-[var(--pri)]" checked={split} onChange={(e) => setSplit(e.target.checked)} />
            {t({ ru: "Делить класс на группы", uz: "Sinfni guruhlarga bo'lish" })}
          </label>
          {split && (
            <label className="flex items-center gap-2 text-[14px]">
              {t({ ru: "Групп:", uz: "Guruhlar:" })}
              <input type="number" min={2} max={4} className="field w-20 text-center" value={groups} onChange={(e) => setGroups(Math.max(2, Math.min(4, Number(e.target.value) || 2)))} />
            </label>
          )}
        </div>
      </div>
    </Dialog>
  );
}
