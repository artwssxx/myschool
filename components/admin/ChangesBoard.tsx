"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { Dir } from "@/lib/admin/dir";
import { fmtDayWd, isISODate, shortName } from "@/lib/admin/format";
import { CHANGE_LABEL, ROOM_KIND, roomLabel } from "@/lib/admin/labels";
import { applyTimetableEdits, findConflicts, isSchoolDay, lessonsOnDate, type DayLesson, type Room, type SchoolLesson, type TimetableEdits } from "@/lib/admin/timetable";
import { addDays, weekdayOf, type Bell, type LessonChange, type StaffMember } from "@/lib/data/helpers";
import { DEMO_KEYS, demoId, useDemoCollection, useDemoState } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import { ConfirmButton, Dialog, Field, Flash, Select, useAudit, useFlash, useUrlState } from "./client";
import { ADMIN_KEYS } from "./keys";
import { useInactive } from "./store";
import { Badge, EmptyRow } from "./ui";

// Замены и отмены на конкретный день: замена учителя, другой кабинет, отмена, дополнительный урок.
// Пишет в общую коллекцию DEMO_KEYS.lessonChanges — ученики, родители и учителя видят изменения у себя.

export interface ChangesProps {
  template: SchoolLesson[];
  rooms: Room[];
  bells: Bell[];
  weekDays: number;
  dir: Dir;
  staff: StaffMember[];
  classIds: string[];
  seed: LessonChange[];
  today: string;
  initial: { date: string; class: string; only: string; period: string };
}

type Notified = Record<string, { students: boolean; teachers: boolean; at: string }>;
type Kind = LessonChange["kind"];
interface Target {
  lesson: DayLesson | null;
}

const NO_EDITS: TimetableEdits = {};
const NO_NOTIFIED: Notified = {};

