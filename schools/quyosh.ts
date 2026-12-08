import { ALL_MODULES, type SchoolConfig } from "@/lib/schools/types";

// Демо-школа: начальная школа. Тёплые коралловые и бирюзовые цвета, крупные скругления, без рамок.
const quyosh: SchoolConfig = {
  slug: "quyosh",
  name: { ru: "Начальная школа «Quyosh»", uz: "«Quyosh» boshlang'ich maktabi" },
  shortName: "Quyosh",
  appName: "my.quyosh",
  kind: "primary",
  motto: { ru: "Учиться — это радость", uz: "O'qish — bu quvonch" },
  about: {
    ru: "Уютная начальная школа для 1–4 классов: маленькие классы, английский с первого класса, кружки после уроков и связь с родителями каждый день.",
    uz: "1–4-sinflar uchun shinam boshlang'ich maktab: kichik sinflar, birinchi sinfdan ingliz tili, darsdan keyin to'garaklar va ota-onalar bilan har kuni aloqa.",
  },
  city: { ru: "Ташкент", uz: "Toshkent" },
  address: { ru: "Чиланзарский район, ул. Куёш, 3 (демо-адрес)", uz: "Chilonzor tumani, Quyosh ko'chasi, 3 (demo manzil)" },
  phone: "+998 71 000 00 03",
  email: "salom@quyosh.example",
  founded: 2015,
  stats: { students: 280, teachers: 24 },
  grades: [1, 2, 3, 4],
  weekDays: 5,
  grading: "five",
  // В начальной школе поступление в вузы не нужно.
  modules: ALL_MODULES.filter((m) => !["admission", "rating", "notebooks", "workoffs"].includes(m)),
  admission: { enabled: false },
  theme: {
    primary: "#f2674a",
    accent: "#14b8a6",
    neutral: "warm",
    scheme: "light",
    headingFont: "nunito",
    bodyFont: "nunito",
    radius: "round",
    style: "playful",
    pattern: "dots",
    logo: { mark: "sun", initials: "Q" },
  },
  demo: true,
};

export default quyosh;
