"use client";

import { useCallback, useMemo } from "react";
import { DEMO_KEYS, useDemoCollection, useDemoState } from "@/lib/demo-store";
import type { Excuse, LessonChange, Submission, WorkOff } from "@/lib/data/helpers";
import { emptyAttStore, parseAttStore, type AttendanceStore } from "@/lib/staff/attendance";
import { EXAMS_KEY, type StaffExam } from "@/lib/staff/exams";
import type { StaffHomework } from "@/lib/staff/records";
import { DEFAULT_TEMPLATES, type WorkOffTemplate } from "@/lib/staff/workoffs";
import type { JournalEdits, MarkValue } from "@/lib/journal";

// Демо-хранилище кабинета учителя (браузер). Общие ключи — DEMO_KEYS (их видят ученик, родитель,
// администрация); свои ключи раздела — с префиксом «staff.» и «settings.teacher».

export const STAFF_KEYS = {
  /** Record<«дата:урок:класс», LessonInfo> — тема урока и материалы. */
  lessons: "staff.lessons",
  /** StaffHomework[] — задания в других классах учителя (не в классе демо-ученика). */
  homework: "staff.homework",
  /** WorkOffTemplate[] — шаблоны отработок (до 20, один по умолчанию). */
  templates: "staff.workoff.templates",
  /** studentId — староста класса. */
  head: "staff.class.head",
  /** StaffExam[] — контрольные (коллекция поверх examsSeed). */
  exams: EXAMS_KEY,
  /** TeacherSettings. */
  settings: `${DEMO_KEYS.settings}.teacher`,
} as const;

// ——— Посещаемость (DEMO_KEYS.attendanceEdits) ———

export function useAttendance() {
  const [raw, set, ready] = useDemoState<unknown>(DEMO_KEYS.attendanceEdits, null);
  const store = useMemo(() => (raw ? parseAttStore(raw) : emptyAttStore()), [raw]);
  const update = useCallback((fn: (s: AttendanceStore) => AttendanceStore) => set((prev: unknown) => fn(prev ? parseAttStore(prev) : emptyAttStore())), [set]);
  return { store, update, ready };
}

// ——— Оценки (DEMO_KEYS.journal): «дата:урок:ученик» → оценка или null, комментарии ———

interface MarksStore {
  marks: Record<string, MarkValue | null>;
  comments: Record<string, string>;
}

function parseMarks(v: unknown): MarksStore {
  const out: MarksStore = { marks: {}, comments: {} };
  if (!v || typeof v !== "object") return out;
  const o = v as Partial<Record<keyof MarksStore, Record<string, unknown>>>;
  for (const [k, x] of Object.entries(o.marks ?? {})) if (x === null || x === 2 || x === 3 || x === 4 || x === 5) out.marks[k] = x;
  for (const [k, x] of Object.entries(o.comments ?? {})) if (typeof x === "string" && x.trim()) out.comments[k] = x.slice(0, 300);
  return out;
}

/**
 * Правки журнала в формате lib/journal: оценки и комментарии — DEMO_KEYS.journal, посещаемость —
 * DEMO_KEYS.attendanceEdits. classId — класс журнала: правка посещаемости отмечает урок как отмеченный.
 */
export function useJournalEdits(classId?: string) {
  const [rawMarks, setMarks, readyM] = useDemoState<unknown>(DEMO_KEYS.journal, null);
  const att = useAttendance();
  const ms = useMemo(() => parseMarks(rawMarks), [rawMarks]);
  const edits: JournalEdits = useMemo(() => ({ marks: ms.marks, att: att.store.att, comments: ms.comments }), [ms, att.store.att]);

  const update = useCallback(
    (fn: (e: JournalEdits) => JournalEdits) => {
      const prevM = ms;
      const prevA = att.store;
      const next = fn({ marks: prevM.marks, att: prevA.att, comments: prevM.comments });
      if (next.marks !== prevM.marks || next.comments !== prevM.comments) setMarks({ marks: next.marks, comments: next.comments ?? {} });
      if (next.att !== prevA.att) {
        att.update((s) => {
          const taken = { ...s.taken };
          if (classId) {
            for (const [k, v] of Object.entries(next.att)) {
              if (prevA.att[k] === v) continue;
              const m = /^(\d{4}-\d{2}-\d{2}):(\d+):/.exec(k);
              if (m) taken[`${m[1]}:${m[2]}:${classId}`] = true;
            }
          }
          return { ...s, att: next.att, taken };
        });
      }
    },
    [ms, att, setMarks, classId],
  );

  return { edits, update, taken: att.store.taken, ready: readyM && att.ready };
}

