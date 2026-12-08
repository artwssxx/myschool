"use client";

import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { MarkBadge } from "@/components/ui";
import type { AttendanceStatus, Excuse, ISODate, MarkKind, WorkOff } from "@/lib/data/helpers";
import { addDays } from "@/lib/data/helpers";
import { fmtDay, plural, tr, type L } from "@/lib/i18n";
import { cellKey, editCell, lessonKey as colKeyOf, markAllPresent, setStatus, type MarkValue } from "@/lib/journal";
import { markTaken } from "@/lib/staff/attendance";
import { EXCUSE_TYPE_LABEL } from "@/lib/staff/excuses";
import { isTaken } from "@/lib/staff/records";
import { isActive, type TeacherLesson } from "@/lib/staff/schedule";
import { buildWorkOffs, composeTask, defaultTemplate, defaultWorkOffDue, plainL, type SaveMode, type WorkOffDraft } from "@/lib/staff/workoffs";
import { Pill, Segmented } from "./bits";
import { useAttendance, useExcuses, useJournalEdits, useLessonInfo, useTemplates, useWorkOffs } from "./store";

export type StudentLite = { id: string; name: string; short: string };

const SEG: { st: AttendanceStatus; label: L; on: string }[] = [
  { st: "present", label: { ru: "Есть", uz: "Bor" }, on: "bg-good-soft text-good" },
  { st: "late", label: { ru: "Опоздал", uz: "Kechikdi" }, on: "bg-acc-soft text-acc-text" },
  { st: "absent", label: { ru: "Нет", uz: "Yo'q" }, on: "bg-bad-soft text-bad" },
];
const TONE: Record<MarkValue, string> = { 5: "bg-good-soft text-good", 4: "bg-pri-soft text-pri-text", 3: "bg-warn-soft text-warn", 2: "bg-bad-soft text-bad" };

/** Правка посещаемости учителем — 7 дней после урока (дальше — администрация). */
export const EDIT_WINDOW_DAYS = 7;

