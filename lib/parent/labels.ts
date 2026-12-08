import type { Excuse } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";

// Подписи кабинета родителя, общие для серверных страниц и клиентских частей.

export const EXCUSE_TYPE: Record<Excuse["type"], L> = {
  illness: { ru: "Болезнь", uz: "Kasallik" },
  family: { ru: "Семейные обстоятельства", uz: "Oilaviy sabablar" },
  olympiad: { ru: "Олимпиада", uz: "Olimpiada" },
  sport: { ru: "Соревнования", uz: "Musobaqa" },
  other: { ru: "Другое", uz: "Boshqa" },
};
