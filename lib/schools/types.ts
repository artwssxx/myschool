import type { L } from "@/lib/i18n";

/** Шрифты, которые можно выбрать школе (подключены в lib/fonts.ts). */
export type FontKey =
  | "manrope"
  | "inter"
  | "montserrat"
  | "playfair"
  | "ptserif"
  | "nunito"
  | "rubik"
  | "unbounded"
  | "golos"
  | "jetbrains";

/** Знак логотипа: рисуется кодом из цветов школы (components/school/Logo.tsx). */
export type LogoMark = "shield" | "circle" | "hex" | "leaf" | "star" | "book" | "sun" | "chip";

/**
 * Дизайн школы. Вся кастомизация — эти поля: из них движок (lib/theme/engine.ts) строит
 * полный набор CSS-переменных для светлой и тёмной темы.
 */
export interface SchoolTheme {
  /** Основной цвет бренда, #rrggbb. */
  primary: string;
  /** Акцентный цвет (бейджи, графики, выделения), #rrggbb. */
  accent: string;
  /** Оттенок нейтральных фонов: холодный, тёплый или чистый серый. */
  neutral: "cool" | "warm" | "neutral";
  /** Тема по умолчанию; ученик может переключить. */
  scheme: "light" | "dark";
  headingFont: FontKey;
  bodyFont: FontKey;
  /** Скругления: sharp — строгие, soft — умеренные, round — мягкие, «пилюли». */
  radius: "sharp" | "soft" | "round";
  /**
   * Характер интерфейса:
   * classic — боковое меню в цвете бренда, рамки, засечки уместны;
   * modern — монохром, контрастные «пилюли», плоские карточки;
   * playful — без рамок, мягкие тени, цветные иконки.
   */
  style: "classic" | "modern" | "playful";
  /** Узор на обложках публичной страницы школы. */
  pattern: "none" | "grid" | "dots" | "waves" | "girih";
  logo: {
    mark: LogoMark;
    /** Буквы внутри знака (1–3). */
    initials: string;
    /** Своя картинка логотипа (https или путь в /public) — тогда знак не рисуется. */
    image?: string;
  };
}

export type ModuleKey =
  | "today"
  | "timetable"
  | "marks"
  | "homework"
  | "attendance"
  | "assistant"
  | "library"
  | "news"
  | "admission"
  | "subjects"
  | "exams"
  | "workoffs"
  | "excuses"
  | "courses"
  | "notebooks"
  | "flashcards"
  | "class"
  | "teachers"
  | "clubs"
  | "rating"
  | "messages";

/** Все разделы кабинета ученика (для школ, где включено всё). */
export const ALL_MODULES: ModuleKey[] = [
  "today", "timetable", "subjects", "marks", "homework", "exams", "workoffs", "attendance", "excuses",
  "courses", "library", "assistant", "notebooks", "flashcards", "class", "teachers", "clubs", "rating", "news", "admission", "messages",
];

export interface SchoolConfig {
  /** Адрес школы: поддомен <slug>.myschool.uz и путь /s/<slug>. Только латиница, цифры и дефис. */
  slug: string;
  name: L;
  /** Короткое имя для шапки и вкладки: «Chinor», «Kelajak». */
  shortName: string;
  /** Как называется продукт школы: my.chinor и т. п. */
  appName: string;
  kind: "school" | "lyceum" | "primary" | "private";
  motto: L;
  about: L;
  city: L;
  address: L;
  phone: string;
  email: string;
  website?: string;
  telegram?: string;
  founded: number;
  stats: { students: number; teachers: number; graduatesAbroad?: number; olympiadMedals?: number };
  /** Классы, которые учатся в школе (для демо и поступления). */
  grades: number[];
  /** Учебные дни в неделю: 5 (пн–пт) или 6 (пн–сб). */
  weekDays: 5 | 6;
  /** Шкала оценок. */
  grading: "five";
  /** Включённые разделы кабинета ученика. */
  modules: ModuleKey[];
  /** Поступление в вузы через UniHelper: оформлено в стиле школы. */
  admission: { enabled: boolean; note?: L };
  /** Свои домены школы (кроме <slug>.myschool.uz). */
  domains?: string[];
  theme: SchoolTheme;
  /** Пометка «демо-школа»: данные вымышленные. */
  demo?: boolean;
}
