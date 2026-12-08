"use client";

import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDayWd, isISODate } from "@/lib/admin/format";
import { checkBells, shiftBells, toMin, type MovedDay } from "@/lib/admin/terms";
import { weekdayOf, type Bell } from "@/lib/data/helpers";
import { demoId, useDemoState } from "@/lib/demo-store";
import { WEEKDAYS } from "@/lib/i18n";
import { ConfirmButton, Field, Flash, Select, useAudit, useFlash } from "./client";
import { ADMIN_KEYS } from "./keys";
import { Badge, EmptyRow } from "./ui";

// Звонки (правка с проверкой) и перенос учебных дней. Демо: хранится в браузере (ADMIN_KEYS.terms).

interface TermsDraft {
  bells?: Bell[];
  moved?: MovedDay[];
}
const NO_DRAFT: TermsDraft = {};

export function BellsEditor({ bells: base }: { bells: Bell[] }) {
  const t = useT();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const [draft, setDraft] = useDemoState<TermsDraft>(ADMIN_KEYS.terms, NO_DRAFT);
  const saved = draft.bells ?? base;
  const [rows, setRows] = useState<Bell[]>(saved);
  const [shift, setShift] = useState({ period: 3, delta: 10 });
  const issues = checkBells(rows);
  const errors = issues.filter((x) => x.level === "error");
  const dirty = JSON.stringify(rows) !== JSON.stringify(saved);
  const set = (i: number, k: "start" | "end", v: string) => setRows((r) => r.map((b, j) => (j === i ? { ...b, [k]: v } : b)));

  return (
    <section className="card card-pad min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 flex items-center gap-2 text-[15px] font-bold text-ink-2">
          <span className="text-muted">
            <I.Bell size={17} />
          </span>
          {t({ ru: "Звонки", uz: "Qo'ng'iroqlar" })}
        </h2>
        {draft.bells && <Badge tone="acc">{t({ ru: "изменены (демо)", uz: "o'zgartirilgan (demo)" })}</Badge>}
      </div>
      <ul className="m-0 grid grid-cols-1 list-none gap-1.5 p-0">
        {rows.map((b, i) => {
          const mine = issues.filter((x) => x.period === b.period);
          const prev = rows[i - 1];
          const gap = prev ? toMin(b.start) - toMin(prev.end) : null;
          return (
            <li key={b.period}>
              {gap != null && !Number.isNaN(gap) && gap >= 0 && (
                <div className="py-0.5 pl-12 text-[12px] text-muted">{t({ ru: `перемена ${gap} мин`, uz: `tanaffus ${gap} daqiqa` })}</div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-10 text-center text-[17px] font-extrabold">{b.period}</span>
                <input inputMode="numeric" maxLength={5} placeholder="08:00" className="field w-[5.5rem] text-center tabular-nums" value={b.start} onChange={(e) => set(i, "start", e.target.value)} aria-label={t({ ru: `Начало ${b.period}-го урока`, uz: `${b.period}-dars boshlanishi` })} />
                <span className="text-muted">–</span>
                <input inputMode="numeric" maxLength={5} placeholder="08:45" className="field w-[5.5rem] text-center tabular-nums" value={b.end} onChange={(e) => set(i, "end", e.target.value)} aria-label={t({ ru: `Конец ${b.period}-го урока`, uz: `${b.period}-dars tugashi` })} />
                {mine.map((x, j) => (
                  <Badge key={j} tone={x.level === "error" ? "bad" : "warn"}>
                    {t(x.text)}
                  </Badge>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-end gap-2 rounded-field bg-surface-2 p-3">
        <Field label={t({ ru: "Сдвинуть с урока", uz: "Darsdan boshlab surish" })}>
          <Select value={String(shift.period)} onChange={(v) => setShift({ ...shift, period: Number(v) })} ariaLabel={t({ ru: "Урок", uz: "Dars" })} className="w-24">
            {rows.map((b) => (
              <option key={b.period} value={b.period}>
                {b.period}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t({ ru: "на минут", uz: "daqiqaga" })}>
          <input type="number" className="field w-24 text-center" value={shift.delta} min={-30} max={30} onChange={(e) => setShift({ ...shift, delta: Math.max(-30, Math.min(30, Number(e.target.value) || 0)) })} />
        </Field>
        <button type="button" className="btn btn-sec" onClick={() => setRows((r) => shiftBells(r, shift.period, shift.delta))}>
          <I.Clock size={17} />
          {t({ ru: "Сдвинуть", uz: "Surish" })}
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-pri"
          disabled={!dirty || errors.length > 0}
          onClick={() => {
            setDraft((d) => ({ ...d, bells: rows }));
            audit.write("terms", { ru: `Сохранено расписание звонков: ${rows[0].start}–${rows[rows.length - 1].end}`, uz: `Qo'ng'iroqlar jadvali saqlandi: ${rows[0].start}–${rows[rows.length - 1].end}` });
            show(t({ ru: "Звонки сохранены (демо)", uz: "Qo'ng'iroqlar saqlandi (demo)" }));
          }}
        >
          <I.Check size={17} />
          {t({ ru: "Сохранить", uz: "Saqlash" })}
        </button>
        {(dirty || draft.bells) && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setRows(base);
              setDraft((d) => ({ ...d, bells: undefined }));
            }}
          >
            <I.Repeat size={17} />
            {t({ ru: "Как было", uz: "Avvalgi" })}
          </button>
        )}
        {errors.length > 0 && <span className="self-center text-[13px] font-semibold text-bad">{t({ ru: "Исправьте ошибки, чтобы сохранить", uz: "Saqlash uchun xatolarni tuzating" })}</span>}
      </div>
      <p className="mb-0 mt-3 text-[12.5px] text-muted">{t({ ru: "В демо новые звонки видны только здесь: расписание учеников и учителей строится из данных школы.", uz: "Demoda yangi qo'ng'iroqlar faqat shu yerda ko'rinadi: o'quvchi va o'qituvchilar jadvali maktab ma'lumotlaridan quriladi." })}</p>
      <Flash msg={flash} />
    </section>
  );
}

export function MovedDays({ weekDays, today }: { weekDays: number; today: string }) {
  const t = useT();
  const { lang } = useSchool();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const [draft, setDraft] = useDemoState<TermsDraft>(ADMIN_KEYS.terms, NO_DRAFT);
  const list = [...(draft.moved ?? [])].sort((a, b) => a.workDate.localeCompare(b.workDate));
  const [workDate, setWork] = useState("");
  const [offDate, setOff] = useState("");
  const [note, setNote] = useState("");
  const wdWork = isISODate(workDate) ? weekdayOf(workDate) : -1;
  const wdOff = isISODate(offDate) ? weekdayOf(offDate) : -1;
  const err =
    workDate && offDate && workDate === offDate
      ? t({ ru: "Даты совпадают", uz: "Sanalar bir xil" })
      : wdWork >= 0 && wdWork < weekDays
        ? t({ ru: "Учебный день — уже рабочий. Выберите выходной.", uz: "Bu kun allaqachon o'quv kuni. Dam olish kunini tanlang." })
        : wdOff >= weekDays
          ? t({ ru: "Переносить можно только учебный день.", uz: "Faqat o'quv kunini ko'chirish mumkin." })
          : "";
  const ok = isISODate(workDate) && isISODate(offDate) && !err;

  return (
    <section className="card card-pad min-w-0">
      <h2 className="mb-1 mt-0 flex items-center gap-2 text-[15px] font-bold text-ink-2">
        <span className="text-muted">
          <I.Swap size={17} />
        </span>
        {t({ ru: "Перенос учебных дней", uz: "O'quv kunlarini ko'chirish" })}
      </h2>
      <p className="mb-3 mt-0 text-[13px] text-muted">{t({ ru: "Например: занимаемся в субботу по расписанию пятницы, а пятница — выходной.", uz: "Masalan: shanba kuni juma jadvali bo'yicha o'qiymiz, juma esa dam olish kuni." })}</p>
      {list.length ? (
        <ul className="m-0 mb-4 grid grid-cols-1 list-none gap-1.5 p-0">
          {list.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-field bg-surface-2 px-3 py-2 text-[14px]">
              <span className="min-w-0 flex-1">
                <b>{fmtDayWd(lang, m.workDate)}</b> {t({ ru: `— учимся по расписанию: ${WEEKDAYS.ru[m.asWeekday].toLowerCase()}`, uz: `— ${WEEKDAYS.uz[m.asWeekday].toLowerCase()} jadvali bo'yicha o'qiymiz` })}
                <span className="block text-[13px] text-muted">
                  {t({ ru: "выходной вместо него:", uz: "uning o'rniga dam olish:" })} {fmtDayWd(lang, m.offDate)}
                  {m.note ? ` · ${m.note}` : ""}
                </span>
              </span>
              {m.workDate < today && <Badge>{t({ ru: "прошёл", uz: "o'tdi" })}</Badge>}
              <ConfirmButton
                className="btn btn-ghost h-10 w-10 px-0"
                ariaLabel={t({ ru: "Удалить перенос", uz: "Ko'chirishni o'chirish" })}
                title={t({ ru: "Удалить перенос?", uz: "Ko'chirish o'chirilsinmi?" })}
                confirm={t({ ru: "Удалить", uz: "O'chirish" })}
                danger
                onConfirm={() => setDraft((d) => ({ ...d, moved: (d.moved ?? []).filter((x) => x.id !== m.id) }))}
              >
                <I.Trash size={16} />
              </ConfirmButton>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mb-4">
          <EmptyRow icon={I.Calendar}>{t({ ru: "Переносов нет.", uz: "Ko'chirishlar yo'q." })}</EmptyRow>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t({ ru: "Учимся (выходной день)", uz: "O'qiymiz (dam olish kuni)" })}>
          <input type="date" className="field" value={workDate} onChange={(e) => setWork(e.target.value)} />
        </Field>
        <Field label={t({ ru: "Отдыхаем (учебный день)", uz: "Dam olamiz (o'quv kuni)" })}>
          <input type="date" className="field" value={offDate} onChange={(e) => setOff(e.target.value)} />
        </Field>
        <Field label={t({ ru: "Причина", uz: "Sabab" })} className="sm:col-span-2">
          <input className="field" value={note} onChange={(e) => setNote(e.target.value)} maxLength={100} placeholder={t({ ru: "Например: перенос по решению хокимията", uz: "Masalan: hokimiyat qarori bilan ko'chirish" })} />
        </Field>
      </div>
      {err && <p className="mb-0 mt-2 text-[13px] font-semibold text-bad">{err}</p>}
      <button
        type="button"
        className="btn btn-pri mt-3"
        disabled={!ok}
        onClick={() => {
          const m: MovedDay = { id: demoId("mv"), workDate, offDate, asWeekday: wdOff, note: note.trim() };
          setDraft((d) => ({ ...d, moved: [...(d.moved ?? []), m] }));
          audit.write("terms", { ru: `Перенос: учимся ${workDate} вместо ${offDate}`, uz: `Ko'chirish: ${offDate} o'rniga ${workDate} o'qiymiz` });
          show(t({ ru: "Перенос добавлен (демо)", uz: "Ko'chirish qo'shildi (demo)" }));
          setWork("");
          setOff("");
          setNote("");
        }}
      >
        <I.Plus size={17} />
        {t({ ru: "Добавить перенос", uz: "Ko'chirish qo'shish" })}
      </button>
      <Flash msg={flash} />
    </section>
  );
}
