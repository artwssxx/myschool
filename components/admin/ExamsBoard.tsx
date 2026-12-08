"use client";

import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { Dir } from "@/lib/admin/dir";
import { EXAM_DAY_LIMIT, examsOnDay, examTitle, overloadedDays, type ExamRow } from "@/lib/admin/exams";
import { fmtDayWd, isISODate, shortName } from "@/lib/admin/format";
import { applyDiff, demoId, useDemoCollection } from "@/lib/demo-store";
import { EXAMS_KEY, type StaffExam } from "@/lib/staff/exams";
import type { Bell } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";
import { ConfirmButton, CsvButton, Dialog, Field, Flash, Select, useAudit, useFlash, useUrlState } from "./client";
import { ADMIN_KEYS } from "./keys";
import { Badge, EmptyRow, TD, TH } from "./ui";

// Контрольные всей школы: фильтры, предупреждение о перегрузке (больше двух в день у класса),
// перенос, отмена, добавление. Демо: ADMIN_KEYS.exams. Связь с учителями и учениками: правки
// учителей (staff.exams, тот же id ex-<класс>-<предмет>-<дата>) ложатся поверх, а правки
// администрации дублируются туда же — их видят кабинеты учителя и ученика.

function fromStaff(e: StaffExam, today: string): ExamRow {
  return { id: e.id, classId: e.classId, subjectId: e.subjectId, date: e.date, period: e.period ?? 1, title: e.title, status: e.status === "cancelled" ? "cancelled" : e.date < today ? "done" : "planned", by: "teacher", teacherId: e.teacherId };
}
function toStaff(r: ExamRow): StaffExam {
  return { id: r.id, classId: r.classId, subjectId: r.subjectId, teacherId: r.teacherId, kind: "control", date: r.date, period: r.period, room: "", title: r.title, note: "", status: r.status === "cancelled" ? "cancelled" : "planned" };
}

const STATUS: Record<ExamRow["status"], L> = {
  planned: { ru: "Запланирована", uz: "Rejalashtirilgan" },
  done: { ru: "Проведена", uz: "O'tkazilgan" },
  cancelled: { ru: "Отменена", uz: "Bekor qilingan" },
};

