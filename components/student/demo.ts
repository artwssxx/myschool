"use client";

import { useMemo } from "react";
import { DEMO_KEYS, useDemoCollection, useDemoState } from "@/lib/demo-store";
import type { Excuse, Homework, LessonChange, NewsItem, Submission, WorkOff } from "@/lib/data/helpers";

// Демо-данные кабинета ученика поверх данных с сервера: общие процессы ролей (DEMO_KEYS) и
// собственные ключи раздела (префикс student.*). Все хуки отдают исходные данные до гидрации.

/** Собственные ключи раздела ученика. */
export const STUDENT_KEYS = {
  /** Record<homeworkId, string> — личные заметки к заданиям. */
  hwNotes: "student.hw.notes",
  /** Настройки ученика (по договорённости DEMO_KEYS.settings + роль). */
  settings: `${DEMO_KEYS.settings}.student`,
} as const;

/** Сданная работа с комментарием ученика (поле добавляется только в демо-хранилище). */
export type MySubmission = Submission & { studentComment?: string };

const EMPTY_CHANGES: LessonChange[] = [];

/** Замены и отмены уроков класса. */
export function useLessonChanges(classId: string, seed: LessonChange[] = EMPTY_CHANGES) {
  const { items, ready } = useDemoCollection<LessonChange>(DEMO_KEYS.lessonChanges, seed);
  const mine = useMemo(() => items.filter((c) => c.classId === classId), [items, classId]);
  return { changes: mine, ready };
}

/** Отработки ученика (учитель создаёт и закрывает их на том же ключе). */
export function useMyWorkOffs(studentId: string, seed: WorkOff[]) {
  const col = useDemoCollection<WorkOff>(DEMO_KEYS.workOffs, seed);
  const items = useMemo(() => col.items.filter((w) => w.studentId === studentId), [col.items, studentId]);
  return { ...col, items };
}

/** Справки ученика. */
export function useMyExcuses(studentId: string, seed: Excuse[]) {
  const col = useDemoCollection<Excuse>(DEMO_KEYS.excuses, seed);
  const items = useMemo(() => col.items.filter((e) => e.studentId === studentId), [col.items, studentId]);
  return { ...col, items };
}

/** Сданные работы ученика. */
export function useMySubmissions(studentId: string, seed: Submission[]) {
  const col = useDemoCollection<MySubmission>(DEMO_KEYS.submissions, seed);
  const items = useMemo(() => col.items.filter((s) => s.studentId === studentId), [col.items, studentId]);
  return { ...col, items };
}

/** Домашние задания класса: данные школы + задания, которые добавили учителя (DEMO_KEYS.homeworkAdded). */
export function useClassHomework(classId: string, seed: Homework[]) {
  const col = useDemoCollection<Homework & { classId?: string }>(DEMO_KEYS.homeworkAdded, seed);
  const items = useMemo(() => col.items.filter((h) => !h.classId || h.classId === classId), [col.items, classId]);
  return { ...col, items };
}

/** Отметки «сделано» ученика: Record<homeworkId, boolean>. */
export function useHomeworkDone() {
  return useDemoState<Record<string, boolean>>(DEMO_KEYS.homeworkDone, EMPTY_DONE);
}
const EMPTY_DONE: Record<string, boolean> = {};

/** Новости школы: данные + опубликованные администрацией (DEMO_KEYS.news). */
export function useSchoolNews(seed: NewsItem[]) {
  return useDemoCollection<NewsItem>(DEMO_KEYS.news, seed);
}

export interface StudentSettings {
  /** Четыре раздела нижней панели телефона (ключи из NAV.student). */
  tabs: string[];
  notify: {
    marks: boolean;
    /** Какие оценки присылать: все или только не выше порога. */
    markMode: "all" | "below";
    threshold: 2 | 3 | 4;
    controlsOnly: boolean;
    absences: boolean;
    homework: boolean;
    news: boolean;
    /** Напоминание об уроке, минут до начала; 0 — не напоминать. */
    lessonReminder: 0 | 5 | 10 | 15;
    mailForward: boolean;
  };
}

export const DEFAULT_SETTINGS: StudentSettings = {
  tabs: ["today", "timetable", "marks", "homework"],
  notify: { marks: true, markMode: "all", threshold: 3, controlsOnly: false, absences: true, homework: true, news: true, lessonReminder: 10, mailForward: true },
};

export function useStudentSettings() {
  const [value, set, ready] = useDemoState<StudentSettings>(STUDENT_KEYS.settings, DEFAULT_SETTINGS);
  const merged = useMemo<StudentSettings>(() => ({ ...DEFAULT_SETTINGS, ...value, notify: { ...DEFAULT_SETTINGS.notify, ...(value.notify ?? {}) } }), [value]);
  return [merged, set, ready] as const;
}
