import type { SchoolConfig } from "@/lib/schools/types";

// Демо-школа: классическая общеобразовательная школа. Строгий тёмно-синий с золотом, засечки.
const chinor: SchoolConfig = {
  slug: "chinor",
  name: { ru: "Международная школа «Chinor»", uz: "«Chinor» xalqaro maktabi" },
  shortName: "Chinor",
  appName: "my.chinor",
  kind: "private",
  motto: { ru: "Корни — в традициях, крона — в будущем", uz: "Ildizi — an'anada, shoxlari — kelajakda" },
  about: {
    ru: "Частная школа полного дня для 5–11 классов. Углублённые математика и английский, подготовка к SAT и IELTS, собственная библиотека и клубы.",
    uz: "5–11-sinflar uchun to'liq kunlik xususiy maktab. Chuqurlashtirilgan matematika va ingliz tili, SAT va IELTSga tayyorgarlik, o'z kutubxonasi va to'garaklar.",
  },
  city: { ru: "Ташкент", uz: "Toshkent" },
  address: { ru: "Мирзо-Улугбекский район, ул. Чинара, 12 (демо-адрес)", uz: "Mirzo Ulug'bek tumani, Chinor ko'chasi, 12 (demo manzil)" },
  phone: "+998 71 000 00 01",
  email: "info@chinor.example",
  telegram: "chinor_school_demo",
  founded: 2009,
  stats: { students: 640, teachers: 58, graduatesAbroad: 37, olympiadMedals: 24 },
  grades: [5, 6, 7, 8, 9, 10, 11],
  weekDays: 5,
  grading: "five",
  modules: ["today", "timetable", "marks", "homework", "attendance", "assistant", "library", "news", "admission"],
  admission: { enabled: true },
  theme: {
    primary: "#1f3a6d",
    accent: "#c9a227",
    neutral: "warm",
    scheme: "light",
    headingFont: "playfair",
    bodyFont: "inter",
    radius: "sharp",
    style: "classic",
    pattern: "girih",
    logo: { mark: "shield", initials: "C" },
  },
  demo: true,
};

export default chinor;
