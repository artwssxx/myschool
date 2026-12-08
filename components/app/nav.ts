import { I } from "@/components/icons";
import type { L } from "@/lib/i18n";
import type { ModuleKey } from "@/lib/schools/types";

// Меню кабинетов всех ролей. Пути — от корня роли (ROLE_ROOT), «» — главная роли.
// Пункт с module скрывается, если раздел выключен у школы (SchoolConfig.modules).

export type Role = "student" | "parent" | "teacher" | "admin" | "librarian";

export type Icon = (p: { size?: number }) => React.ReactNode;
export interface NavItem {
  key: string;
  path: string;
  label: L;
  icon: Icon;
  module?: ModuleKey;
  /** Короткая подпись для нижней панели телефона. */
  tab?: L;
  /** Путь от корня школы, а не от корня роли (например, /install). */
  fromSchool?: boolean;
}
export interface NavGroup {
  title?: L;
  items: NavItem[];
}

export const ROLE_ROOT: Record<Role, string> = {
  student: "/app",
  parent: "/parent",
  teacher: "/staff",
  admin: "/admin",
  librarian: "/library",
};

export const ROLE_LABEL: Record<Role, L> = {
  student: { ru: "Кабинет ученика", uz: "O'quvchi kabineti" },
  parent: { ru: "Кабинет родителя", uz: "Ota-ona kabineti" },
  teacher: { ru: "Кабинет учителя", uz: "O'qituvchi kabineti" },
  admin: { ru: "Администрация", uz: "Ma'muriyat" },
  librarian: { ru: "Библиотека: фонд и выдача", uz: "Kutubxona: fond va berish" },
};

const l = (ru: string, uz: string): L => ({ ru, uz });

