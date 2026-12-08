import type { SchoolConfig } from "@/lib/schools/types";

// Демо-школа: IT-лицей. Тёмная тема, неоновый лайм, моноширинные акценты, «пилюли».
const kelajak: SchoolConfig = {
  slug: "kelajak",
  name: { ru: "IT-лицей «Kelajak»", uz: "«Kelajak» IT litseyi" },
  shortName: "Kelajak",
  appName: "my.kelajak",
  kind: "lyceum",
  motto: { ru: "Код, наука и смелые идеи", uz: "Kod, fan va dadil g'oyalar" },
  about: {
    ru: "Лицей с уклоном в информатику, математику и физику для 9–11 классов. Командные проекты, олимпиадная подготовка и хакатоны каждый месяц.",
    uz: "9–11-sinflar uchun informatika, matematika va fizikaga yo'naltirilgan litsey. Jamoaviy loyihalar, olimpiadaga tayyorgarlik va har oy hakaton.",
  },
  city: { ru: "Ташкент", uz: "Toshkent" },
  address: { ru: "Юнусабадский район, ул. Келажак, 7 (демо-адрес)", uz: "Yunusobod tumani, Kelajak ko'chasi, 7 (demo manzil)" },
  phone: "+998 71 000 00 02",
  email: "hello@kelajak.example",
  telegram: "kelajak_lyceum_demo",
  founded: 2018,
  stats: { students: 420, teachers: 36, graduatesAbroad: 52, olympiadMedals: 41 },
  grades: [9, 10, 11],
  weekDays: 6,
  grading: "five",
  modules: ["today", "timetable", "marks", "homework", "attendance", "assistant", "library", "news", "admission"],
  admission: { enabled: true },
  theme: {
    primary: "#a3e635",
    accent: "#22d3ee",
    neutral: "neutral",
    scheme: "dark",
    headingFont: "unbounded",
    bodyFont: "golos",
    radius: "round",
    style: "modern",
    pattern: "grid",
    logo: { mark: "chip", initials: "K" },
  },
  demo: true,
};

export default kelajak;