// ——— Урок: тема и материалы ———

export interface Material {
  id: string;
  kind: "link" | "file";
  title: string;
  url?: string;
}

export interface LessonInfo {
  topic?: string;
  materials?: Material[];
  /** Учитель решил не назначать отработку отсутствующим. */
  noWorkOff?: boolean;
}

export function useLessonInfo() {
  const [map, set, ready] = useDemoState<Record<string, LessonInfo>>(STAFF_KEYS.lessons, {});
  const patch = useCallback((key: string, p: Partial<LessonInfo>) => set((m) => ({ ...m, [key]: { ...(m[key] ?? {}), ...p } })), [set]);
  return { map, patch, ready };
}

// ——— Общие коллекции ———

export function useLessonChanges(seed: LessonChange[]) {
  return useDemoCollection<LessonChange>(DEMO_KEYS.lessonChanges, seed);
}

/** Задания: класс демо-ученика — общий ключ (ученик видит), другие классы — свой ключ. */
export function useHomework(mainSeed: StaffHomework[], otherSeed: StaffHomework[], mainClassId: string) {
  const main = useDemoCollection<StaffHomework>(DEMO_KEYS.homeworkAdded, mainSeed);
  const other = useDemoCollection<StaffHomework>(STAFF_KEYS.homework, otherSeed);
  const items = useMemo(() => [...main.items.map((h) => ({ ...h, classId: h.classId ?? mainClassId })), ...other.items], [main.items, other.items, mainClassId]);
  const add = useCallback((h: StaffHomework) => (h.classId === mainClassId ? main.add(h) : other.add(h)), [main, other, mainClassId]);
  const update = useCallback(
    (h: StaffHomework, p: Partial<StaffHomework>) => (h.classId === mainClassId ? main.update(h.id, p) : other.update(h.id, p)),
    [main, other, mainClassId],
  );
  const remove = useCallback((h: StaffHomework) => (h.classId === mainClassId ? main.remove(h.id) : other.remove(h.id)), [main, other, mainClassId]);
  return { items, add, update, remove, ready: main.ready && other.ready };
}

export function useSubmissions(seed: Submission[]) {
  return useDemoCollection<Submission>(DEMO_KEYS.submissions, seed);
}

export function useWorkOffs(seed: WorkOff[]) {
  return useDemoCollection<WorkOff>(DEMO_KEYS.workOffs, seed);
}

export function useExcuses(seed: Excuse[]) {
  return useDemoCollection<Excuse>(DEMO_KEYS.excuses, seed);
}

export function useExams(seed: StaffExam[]) {
  return useDemoCollection<StaffExam>(STAFF_KEYS.exams, seed);
}

export function useTemplates() {
  const [list, set, ready] = useDemoState<WorkOffTemplate[]>(STAFF_KEYS.templates, DEFAULT_TEMPLATES);
  return { list: Array.isArray(list) ? list : DEFAULT_TEMPLATES, set, ready };
}

// ——— Настройки учителя ———

export interface TeacherSettings {
  notify: { attendance: boolean; digest: boolean; excuses: boolean; submissions: boolean };
  /** Публичные контакты для учеников и родителей. */
  contacts: { phone: string; showPhone: boolean; email: string; hours: string };
}

export const DEFAULT_SETTINGS: TeacherSettings = {
  notify: { attendance: true, digest: true, excuses: true, submissions: false },
  contacts: { phone: "", showPhone: false, email: "", hours: "" },
};

export function useTeacherSettings() {
  const [raw, set, ready] = useDemoState<TeacherSettings>(STAFF_KEYS.settings, DEFAULT_SETTINGS);
  const value: TeacherSettings = useMemo(
    () => ({ notify: { ...DEFAULT_SETTINGS.notify, ...(raw?.notify ?? {}) }, contacts: { ...DEFAULT_SETTINGS.contacts, ...(raw?.contacts ?? {}) } }),
    [raw],
  );
  return { value, set, ready };
}
