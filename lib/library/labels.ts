import type { L } from "@/lib/i18n";
import type { BookLang, BookType, HighlightColor, HoldStatus, Importance, ShelfState } from "./types";

// Подписи библиотеки на двух языках (для сервера и клиента).

export const LANG_LABEL: Record<BookLang, L> = {
  uz: { ru: "Узбекский (латиница)", uz: "O'zbek (lotin)" },
  uz_cyrl: { ru: "Узбекский (кириллица)", uz: "O'zbek (kirill)" },
  ru: { ru: "Русский", uz: "Rus tili" },
  en: { ru: "Английский", uz: "Ingliz tili" },
};
export const LANG_SHORT: Record<BookLang, string> = { uz: "UZ", uz_cyrl: "ЎЗ", ru: "RU", en: "EN" };
export const BOOK_LANGS: BookLang[] = ["uz", "uz_cyrl", "ru", "en"];

export const TYPE_LABEL: Record<BookType, L> = {
  textbook: { ru: "Учебник", uz: "Darslik" },
  fiction: { ru: "Художественная", uz: "Badiiy adabiyot" },
  reference: { ru: "Справочник", uz: "Ma'lumotnoma" },
  manual: { ru: "Пособие", uz: "Qo'llanma" },
  electronic: { ru: "Электронный материал", uz: "Elektron material" },
};
export const TYPE_PLURAL: Record<BookType, L> = {
  textbook: { ru: "Учебники", uz: "Darsliklar" },
  fiction: { ru: "Художественная литература", uz: "Badiiy adabiyot" },
  reference: { ru: "Справочники и словари", uz: "Ma'lumotnomalar va lug'atlar" },
  manual: { ru: "Пособия", uz: "Qo'llanmalar" },
  electronic: { ru: "Электронные материалы", uz: "Elektron materiallar" },
};
export const BOOK_TYPES: BookType[] = ["textbook", "fiction", "reference", "manual", "electronic"];

export const SHELF_LABEL: Record<ShelfState, L> = {
  want: { ru: "Хочу прочитать", uz: "O'qimoqchiman" },
  reading: { ru: "Читаю", uz: "O'qiyapman" },
  done: { ru: "Прочитал", uz: "O'qib bo'ldim" },
};

export const IMPORTANCE_LABEL: Record<Importance, L> = {
  required: { ru: "Обязательно", uz: "Majburiy" },
  extra: { ru: "Дополнительно", uz: "Qo'shimcha" },
};

export const HOLD_LABEL: Record<HoldStatus, L> = {
  waiting: { ru: "В очереди", uz: "Navbatda" },
  ready: { ru: "Ждёт на выдаче", uz: "Berishga tayyor" },
  fulfilled: { ru: "Выдана", uz: "Berildi" },
  cancelled: { ru: "Отменена", uz: "Bekor qilindi" },
  expired: { ru: "Не забрали в срок", uz: "Muddatida olinmadi" },
};

export const HL_COLORS: HighlightColor[] = ["yellow", "green", "blue", "pink"];
export const HL_LABEL: Record<HighlightColor, L> = {
  yellow: { ru: "Жёлтый", uz: "Sariq" },
  green: { ru: "Зелёный", uz: "Yashil" },
  blue: { ru: "Синий", uz: "Ko'k" },
  pink: { ru: "Розовый", uz: "Pushti" },
};
/** Классы фона выделения: токены темы (жёлтый — warn, зелёный — good, синий — pri, розовый — bad). */
export const HL_CLASS: Record<HighlightColor, string> = {
  yellow: "bg-warn-soft",
  green: "bg-good-soft",
  blue: "bg-pri-soft",
  pink: "bg-bad-soft",
};
export const HL_DOT: Record<HighlightColor, string> = {
  yellow: "bg-warn",
  green: "bg-good",
  blue: "bg-pri",
  pink: "bg-bad",
};

export const COPY_STATUS_LABEL: Record<"ok" | "lost" | "writtenOff" | "onLoan", L> = {
  ok: { ru: "На полке", uz: "Javonda" },
  onLoan: { ru: "Выдан", uz: "Berilgan" },
  lost: { ru: "Утерян", uz: "Yo'qolgan" },
  writtenOff: { ru: "Списан", uz: "Hisobdan chiqarilgan" },
};
