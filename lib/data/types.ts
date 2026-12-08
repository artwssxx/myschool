import type { L } from "@/lib/i18n";

// Модель данных школы. Сейчас её наполняет демо-генератор (lib/data/demo.ts); позже — источники
// eMaktab/EMIS и база школы. Страницы зависят только от этих типов, не от источника.

export type ISODate = string; // YYYY-MM-DD

export interface Subject {
  id: string;
  name: L;
  /** Короткое имя для узких мест: «Алг.», «Ingl.». */
  short: L;
  /** Оттенок для меток предмета (hex). */
  color: string;
  /** Ключ иконки из components/icons.tsx. */
  icon: "calc" | "atom" | "flask" | "leaf" | "book" | "globe" | "code" | "palette" | "music" | "ball" | "pen" | "landmark" | "cpu" | "heart";
  teacherId: string;
}

export interface Teacher {
  id: string;
  name: string;
  subjectIds: string[];
}

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
}

export interface ClassGroup {
  id: string;
  /** «10-Б» / «10-B». */
  name: L;
  grade: number;
  homeroomTeacherId: string;
  students: Student[];
}

export interface Bell {
  period: number;
  start: string; // HH:MM
  end: string;
}

export interface Lesson {
  /** 0 — понедельник … 5 — суббота. */
  weekday: number;
  period: number;
  start: string;
  end: string;
  subjectId: string;
  teacherId: string;
  room: string;
}

export type MarkKind = "lesson" | "homework" | "test" | "control";

export interface Mark {
  id: string;
  studentId: string;
  subjectId: string;
  date: ISODate;
  value: 2 | 3 | 4 | 5;
  kind: MarkKind;
  quarter: number;
  /** Тема урока, за который оценка. */
  topic?: L;
}

export interface Homework {
  id: string;
  subjectId: string;
  assigned: ISODate;
  due: ISODate;
  text: L;
  /** Сдано ли (для демо-ученика). */
  done: boolean;
}

export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface AttendanceRecord {
  studentId: string;
  date: ISODate;
  period: number;
  subjectId: string;
  status: AttendanceStatus;
}

export interface NewsItem {
  id: string;
  date: ISODate;
  tag: "event" | "announcement" | "achievement" | "admission";
  title: L;
  body: L;
  pinned?: boolean;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  year: number;
  lang: "ru" | "uz" | "en";
  subjectId?: string;
  total: number;
  available: number;
  /** Цвет обложки-заглушки. */
  cover: string;
  /** Взята ли книга демо-учеником; срок возврата. */
  loanDue?: ISODate;
}

export interface Quarter {
  n: number;
  start: ISODate;
  end: ISODate;
}

export interface UpcomingControl {
  subjectId: string;
  date: ISODate;
  title: L;
}

export interface SchoolData {
  today: ISODate;
  quarters: Quarter[];
  currentQuarter: number;
  bells: Bell[];
  subjects: Subject[];
  teachers: Teacher[];
  /** Класс демо-ученика (и тот, что видит учитель в журнале). */
  classGroup: ClassGroup;
  /** Демо-ученик, от лица которого открыт кабинет. */
  me: Student;
  /** Недельное расписание класса. */
  timetable: Lesson[];
  /** Оценки всего класса с начала года по сегодня. */
  marks: Mark[];
  homework: Homework[];
  attendance: AttendanceRecord[];
  news: NewsItem[];
  books: Book[];
  controls: UpcomingControl[];
}
