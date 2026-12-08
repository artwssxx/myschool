import type { Audience } from "@/lib/bot/store";
import type { L } from "@/lib/i18n";

// Подписи аудиторий рассылки (общие для серверной страницы и клиентской формы).
export const AUDIENCE_LABEL: Record<Audience, L> = {
  all: { ru: "Все", uz: "Hamma" },
  students: { ru: "Ученики", uz: "O'quvchilar" },
  parents: { ru: "Родители", uz: "Ota-onalar" },
  teachers: { ru: "Учителя", uz: "O'qituvchilar" },
  class: { ru: "Класс", uz: "Sinf" },
};
