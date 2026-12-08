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
  /** Класс (для заданий, которые добавил учитель; у заданий из демо-данных — класс демо-ученика). */
  classId?: string;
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
  /** Все классы школы (класс демо-ученика — тот же объект по id). */
  classes: ClassSummary[];
  /** Весь персонал: учителя, администрация, библиотекарь. Учителя из teachers — те же id. */
  staff: StaffMember[];
  /** Родитель демо-ученика. */
  parent: Parent;
  /** Персоны для демо-входа: директор, завуч, библиотекарь. */
  people: { directorId: string; deputyId: string; librarianId: string };
  workOffs: WorkOff[];
  excuses: Excuse[];
  submissions: Submission[];
  notifications: Notification[];
  messages: Message[];
  clubs: Club[];
  events: SchoolEvent[];
  feedback: Feedback[];
  /** Замены и отмены уроков на ближайшие дни (демо: у класса демо-ученика). */
  lessonChanges: LessonChange[];
}

// ── Вся школа ──────────────────────────────────────────────────────────────────────────

/** Роли сотрудников. Классный руководитель — учитель с ролью curator. */
export type StaffRole = "teacher" | "curator" | "director" | "deputy" | "admin" | "librarian" | "psychologist" | "course_author";

export interface StaffMember {
  id: string;
  name: string;
  roles: StaffRole[];
  subjectIds: string[];
  /** Классы, в которых ведёт уроки или классное руководство. */
  classIds: string[];
  phone: string;
  /** Привязан ли Telegram (демо-признак). */
  telegram: boolean;
}

/** Класс школы со сводными цифрами (подробные оценки есть только у класса демо-ученика). */
export interface ClassSummary extends ClassGroup {
  /** Средний балл класса. */
  avg: number;
  /** Посещаемость за четверть, %. */
  attendance: number;
  /** Учеников в зоне риска (двойки, пропуски). */
  atRisk: number;
  /** Сколько учеников привязали Telegram. */
  linkedTelegram: number;
}

export interface Parent {
  id: string;
  name: string;
  phone: string;
  childIds: string[];
}

// ── Процессы, общие для ролей (ученик, учитель, классный руководитель, администрация, бот) ──

/** Отработка: задание за пропущенный урок или неудачную контрольную. */
export interface WorkOff {
  id: string;
  studentId: string;
  subjectId: string;
  teacherId: string;
  /** День пропущенного урока (или контрольной). */
  date: ISODate;
  period: number;
  reason: "absent" | "low_mark";
  task: L;
  due: ISODate;
  status: "open" | "done";
  doneAt?: ISODate;
}

export type ExcuseType = "illness" | "family" | "olympiad" | "sport" | "other";

/** Справка / объяснительная: запрос освободить от уроков. Решает классный руководитель. */
export interface Excuse {
  id: string;
  studentId: string;
  type: ExcuseType;
  from: ISODate;
  to: ISODate;
  /** Конкретные уроки (номера) — если не весь день. */
  periods?: number[];
  details: string;
  /** Имя приложенного файла (справка). */
  document?: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  createdAt: ISODate;
  /** Кто подал: ученик, родитель или сам классный руководитель. */
  by: "student" | "parent" | "curator";
  decisionComment?: string;
  thread: { from: "student" | "parent" | "curator"; text: string; at: ISODate }[];
}

/** Сданная домашняя работа. */
export interface Submission {
  id: string;
  homeworkId: string;
  studentId: string;
  text: string;
  files: string[];
  submittedAt: ISODate;
  late: boolean;
  status: "submitted" | "graded" | "returned";
  grade?: 2 | 3 | 4 | 5;
  comment?: string;
  /** Комментарий ученика к сданной работе. */
  studentComment?: string;
}

export type NotificationKind = "mark" | "homework" | "absence" | "announcement" | "library" | "course" | "excuse" | "workoff" | "control" | "message" | "lesson_change";

export interface Notification {
  id: string;
  /** Кому: ученик, родитель или сотрудник (id). */
  to: string;
  date: ISODate;
  time: string; // HH:MM
  kind: NotificationKind;
  title: L;
  body: L;
  /** Путь внутри кабинета без префикса школы: «/app/marks». */
  href?: string;
  read: boolean;
}

/** Письмо во внутренней почте школы (ученик/родитель ↔ учитель/администрация). */
export interface Message {
  id: string;
  threadId: string;
  from: { id: string; name: string; role: "student" | "parent" | "teacher" | "curator" | "admin" };
  to: { id: string; name: string }[];
  subject: string;
  body: string;
  date: ISODate;
  time: string;
  read: boolean;
  /** Имена приложенных файлов (в демо файлы не загружаются). */
  attachments?: string[];
}

/** Кружок или клуб. */
export interface Club {
  id: string;
  name: L;
  about: L;
  category: "science" | "it" | "art" | "sport" | "language" | "social";
  leaderId: string;
  schedule: L;
  room: string;
  members: number;
  capacity: number;
  joinMode: "open" | "request";
  /** Состоит ли демо-ученик. */
  joined: boolean;
}

/** Школьное мероприятие. */
export interface SchoolEvent {
  id: string;
  title: L;
  about: L;
  date: ISODate;
  time: string;
  place: L;
  capacity: number;
  registered: number;
  clubId?: string;
  audience: L;
  /** Записан ли демо-ученик. */
  going: boolean;
}

/** Обратная связь от учеников и учителей (идеи и проблемы) — для администрации. */
export interface Feedback {
  id: string;
  from: string;
  role: "student" | "teacher" | "parent";
  kind: "idea" | "problem" | "other";
  title: string;
  text: string;
  date: ISODate;
  status: "new" | "in_progress" | "done" | "declined";
  reply?: string;
}

/** Замена или отмена урока (создаёт администрация, видят ученики, родители и учителя). */
export interface LessonChange {
  id: string;
  date: ISODate;
  period: number;
  classId: string;
  kind: "substitute" | "cancel" | "room" | "extra";
  subjectId?: string;
  teacherId?: string;
  room?: string;
  note?: string;
}
