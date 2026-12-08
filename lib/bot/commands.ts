import { tr, type L, type Lang } from "@/lib/i18n";
import type { BotRole } from "./types";

// Команды бота: список для меню команд Telegram (setMyCommands) по ролям и для «Помощи».

export interface Command {
  command: string;
  description: L;
}

const c = (command: string, ru: string, uz: string): Command => ({ command, description: { ru, uz } });

const START = c("start", "Начать, выбрать школу", "Boshlash, maktabni tanlash");
const MENU = c("menu", "Главное меню", "Asosiy menyu");
const TODAY = c("today", "Уроки сегодня", "Bugungi darslar");
const MARKS = c("marks", "Оценки", "Baholar");
const HOMEWORK = c("homework", "Домашние задания", "Uy vazifalari");
const WORKOFFS = c("workoffs", "Отработки", "Qayta topshirish");
const LESSON = c("lesson", "Текущий или следующий урок", "Joriy yoki keyingi dars");
const EXCUSES = c("excuses", "Справки на решение", "Hal qilinadigan arizalar");
const EXCUSE = c("excuse", "Подать справку", "Ariza topshirish");
const NEW = c("new", "Новый разговор с ИИ-помощником", "AI yordamchi bilan yangi suhbat");
const SETTINGS = c("settings", "Настройки и уведомления", "Sozlamalar va bildirishnomalar");
const FEEDBACK = c("feedback", "Идея или проблема", "G'oya yoki muammo");
const HELP = c("help", "Помощь", "Yordam");
const CANCEL = c("cancel", "Отменить ввод", "Kiritishni bekor qilish");

/** Команды для привязанного чата по роли. */
export const ROLE_COMMANDS: Record<BotRole, Command[]> = {
  student: [MENU, TODAY, MARKS, HOMEWORK, WORKOFFS, NEW, SETTINGS, FEEDBACK, HELP, CANCEL],
  parent: [MENU, TODAY, MARKS, HOMEWORK, EXCUSE, NEW, SETTINGS, FEEDBACK, HELP, CANCEL],
  teacher: [MENU, TODAY, LESSON, WORKOFFS, EXCUSES, SETTINGS, FEEDBACK, HELP, CANCEL],
  admin: [MENU, SETTINGS, FEEDBACK, HELP, CANCEL],
  librarian: [MENU, SETTINGS, FEEDBACK, HELP, CANCEL],
};

/** Команды для всех личных чатов (до привязки). */
export const DEFAULT_COMMANDS: Command[] = [START, HELP];

export function commandList(cmds: Command[], lang: Lang): { command: string; description: string }[] {
  return cmds.map((x) => ({ command: x.command, description: tr(lang, x.description) }));
}

/** Описание бота платформы (setMyDescription / setMyShortDescription) — без названия конкретной школы. */
export const BOT_DESCRIPTION: L = {
  ru: "Бот платформы my.school для школ Ташкента. Расписание и уроки на сегодня, оценки и домашние задания, вечерняя сводка на завтра, справки и ИИ-помощник. Нажмите «Начать» и выберите свою школу.",
  uz: "Toshkent maktablari uchun my.school platformasi boti. Bugungi darslar va jadval, baholar va uy vazifalari, ertangi kun xulosasi, arizalar va AI yordamchi. «Boshlash»ni bosing va maktabingizni tanlang.",
};

export const BOT_SHORT_DESCRIPTION: L = {
  ru: "Расписание, оценки, домашка и уведомления вашей школы.",
  uz: "Maktabingiz jadvali, baholari, uy vazifalari va bildirishnomalari.",
};