export default function ChangesBoard(p: ChangesProps) {
  const t = useT();
  const { lang } = useSchool();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const inactive = useInactive();
  const col = useDemoCollection<LessonChange>(DEMO_KEYS.lessonChanges, p.seed);
  const [edits] = useDemoState<TimetableEdits>(ADMIN_KEYS.timetable, NO_EDITS);
  const [notified, setNotified] = useDemoState<Notified>(ADMIN_KEYS.notified, NO_NOTIFIED);
  const [q, setQ] = useUrlState(p.initial);
  const [target, setTarget] = useState<Target | null>(null);

  const date = isISODate(q.date) ? q.date : p.today;
  const template = useMemo(() => applyTimetableEdits(p.template, edits, p.bells), [p.template, edits, p.bells]);
  const day = useMemo(() => lessonsOnDate(template, date, { weekDays: p.weekDays, bells: p.bells, changes: col.items, inactive }), [template, date, p.weekDays, p.bells, col.items, inactive]);
  const schoolDay = isSchoolDay(date, p.weekDays);
  const need = day.filter((l) => l.needsTeacher);
  const changed = day.filter((l) => l.change);
  const only = q.only === "all" || q.only === "need" ? q.only : "attention";
  const list = day
    .filter((l) => (only === "need" ? l.needsTeacher : only === "attention" ? l.needsTeacher || l.change : true))
    .filter((l) => !q.class || l.classId === q.class)
    .sort((a, b) => p.classIds.indexOf(a.classId) - p.classIds.indexOf(b.classId) || a.period - b.period);

  // Ссылка из обзора: ?date&class&period — сразу открыть окно замены.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !col.ready || !p.initial.period || !p.initial.class) return;
    const l = day.find((x) => x.classId === p.initial.class && String(x.period) === p.initial.period && !x.extra);
    opened.current = true;
    if (l) setTarget({ lesson: l });
  }, [col.ready, day, p.initial.class, p.initial.period]);

  const step = (dir: 1 | -1) => {
    let d = addDays(date, dir);
    for (let i = 0; i < 40 && !isSchoolDay(d, p.weekDays); i++) d = addDays(d, dir);
    setQ({ date: d, period: "" });
  };

  const cname = (cid: string) => t(p.dir.classes[cid]?.name ?? { ru: cid, uz: cid });
  const sname = (sid?: string) => (sid && p.dir.subjects[sid] ? t(p.dir.subjects[sid].name) : "");
  const tname = (tid?: string) => (tid ? (p.dir.staff[tid] ?? tid) : "");

  const describe = (c: LessonChange): string => {
    const parts = [t(CHANGE_LABEL[c.kind])];
    if (c.kind === "substitute" && c.teacherId) parts.push(tname(c.teacherId));
    if (c.kind === "extra" && c.subjectId) parts.push(`${sname(c.subjectId)}, ${tname(c.teacherId)}`);
    if (c.room && c.kind !== "cancel") parts.push(t(roomLabel(c.room)));
    return parts.join(" · ");
  };

  const notify = (c: LessonChange, students: boolean, teachers: boolean) => {
    if (!students && !teachers) return;
    setNotified((m) => ({ ...m, [c.id]: { students, teachers, at: new Date().toISOString() } }));
  };

  const save = (lesson: DayLesson | null, ch: Omit<LessonChange, "id">, n: { students: boolean; teachers: boolean }) => {
    let saved: LessonChange;
    if (lesson?.change && !lesson.extra) {
      const patch = { kind: ch.kind, teacherId: ch.teacherId, subjectId: ch.subjectId, room: ch.room, note: ch.note };
      col.update(lesson.change.id, patch);
      saved = { ...lesson.change, ...patch };
    } else {
      saved = { id: demoId("lc"), ...ch };
      col.add(saved);
    }
    notify(saved, n.students, n.teachers);
    const when = { ru: `${fmtDayWd("ru", saved.date, true)}, ${cname(saved.classId)}, ${saved.period}-й урок`, uz: `${fmtDayWd("uz", saved.date, true)}, ${cname(saved.classId)}, ${saved.period}-dars` };
    audit.write("changes", { ru: `${CHANGE_LABEL[saved.kind].ru}: ${when.ru}${saved.teacherId ? ` — ${tname(saved.teacherId)}` : ""}`, uz: `${CHANGE_LABEL[saved.kind].uz}: ${when.uz}${saved.teacherId ? ` — ${tname(saved.teacherId)}` : ""}` });
    show(n.students || n.teachers ? t({ ru: "Сохранено, уведомления отправлены (демо)", uz: "Saqlandi, xabarnomalar yuborildi (demo)" }) : t({ ru: "Сохранено", uz: "Saqlandi" }));
    setTarget(null);
  };

  const removeChange = (c: LessonChange) => {
    col.remove(c.id);
    audit.write("changes", { ru: `Снято изменение: ${CHANGE_LABEL[c.kind].ru}, ${cname(c.classId)}, ${c.period}-й урок, ${fmtDayWd("ru", c.date, true)}`, uz: `O'zgarish bekor qilindi: ${CHANGE_LABEL[c.kind].uz}, ${cname(c.classId)}, ${c.period}-dars, ${fmtDayWd("uz", c.date, true)}` });
    show(t({ ru: "Изменение снято, урок идёт по расписанию", uz: "O'zgarish bekor qilindi, dars jadval bo'yicha" }));
  };

  // Журнал по дням: предстоящие (с сегодняшнего), затем прошедшие.
  const byDay = useMemo(() => {
    const m = new Map<string, LessonChange[]>();
    for (const c of col.items) m.set(c.date, [...(m.get(c.date) ?? []), c]);
    const days = [...m.keys()];
    const upcoming = days.filter((d) => d >= p.today).sort();
    const past = days.filter((d) => d < p.today).sort().reverse();
    return { upcoming: upcoming.map((d) => ({ d, items: m.get(d)!.sort((a, b) => a.period - b.period) })), past: past.map((d) => ({ d, items: m.get(d)!.sort((a, b) => a.period - b.period) })) };
  }, [col.items, p.today]);

  const tabs: { key: string; label: L; n?: number }[] = [
    { key: "attention", label: { ru: "Требуют внимания", uz: "E'tibor talab qiladi" }, n: new Set([...need, ...changed]).size },
    { key: "need", label: { ru: "Нужна замена", uz: "Almashtirish kerak" }, n: need.length },
    { key: "all", label: { ru: "Все уроки", uz: "Barcha darslar" } },
  ];

  return (
    <>
      <section className="card card-pad mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex items-end gap-1.5">
            <button type="button" className="btn btn-sec h-11 w-11 px-0" onClick={() => step(-1)} aria-label={t({ ru: "Предыдущий учебный день", uz: "Oldingi o'quv kuni" })}>
              <I.ChevronLeft size={19} />
            </button>
            <Field label={t({ ru: "Дата", uz: "Sana" })}>
              <input type="date" className="field w-[11.5rem]" value={date} onChange={(e) => isISODate(e.target.value) && setQ({ date: e.target.value, period: "" })} />
            </Field>
            <button type="button" className="btn btn-sec h-11 w-11 px-0" onClick={() => step(1)} aria-label={t({ ru: "Следующий учебный день", uz: "Keyingi o'quv kuni" })}>
              <I.ChevronRight size={19} />
            </button>
          </div>
          <Field label={t({ ru: "Класс", uz: "Sinf" })} className="min-w-[9rem] flex-1 sm:max-w-[14rem]">
            <Select value={q.class} onChange={(v) => setQ({ class: v })} ariaLabel={t({ ru: "Класс", uz: "Sinf" })}>
              <option value="">{t({ ru: "Все классы", uz: "Barcha sinflar" })}</option>
              {p.classIds.map((c) => (
                <option key={c} value={c}>
                  {cname(c)}
                </option>
              ))}
            </Select>
          </Field>
          <button type="button" className="btn btn-pri ml-auto" onClick={() => setTarget({ lesson: null })}>
            <I.Plus size={17} />
            {t({ ru: "Добавить урок", uz: "Dars qo'shish" })}
          </button>
        </div>
        <p className="mb-0 mt-3 text-[15px] font-semibold text-ink">
          {fmtDayWd(lang, date)}
          {date === p.today && <span className="ml-2 text-[13px] font-normal text-muted">{t({ ru: "сегодня", uz: "bugun" })}</span>}
        </p>
      </section>

      <div className="tabs-row mb-3" role="tablist">
        {tabs.map((x) => (
          <button key={x.key} type="button" role="tab" aria-selected={only === x.key} className="tab" onClick={() => setQ({ only: x.key === "attention" ? "" : x.key })}>
            {t(x.label)}
            {x.n != null && <span className="ml-1 tabular-nums opacity-70">{x.n}</span>}
          </button>
        ))}
      </div>

      <section className="card mb-6 overflow-hidden">
        {!schoolDay && !day.length ? (
          <div className="card-pad">
            <EmptyRow icon={I.Calendar}>{t({ ru: "В этот день уроков нет: выходной или каникулы. Можно добавить дополнительный урок.", uz: "Bu kunda dars yo'q: dam olish yoki ta'til. Qo'shimcha dars qo'shish mumkin." })}</EmptyRow>
          </div>
        ) : list.length ? (
          <ul className="m-0 grid grid-cols-1 list-none p-0">
            {list.map((l, i) => {
              const s = p.dir.subjects[l.subjectId];
              const head = i === 0 || list[i - 1].classId !== l.classId;
              const n = l.change ? notified[l.change.id] : undefined;
              return (
                <li key={`${l.classId}:${l.period}:${l.extra ? "x" : ""}`} className={`grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 gap-y-2 border-line px-4 py-3 sm:grid-cols-[2.25rem_4rem_minmax(0,1fr)_auto] sm:items-center ${head && i ? "border-t-2" : "border-t"} first:border-t-0`}>
                  <span className="row-span-2 text-center sm:row-span-1">
                    <span className="block text-[17px] font-extrabold leading-none">{l.period}</span>
                    <span className="block text-[11px] tabular-nums text-muted">{l.start}</span>
                  </span>
                  <span className="hidden font-bold sm:block">{cname(l.classId)}</span>
                  <span className={`min-w-0 ${l.cancelled ? "text-muted line-through" : ""}`}>
                    <span className="flex min-w-0 items-center gap-2 text-[14.5px]">
                      <span className="font-bold sm:hidden">{cname(l.classId)}</span>
                      <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: s?.color }} aria-hidden="true" />
                      <span className="truncate font-semibold">{s ? t(s.name) : l.subjectId}</span>
                    </span>
                    <span className="block truncate text-[13px] text-muted">
                      {l.teacherId ? tname(l.teacherId) : t({ ru: "Учитель не назначен", uz: "O'qituvchi tayinlanmagan" })}
                      {l.plannedTeacherId ? ` · ${t({ ru: "вместо", uz: "o'rniga" })} ${shortName(tname(l.plannedTeacherId))}` : ""}
                      {` · ${t(roomLabel(l.room))}`}
                      {l.plannedRoom ? ` · ${t({ ru: "был", uz: "edi" })} ${l.plannedRoom}` : ""}
                    </span>
                    {l.change?.note && <span className="block truncate text-[12.5px] italic text-muted">{l.change.note}</span>}
                  </span>
                  <span className="col-start-2 flex flex-wrap items-center gap-2 sm:col-start-auto sm:justify-end">
                    {l.needsTeacher && <Badge tone="bad">{l.teacherId && inactive.has(l.teacherId) ? t({ ru: "Учитель деактивирован", uz: "O'qituvchi o'chirilgan" }) : t({ ru: "Нужна замена", uz: "Almashtirish kerak" })}</Badge>}
                    {l.change && <Badge tone={l.cancelled ? "muted" : "acc"}>{t(CHANGE_LABEL[l.change.kind])}</Badge>}
                    {l.change &&
                      (n ? (
                        <Badge tone="good">
                          <I.Send size={13} />
                          {t({ ru: "Уведомлены", uz: "Xabar berildi" })}
                        </Badge>
                      ) : (
                        <button type="button" className="btn btn-ghost h-10 px-3 text-[13.5px]" onClick={() => { notify(l.change!, true, true); show(t({ ru: "Уведомления отправлены (демо)", uz: "Xabarnomalar yuborildi (demo)" })); }}>
                          <I.Send size={15} />
                          {t({ ru: "Уведомить", uz: "Xabar berish" })}
                        </button>
                      ))}
                    <button type="button" className={`btn h-10 ${l.needsTeacher ? "btn-pri" : "btn-sec"}`} onClick={() => setTarget({ lesson: l })}>
                      {l.change ? <I.Pencil size={16} /> : <I.Swap size={16} />}
                      {l.change ? t({ ru: "Изменить", uz: "O'zgartirish" }) : l.needsTeacher ? t({ ru: "Назначить", uz: "Tayinlash" }) : t({ ru: "Заменить", uz: "Almashtirish" })}
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="card-pad">
            <EmptyRow>
              {only === "all" ? t({ ru: "Уроков не найдено.", uz: "Darslar topilmadi." }) : t({ ru: "Все уроки с учителями, замен и отмен нет.", uz: "Barcha darslar o'qituvchili, almashtirish va bekor qilishlar yo'q." })}
            </EmptyRow>
          </div>
        )}
      </section>

      <h2 className="h-display mb-3 text-[22px]">{t({ ru: "Журнал замен по дням", uz: "Kunlar bo'yicha almashtirishlar" })}</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {[
          { key: "up", title: { ru: "Предстоящие", uz: "Kelgusi" }, days: byDay.upcoming },
          { key: "past", title: { ru: "Прошедшие", uz: "O'tgan" }, days: byDay.past.slice(0, 10) },
        ].map((g) => (
          <section key={g.key} className="card card-pad min-w-0">
            <h3 className="mb-3 mt-0 text-[15px] font-bold text-ink-2">{t(g.title)}</h3>
            {g.days.length ? (
              <div className="grid gap-4">
                {g.days.map(({ d, items }) => (
                  <div key={d}>
                    <button type="button" className="mb-1.5 text-[13px] font-bold uppercase tracking-wide text-muted hover:text-ink" onClick={() => setQ({ date: d, period: "" })}>
                      {fmtDayWd(lang, d)}
                    </button>
                    <ul className="m-0 grid grid-cols-1 list-none gap-1.5 p-0">
                      {items.map((c) => (
                        <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-field bg-surface-2 px-3 py-2">
                          <span className="min-w-[2.6rem] font-bold">{cname(c.classId)}</span>
                          <span className="text-[13.5px] text-muted">
                            {c.period}-{t({ ru: "й урок", uz: "dars" })}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-[13.5px]">{describe(c)}</span>
                          {notified[c.id] && (
                            <span className="text-good" title={t({ ru: "Уведомлены", uz: "Xabar berildi" })}>
                              <I.Send size={14} />
                            </span>
                          )}
                          {g.key === "up" && (
                            <ConfirmButton
                              className="btn btn-ghost h-10 w-10 px-0"
                              ariaLabel={t({ ru: "Снять изменение", uz: "O'zgarishni bekor qilish" })}
                              title={t({ ru: "Снять изменение?", uz: "O'zgarish bekor qilinsinmi?" })}
                              text={t({ ru: "Урок снова пойдёт по расписанию. Ученики и учителя увидят это у себя.", uz: "Dars yana jadval bo'yicha o'tadi. O'quvchilar va o'qituvchilar buni ko'radi." })}
                              confirm={t({ ru: "Снять", uz: "Bekor qilish" })}
                              danger
                              onConfirm={() => removeChange(c)}
                            >
                              <I.Trash size={16} />
                            </ConfirmButton>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyRow icon={I.Calendar}>{t({ ru: "Записей нет.", uz: "Yozuvlar yo'q." })}</EmptyRow>
            )}
          </section>
        ))}
      </div>

      {target && (
        <ChangeDialog
          key={target.lesson ? `${target.lesson.classId}:${target.lesson.period}` : "new"}
          lesson={target.lesson}
          date={date}
          day={day}
          p={p}
          defaultClass={q.class || p.classIds[0]}
          inactive={inactive}
          onClose={() => setTarget(null)}
          onSave={save}
          onRemove={(c) => {
            removeChange(c);
            setTarget(null);
          }}
        />
      )}
      <Flash msg={flash} />
    </>
  );
}

function ChangeDialog({
  lesson,
  date,
  day,
  p,
  defaultClass,
  inactive,
  onClose,
  onSave,
  onRemove,
}: {
  lesson: DayLesson | null;
  date: string;
  day: DayLesson[];
  p: ChangesProps;
  defaultClass: string;
  inactive: Set<string>;
  onClose: () => void;
  onSave: (lesson: DayLesson | null, ch: Omit<LessonChange, "id">, n: { students: boolean; teachers: boolean }) => void;
  onRemove: (c: LessonChange) => void;
}) {
  const t = useT();
  const { lang } = useSchool();
  const extra = !lesson || lesson.extra;
  const prev = lesson?.change;
  const [kind, setKind] = useState<Kind>(extra ? "extra" : (prev?.kind ?? "substitute"));
  const [classId, setClassId] = useState(lesson?.classId ?? defaultClass);
  const busyPeriods = new Set(day.filter((l) => l.classId === classId && !l.cancelled && l !== lesson).map((l) => l.period));
  const firstFree = p.bells.find((b) => !busyPeriods.has(b.period))?.period ?? p.bells[0].period;
  const [period, setPeriod] = useState(lesson?.period ?? firstFree);
  const baseSubject = lesson?.subjectId ?? Object.keys(p.dir.subjects)[0];
  const [subjectId, setSubject] = useState(prev?.subjectId ?? baseSubject);
  const [teacherId, setTeacher] = useState(prev?.teacherId ?? "");
  const homeRoom = p.rooms.find((r) => r.homeOf === classId)?.id ?? p.rooms[0]?.id ?? "";
  const [room, setRoom] = useState(prev?.room ?? lesson?.room ?? homeRoom);
  const [note, setNote] = useState(prev?.note ?? "");
  const [nStudents, setNS] = useState(true);
  const [nTeachers, setNT] = useState(true);

  const weekday = weekdayOf(date);
  // Уроки этого дня, которые идут, — без самого урока.
  const others = day.filter((l) => !l.cancelled && l !== lesson);
  const busyT = new Set(others.filter((l) => l.period === period).map((l) => l.teacherId));
  const busyR = new Set(others.filter((l) => l.period === period).map((l) => l.room));
  const teachers = p.staff.filter((s) => s.roles.includes("teacher") && !inactive.has(s.id));
  const freeFit = teachers.filter((s) => !busyT.has(s.id) && s.subjectIds.includes(subjectId) && s.id !== lesson?.plannedTeacherId && (kind !== "substitute" || s.id !== (lesson?.plannedTeacherId ?? lesson?.teacherId)));
  const freeOther = teachers.filter((s) => !busyT.has(s.id) && !s.subjectIds.includes(subjectId) && s.id !== (lesson?.plannedTeacherId ?? lesson?.teacherId));
  const busy = teachers.filter((s) => busyT.has(s.id));
  const needTeacher = kind === "substitute" || kind === "extra";
  const needRoom = kind === "room" || kind === "extra" || kind === "substitute";
  const effTeacher = needTeacher ? teacherId : (lesson?.teacherId ?? "");
  const conflicts = kind === "cancel" ? [] : findConflicts(others, { classId, weekday, period, teacherId: effTeacher, room }, null).filter((c) => c.kind !== "class" || kind === "extra");
  const invalid = (needTeacher && !teacherId) || (kind === "room" && room === (lesson?.plannedRoom ?? lesson?.room)) || conflicts.length > 0;
  const cname = (cid: string) => t(p.dir.classes[cid]?.name ?? { ru: cid, uz: cid });

  const kinds: Kind[] = extra ? ["extra"] : ["substitute", "room", "cancel"];
  const title = lesson ? `${cname(lesson.classId)} · ${lesson.period}-${t({ ru: "й урок", uz: "dars" })} · ${t(p.dir.subjects[lesson.subjectId]?.name ?? { ru: "", uz: "" })}` : t({ ru: "Дополнительный урок", uz: "Qo'shimcha dars" });

  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={title}
      footer={
        <>
          {prev && (
            <button type="button" className="btn btn-ghost mr-auto text-bad" onClick={() => onRemove(prev)}>
              <I.Trash size={17} />
              {t({ ru: "Снять изменение", uz: "O'zgarishni bekor qilish" })}
            </button>
          )}
          <button type="button" className="btn btn-sec" onClick={onClose}>
            {t({ ru: "Закрыть", uz: "Yopish" })}
          </button>
          <button
            type="button"
            className="btn btn-pri"
            disabled={invalid}
            onClick={() =>
              onSave(
                lesson,
                {
                  date,
                  period,
                  classId,
                  kind,
                  subjectId: kind === "substitute" || kind === "extra" ? subjectId : undefined,
                  teacherId: needTeacher ? teacherId : undefined,
                  room: needRoom && (kind !== "substitute" || room !== lesson?.room) ? room : undefined,
                  note: note.trim() || undefined,
                },
                { students: nStudents, teachers: nTeachers },
              )
            }
          >
            <I.Check size={17} />
            {t({ ru: "Сохранить", uz: "Saqlash" })}
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        <p className="m-0 text-[14px] text-muted">
          {fmtDayWd(lang, date)}
          {lesson && ` · ${lesson.start}–${lesson.end} · ${lesson.plannedTeacherId ? p.dir.staff[lesson.plannedTeacherId] : lesson.teacherId ? p.dir.staff[lesson.teacherId] : t({ ru: "учитель не назначен", uz: "o'qituvchi tayinlanmagan" })}`}
        </p>
        {kinds.length > 1 && (
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t({ ru: "Что изменить", uz: "Nimani o'zgartirish" })}>
            {kinds.map((k) => (
              <button key={k} type="button" role="radio" aria-checked={kind === k} className={`btn ${kind === k ? "btn-pri" : "btn-sec"}`} onClick={() => setKind(k)}>
                {k === "substitute" ? <I.User size={16} /> : k === "room" ? <I.Home size={16} /> : <I.Close size={16} />}
                {k === "cancel" ? t({ ru: "Отменить урок", uz: "Darsni bekor qilish" }) : t(CHANGE_LABEL[k])}
              </button>
            ))}
          </div>
        )}
        {extra && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t({ ru: "Класс", uz: "Sinf" })}>
              <Select value={classId} onChange={(v) => setClassId(v)} ariaLabel={t({ ru: "Класс", uz: "Sinf" })}>
                {p.classIds.map((c) => (
                  <option key={c} value={c}>
                    {cname(c)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t({ ru: "Урок", uz: "Dars" })}>
              <Select value={String(period)} onChange={(v) => setPeriod(Number(v))} ariaLabel={t({ ru: "Урок", uz: "Dars" })}>
                {p.bells.map((b) => (
                  <option key={b.period} value={b.period}>
                    {b.period} · {b.start}
                    {busyPeriods.has(b.period) ? ` · ${t({ ru: "занят", uz: "band" })}` : ""}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        )}
        {(kind === "substitute" || kind === "extra") && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t({ ru: "Предмет", uz: "Fan" })}>
              <Select value={subjectId} onChange={setSubject} ariaLabel={t({ ru: "Предмет", uz: "Fan" })}>
                {Object.entries(p.dir.subjects).map(([id, s]) => (
                  <option key={id} value={id}>
                    {t(s.name)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t({ ru: "Учитель", uz: "O'qituvchi" })} hint={!freeFit.length ? t({ ru: "Свободных учителей этого предмета нет — можно поставить другого.", uz: "Bu fanning bo'sh o'qituvchisi yo'q — boshqasini qo'yish mumkin." }) : undefined}>
              <Select value={teacherId} onChange={setTeacher} ariaLabel={t({ ru: "Учитель", uz: "O'qituvchi" })}>
                <option value="">{t({ ru: "Выберите учителя", uz: "O'qituvchini tanlang" })}</option>
                {[
                  { k: "fit", label: t({ ru: "Свободны, ведут предмет", uz: "Bo'sh, shu fanni o'tadi" }), items: freeFit },
                  { k: "other", label: t({ ru: "Свободны, другой предмет", uz: "Bo'sh, boshqa fan" }), items: freeOther },
                  { k: "busy", label: t({ ru: "Заняты на этом уроке", uz: "Bu darsda band" }), items: busy },
                ].map((g) =>
                  g.items.length ? (
                    <optgroup key={g.k} label={g.label}>
                      {g.items.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </optgroup>
                  ) : null,
                )}
              </Select>
            </Field>
          </div>
        )}
        {needRoom && (
          <Field label={t({ ru: "Кабинет", uz: "Xona" })}>
            <Select value={room} onChange={setRoom} ariaLabel={t({ ru: "Кабинет", uz: "Xona" })}>
              {(Object.keys(ROOM_KIND) as Room["kind"][]).map((k) => {
                const rs = p.rooms.filter((r) => r.kind === k);
                return rs.length ? (
                  <optgroup key={k} label={t(ROOM_KIND[k])}>
                    {rs.map((r) => (
                      <option key={r.id} value={r.id}>
                        {t(roomLabel(r.id))}
                        {r.homeOf ? ` · ${cname(r.homeOf)}` : ""}
                        {busyR.has(r.id) && r.kind !== "sport" ? ` · ${t({ ru: "занят", uz: "band" })}` : ""}
                      </option>
                    ))}
                  </optgroup>
                ) : null;
              })}
            </Select>
          </Field>
        )}
        <Field label={t({ ru: "Причина или комментарий", uz: "Sabab yoki izoh" })}>
          <input className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t({ ru: "Например: учитель на больничном", uz: "Masalan: o'qituvchi kasal" })} maxLength={140} />
        </Field>

        {kind !== "cancel" && (
          <div aria-live="polite" className={`rounded-field p-3 text-[14px] ${conflicts.length ? "bg-bad-soft" : "bg-surface-2"}`}>
            {conflicts.length ? (
              <ul className="m-0 grid grid-cols-1 list-none gap-1 p-0">
                {conflicts.map((c, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 text-bad">
                      <I.Alert size={16} />
                    </span>
                    {c.kind === "teacher" && t({ ru: `Учитель уже ведёт урок в ${cname(c.with.classId)}`, uz: `O'qituvchi ${cname(c.with.classId)} da dars o'tmoqda` })}
                    {c.kind === "room" && t({ ru: `Кабинет занят: ${cname(c.with.classId)}`, uz: `Xona band: ${cname(c.with.classId)}` })}
                    {c.kind === "class" && t({ ru: "У класса уже есть урок в это время", uz: "Sinfda bu vaqtda dars bor" })}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="flex items-center gap-2">
                <span className="text-good">
                  <I.CheckCircle size={17} />
                </span>
                {t({ ru: "Накладок нет", uz: "To'qnashuv yo'q" })}
              </span>
            )}
          </div>
        )}

        <fieldset className="m-0 grid gap-2 border-0 p-0">
          <legend className="mb-1 text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Уведомить", uz: "Xabar berish" })}</legend>
          <label className="flex min-h-10 items-center gap-2.5 text-[14.5px]">
            <input type="checkbox" className="h-5 w-5 accent-[var(--pri)]" checked={nStudents} onChange={(e) => setNS(e.target.checked)} />
            {t({ ru: `Ученикам и родителям ${cname(classId)}`, uz: `${cname(classId)} o'quvchilari va ota-onalariga` })}
          </label>
          <label className="flex min-h-10 items-center gap-2.5 text-[14.5px]">
            <input type="checkbox" className="h-5 w-5 accent-[var(--pri)]" checked={nTeachers} onChange={(e) => setNT(e.target.checked)} />
            {t({ ru: "Учителям (по расписанию и заменяющему)", uz: "O'qituvchilarga (jadvaldagi va almashtiruvchi)" })}
          </label>
          <span className="text-[12.5px] text-muted">{t({ ru: "В демо уведомление только отмечается: сообщения в Telegram не уходят.", uz: "Demoda xabarnoma faqat belgilanadi: Telegramga xabar yuborilmaydi." })}</span>
        </fieldset>
      </div>
    </Dialog>
  );
}