export const NAV: Record<Role, { groups: NavGroup[]; tabs: string[] }> = {
  student: {
    tabs: ["today", "timetable", "marks", "homework"],
    groups: [
      { items: [{ key: "today", path: "", label: l("Главная", "Bosh sahifa"), icon: I.Home, module: "today" }] },
      {
        title: l("Учёба", "O'qish"),
        items: [
          { key: "timetable", path: "/timetable", label: l("Расписание", "Dars jadvali"), icon: I.Calendar, module: "timetable" },
          { key: "subjects", path: "/subjects", label: l("Предметы", "Fanlar"), icon: I.Layers, module: "subjects" },
          { key: "marks", path: "/marks", label: l("Оценки", "Baholar"), icon: I.Chart, module: "marks" },
          { key: "homework", path: "/homework", label: l("Домашние задания", "Uy vazifalari"), icon: I.Pencil, module: "homework", tab: l("Домашка", "Vazifa") },
          { key: "exams", path: "/exams", label: l("Контрольные", "Nazorat ishlari"), icon: I.Target, module: "exams" },
          { key: "workoffs", path: "/workoffs", label: l("Отработки", "Qayta topshirish"), icon: I.Repeat, module: "workoffs" },
          { key: "attendance", path: "/attendance", label: l("Посещаемость", "Davomat"), icon: I.CheckCircle, module: "attendance" },
          { key: "excuses", path: "/excuses", label: l("Справки", "Arizalar"), icon: I.FileText, module: "excuses" },
        ],
      },
      {
        title: l("Обучение", "Ta'lim"),
        items: [
          { key: "courses", path: "/courses", label: l("Курсы", "Kurslar"), icon: I.Board, module: "courses" },
          { key: "library", path: "/library", label: l("Библиотека", "Kutubxona"), icon: I.Library, module: "library" },
          { key: "assistant", path: "/assistant", label: l("ИИ-помощник", "AI yordamchi"), icon: I.Sparkles, module: "assistant" },
          { key: "notebooks", path: "/notebooks", label: l("Конспекты", "Konspektlar"), icon: I.Notebook, module: "notebooks" },
          { key: "flashcards", path: "/flashcards", label: l("Карточки", "Kartochkalar"), icon: I.Cards, module: "flashcards" },
        ],
      },
      {
        title: l("Школа", "Maktab"),
        items: [
          { key: "class", path: "/class", label: l("Мой класс", "Mening sinfim"), icon: I.Users, module: "class" },
          { key: "teachers", path: "/teachers", label: l("Учителя", "O'qituvchilar"), icon: I.User, module: "teachers" },
          { key: "clubs", path: "/clubs", label: l("Кружки и события", "To'garaklar va tadbirlar"), icon: I.Star, module: "clubs" },
          { key: "rating", path: "/rating", label: l("Рейтинг", "Reyting"), icon: I.Trophy, module: "rating" },
          { key: "news", path: "/news", label: l("Новости", "Yangiliklar"), icon: I.News, module: "news" },
          { key: "admission", path: "/admission", label: l("Поступление в вуз", "Oliygohga kirish"), icon: I.Cap, module: "admission" },
        ],
      },
      {
        title: l("Связь", "Aloqa"),
        items: [
          { key: "notifications", path: "/notifications", label: l("Уведомления", "Bildirishnomalar"), icon: I.Bell },
          { key: "messages", path: "/messages", label: l("Почта", "Pochta"), icon: I.Mail, module: "messages" },
          { key: "settings", path: "/settings", label: l("Настройки", "Sozlamalar"), icon: I.Settings },
          { key: "install", path: "/install", label: l("Установить приложение", "Ilovani o'rnatish"), icon: I.Download, fromSchool: true },
        ],
      },
    ],
  },
  parent: {
    tabs: ["overview", "marks", "attendance", "homework"],
    groups: [
      {
        items: [
          { key: "overview", path: "", label: l("Обзор", "Umumiy"), icon: I.Home },
          { key: "marks", path: "/marks", label: l("Оценки", "Baholar"), icon: I.Chart },
          { key: "attendance", path: "/attendance", label: l("Посещаемость", "Davomat"), icon: I.CheckCircle, tab: l("Пропуски", "Davomat") },
          { key: "homework", path: "/homework", label: l("Домашние задания", "Uy vazifalari"), icon: I.Pencil, tab: l("Домашка", "Vazifa") },
          { key: "timetable", path: "/timetable", label: l("Расписание", "Dars jadvali"), icon: I.Calendar },
          { key: "excuses", path: "/excuses", label: l("Справки", "Arizalar"), icon: I.FileText },
        ],
      },
      {
        title: l("Связь", "Aloqa"),
        items: [
          { key: "messages", path: "/messages", label: l("Почта", "Pochta"), icon: I.Mail },
          { key: "notifications", path: "/notifications", label: l("Уведомления", "Bildirishnomalar"), icon: I.Bell },
          { key: "settings", path: "/settings", label: l("Настройки", "Sozlamalar"), icon: I.Settings },
          { key: "install", path: "/install", label: l("Установить приложение", "Ilovani o'rnatish"), icon: I.Download, fromSchool: true },
        ],
      },
    ],
  },
  teacher: {
    tabs: ["today", "timetable", "journal", "class"],
    groups: [
      { items: [{ key: "today", path: "", label: l("Сегодня", "Bugun"), icon: I.Home }] },
      {
        title: l("Уроки", "Darslar"),
        items: [
          { key: "timetable", path: "/timetable", label: l("Расписание", "Dars jadvali"), icon: I.Calendar },
          { key: "journal", path: "/journal", label: l("Журнал", "Jurnal"), icon: I.Table },
          { key: "attendance", path: "/attendance", label: l("Посещаемость", "Davomat"), icon: I.CheckCircle },
          { key: "homework", path: "/homework", label: l("Домашние задания", "Uy vazifalari"), icon: I.Pencil },
          { key: "workoffs", path: "/workoffs", label: l("Отработки", "Qayta topshirish"), icon: I.Repeat, module: "workoffs" },
          { key: "exams", path: "/exams", label: l("Контрольные", "Nazorat ishlari"), icon: I.Target },
          { key: "students", path: "/students", label: l("Ученики", "O'quvchilar"), icon: I.Users },
        ],
      },
      {
        title: l("Мой класс", "Mening sinfim"),
        items: [
          { key: "class", path: "/class", label: l("Класс", "Sinf"), icon: I.Users },
          { key: "class-attendance", path: "/class/attendance", label: l("Пропуски класса", "Sinf davomati"), icon: I.Activity },
          { key: "class-excuses", path: "/class/excuses", label: l("Справки", "Arizalar"), icon: I.FileText },
        ],
      },
      {
        title: l("Инструменты", "Vositalar"),
        items: [
          { key: "courses", path: "/courses", label: l("Курсы", "Kurslar"), icon: I.Board, module: "courses" },
          { key: "ai", path: "/ai", label: l("ИИ для урока", "Dars uchun AI"), icon: I.Wand },
        ],
      },
      {
        title: l("Связь", "Aloqa"),
        items: [
          { key: "notifications", path: "/notifications", label: l("Уведомления", "Bildirishnomalar"), icon: I.Bell },
          { key: "messages", path: "/messages", label: l("Почта", "Pochta"), icon: I.Mail },
          { key: "settings", path: "/settings", label: l("Настройки", "Sozlamalar"), icon: I.Settings },
          { key: "install", path: "/install", label: l("Установить приложение", "Ilovani o'rnatish"), icon: I.Download, fromSchool: true },
        ],
      },
    ],
  },
  admin: {
    tabs: ["overview", "students", "timetable", "reports"],
    groups: [
      { items: [{ key: "overview", path: "", label: l("Обзор", "Umumiy"), icon: I.Grid }] },
      {
        title: l("Люди", "Odamlar"),
        items: [
          { key: "students", path: "/students", label: l("Ученики", "O'quvchilar"), icon: I.Users },
          { key: "staff", path: "/staff", label: l("Сотрудники", "Xodimlar"), icon: I.User },
          { key: "users", path: "/users", label: l("Роли и доступ", "Rollar va kirish"), icon: I.Shield },
        ],
      },
      {
        title: l("Учебный процесс", "O'quv jarayoni"),
        items: [
          { key: "classes", path: "/classes", label: l("Классы", "Sinflar"), icon: I.Layers },
          { key: "subjects", path: "/subjects", label: l("Предметы", "Fanlar"), icon: I.Book },
          { key: "timetable", path: "/timetable", label: l("Расписание", "Dars jadvali"), icon: I.Calendar },
          { key: "changes", path: "/changes", label: l("Замены и отмены", "Almashtirishlar"), icon: I.Swap },
          { key: "terms", path: "/terms", label: l("Четверти и звонки", "Choraklar va qo'ng'iroqlar"), icon: I.Clock },
          { key: "exams", path: "/exams", label: l("Контрольные", "Nazorat ishlari"), icon: I.Target },
        ],
      },
      {
        title: l("Отчёты", "Hisobotlar"),
        items: [
          { key: "reports", path: "/reports", label: l("Посещаемость и успеваемость", "Davomat va o'zlashtirish"), icon: I.Chart, tab: l("Отчёты", "Hisobot") },
          { key: "workoffs", path: "/reports/workoffs", label: l("Отработки", "Qayta topshirish"), icon: I.Repeat },
          { key: "excuses", path: "/excuses", label: l("Справки", "Arizalar"), icon: I.FileText },
        ],
      },
      {
        title: l("Связь", "Aloqa"),
        items: [
          { key: "news", path: "/news", label: l("Новости", "Yangiliklar"), icon: I.News },
          { key: "broadcasts", path: "/broadcasts", label: l("Рассылки", "Xabar tarqatish"), icon: I.Megaphone },
          { key: "telegram", path: "/telegram", label: l("Telegram-бот", "Telegram bot"), icon: I.Telegram },
          { key: "feedback", path: "/feedback", label: l("Обратная связь", "Fikr-mulohazalar"), icon: I.Inbox },
        ],
      },
      {
        title: l("ИИ и система", "AI va tizim"),
        items: [
          { key: "knowledge", path: "/knowledge", label: l("База знаний ИИ", "AI bilimlar bazasi"), icon: I.Database },
          { key: "ai", path: "/ai", label: l("ИИ: лимиты и расход", "AI: limitlar va sarf"), icon: I.Sparkles },
          { key: "audit", path: "/audit", label: l("Журнал действий", "Harakatlar jurnali"), icon: I.History },
          { key: "settings", path: "/settings", label: l("Настройки школы", "Maktab sozlamalari"), icon: I.Settings },
        ],
      },
    ],
  },
  librarian: {
    tabs: ["overview", "circulation", "books", "overdue"],
    groups: [
      {
        items: [
          { key: "overview", path: "", label: l("Обзор", "Umumiy"), icon: I.Grid },
          { key: "circulation", path: "/circulation", label: l("Выдача и возврат", "Berish va qaytarish"), icon: I.Scan, tab: l("Выдача", "Berish") },
          { key: "books", path: "/books", label: l("Фонд", "Fond"), icon: I.Library },
          { key: "overdue", path: "/overdue", label: l("Должники", "Qarzdorlar"), icon: I.Alert },
          { key: "lists", path: "/lists", label: l("Списки чтения", "O'qish ro'yxatlari"), icon: I.FileText },
          { key: "review", path: "/review", label: l("Проверка материалов", "Materiallarni tekshirish"), icon: I.Inbox },
          { key: "stats", path: "/stats", label: l("Статистика", "Statistika"), icon: I.Chart },
        ],
      },
    ],
  },
};
