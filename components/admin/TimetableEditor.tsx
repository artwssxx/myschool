"use client";

import { Fragment, useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { Dir } from "@/lib/admin/dir";
import { fmtRange, shortName } from "@/lib/admin/format";
import { ROOM_KIND, roomLabel } from "@/lib/admin/labels";
import {
  allConflicts,
  applyTimetableEdits,
  findConflicts,
  freeRooms,
  freeTeachers,
  keyOf,
  slotKey,
  teacherHours,
  type Conflict,
  type Room,
  type SchoolLesson,
  type TimetableEdits,
  type TimetableEntry,
} from "@/lib/admin/timetable";
import type { Bell, StaffMember } from "@/lib/data/helpers";
import { useDemoState } from "@/lib/demo-store";
import { WEEKDAYS, WEEKDAYS_SHORT, type L } from "@/lib/i18n";
import { ConfirmButton, Dialog, Field, Flash, Select, useAudit, useFlash, useUrlState } from "./client";
import { ADMIN_KEYS } from "./keys";
import { useInactive } from "./store";
import { Badge, EmptyRow } from "./ui";

// Расписание школы: неделя по классу, учителю или кабинету; правка урока с проверкой накладок на лету.

export type TimetableView = "class" | "teacher" | "room" | "vacant";

export interface TimetableProps {
  lessons: SchoolLesson[];
  rooms: Room[];
  bells: Bell[];
  weekDays: number;
  dir: Dir;
  staff: StaffMember[];
  classIds: string[];
  gradeSubjects: Record<number, string[]>;
  mainClassId: string;
  week: { from: string; to: string; prevFrom: string; prevTo: string };
  today: number;
  initial: { view: TimetableView; id: string; day: string };
}

interface Slot {
  classId: string;
  weekday: number;
  period: number;
  existing: SchoolLesson | null;
}

const COPIED_KEY = `${ADMIN_KEYS.timetable}.copied`;
const NO_EDITS: TimetableEdits = {};

export default function TimetableEditor(p: TimetableProps) {
  const t = useT();
  const { lang } = useSchool();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const inactive = useInactive();
  const [edits, setEdits] = useDemoState<TimetableEdits>(ADMIN_KEYS.timetable, NO_EDITS);
  const [copied, setCopied] = useDemoState<string>(COPIED_KEY, "");
  const [q, setQ] = useUrlState(p.initial);
  const [slot, setSlot] = useState<Slot | null>(null);

  const lessons = useMemo(() => applyTimetableEdits(p.lessons, edits, p.bells), [p.lessons, edits, p.bells]);
  const conflicts = useMemo(() => allConflicts(lessons), [lessons]);
  const hours = useMemo(() => teacherHours(lessons), [lessons]);
  const teachers = useMemo(() => p.staff.filter((s) => s.roles.includes("teacher")).sort((a, b) => a.name.localeCompare(b.name)), [p.staff]);
  const problems = useMemo(() => {
    const out: { l: SchoolLesson; why: "vacant" | "inactive" | Conflict["kind"]; c?: Conflict }[] = [];
    for (const l of lessons) {
      if (!l.teacherId) out.push({ l, why: "vacant" });
      else if (inactive.has(l.teacherId)) out.push({ l, why: "inactive" });
      for (const c of findConflicts(lessons, l)) if (c.kind !== "class" && keyOf(l) < keyOf(c.with)) out.push({ l, why: c.kind, c });
    }
    return out.sort((a, b) => a.l.weekday - b.l.weekday || a.l.period - b.l.period || a.l.classId.localeCompare(b.l.classId, "en", { numeric: true }));
  }, [lessons, inactive]);

  const view = q.view;
  const id =
    view === "class" ? (p.dir.classes[q.id] ? q.id : p.classIds[0]) : view === "teacher" ? (p.dir.staff[q.id] ? q.id : (teachers[0]?.id ?? "")) : view === "room" ? (p.rooms.some((r) => r.id === q.id) ? q.id : (p.rooms[0]?.id ?? "")) : "";
  const shown = view === "class" ? lessons.filter((l) => l.classId === id) : view === "teacher" ? lessons.filter((l) => l.teacherId === id) : view === "room" ? lessons.filter((l) => l.room === id) : [];
  const day = Math.min(p.weekDays - 1, Math.max(0, Number(q.day || p.today) || 0));
  const cname = (cid: string) => t(p.dir.classes[cid]?.name ?? { ru: cid, uz: cid });
  const sname = (sid: string, short = false) => {
    const s = p.dir.subjects[sid];
    return s ? t(short ? s.short : s.name) : sid;
  };
  const tname = (tid: string) => (tid ? (p.dir.staff[tid] ?? tid) : t({ ru: "Нет учителя", uz: "O'qituvchi yo'q" }));
  const editCount = Object.keys(edits).length;

  const openSlot = (classId: string, weekday: number, period: number) => {
    const existing = lessons.find((l) => l.classId === classId && l.weekday === weekday && l.period === period) ?? null;
    setSlot({ classId, weekday, period, existing });
  };

  const save = (s: Slot, e: TimetableEntry | null) => {
    const k = slotKey(s.classId, s.weekday, s.period);
    const orig = p.lessons.find((l) => keyOf(l) === k);
    setEdits((prev) => {
      const next = { ...prev };
      const same = e && orig && orig.subjectId === e.subjectId && orig.teacherId === e.teacherId && orig.room === e.room;
      if (same || (!e && !orig)) delete next[k];
      else next[k] = e;
      return next;
    });
    const where = { ru: `${cname(s.classId)}, ${WEEKDAYS.ru[s.weekday].toLowerCase()}, ${s.period}-й урок`, uz: `${cname(s.classId)}, ${WEEKDAYS.uz[s.weekday].toLowerCase()}, ${s.period}-dars` };
    const text: L = e
      ? { ru: `Расписание ${where.ru}: ${t(p.dir.subjects[e.subjectId]?.name ?? { ru: e.subjectId, uz: e.subjectId })}, ${tname(e.teacherId)}, каб. ${e.room}`, uz: `Jadval ${where.uz}: ${t(p.dir.subjects[e.subjectId]?.name ?? { ru: e.subjectId, uz: e.subjectId })}, ${tname(e.teacherId)}, ${e.room}-xona` }
      : { ru: `Расписание ${where.ru}: урок убран`, uz: `Jadval ${where.uz}: dars olib tashlandi` };
    audit.write("timetable", text);
    show(t({ ru: "Расписание сохранено", uz: "Jadval saqlandi" }));
    setSlot(null);
  };

  const tabs: { key: TimetableView; label: L; icon: typeof I.Users; badge?: number }[] = [
    { key: "class", label: { ru: "Классы", uz: "Sinflar" }, icon: I.Layers },
    { key: "teacher", label: { ru: "Учителя", uz: "O'qituvchilar" }, icon: I.User },
    { key: "room", label: { ru: "Кабинеты", uz: "Xonalar" }, icon: I.Home },
    { key: "vacant", label: { ru: "Проблемы", uz: "Muammolar" }, icon: I.Alert, badge: problems.length },
  ];

  const roomsByKind = (Object.keys(ROOM_KIND) as Room["kind"][]).map((k) => ({ k, rooms: p.rooms.filter((r) => r.kind === k) })).filter((g) => g.rooms.length);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="tabs-row min-w-0 flex-1" role="tablist">
          {tabs.map((x) => (
            <button key={x.key} type="button" role="tab" aria-selected={view === x.key} className="tab" onClick={() => setQ({ view: x.key, id: "" })}>
              <x.icon size={16} />
              {t(x.label)}
              {!!x.badge && <span className="ml-1 rounded-full bg-warn-soft px-1.5 text-[12px] font-bold text-warn">{x.badge}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="card card-pad mb-4 flex flex-wrap items-end gap-3">
        {view !== "vacant" && (
          <Field label={t(view === "class" ? { ru: "Класс", uz: "Sinf" } : view === "teacher" ? { ru: "Учитель", uz: "O'qituvchi" } : { ru: "Кабинет", uz: "Xona" })} className="min-w-[13rem] flex-1 sm:max-w-[22rem]">
            <Select value={id} onChange={(v) => setQ({ id: v })} ariaLabel={t({ ru: "Выбор", uz: "Tanlash" })}>
              {view === "class" && p.classIds.map((c) => <option key={c} value={c}>{cname(c)}</option>)}
              {view === "teacher" &&
                teachers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {hours.get(s.id) ?? 0} {t({ ru: "ч", uz: "soat" })}
                  </option>
                ))}
              {view === "room" &&
                roomsByKind.map((g) => (
                  <optgroup key={g.k} label={t(ROOM_KIND[g.k])}>
                    {g.rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {t(roomLabel(r.id))}
                        {r.homeOf ? ` · ${cname(r.homeOf)}` : ""}
                      </option>
                    ))}
                  </optgroup>
                ))}
            </Select>
          </Field>
        )}
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 text-[13.5px] sm:w-auto sm:flex-1">
          <Badge tone={conflicts.teacher + conflicts.room ? "bad" : "good"}>
            {conflicts.teacher + conflicts.room ? <I.Alert size={14} /> : <I.Check size={14} />}
            {t({ ru: `Накладки: учителя ${conflicts.teacher}, кабинеты ${conflicts.room}`, uz: `To'qnashuvlar: o'qituvchi ${conflicts.teacher}, xona ${conflicts.room}` })}
          </Badge>
          <Badge tone="muted">{t({ ru: `Неделя ${fmtRange("ru", p.week.from, p.week.to)}`, uz: `Hafta ${fmtRange("uz", p.week.from, p.week.to)}` })}</Badge>
          {view === "teacher" && id && <Badge tone="pri">{t({ ru: `${hours.get(id) ?? 0} ч в неделю`, uz: `haftasiga ${hours.get(id) ?? 0} soat` })}</Badge>}
        </div>
        <div className="flex flex-wrap gap-2">
          <ConfirmButton
            title={t({ ru: "Скопировать с прошлой недели", uz: "O'tgan haftadan nusxa olish" })}
            text={t({
              ru: `Неделя ${fmtRange("ru", p.week.from, p.week.to)} будет заполнена уроками недели ${fmtRange("ru", p.week.prevFrom, p.week.prevTo)}. Разовые замены и отмены не переносятся.`,
              uz: `${fmtRange("uz", p.week.from, p.week.to)} haftasi ${fmtRange("uz", p.week.prevFrom, p.week.prevTo)} haftasi darslari bilan to'ldiriladi. Bir martalik almashtirish va bekor qilishlar ko'chirilmaydi.`,
            })}
            confirm={t({ ru: "Скопировать", uz: "Nusxa olish" })}
            onConfirm={() => {
              setCopied(new Date().toISOString());
              audit.write("timetable", { ru: `Неделя ${fmtRange("ru", p.week.from, p.week.to)} заполнена по прошлой неделе`, uz: `${fmtRange("uz", p.week.from, p.week.to)} haftasi o'tgan hafta bo'yicha to'ldirildi` });
              show(t({ ru: `Скопировано уроков: ${lessons.length} (демо)`, uz: `Nusxa olingan darslar: ${lessons.length} (demo)` }));
            }}
          >
            <I.Copy size={17} />
            {t({ ru: "С прошлой недели", uz: "O'tgan haftadan" })}
          </ConfirmButton>
          {editCount > 0 && (
            <ConfirmButton
              title={t({ ru: "Вернуть исходное расписание", uz: "Asl jadvalni qaytarish" })}
              text={t({ ru: `Отменить ${editCount} правок расписания?`, uz: `Jadvaldagi ${editCount} ta o'zgarish bekor qilinsinmi?` })}
              confirm={t({ ru: "Вернуть", uz: "Qaytarish" })}
              danger
              onConfirm={() => {
                setEdits({});
                setCopied("");
                show(t({ ru: "Исходное расписание восстановлено", uz: "Asl jadval tiklandi" }));
              }}
            >
              <I.Repeat size={17} />
              {t({ ru: `Правки: ${editCount}`, uz: `O'zgarishlar: ${editCount}` })}
            </ConfirmButton>
          )}
        </div>
        {copied && (
          <p className="m-0 w-full text-[13px] text-muted">
            {t({ ru: "Неделя заполнена по прошлой (демо): уроки те же, правки выше сохраняются.", uz: "Hafta o'tgan hafta bo'yicha to'ldirildi (demo): darslar o'sha, yuqoridagi o'zgarishlar saqlanadi." })}
          </p>
        )}
      </div>

      {view === "vacant" ? (
        <section className="card card-pad">
          {problems.length ? (
            <ul className="m-0 grid grid-cols-1 list-none gap-2 p-0">
              {problems.map((x, i) => (
                <li key={`${keyOf(x.l)}:${x.why}:${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line pb-2 last:border-0 last:pb-0">
                  <span className="min-w-[7.5rem] text-[13.5px] text-muted">
                    {WEEKDAYS_SHORT[lang][x.l.weekday]}, {x.l.period}-{t({ ru: "й урок", uz: "dars" })}
                  </span>
                  <span className="min-w-[3rem] font-bold">{cname(x.l.classId)}</span>
                  <span className="min-w-0 flex-1 text-[14px]">
                    {sname(x.l.subjectId)}
                    <span className="text-muted"> · {x.why === "vacant" ? t({ ru: "вакансия", uz: "bo'sh o'rin" }) : tname(x.l.teacherId)}</span>
                  </span>
                  <Badge tone={x.why === "vacant" || x.why === "inactive" ? "warn" : "bad"}>
                    {x.why === "vacant" && t({ ru: "Нет учителя", uz: "O'qituvchi yo'q" })}
                    {x.why === "inactive" && t({ ru: "Учитель деактивирован", uz: "O'qituvchi o'chirilgan" })}
                    {x.why === "teacher" && t({ ru: `Учитель ведёт и ${cname(x.c!.with.classId)}`, uz: `O'qituvchi ${cname(x.c!.with.classId)} da ham dars o'tadi` })}
                    {x.why === "room" && t({ ru: `Кабинет ${x.l.room} занят ${cname(x.c!.with.classId)}`, uz: `${x.l.room}-xona ${cname(x.c!.with.classId)} bilan band` })}
                  </Badge>
                  <button type="button" className="btn btn-sec h-10" onClick={() => openSlot(x.l.classId, x.l.weekday, x.l.period)}>
                    <I.Pencil size={16} />
                    {t({ ru: "Исправить", uz: "Tuzatish" })}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyRow>{t({ ru: "Накладок и уроков без учителя нет.", uz: "To'qnashuv va o'qituvchisiz darslar yo'q." })}</EmptyRow>
          )}
          <p className="mb-0 mt-3 text-[13px] text-muted">
            {t({
              ru: "Здесь — постоянное расписание недели. Разовая замена на конкретный день оформляется в разделе «Замены и отмены».",
              uz: "Bu yerda — haftaning doimiy jadvali. Muayyan kun uchun bir martalik almashtirish «Almashtirishlar» bo'limida qilinadi.",
            })}
          </p>
        </section>
      ) : (
        <>
          {/* Телефон: день недели и список уроков */}
          <div className="md:hidden">
            <div className="tabs-row mb-3" role="tablist" aria-label={t({ ru: "День недели", uz: "Hafta kuni" })}>
              {Array.from({ length: p.weekDays }, (_, wd) => (
                <button key={wd} type="button" role="tab" aria-selected={day === wd} className="tab" onClick={() => setQ({ day: String(wd) })}>
                  {WEEKDAYS_SHORT[lang][wd]}
                </button>
              ))}
            </div>
            <ul className="card m-0 grid list-none p-0">
              {p.bells.map((b) => {
                const ls = shown.filter((l) => l.weekday === day && l.period === b.period);
                return (
                  <li key={b.period} className="flex items-stretch gap-3 border-b border-line px-4 py-2.5 last:border-0">
                    <span className="w-11 flex-none pt-0.5 text-center">
                      <span className="block text-[17px] font-extrabold leading-none">{b.period}</span>
                      <span className="block text-[11px] tabular-nums text-muted">{b.start}</span>
                    </span>
                    <span className="grid min-w-0 flex-1 gap-1.5">
                      {ls.length ? (
                        ls.map((l) => <LessonCell key={keyOf(l)} l={l} view={view} lessons={lessons} inactive={inactive} dir={p.dir} onOpen={() => openSlot(l.classId, l.weekday, l.period)} wide />)
                      ) : view === "class" ? (
                        <button type="button" className="flex min-h-10 items-center gap-1.5 rounded-[6px] border border-dashed border-line px-2 text-[13px] text-muted" onClick={() => openSlot(id, day, b.period)}>
                          <I.Plus size={15} />
                          {t({ ru: "Добавить урок", uz: "Dars qo'shish" })}
                        </button>
                      ) : (
                        <span className="flex min-h-10 items-center text-[13px] text-muted">{t({ ru: "Свободно", uz: "Bo'sh" })}</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Компьютер: сетка недели */}
          <section className="card card-pad hidden md:block">
            <div className="overflow-x-auto">
              <div className="grid min-w-[720px] gap-1.5" style={{ gridTemplateColumns: `3rem repeat(${p.weekDays}, minmax(0, 1fr))` }}>
                <span />
                {Array.from({ length: p.weekDays }, (_, wd) => (
                  <span key={wd} className={`pb-1 text-center text-[12.5px] font-bold uppercase tracking-wide ${wd === p.today ? "text-pri-text" : "text-muted"}`}>
                    {WEEKDAYS_SHORT[lang][wd]}
                  </span>
                ))}
                {p.bells.map((b) => (
                  <Fragment key={b.period}>
                    <span className="flex flex-col items-center justify-center leading-tight">
                      <span className="text-[16px] font-extrabold">{b.period}</span>
                      <span className="text-[10.5px] tabular-nums text-muted">{b.start}</span>
                    </span>
                    {Array.from({ length: p.weekDays }, (_, wd) => {
                      const ls = shown.filter((l) => l.weekday === wd && l.period === b.period);
                      if (ls.length) {
                        return (
                          <span key={wd} className="grid min-w-0 gap-1">
                            {ls.map((l) => (
                              <LessonCell key={keyOf(l)} l={l} view={view} lessons={lessons} inactive={inactive} dir={p.dir} onOpen={() => openSlot(l.classId, l.weekday, l.period)} />
                            ))}
                          </span>
                        );
                      }
                      return view === "class" ? (
                        <button key={wd} type="button" className="group flex min-h-[3.4rem] items-center justify-center rounded-[6px] border border-dashed border-line text-muted hover:border-pri hover:text-pri-text" onClick={() => openSlot(id, wd, b.period)} aria-label={t({ ru: "Добавить урок", uz: "Dars qo'shish" })}>
                          <I.Plus size={16} />
                        </button>
                      ) : (
                        <span key={wd} className="min-h-[3.4rem] rounded-[6px] border border-dashed border-line" />
                      );
                    })}
                  </Fragment>
                ))}
              </div>
            </div>
          </section>
          {view === "class" && id === p.mainClassId && (
            <p className="mt-3 text-[13px] text-muted">
              {t({
                ru: "Это класс демо-ученика: его расписание ученик и родитель видят в своих кабинетах. Правки здесь хранятся только в этом браузере.",
                uz: "Bu demo-o'quvchi sinfi: uning jadvalini o'quvchi va ota-ona o'z kabinetlarida ko'radi. Bu yerdagi o'zgarishlar faqat shu brauzerda saqlanadi.",
              })}
            </p>
          )}
        </>
      )}

      {slot && (
        <LessonDialog
          key={slotKey(slot.classId, slot.weekday, slot.period)}
          slot={slot}
          lessons={lessons}
          p={p}
          teachers={teachers}
          hours={hours}
          inactive={inactive}
          onClose={() => setSlot(null)}
          onSave={(e) => save(slot, e)}
        />
      )}
      <Flash msg={flash} />
    </>
  );
}

function LessonCell({ l, view, lessons, inactive, dir, onOpen, wide = false }: { l: SchoolLesson; view: TimetableView; lessons: SchoolLesson[]; inactive: Set<string>; dir: Dir; onOpen: () => void; wide?: boolean }) {
  const t = useT();
  const s = dir.subjects[l.subjectId];
  const bad = findConflicts(lessons, l).some((c) => c.kind !== "class");
  const need = !l.teacherId || inactive.has(l.teacherId);
  const cls = t(dir.classes[l.classId]?.name ?? { ru: l.classId, uz: l.classId });
  const teacher = l.teacherId ? shortName(dir.staff[l.teacherId] ?? l.teacherId) : t({ ru: "нет учителя", uz: "o'qituvchi yo'q" });
  const title = view === "class" ? t(wide ? (s?.name ?? { ru: l.subjectId, uz: l.subjectId }) : (s?.short ?? { ru: l.subjectId, uz: l.subjectId })) : cls;
  const sub = view === "class" ? `${teacher} · ${l.room}` : view === "teacher" ? `${t(s?.short ?? { ru: "", uz: "" })} · ${l.room}` : `${t(s?.short ?? { ru: "", uz: "" })} · ${teacher}`;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`min-h-[3.4rem] min-w-0 rounded-[6px] px-2 py-1.5 text-left leading-tight transition-colors hover:bg-pri-soft ${bad ? "bg-bad-soft" : need ? "bg-warn-soft" : "bg-surface-2"}`}
      style={{ boxShadow: `inset 3px 0 0 ${s?.color ?? "var(--line-2)"}` }}
      title={`${cls} · ${t(s?.name ?? { ru: l.subjectId, uz: l.subjectId })} · ${l.teacherId ? (dir.staff[l.teacherId] ?? "") : ""} · ${l.room}`}
    >
      <span className="flex items-center gap-1">
        <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">{title}</span>
        {bad && (
          <span className="flex-none text-bad" aria-label={t({ ru: "Накладка", uz: "To'qnashuv" })}>
            <I.Alert size={13} />
          </span>
        )}
        {!bad && need && (
          <span className="flex-none text-warn" aria-label={t({ ru: "Нужен учитель", uz: "O'qituvchi kerak" })}>
            <I.User size={13} />
          </span>
        )}
      </span>
      <span className={`block truncate text-[11.5px] ${need ? "font-semibold text-warn" : "text-muted"}`}>{sub}</span>
    </button>
  );
}

function LessonDialog({
  slot,
  lessons,
  p,
  teachers,
  hours,
  inactive,
  onClose,
  onSave,
}: {
  slot: Slot;
  lessons: SchoolLesson[];
  p: TimetableProps;
  teachers: StaffMember[];
  hours: Map<string, number>;
  inactive: Set<string>;
  onClose: () => void;
  onSave: (e: TimetableEntry | null) => void;
}) {
  const t = useT();
  const { lang } = useSchool();
  const grade = p.dir.classes[slot.classId]?.grade ?? 0;
  const homeRoom = p.rooms.find((r) => r.homeOf === slot.classId)?.id ?? p.rooms[0]?.id ?? "";
  const [subjectId, setSubject] = useState(slot.existing?.subjectId ?? p.gradeSubjects[grade]?.[0] ?? Object.keys(p.dir.subjects)[0]);
  const [teacherId, setTeacher] = useState(slot.existing?.teacherId ?? "");
  const [room, setRoom] = useState(slot.existing?.room ?? homeRoom);
  const selfKey = slot.existing ? keyOf(slot.existing) : null;
  const others = useMemo(() => lessons.filter((l) => !selfKey || keyOf(l) !== selfKey), [lessons, selfKey]);
  const conflicts = findConflicts(lessons, { classId: slot.classId, weekday: slot.weekday, period: slot.period, teacherId, room }, selfKey);
  const free = new Set(freeTeachers(others, teachers, slot.weekday, slot.period, subjectId).map((s) => s.id));
  const freeR = new Set(freeRooms(others, p.rooms, slot.weekday, slot.period).map((r) => r.id));
  const ordered = [...teachers].sort((a, b) => Number(free.has(b.id)) - Number(free.has(a.id)) || Number(b.subjectIds.includes(subjectId)) - Number(a.subjectIds.includes(subjectId)) || a.name.localeCompare(b.name));
  const groups = [
    { key: "fit", label: t({ ru: "Свободны, ведут предмет", uz: "Bo'sh, shu fanni o'tadi" }), items: ordered.filter((s) => free.has(s.id) && s.subjectIds.includes(subjectId)) },
    { key: "free", label: t({ ru: "Свободны, другой предмет", uz: "Bo'sh, boshqa fan" }), items: ordered.filter((s) => free.has(s.id) && !s.subjectIds.includes(subjectId)) },
    { key: "busy", label: t({ ru: "Заняты в это время", uz: "Bu vaqtda band" }), items: ordered.filter((s) => !free.has(s.id)) },
  ];
  const gradeSubj = p.gradeSubjects[grade] ?? [];
  const otherSubj = Object.keys(p.dir.subjects).filter((s) => !gradeSubj.includes(s));
  const cname = (cid: string) => t(p.dir.classes[cid]?.name ?? { ru: cid, uz: cid });
  const load = teacherId ? (hours.get(teacherId) ?? 0) + (slot.existing?.teacherId === teacherId ? 0 : 1) : 0;
  const cap = p.weekDays * p.bells.length;
  const blocking = conflicts.length > 0 || !teacherId || !room;
  const bell = p.bells.find((b) => b.period === slot.period);

  return (
    <Dialog
      open
      onClose={onClose}
      title={`${cname(slot.classId)} · ${WEEKDAYS[lang][slot.weekday]}, ${slot.period}-${t({ ru: "й урок", uz: "dars" })}`}
      footer={
        <>
          {slot.existing && (
            <ConfirmButton
              className="btn btn-ghost mr-auto text-bad"
              title={t({ ru: "Убрать урок из расписания?", uz: "Dars jadvaldan olib tashlansinmi?" })}
              text={t({ ru: "Урок исчезнет из недели класса и учителя.", uz: "Dars sinf va o'qituvchi haftasidan o'chadi." })}
              confirm={t({ ru: "Убрать", uz: "Olib tashlash" })}
              danger
              onConfirm={() => onSave(null)}
            >
              <I.Trash size={17} />
              {t({ ru: "Убрать урок", uz: "Darsni olib tashlash" })}
            </ConfirmButton>
          )}
          <button type="button" className="btn btn-sec" onClick={onClose}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
          <button type="button" className="btn btn-pri" disabled={blocking} onClick={() => onSave({ subjectId, teacherId, room })}>
            <I.Check size={17} />
            {t({ ru: "Сохранить", uz: "Saqlash" })}
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        {bell && (
          <p className="m-0 text-[13.5px] text-muted">
            {bell.start}–{bell.end}
            {slot.existing ? "" : ` · ${t({ ru: "новый урок", uz: "yangi dars" })}`}
          </p>
        )}
        <Field label={t({ ru: "Предмет", uz: "Fan" })}>
          <Select value={subjectId} onChange={setSubject} ariaLabel={t({ ru: "Предмет", uz: "Fan" })}>
            <optgroup label={t({ ru: `Учебный план ${grade} класса`, uz: `${grade}-sinf o'quv rejasi` })}>
              {gradeSubj.map((s) => (
                <option key={s} value={s}>
                  {t(p.dir.subjects[s].name)}
                </option>
              ))}
            </optgroup>
            <optgroup label={t({ ru: "Другие", uz: "Boshqalar" })}>
              {otherSubj.map((s) => (
                <option key={s} value={s}>
                  {t(p.dir.subjects[s].name)}
                </option>
              ))}
            </optgroup>
          </Select>
        </Field>
        <Field
          label={t({ ru: "Учитель", uz: "O'qituvchi" })}
          hint={teacherId ? t({ ru: `Нагрузка после правки: ${load} из ${cap} уроков в неделю`, uz: `O'zgarishdan keyingi yuklama: haftasiga ${cap} tadan ${load} ta dars` }) : undefined}
        >
          <Select value={teacherId} onChange={setTeacher} ariaLabel={t({ ru: "Учитель", uz: "O'qituvchi" })}>
            <option value="">{t({ ru: "Выберите учителя", uz: "O'qituvchini tanlang" })}</option>
            {groups.map((g) =>
              g.items.length ? (
                <optgroup key={g.key} label={g.label}>
                  {g.items.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {hours.get(s.id) ?? 0} {t({ ru: "ч", uz: "soat" })}
                      {inactive.has(s.id) ? ` · ${t({ ru: "деактивирован", uz: "o'chirilgan" })}` : ""}
                    </option>
                  ))}
                </optgroup>
              ) : null,
            )}
          </Select>
        </Field>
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
                      {freeR.has(r.id) ? "" : ` · ${t({ ru: "занят", uz: "band" })}`}
                    </option>
                  ))}
                </optgroup>
              ) : null;
            })}
          </Select>
        </Field>

        <div aria-live="polite" className={`rounded-field p-3 text-[14px] ${conflicts.length ? "bg-bad-soft" : "bg-good-soft"}`}>
          {conflicts.length ? (
            <ul className="m-0 grid grid-cols-1 list-none gap-1.5 p-0">
              {conflicts.map((c, i) => (
                <li key={i} className="flex items-start gap-2 text-bad">
                  <span className="mt-0.5 flex-none">
                    <I.Alert size={16} />
                  </span>
                  <span className="text-ink">
                    {c.kind === "teacher" &&
                      t({
                        ru: `${p.dir.staff[teacherId]} в это время ведёт ${t(p.dir.subjects[c.with.subjectId]?.name ?? { ru: "", uz: "" }).toLowerCase()} в ${cname(c.with.classId)}`,
                        uz: `${p.dir.staff[teacherId]} bu vaqtda ${cname(c.with.classId)} da ${t(p.dir.subjects[c.with.subjectId]?.name ?? { ru: "", uz: "" }).toLowerCase()} o'tadi`,
                      })}
                    {c.kind === "room" && t({ ru: `Кабинет ${room} занят: ${cname(c.with.classId)}`, uz: `${room}-xona band: ${cname(c.with.classId)}` })}
                    {c.kind === "class" && t({ ru: "У класса уже есть урок в это время", uz: "Sinfda bu vaqtda dars bor" })}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <span className="flex items-center gap-2 font-semibold text-good">
              <I.CheckCircle size={17} />
              <span className="text-ink">{teacherId ? t({ ru: "Накладок нет: учитель и кабинет свободны", uz: "To'qnashuv yo'q: o'qituvchi va xona bo'sh" }) : t({ ru: "Выберите учителя — проверим накладки", uz: "O'qituvchini tanlang — to'qnashuvni tekshiramiz" })}</span>
            </span>
          )}
        </div>
      </div>
    </Dialog>
  );
}
