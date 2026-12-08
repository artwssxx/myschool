import type { ExcuseType, Feedback, LessonChange, StaffRole } from "@/lib/data/types";
import type { L } from "@/lib/i18n";
import type { RoomKind } from "./timetable";

// Подписи администрации на двух языках (общие для страниц и компонентов).

export const ROLE_LABEL: Record<StaffRole, L> = {
  teacher: { ru: "Учитель", uz: "O'qituvchi" },
  curator: { ru: "Классный руководитель", uz: "Sinf rahbari" },
  director: { ru: "Директор", uz: "Direktor" },
  deputy: { ru: "Завуч", uz: "Direktor o'rinbosari" },
  admin: { ru: "Администрация", uz: "Ma'muriyat" },
  librarian: { ru: "Библиотекарь", uz: "Kutubxonachi" },
  psychologist: { ru: "Психолог", uz: "Psixolog" },
  course_author: { ru: "Автор курсов", uz: "Kurslar muallifi" },
};

/** Что даёт роль — подсказка при выдаче. */
export const ROLE_HINT: Record<StaffRole, L> = {
  teacher: { ru: "Журнал, посещаемость и домашние задания своих уроков", uz: "O'z darslarining jurnali, davomati va uy vazifalari" },
  curator: { ru: "Раздел «Мой класс»: справки, пропуски, ученики класса", uz: "«Mening sinfim» bo'limi: arizalar, davomat, sinf o'quvchilari" },
  director: { ru: "Весь кабинет администрации и настройки школы", uz: "Butun ma'muriyat kabineti va maktab sozlamalari" },
  deputy: { ru: "Расписание, замены, отчёты, контрольные", uz: "Jadval, almashtirishlar, hisobotlar, nazorat ishlari" },
  admin: { ru: "Кабинет администрации: люди, классы, новости", uz: "Ma'muriyat kabineti: odamlar, sinflar, yangiliklar" },
  librarian: { ru: "Фонд и выдача книг, проверка материалов", uz: "Kitob fondi va berish, materiallarni tekshirish" },
  psychologist: { ru: "Обращения учеников и родителей", uz: "O'quvchi va ota-onalar murojaatlari" },
  course_author: { ru: "Создание и публикация курсов", uz: "Kurslar yaratish va e'lon qilish" },
};

/** Роли, которые администрация выдаёт и снимает. */
export const GRANTABLE: StaffRole[] = ["teacher", "curator", "deputy", "admin", "librarian", "psychologist", "course_author"];

export const CHANGE_LABEL: Record<LessonChange["kind"], L> = {
  substitute: { ru: "Замена учителя", uz: "O'qituvchi almashtirildi" },
  cancel: { ru: "Отмена", uz: "Bekor qilindi" },
  room: { ru: "Другой кабинет", uz: "Boshqa xona" },
  extra: { ru: "Дополнительный урок", uz: "Qo'shimcha dars" },
};

export const EXCUSE_TYPE: Record<ExcuseType, L> = {
  illness: { ru: "Болезнь", uz: "Kasallik" },
  family: { ru: "Семейные обстоятельства", uz: "Oilaviy sabab" },
  olympiad: { ru: "Олимпиада", uz: "Olimpiada" },
  sport: { ru: "Соревнования", uz: "Musobaqa" },
  other: { ru: "Другое", uz: "Boshqa" },
};

export const EXCUSE_STATUS: Record<"pending" | "approved" | "rejected" | "cancelled", L> = {
  pending: { ru: "На рассмотрении", uz: "Ko'rib chiqilmoqda" },
  approved: { ru: "Одобрена", uz: "Tasdiqlandi" },
  rejected: { ru: "Отклонена", uz: "Rad etildi" },
  cancelled: { ru: "Отозвана", uz: "Qaytarib olindi" },
};

export const FEEDBACK_KIND: Record<Feedback["kind"], L> = {
  idea: { ru: "Идея", uz: "G'oya" },
  problem: { ru: "Проблема", uz: "Muammo" },
  other: { ru: "Другое", uz: "Boshqa" },
};

export const FEEDBACK_STATUS: Record<Feedback["status"], L> = {
  new: { ru: "Новое", uz: "Yangi" },
  in_progress: { ru: "В работе", uz: "Ishlanmoqda" },
  done: { ru: "Сделано", uz: "Bajarildi" },
  declined: { ru: "Отклонено", uz: "Rad etildi" },
};

export const FEEDBACK_ROLE: Record<Feedback["role"], L> = {
  student: { ru: "Ученик", uz: "O'quvchi" },
  teacher: { ru: "Учитель", uz: "O'qituvchi" },
  parent: { ru: "Родитель", uz: "Ota-ona" },
};

export const ROOM_KIND: Record<RoomKind, L> = {
  class: { ru: "Кабинет", uz: "Xona" },
  lab: { ru: "Лаборатория", uz: "Laboratoriya" },
  it: { ru: "Компьютерный класс", uz: "Kompyuter xonasi" },
  sport: { ru: "Спортзал", uz: "Sport zali" },
  art: { ru: "Творческая студия", uz: "Ijodiy studiya" },
};

/** Подпись кабинета: «каб. 201», «Спортзал», «Лаборатория 1». */
export function roomLabel(room: string): L {
  if (!room) return { ru: "без кабинета", uz: "xonasiz" };
  if (/^Sport/.test(room)) return { ru: `Спортзал${room.includes("-") ? " 2" : ""}`, uz: `Sport zali${room.includes("-") ? " 2" : ""}` };
  const lab = /^Lab-(\d)/.exec(room);
  if (lab) return { ru: `Лаборатория ${lab[1]}`, uz: `${lab[1]}-laboratoriya` };
  const it = /^IT-(\d)/.exec(room);
  if (it) return { ru: `Комп. класс ${it[1]}`, uz: `${it[1]}-kompyuter xonasi` };
  if (room === "Art") return { ru: "ИЗО-студия", uz: "Tasviriy san'at xonasi" };
  if (room === "Music") return { ru: "Музыкальный класс", uz: "Musiqa xonasi" };
  return { ru: `каб. ${room}`, uz: `${room}-xona` };
}

/** Роли для лимитов ИИ. */
export const AI_ROLE_LABEL: Record<"student" | "parent" | "teacher" | "admin" | "guest", L> = {
  student: { ru: "Ученики", uz: "O'quvchilar" },
  parent: { ru: "Родители", uz: "Ota-onalar" },
  teacher: { ru: "Учителя", uz: "O'qituvchilar" },
  admin: { ru: "Администрация", uz: "Ma'muriyat" },
  guest: { ru: "Гости (бот)", uz: "Mehmonlar (bot)" },
};