export default function ExamsBoard({ seed, dir, classIds, bells, today, initial }: { seed: ExamRow[]; dir: Dir; classIds: string[]; bells: Bell[]; today: string; initial: { class: string; subject: string; when: string; status: string } }) {
  const t = useT();
  const { lang } = useSchool();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const own = useDemoCollection<ExamRow>(ADMIN_KEYS.exams, seed);
  const staff = useDemoCollection<StaffExam>(EXAMS_KEY, []);
  const col = useMemo(() => {
    // Правки учителей поверх: добавленные ими контрольные, перенос и отмена по тем же id.
    const d = staff.diff;
    const patches: Record<string, Partial<ExamRow>> = {};
    for (const [id, p] of Object.entries(d.patches)) {
      const q: Partial<ExamRow> = {};
      if (p.date) q.date = p.date;
      if (p.period != null) q.period = p.period;
      if (p.title) q.title = p.title;
      if (p.status) q.status = p.status === "cancelled" ? "cancelled" : "planned";
      patches[id] = q;
    }
    const mine = new Set(own.items.map((r) => r.id));
    const added = d.added.filter((e) => !mine.has(e.id)).map((e) => fromStaff(e, today));
    const items = applyDiff(own.items, { added, patches, removed: d.removed });
    return {
      items,
      add: (r: ExamRow) => {
        own.add(r);
        staff.add(toStaff(r));
      },
      update: (id: string, p: Partial<ExamRow>) => {
        own.update(id, p);
        const sp: Partial<StaffExam> = {};
        if (p.date) sp.date = p.date;
        if (p.period != null) sp.period = p.period;
        if (p.title) sp.title = p.title;
        if (p.subjectId) sp.subjectId = p.subjectId;
        if (p.classId) sp.classId = p.classId;
        if (p.status) sp.status = p.status === "cancelled" ? "cancelled" : "planned";
        staff.update(id, sp);
      },
    };
  }, [own, staff, today]);
  const [f, setF] = useUrlState(initial);
  const [edit, setEdit] = useState<ExamRow | "new" | null>(null);
  const [limit, setLimit] = useState(40);

  const over = useMemo(() => overloadedDays(col.items).filter((o) => o.date >= today), [col.items, today]);
  const overKey = new Set(over.map((o) => `${o.classId}|${o.date}`));
  const when = f.when || "upcoming";
  const rows = col.items
    .filter((r) => !f.class || r.classId === f.class)
    .filter((r) => !f.subject || r.subjectId === f.subject)
    .filter((r) => !f.status || r.status === f.status)
    .filter((r) => (when === "upcoming" ? r.date >= today : when === "past" ? r.date < today : true))
    .sort((a, b) => (when === "past" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)) || classIds.indexOf(a.classId) - classIds.indexOf(b.classId) || a.period - b.period);
  const shown = rows.slice(0, limit);
  const cname = (id: string) => t(dir.classes[id]?.name ?? { ru: id, uz: id });
  const sname = (id: string) => (dir.subjects[id] ? t(dir.subjects[id].name) : id);
  const subjects = Object.keys(dir.subjects).filter((s) => col.items.some((r) => r.subjectId === s));

  const csv = () => [
    [t({ ru: "Дата", uz: "Sana" }), t({ ru: "Урок", uz: "Dars" }), t({ ru: "Класс", uz: "Sinf" }), t({ ru: "Предмет", uz: "Fan" }), t({ ru: "Тема", uz: "Mavzu" }), t({ ru: "Учитель", uz: "O'qituvchi" }), t({ ru: "Статус", uz: "Holat" })],
    ...rows.map((r) => [r.date, r.period, cname(r.classId), sname(r.subjectId), t(r.title), dir.staff[r.teacherId] ?? "", t(STATUS[r.status])]),
  ];

  const save = (r: ExamRow, isNew: boolean) => {
    if (isNew) col.add(r);
    else col.update(r.id, { date: r.date, period: r.period, title: r.title, subjectId: r.subjectId, classId: r.classId });
    audit.write("exams", isNew ? { ru: `Назначена контрольная: ${cname(r.classId)}, ${dir.subjects[r.subjectId]?.name.ru ?? ""}, ${r.date}`, uz: `Nazorat ishi belgilandi: ${cname(r.classId)}, ${dir.subjects[r.subjectId]?.name.uz ?? ""}, ${r.date}` } : { ru: `Контрольная перенесена: ${cname(r.classId)}, ${dir.subjects[r.subjectId]?.name.ru ?? ""}, на ${r.date}`, uz: `Nazorat ishi ko'chirildi: ${cname(r.classId)}, ${dir.subjects[r.subjectId]?.name.uz ?? ""}, ${r.date} ga` });
    show(t({ ru: "Сохранено", uz: "Saqlandi" }));
    setEdit(null);
  };

  return (
    <>
      {over.length > 0 && (
        <section className="mb-4 rounded-card border border-line bg-warn-soft p-4">
          <h2 className="m-0 mb-2 flex items-center gap-2 text-[15px] font-bold text-ink">
            <span className="text-warn">
              <I.Alert size={18} />
            </span>
            {t({ ru: `Перегрузка: больше ${EXAM_DAY_LIMIT} контрольных в день`, uz: `Ortiqcha yuklama: kuniga ${EXAM_DAY_LIMIT} tadan ko'p nazorat ishi` })}
          </h2>
          <ul className="m-0 grid grid-cols-1 list-none gap-1.5 p-0">
            {over.map((o) => (
              <li key={`${o.classId}${o.date}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px]">
                <b>{cname(o.classId)}</b>
                <span>{fmtDayWd(lang, o.date)}</span>
                <span className="text-ink-2">{t({ ru: `${o.count} контрольные: `, uz: `${o.count} ta nazorat: ` })}{col.items.filter((r) => r.classId === o.classId && r.date === o.date && r.status !== "cancelled").map((r) => sname(r.subjectId)).join(", ")}</span>
                <button type="button" className="btn btn-ghost h-10 px-3 text-[13.5px]" onClick={() => setF({ class: o.classId, when: "upcoming", subject: "", status: "" })}>
                  {t({ ru: "Показать", uz: "Ko'rsatish" })}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="card card-pad mb-4 flex flex-wrap items-end gap-3">
        <Field label={t({ ru: "Класс", uz: "Sinf" })} className="min-w-[8rem] flex-1 sm:max-w-[11rem]">
          <Select value={f.class} onChange={(v) => setF({ class: v })} ariaLabel={t({ ru: "Класс", uz: "Sinf" })}>
            <option value="">{t({ ru: "Все", uz: "Barchasi" })}</option>
            {classIds.map((c) => (
              <option key={c} value={c}>
                {cname(c)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t({ ru: "Предмет", uz: "Fan" })} className="min-w-[10rem] flex-1 sm:max-w-[14rem]">
          <Select value={f.subject} onChange={(v) => setF({ subject: v })} ariaLabel={t({ ru: "Предмет", uz: "Fan" })}>
            <option value="">{t({ ru: "Все", uz: "Barchasi" })}</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {sname(s)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t({ ru: "Когда", uz: "Qachon" })} className="min-w-[9rem] flex-1 sm:max-w-[12rem]">
          <Select value={when} onChange={(v) => setF({ when: v === "upcoming" ? "" : v })} ariaLabel={t({ ru: "Когда", uz: "Qachon" })}>
            <option value="upcoming">{t({ ru: "Предстоящие", uz: "Kelgusi" })}</option>
            <option value="past">{t({ ru: "Прошедшие", uz: "O'tgan" })}</option>
            <option value="all">{t({ ru: "Вся четверть", uz: "Butun chorak" })}</option>
          </Select>
        </Field>
        <Field label={t({ ru: "Статус", uz: "Holat" })} className="min-w-[9rem] flex-1 sm:max-w-[12rem]">
          <Select value={f.status} onChange={(v) => setF({ status: v })} ariaLabel={t({ ru: "Статус", uz: "Holat" })}>
            <option value="">{t({ ru: "Любой", uz: "Istalgan" })}</option>
            {(Object.keys(STATUS) as ExamRow["status"][]).map((s) => (
              <option key={s} value={s}>
                {t(STATUS[s])}
              </option>
            ))}
          </Select>
        </Field>
        <div className="ml-auto flex flex-wrap gap-2">
          <CsvButton filename={`exams-${today}.csv`} rows={csv} />
          <button type="button" className="btn btn-pri" onClick={() => setEdit("new")}>
            <I.Plus size={17} />
            {t({ ru: "Назначить", uz: "Belgilash" })}
          </button>
        </div>
      </div>

      <p className="mb-2 text-[13.5px] text-muted">{t({ ru: `Найдено: ${rows.length}`, uz: `Topildi: ${rows.length}` })}</p>
      {shown.length ? (
        <section className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-[14px]">
              <thead>
                <tr>
                  <th className={TH}>{t({ ru: "Дата", uz: "Sana" })}</th>
                  <th className={TH}>{t({ ru: "Класс", uz: "Sinf" })}</th>
                  <th className={TH}>{t({ ru: "Контрольная", uz: "Nazorat ishi" })}</th>
                  <th className={TH}>{t({ ru: "Учитель", uz: "O'qituvchi" })}</th>
                  <th className={TH}>{t({ ru: "Статус", uz: "Holat" })}</th>
                  <th className={TH} />
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => {
                  const heavy = overKey.has(`${r.classId}|${r.date}`) && r.status !== "cancelled";
                  return (
                    <tr key={r.id} className={heavy ? "bg-warn-soft" : ""}>
                      <td className={`${TD} whitespace-nowrap`}>
                        {fmtDayWd(lang, r.date, true)}
                        <span className="block text-[12.5px] text-muted">{t({ ru: `${r.period}-й урок`, uz: `${r.period}-dars` })}</span>
                      </td>
                      <td className={`${TD} font-bold`}>{cname(r.classId)}</td>
                      <td className={TD}>
                        <span className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: dir.subjects[r.subjectId]?.color }} aria-hidden="true" />
                          <span className={r.status === "cancelled" ? "text-muted line-through" : ""}>{t(r.title)}</span>
                        </span>
                        {heavy && <span className="mt-0.5 block text-[12.5px] font-semibold text-warn">{t({ ru: `у класса ${examsOnDay(col.items, r.classId, r.date)} контрольные в этот день`, uz: `sinfda bu kuni ${examsOnDay(col.items, r.classId, r.date)} ta nazorat` })}</span>}
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>{r.teacherId ? shortName(dir.staff[r.teacherId] ?? "") : "—"}</td>
                      <td className={TD}>
                        <Badge tone={r.status === "planned" ? "pri" : r.status === "done" ? "good" : "muted"}>{t(STATUS[r.status])}</Badge>
                        {r.by === "admin" && <span className="ml-1.5 text-[12px] text-muted">{t({ ru: "администрация", uz: "ma'muriyat" })}</span>}
                      </td>
                      <td className={`${TD} whitespace-nowrap text-right`}>
                        {r.status === "planned" && (
                          <>
                            <button type="button" className="btn btn-ghost h-10 w-10 px-0" onClick={() => setEdit(r)} aria-label={t({ ru: "Перенести", uz: "Ko'chirish" })} title={t({ ru: "Перенести", uz: "Ko'chirish" })}>
                              <I.Calendar size={16} />
                            </button>
                            <ConfirmButton
                              className="btn btn-ghost h-10 w-10 px-0"
                              ariaLabel={t({ ru: "Отменить", uz: "Bekor qilish" })}
                              title={t({ ru: "Отменить контрольную?", uz: "Nazorat ishi bekor qilinsinmi?" })}
                              text={`${cname(r.classId)} · ${t(r.title)} · ${fmtDayWd(lang, r.date)}`}
                              confirm={t({ ru: "Отменить", uz: "Bekor qilish" })}
                              danger
                              onConfirm={() => {
                                col.update(r.id, { status: "cancelled" });
                                audit.write("exams", { ru: `Контрольная отменена: ${cname(r.classId)}, ${dir.subjects[r.subjectId]?.name.ru ?? ""}, ${r.date}`, uz: `Nazorat ishi bekor qilindi: ${cname(r.classId)}, ${dir.subjects[r.subjectId]?.name.uz ?? ""}, ${r.date}` });
                                show(t({ ru: "Контрольная отменена", uz: "Nazorat ishi bekor qilindi" }));
                              }}
                            >
                              <I.Close size={16} />
                            </ConfirmButton>
                          </>
                        )}
                        {r.status === "cancelled" && (
                          <button type="button" className="btn btn-ghost h-10 px-3 text-[13px]" onClick={() => col.update(r.id, { status: "planned" })}>
                            {t({ ru: "Вернуть", uz: "Qaytarish" })}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {rows.length > shown.length && (
            <div className="flex justify-center border-t border-line p-3">
              <button type="button" className="btn btn-sec" onClick={() => setLimit((n) => n + 40)}>
                {t({ ru: `Показать ещё (${rows.length - shown.length})`, uz: `Yana ko'rsatish (${rows.length - shown.length})` })}
              </button>
            </div>
          )}
        </section>
      ) : (
        <EmptyRow icon={I.Target}>{t({ ru: "Контрольных не найдено.", uz: "Nazorat ishlari topilmadi." })}</EmptyRow>
      )}

      {edit && (
        <ExamDialog
          exam={edit === "new" ? null : edit}
          all={col.items}
          dir={dir}
          classIds={classIds}
          bells={bells}
          today={today}
          defaultClass={f.class || classIds[0]}
          onClose={() => setEdit(null)}
          onSave={save}
        />
      )}
      <Flash msg={flash} />
    </>
  );
}

function ExamDialog({ exam, all, dir, classIds, bells, today, defaultClass, onClose, onSave }: { exam: ExamRow | null; all: ExamRow[]; dir: Dir; classIds: string[]; bells: Bell[]; today: string; defaultClass: string; onClose: () => void; onSave: (r: ExamRow, isNew: boolean) => void }) {
  const t = useT();
  const [classId, setClass] = useState(exam?.classId ?? defaultClass);
  const [subjectId, setSubject] = useState(exam?.subjectId ?? Object.keys(dir.subjects)[0]);
  const [date, setDate] = useState(exam?.date ?? today);
  const [period, setPeriod] = useState(exam?.period ?? 2);
  const others = all.filter((r) => r.id !== exam?.id);
  const n = isISODate(date) ? examsOnDay(others, classId, date) : 0;
  const sameDay = others.filter((r) => r.classId === classId && r.date === date && r.status !== "cancelled");
  const clash = sameDay.find((r) => r.period === period);
  const ok = isISODate(date) && date >= today && !clash;
  return (
    <Dialog
      open
      onClose={onClose}
      title={exam ? t({ ru: "Перенести контрольную", uz: "Nazorat ishini ko'chirish" }) : t({ ru: "Новая контрольная", uz: "Yangi nazorat ishi" })}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
          <button
            type="button"
            className="btn btn-pri"
            disabled={!ok}
            onClick={() => {
              const num = all.filter((r) => r.classId === classId && r.subjectId === subjectId).length + 1;
              onSave(exam ? { ...exam, date, period } : { id: demoId("ex"), classId, subjectId, date, period, title: dir.subjects[subjectId] ? examTitle({ name: dir.subjects[subjectId].name }, num) : { ru: "", uz: "" }, status: "planned", by: "admin", teacherId: "" }, !exam);
            }}
          >
            <I.Check size={17} />
            {t({ ru: "Сохранить", uz: "Saqlash" })}
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        {exam ? (
          <p className="m-0 text-[14.5px]">
            <b>{t(dir.classes[exam.classId]?.name ?? { ru: "", uz: "" })}</b> · {t(exam.title)}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t({ ru: "Класс", uz: "Sinf" })}>
              <Select value={classId} onChange={setClass} ariaLabel={t({ ru: "Класс", uz: "Sinf" })}>
                {classIds.map((c) => (
                  <option key={c} value={c}>
                    {t(dir.classes[c].name)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t({ ru: "Предмет", uz: "Fan" })}>
              <Select value={subjectId} onChange={setSubject} ariaLabel={t({ ru: "Предмет", uz: "Fan" })}>
                {Object.entries(dir.subjects).map(([id, s]) => (
                  <option key={id} value={id}>
                    {t(s.name)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        )}
        <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
          <Field label={t({ ru: "Дата", uz: "Sana" })}>
            <input type="date" className="field" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label={t({ ru: "Урок", uz: "Dars" })}>
            <Select value={String(period)} onChange={(v) => setPeriod(Number(v))} ariaLabel={t({ ru: "Урок", uz: "Dars" })}>
              {bells.map((b) => (
                <option key={b.period} value={b.period}>
                  {b.period}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div aria-live="polite" className={`rounded-field p-3 text-[14px] ${clash || n >= EXAM_DAY_LIMIT ? "bg-warn-soft" : "bg-surface-2"}`}>
          {clash ? (
            <span className="font-semibold text-bad">{t({ ru: "На этом уроке у класса уже контрольная.", uz: "Bu darsda sinfda allaqachon nazorat ishi bor." })}</span>
          ) : n >= EXAM_DAY_LIMIT ? (
            <span>
              <b className="text-warn">{t({ ru: "Перегрузка. ", uz: "Ortiqcha yuklama. " })}</b>
              {t({ ru: `У класса в этот день уже ${n}: `, uz: `Sinfda bu kuni allaqachon ${n} ta: ` })}
              {sameDay.map((r) => t(dir.subjects[r.subjectId]?.name ?? { ru: "", uz: "" })).join(", ")}. {t({ ru: "Сохранить можно, но лучше выбрать другой день.", uz: "Saqlash mumkin, lekin boshqa kunni tanlagan ma'qul." })}
            </span>
          ) : (
            <span>{isISODate(date) ? t({ ru: `${fmtDayWd("ru", date)}: у класса контрольных — ${n}. Норма — не больше ${EXAM_DAY_LIMIT}.`, uz: `${fmtDayWd("uz", date)}: sinfda nazorat ishlari — ${n}. Me'yor — ${EXAM_DAY_LIMIT} tadan oshmasin.` }) : t({ ru: "Выберите дату", uz: "Sanani tanlang" })}</span>
          )}
        </div>
      </div>
    </Dialog>
  );
}