export default function LessonRoster({
  lesson,
  today,
  now,
  students,
  baseStatuses,
  baseMarks,
  untaken,
  nextLesson,
  workOffsSeed,
  excusesSeed,
  teacherId,
}: {
  lesson: TeacherLesson;
  today: ISODate;
  now: string;
  students: StudentLite[];
  baseStatuses: Record<string, AttendanceStatus>;
  baseMarks: Record<string, { value: MarkValue; kind: MarkKind }>;
  untaken: boolean;
  nextLesson: { date: ISODate; period: number } | null;
  workOffsSeed: WorkOff[];
  excusesSeed: Excuse[];
  teacherId: string;
}) {
  const { lang } = useSchool();
  const t = useT();
  const { edits, update } = useJournalEdits(lesson.classId);
  const att = useAttendance();
  const excuses = useExcuses(excusesSeed);
  const [open, setOpen] = useState<string | null>(null);
  const col = colKeyOf(lesson.date, lesson.period);
  const ck = (id: string) => cellKey(col, id);
  const status = (id: string): AttendanceStatus => edits.att[ck(id)] ?? baseStatuses[id] ?? "present";
  const markOf = (id: string): { value: MarkValue; kind: MarkKind; comment?: string } | null => {
    const k = ck(id);
    if (k in edits.marks) {
      const v = edits.marks[k];
      return v == null ? null : { value: v, kind: baseMarks[id]?.kind ?? "lesson", comment: edits.comments?.[k] };
    }
    return baseMarks[id] ?? null;
  };
  const taken = isTaken(lesson, att.store.taken, new Set(untaken ? [lesson.key] : []), today);
  const future = lesson.date > today;
  const locked = lesson.date < addDays(today, -EDIT_WINDOW_DAYS);
  const active = isActive(lesson);
  const canMark = active && !future && !locked;
  const counts = { present: 0, late: 0, absent: 0 };
  for (const s of students) {
    const st = status(s.id);
    if (st === "late") counts.late++;
    else if (st === "absent" || st === "excused") counts.absent++;
    else counts.present++;
  }
  const excuseOf = (id: string) => excuses.items.find((e) => e.studentId === id && e.status === "approved" && e.from <= lesson.date && lesson.date <= e.to && (!e.periods?.length || e.periods.includes(lesson.period)));

  const setSt = (id: string, st: AttendanceStatus) => update((e) => setStatus(e, ck(id), st));
  const everyone = () => {
    update((e) => markAllPresent(e, col, students.map((s) => s.id)));
    att.update((s) => markTaken(s, lesson.key));
  };
  const saveMark = (id: string, v: MarkValue, comment: string) => {
    update((e) => editCell(e, ck(id), v, comment));
    setOpen(null);
  };
  const clearMark = (id: string) => {
    update((e) => {
      const comments = { ...(e.comments ?? {}) };
      delete comments[ck(id)];
      return { ...e, marks: { ...e.marks, [ck(id)]: null }, comments };
    });
    setOpen(null);
  };

  const absent = students.filter((s) => {
    const st = status(s.id);
    return st === "absent" || st === "excused";
  });
  const marksCount = students.filter((s) => markOf(s.id)).length;

  return (
    <section id="attendance" className="card scroll-mt-20 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-[16px] font-bold">{t({ ru: "Посещаемость и оценки", uz: "Davomat va baholar" })}</h2>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {!active ? (
              <Pill tone="muted">{t({ ru: "Урок не проводится", uz: "Dars o'tkazilmaydi" })}</Pill>
            ) : future ? (
              <Pill tone="muted" icon={I.Clock}>{t({ ru: "Отметить можно в день урока", uz: "Dars kuni belgilash mumkin" })}</Pill>
            ) : taken ? (
              <Pill tone="good" icon={I.Check}>{t({ ru: "Посещаемость отмечена", uz: "Davomat belgilandi" })}</Pill>
            ) : (
              <Pill tone="bad" icon={I.Alert}>{t({ ru: "Посещаемость не отмечена", uz: "Davomat belgilanmagan" })}</Pill>
            )}
            {locked && active && <Pill tone="muted" icon={I.Lock}>{t({ ru: "Прошло больше 7 дней — правка через администрацию", uz: "7 kundan ko'p o'tdi — ma'muriyat orqali o'zgartiriladi" })}</Pill>}
          </div>
        </div>
        {canMark && (
          <button type="button" className="btn btn-pri" onClick={everyone}>
            <I.CheckCircle size={18} />
            {t({ ru: "Все на месте", uz: "Hammasi joyida" })}
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 border-b border-line p-4 sm:px-5" aria-live="polite">
        <Count n={counts.present} label={t({ ru: "есть", uz: "bor" })} tone="bg-good-soft text-good" />
        <Count n={counts.late} label={t({ ru: "опоздали", uz: "kechikdi" })} tone="bg-acc-soft text-acc-text" />
        <Count n={counts.absent} label={t({ ru: "нет", uz: "yo'q" })} tone="bg-bad-soft text-bad" />
      </div>

      <ol>
        {students.map((s, i) => {
          const st = status(s.id);
          const m = markOf(s.id);
          const ex = excuseOf(s.id);
          const k = ck(s.id);
          const edited = (k in edits.att && edits.att[k] !== (baseStatuses[s.id] ?? "present")) || k in edits.marks;
          return (
            <li key={s.id} className="border-b border-line last:border-b-0">
              <div className="flex flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:px-5">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span className="w-5 flex-none text-right text-[12px] tabular-nums text-muted">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold">{s.name}</span>
                    {(ex || st === "excused" || edited) && (
                      <span className="mt-0.5 flex flex-wrap gap-1">
                        {ex ? (
                          <Pill tone="warn" icon={I.FileText}>
                            {t({ ru: "Справка", uz: "Ariza" })}: {t(EXCUSE_TYPE_LABEL[ex.type]).toLowerCase()}
                          </Pill>
                        ) : st === "excused" ? (
                          <Pill tone="warn">{t({ ru: "Уважительная причина", uz: "Sababli" })}</Pill>
                        ) : null}
                        {edited && <Pill tone="acc">{t({ ru: "изменено", uz: "o'zgartirildi" })}</Pill>}
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex flex-none items-center gap-2 pl-7 sm:pl-0">
                  <div role="radiogroup" aria-label={s.name} className="grid flex-1 grid-cols-3 gap-0.5 rounded-btn border border-line p-0.5 sm:flex-none">
                    {SEG.map((o) => {
                      const on = o.st === "absent" ? st === "absent" || st === "excused" : st === o.st;
                      return (
                        <button
                          key={o.st}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          disabled={!canMark}
                          onClick={() => setSt(s.id, o.st)}
                          className={`min-h-10 rounded-btn px-2 text-[13px] font-bold disabled:cursor-not-allowed sm:min-w-[74px] ${on ? o.on : "text-muted enabled:hover:bg-surface-2 enabled:hover:text-ink"}`}
                        >
                          {t(o.label)}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(open === s.id ? null : s.id)}
                    disabled={!active || future}
                    aria-expanded={open === s.id}
                    aria-label={`${t({ ru: "Оценка", uz: "Baho" })}: ${s.name}`}
                    title={m?.comment}
                    className="relative flex h-11 w-11 flex-none items-center justify-center rounded-btn border border-line hover:bg-surface-2 disabled:opacity-40"
                  >
                    {m ? <MarkBadge value={m.value} size="sm" control={m.kind === "control"} /> : <I.Plus size={17} />}
                    {m?.comment && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-acc" aria-hidden="true" />}
                  </button>
                </div>
              </div>
              {open === s.id && <MarkPanel key={s.id} current={m} absent={st === "absent" || st === "excused"} onSave={(v, c) => saveMark(s.id, v, c)} onClear={() => clearMark(s.id)} onClose={() => setOpen(null)} />}
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-surface-2 px-4 py-2.5 text-[13px] text-muted sm:px-5">
        <span>{t({ ru: `Оценок за урок: ${marksCount}`, uz: `Dars uchun baholar: ${marksCount}` })}</span>
        <span>{t({ ru: "Отметки видны в журнале и у классного руководителя", uz: "Belgilar jurnalda va sinf rahbarida ko'rinadi" })}</span>
      </div>

      {active && !future && absent.length > 0 && (
        <WorkOffs lesson={lesson} today={today} absent={absent} nextLesson={nextLesson} workOffsSeed={workOffsSeed} teacherId={teacherId} now={now} lang={lang} />
      )}
    </section>
  );
}

function Count({ n, label, tone }: { n: number; label: string; tone: string }) {
  return (
    <div className={`rounded-btn px-3 py-2 ${tone}`}>
      <div className="h-display text-[22px] tabular-nums">{n}</div>
      <div className="text-[12.5px] font-bold">{label}</div>
    </div>
  );
}

export function MarkPanel({ current, absent, onSave, onClear, onClose }: { current: { value: MarkValue; comment?: string } | null; absent: boolean; onSave: (v: MarkValue, comment: string) => void; onClear: () => void; onClose: () => void }) {
  const t = useT();
  const [v, setV] = useState<MarkValue | null>(current?.value ?? null);
  const [comment, setComment] = useState(current?.comment ?? "");
  return (
    <div className="mx-4 mb-3 rounded-field border border-line bg-surface-2 p-3 sm:mx-5">
      {absent && <p className="mb-2 text-[13px] text-warn">{t({ ru: "Ученик отмечен отсутствующим: оценка снимет пропуск.", uz: "O'quvchi kelmagan deb belgilangan: baho qo'yilsa, qoldirish olib tashlanadi." })}</p>}
      <div className="grid grid-cols-4 gap-1.5 sm:max-w-[280px]">
        {([5, 4, 3, 2] as MarkValue[]).map((x) => (
          <button key={x} type="button" onClick={() => setV(x)} aria-pressed={v === x} className={`h-11 rounded-chip text-[17px] font-extrabold tabular-nums ${TONE[x]} ${v === x ? "ring-2 ring-current" : ""}`}>
            {x}
          </button>
        ))}
      </div>
      <label className="mt-2 grid gap-1 text-[12.5px] font-bold text-muted">
        {t({ ru: "Комментарий (видят ученик и родитель)", uz: "Izoh (o'quvchi va ota-ona ko'radi)" })}
        <input className="field text-[14px] font-normal text-ink" value={comment} maxLength={300} onChange={(e) => setComment(e.target.value)} placeholder={t({ ru: "Например: отличный ответ у доски", uz: "Masalan: doskada a'lo javob" })} />
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="btn btn-pri" disabled={!v} onClick={() => v && onSave(v, comment)}>
          {t({ ru: "Поставить", uz: "Qo'yish" })}
        </button>
        {current && (
          <button type="button" className="btn btn-sec" onClick={onClear}>
            {t({ ru: "Убрать оценку", uz: "Bahoni olib tashlash" })}
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {t({ ru: "Отмена", uz: "Bekor qilish" })}
        </button>
      </div>
    </div>
  );
}

// ——— Отработки для отсутствующих ———

function WorkOffs({
  lesson,
  today,
  absent,
  nextLesson,
  workOffsSeed,
  teacherId,
  lang,
}: {
  lesson: TeacherLesson;
  today: ISODate;
  now: string;
  absent: StudentLite[];
  nextLesson: { date: ISODate; period: number } | null;
  workOffsSeed: WorkOff[];
  teacherId: string;
  lang: "ru" | "uz";
}) {
  const t = useT();
  const wos = useWorkOffs(workOffsSeed);
  const tpl = useTemplates();
  const info = useLessonInfo();
  const skipped = !!info.map[lesson.key]?.noWorkOff;
  const def = defaultTemplate(tpl.list);
  const due0 = defaultWorkOffDue(lesson.date, nextLesson?.date ?? null, today);
  const existing = wos.items.filter((w) => w.date === lesson.date && w.period === lesson.period && w.subjectId === lesson.subjectId);
  const withWo = new Set(existing.map((w) => w.studentId));
  const todo = absent.filter((s) => !withWo.has(s.id));
  const [mode, setMode] = useState<SaveMode>("each");
  const [common, setCommon] = useState<WorkOffDraft>({ templateId: def?.id ?? "", extra: "", due: due0 });
  const [drafts, setDrafts] = useState<Record<string, WorkOffDraft>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const draftOf = (id: string): WorkOffDraft => drafts[id] ?? { templateId: def?.id ?? "", extra: "", due: due0 };
  const names = useMemo(() => Object.fromEntries(absent.map((s) => [s.id, s.name])), [absent]);

  const save = () => {
    if (mode === "none") {
      info.patch(lesson.key, { noWorkOff: true });
      return;
    }
    const list = buildWorkOffs({
      mode,
      lesson: { date: lesson.date, period: lesson.period, subjectId: lesson.subjectId, teacherId },
      absent: todo.map((s) => s.id),
      drafts: Object.fromEntries(todo.map((s) => [s.id, draftOf(s.id)])),
      common,
      templates: tpl.list,
      existing: wos.items,
    });
    for (const w of list) wos.add(w);
  };

  const tplSelect = (value: string, onChange: (v: string) => void, label: string) => (
    <label className="grid gap-1 text-[12px] font-bold text-muted">
      {label}
      <select className="field text-[14px] font-semibold text-ink" value={value} onChange={(e) => onChange(e.target.value)}>
        {tpl.list.map((x) => (
          <option key={x.id} value={x.id}>
            {tr(lang, x.title)}
            {x.isDefault ? ` · ${t({ ru: "по умолчанию", uz: "standart" })}` : ""}
          </option>
        ))}
        <option value="">{t({ ru: "Без шаблона — только свой текст", uz: "Shablonsiz — faqat o'z matnim" })}</option>
      </select>
    </label>
  );

  return (
    <div className="border-t border-line p-4 sm:px-5">
      <h3 className="flex items-center gap-2 text-[15px] font-bold">
        <I.Repeat size={18} />
        {t({ ru: "Отработка для отсутствующих", uz: "Qatnashmaganlar uchun qayta topshirish" })}
      </h3>

      {existing.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {existing.map((w) => (
            <li key={w.id} className="rounded-field border border-line p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">{names[w.studentId] ?? ""}</span>
                {w.status === "done" ? <Pill tone="good" icon={I.Check}>{t({ ru: "Выполнена", uz: "Bajarildi" })}</Pill> : <Pill tone={w.due < today ? "bad" : "warn"} icon={I.Clock}>{t({ ru: `до ${fmtDay("ru", w.due, true)}`, uz: `${fmtDay("uz", w.due, true)} gacha` })}</Pill>}
              </div>
              {editing === w.id ? (
                <EditWorkOff w={w} lang={lang} onSave={(p) => { wos.update(w.id, p); setEditing(null); }} onCancel={() => setEditing(null)} />
              ) : (
                <>
                  <p className="mt-1 text-[14px] text-ink-2">{tr(lang, w.task)}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {w.status === "open" ? (
                      <button type="button" className="btn btn-sec min-h-10 px-3 text-[13px]" onClick={() => wos.update(w.id, { status: "done", doneAt: today })}>
                        <I.Check size={16} />
                        {t({ ru: "Выполнена", uz: "Bajarildi" })}
                      </button>
                    ) : (
                      <button type="button" className="btn btn-sec min-h-10 px-3 text-[13px]" onClick={() => wos.update(w.id, { status: "open", doneAt: undefined })}>
                        <I.Repeat size={16} />
                        {t({ ru: "Вернуть", uz: "Qaytarish" })}
                      </button>
                    )}
                    <button type="button" className="btn btn-ghost min-h-10 px-3 text-[13px]" onClick={() => setEditing(w.id)}>
                      <I.Pencil size={16} />
                      {t({ ru: "Изменить", uz: "O'zgartirish" })}
                    </button>
                    <button type="button" className="btn btn-ghost min-h-10 px-3 text-[13px] text-bad" onClick={() => wos.remove(w.id)}>
                      <I.Trash size={16} />
                      {t({ ru: "Удалить", uz: "O'chirish" })}
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {todo.length > 0 && skipped && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-[14px] text-muted">
          {t({ ru: `Без отработки: ${todo.map((s) => s.short).join(", ")}`, uz: `Qayta topshirishsiz: ${todo.map((s) => s.short).join(", ")}` })}
          <button type="button" className="font-bold text-pri-text hover:underline" onClick={() => info.patch(lesson.key, { noWorkOff: false })}>
            {t({ ru: "Назначить", uz: "Tayinlash" })}
          </button>
        </p>
      )}

      {todo.length > 0 && !skipped && (
        <div className="mt-3 grid gap-3">
          <p className="text-[13.5px] text-muted">
            {t({
              ru: `${todo.length} ${plural(todo.length, "ученик", "ученика", "учеников")} без отработки. Задание и срок по умолчанию — из шаблона и до следующего урока.`,
              uz: `${todo.length} nafar o'quvchida qayta topshirish yo'q. Standart topshiriq va muddat — shablondan va keyingi dargacha.`,
            })}
          </p>
          <Segmented
            label={t({ ru: "Как назначить", uz: "Qanday tayinlash" })}
            value={mode}
            onChange={setMode}
            options={[
              { value: "each", label: t({ ru: "Каждому своё", uz: "Har biriga" }) },
              { value: "common", label: t({ ru: "Одно общее", uz: "Bitta umumiy" }) },
              { value: "none", label: t({ ru: "Без отработки", uz: "Kerak emas" }) },
            ]}
          />
          {mode === "common" && (
            <div className="grid gap-2 rounded-field border border-line p-3 sm:grid-cols-2">
              {tplSelect(common.templateId, (v) => setCommon({ ...common, templateId: v }), t({ ru: "Шаблон", uz: "Shablon" }))}
              <label className="grid gap-1 text-[12px] font-bold text-muted">
                {t({ ru: "Срок", uz: "Muddat" })}
                <input type="date" className="field text-[14px] font-semibold text-ink" value={common.due} min={today} onChange={(e) => setCommon({ ...common, due: e.target.value || due0 })} />
              </label>
              <label className="grid gap-1 text-[12px] font-bold text-muted sm:col-span-2">
                {t({ ru: "Дополнение к заданию", uz: "Topshiriqqa qo'shimcha" })}
                <input className="field text-[14px] font-normal text-ink" value={common.extra} maxLength={300} onChange={(e) => setCommon({ ...common, extra: e.target.value })} placeholder={t({ ru: "Например: № 214–216", uz: "Masalan: № 214–216" })} />
              </label>
              <p className="text-[13px] text-muted sm:col-span-2">{tr(lang, composeTask(tpl.list.find((x) => x.id === common.templateId), common.extra)) || "—"}</p>
            </div>
          )}
          {mode === "each" && (
            <ul className="grid gap-2">
              {todo.map((s) => {
                const d = draftOf(s.id);
                const set = (p: Partial<WorkOffDraft>) => setDrafts((x) => ({ ...x, [s.id]: { ...d, ...p } }));
                return (
                  <li key={s.id} className="grid gap-2 rounded-field border border-line p-3 sm:grid-cols-[1fr_1fr_150px]">
                    <div className="font-bold sm:col-span-3">{s.name}</div>
                    {tplSelect(d.templateId, (v) => set({ templateId: v }), t({ ru: "Шаблон", uz: "Shablon" }))}
                    <label className="grid gap-1 text-[12px] font-bold text-muted">
                      {t({ ru: "Дополнение", uz: "Qo'shimcha" })}
                      <input className="field text-[14px] font-normal text-ink" value={d.extra} maxLength={300} onChange={(e) => set({ extra: e.target.value })} />
                    </label>
                    <label className="grid gap-1 text-[12px] font-bold text-muted">
                      {t({ ru: "Срок", uz: "Muddat" })}
                      <input type="date" className="field text-[14px] font-semibold text-ink" value={d.due} min={today} onChange={(e) => set({ due: e.target.value || due0 })} />
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
          <div>
            <button type="button" className="btn btn-pri" onClick={save}>
              <I.Check size={18} />
              {mode === "each"
                ? t({ ru: "Сохранить с заданиями каждому", uz: "Har biriga topshiriq bilan saqlash" })
                : mode === "common"
                  ? t({ ru: "Сохранить с одним заданием", uz: "Bitta topshiriq bilan saqlash" })
                  : t({ ru: "Сохранить без отработки", uz: "Qayta topshirishsiz saqlash" })}
            </button>
          </div>
        </div>
      )}
      {todo.length === 0 && existing.length > 0 && <p className="mt-2 text-[13px] text-muted">{t({ ru: "Ученики видят отработку в своём кабинете.", uz: "O'quvchilar qayta topshirishni o'z kabinetida ko'radi." })}</p>}
    </div>
  );
}

export function EditWorkOff({ w, lang, onSave, onCancel }: { w: WorkOff; lang: "ru" | "uz"; onSave: (p: Partial<WorkOff>) => void; onCancel: () => void }) {
  const t = useT();
  const [text, setText] = useState(tr(lang, w.task));
  const [due, setDue] = useState(w.due);
  return (
    <div className="mt-2 grid gap-2">
      <textarea className="field min-h-[80px] text-[14px]" value={text} maxLength={600} onChange={(e) => setText(e.target.value)} aria-label={t({ ru: "Задание", uz: "Topshiriq" })} />
      <label className="grid gap-1 text-[12px] font-bold text-muted sm:max-w-[200px]">
        {t({ ru: "Срок", uz: "Muddat" })}
        <input type="date" className="field text-[14px] font-semibold text-ink" value={due} onChange={(e) => setDue(e.target.value || w.due)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-pri" disabled={!text.trim()} onClick={() => onSave({ task: text.trim() === tr(lang, w.task) ? w.task : plainL(text), due })}>
          {t({ ru: "Сохранить", uz: "Saqlash" })}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          {t({ ru: "Отмена", uz: "Bekor qilish" })}
        </button>
      </div>
    </div>
  );
}

