import type { L } from "@/lib/i18n";
import type { Subject } from "./types";

// Справочник предметов, тем и заданий для демо-данных.

type SubjectSeed = Omit<Subject, "teacherId"> & { hours: number; topics?: L[]; tasks?: L[] };

const s = (ru: string, uz: string): L => ({ ru, uz });

const ALGEBRA: SubjectSeed = {
  id: "algebra", name: s("Алгебра", "Algebra"), short: s("Алг.", "Alg."), color: "#4f6bed", icon: "calc", hours: 4,
  topics: [s("Квадратные уравнения", "Kvadrat tenglamalar"), s("Теорема Виета", "Viyet teoremasi"), s("Неравенства", "Tengsizliklar"), s("Функция и её график", "Funksiya va uning grafigi"), s("Арифметическая прогрессия", "Arifmetik progressiya"), s("Системы уравнений", "Tenglamalar sistemasi")],
  tasks: [s("№ 214–218, решить уравнения", "№ 214–218, tenglamalarni yechish"), s("Параграф 12, задачи 1–6", "12-paragraf, 1–6-masalalar"), s("Подготовиться к самостоятельной работе", "Mustaqil ishga tayyorlanish"), s("Построить графики функций из карточки", "Kartochkadagi funksiyalar grafigini chizish")],
};
const GEOMETRY: SubjectSeed = {
  id: "geometry", name: s("Геометрия", "Geometriya"), short: s("Геом.", "Geom."), color: "#7c5cf0", icon: "calc", hours: 2,
  topics: [s("Подобие треугольников", "Uchburchaklar o'xshashligi"), s("Теорема Пифагора", "Pifagor teoremasi"), s("Площадь многоугольников", "Ko'pburchaklar yuzi"), s("Векторы", "Vektorlar")],
  tasks: [s("Задачи 45–49 из учебника", "Darslikdan 45–49-masalalar"), s("Выучить доказательство теоремы", "Teorema isbotini yodlash")],
};
const PHYSICS: SubjectSeed = {
  id: "physics", name: s("Физика", "Fizika"), short: s("Физ.", "Fiz."), color: "#0ea5e9", icon: "atom", hours: 2,
  topics: [s("Законы Ньютона", "Nyuton qonunlari"), s("Импульс тела", "Jism impulsi"), s("Работа и мощность", "Ish va quvvat"), s("Электрический ток", "Elektr toki")],
  tasks: [s("Упражнение 14, задачи 2–5", "14-mashq, 2–5-masalalar"), s("Лабораторная: оформить отчёт", "Laboratoriya ishi: hisobot tayyorlash")],
};
const CHEMISTRY: SubjectSeed = {
  id: "chemistry", name: s("Химия", "Kimyo"), short: s("Хим.", "Kim."), color: "#10b981", icon: "flask", hours: 2,
  topics: [s("Периодическая система", "Davriy sistema"), s("Химическая связь", "Kimyoviy bog'lanish"), s("Окислительно-восстановительные реакции", "Oksidlanish-qaytarilish reaksiyalari")],
  tasks: [s("Параграф 8, вопросы 1–5", "8-paragraf, 1–5-savollar"), s("Составить уравнения реакций", "Reaksiya tenglamalarini tuzish")],
};
const BIOLOGY: SubjectSeed = {
  id: "biology", name: s("Биология", "Biologiya"), short: s("Био.", "Bio."), color: "#22a06b", icon: "leaf", hours: 2,
  topics: [s("Строение клетки", "Hujayra tuzilishi"), s("Фотосинтез", "Fotosintez"), s("Генетика: законы Менделя", "Genetika: Mendel qonunlari")],
  tasks: [s("Нарисовать схему клетки", "Hujayra sxemasini chizish"), s("Параграф 15, пересказ", "15-paragraf, qayta hikoya")],
};
const ENGLISH: SubjectSeed = {
  id: "english", name: s("Английский язык", "Ingliz tili"), short: s("Англ.", "Ingl."), color: "#e85d75", icon: "globe", hours: 4,
  topics: [s("Present Perfect", "Present Perfect"), s("Essay: opinion", "Esse: fikr bildirish"), s("Reading: science news", "Reading: fan yangiliklari"), s("Listening practice", "Listening mashqi"), s("Conditionals", "Shart gaplar")],
  tasks: [s("Workbook p. 34, ex. 1–4", "Workbook 34-bet, 1–4-mashqlar"), s("Написать эссе 250 слов", "250 so'zli esse yozish"), s("Выучить 20 новых слов", "20 ta yangi so'z yodlash")],
};
const NATIVE: SubjectSeed = {
  id: "native", name: s("Родной язык", "Ona tili"), short: s("Род. яз.", "Ona t."), color: "#f59e0b", icon: "pen", hours: 3,
  topics: [s("Сложное предложение", "Qo'shma gap"), s("Причастие", "Sifatdosh"), s("Деловое письмо", "Ish yuritish hujjatlari")],
  tasks: [s("Упражнение 112", "112-mashq"), s("Написать заявление по образцу", "Namuna bo'yicha ariza yozish")],
};
const RUSSIAN: SubjectSeed = {
  id: "russian", name: s("Русский язык", "Rus tili"), short: s("Рус.", "Rus."), color: "#ef7d3c", icon: "pen", hours: 2,
  topics: [s("Сложноподчинённое предложение", "Ergash gapli qo'shma gap"), s("Деепричастный оборот", "Ravishdosh oborot")],
  tasks: [s("Упражнение 87", "87-mashq"), s("Словарный диктант: подготовиться", "Lug'at diktantiga tayyorlanish")],
};
const LITERATURE: SubjectSeed = {
  id: "literature", name: s("Литература", "Adabiyot"), short: s("Лит.", "Adab."), color: "#c2410c", icon: "book", hours: 2,
  topics: [s("Абдулла Кадыри «Минувшие дни»", "Abdulla Qodiriy «O'tkan kunlar»"), s("Чулпан: лирика", "Cho'lpon lirikasi"), s("Пушкин «Капитанская дочка»", "Pushkin «Kapitan qizi»")],
  tasks: [s("Прочитать главы 5–7", "5–7-boblarni o'qish"), s("Выучить стихотворение наизусть", "She'rni yod olish")],
};
const HISTORY: SubjectSeed = {
  id: "history", name: s("История Узбекистана", "O'zbekiston tarixi"), short: s("Ист.", "Tar."), color: "#a16207", icon: "landmark", hours: 2,
  topics: [s("Государство Амира Темура", "Amir Temur davlati"), s("Шейбаниды", "Shayboniylar"), s("Великий шёлковый путь", "Buyuk ipak yo'li")],
  tasks: [s("Параграф 18, ответить на вопросы", "18-paragraf, savollarga javob"), s("Подготовить доклад", "Ma'ruza tayyorlash")],
};
const GEOGRAPHY: SubjectSeed = {
  id: "geography", name: s("География", "Geografiya"), short: s("Геогр.", "Geogr."), color: "#0891b2", icon: "globe", hours: 1,
  topics: [s("Климат Центральной Азии", "Markaziy Osiyo iqlimi"), s("Население мира", "Dunyo aholisi")],
  tasks: [s("Заполнить контурную карту", "Kontur xaritani to'ldirish")],
};
const INFORMATICS: SubjectSeed = {
  id: "informatics", name: s("Информатика", "Informatika"), short: s("Инф.", "Inf."), color: "#6366f1", icon: "code", hours: 2,
  topics: [s("Циклы в Python", "Python'da sikllar"), s("Списки и словари", "Ro'yxatlar va lug'atlar"), s("Алгоритмы сортировки", "Saralash algoritmlari")],
  tasks: [s("Решить 3 задачи на платформе", "Platformada 3 ta masala yechish"), s("Дописать программу из урока", "Darsdagi dasturni yakunlash")],
};
const PROGRAMMING: SubjectSeed = {
  id: "programming", name: s("Программирование", "Dasturlash"), short: s("Прог.", "Dast."), color: "#8b5cf6", icon: "cpu", hours: 4,
  topics: [s("Графы: обход в ширину", "Graflar: kenglik bo'yicha aylanish"), s("Динамическое программирование", "Dinamik dasturlash"), s("Git и командная работа", "Git va jamoaviy ish"), s("Веб: HTML и CSS", "Veb: HTML va CSS")],
  tasks: [s("Задачи 1–3 на Codeforces", "Codeforces'da 1–3-masalalar"), s("Сделать pull request в проект класса", "Sinf loyihasiga pull request yuborish"), s("Сверстать страницу по макету", "Maket bo'yicha sahifa yaratish")],
};
const ROBOTICS: SubjectSeed = {
  id: "robotics", name: s("Робототехника", "Robototexnika"), short: s("Робот.", "Robot."), color: "#14b8a6", icon: "cpu", hours: 2,
  topics: [s("Датчики и Arduino", "Datchiklar va Arduino"), s("ПИД-регулятор", "PID-regulyator")],
  tasks: [s("Собрать схему с датчиком расстояния", "Masofa datchigi bilan sxema yig'ish")],
};
const PE: SubjectSeed = { id: "pe", name: s("Физкультура", "Jismoniy tarbiya"), short: s("Физ-ра", "Jism."), color: "#84cc16", icon: "ball", hours: 2 };
const TARBIYA: SubjectSeed = { id: "tarbiya", name: s("Воспитание", "Tarbiya"), short: s("Восп.", "Tarb."), color: "#f472b6", icon: "heart", hours: 1 };

// Начальная школа
const P_MATH: SubjectSeed = {
  id: "p_math", name: s("Математика", "Matematika"), short: s("Мат.", "Mat."), color: "#4f6bed", icon: "calc", hours: 5,
  topics: [s("Сложение в пределах 100", "100 ichida qo'shish"), s("Таблица умножения", "Ko'paytirish jadvali"), s("Задачи на движение", "Harakatga oid masalalar"), s("Единицы длины", "Uzunlik o'lchov birliklari")],
  tasks: [s("Стр. 24, № 3 и 5", "24-bet, 3 va 5-misollar"), s("Повторить таблицу умножения на 7", "7 ga ko'paytirish jadvalini takrorlash")],
};
const P_READING: SubjectSeed = {
  id: "p_reading", name: s("Чтение", "O'qish"), short: s("Чтен.", "O'qish"), color: "#f59e0b", icon: "book", hours: 4,
  topics: [s("Сказки народов Узбекистана", "O'zbek xalq ertaklari"), s("Стихи о природе", "Tabiat haqida she'rlar")],
  tasks: [s("Прочитать сказку и нарисовать героя", "Ertakni o'qib, qahramonini chizish"), s("Выучить стихотворение", "She'r yodlash")],
};
const P_NATIVE: SubjectSeed = {
  id: "p_native", name: s("Родной язык", "Ona tili"), short: s("Род. яз.", "Ona t."), color: "#ef7d3c", icon: "pen", hours: 4,
  topics: [s("Звуки и буквы", "Tovushlar va harflar"), s("Имя существительное", "Ot so'z turkumi")],
  tasks: [s("Прописи: стр. 12", "Yozuv daftari: 12-bet"), s("Упражнение 45", "45-mashq")],
};
const P_ENGLISH: SubjectSeed = {
  id: "p_english", name: s("Английский язык", "Ingliz tili"), short: s("Англ.", "Ingl."), color: "#e85d75", icon: "globe", hours: 2,
  topics: [s("Colours and toys", "Ranglar va o'yinchoqlar"), s("My family", "Mening oilam")],
  tasks: [s("Выучить песню про цвета", "Ranglar haqidagi qo'shiqni yodlash"), s("Раскрасить картинку и подписать", "Rasmni bo'yab, nomlarini yozish")],
};
const P_NATURE: SubjectSeed = {
  id: "p_nature", name: s("Окружающий мир", "Tabiiy fan"), short: s("Окр. мир", "Tab. fan"), color: "#22a06b", icon: "leaf", hours: 2,
  topics: [s("Времена года", "Yil fasllari"), s("Животные зимой", "Hayvonlar qishda")],
  tasks: [s("Наблюдать за погодой неделю", "Bir hafta ob-havoni kuzatish")],
};
const P_ART: SubjectSeed = { id: "p_art", name: s("Рисование", "Tasviriy san'at"), short: s("ИЗО", "Tasv."), color: "#a855f7", icon: "palette", hours: 1 };
const P_MUSIC: SubjectSeed = { id: "p_music", name: s("Музыка", "Musiqa"), short: s("Муз.", "Mus."), color: "#ec4899", icon: "music", hours: 1 };
const P_PE: SubjectSeed = { id: "pe", name: s("Физкультура", "Jismoniy tarbiya"), short: s("Физ-ра", "Jism."), color: "#84cc16", icon: "ball", hours: 2 };

export const SUBJECT_SETS: Record<"school" | "lyceum" | "primary", SubjectSeed[]> = {
  school: [ALGEBRA, GEOMETRY, PHYSICS, CHEMISTRY, BIOLOGY, ENGLISH, NATIVE, RUSSIAN, LITERATURE, HISTORY, GEOGRAPHY, INFORMATICS, PE, TARBIYA],
  lyceum: [ALGEBRA, GEOMETRY, PHYSICS, CHEMISTRY, ENGLISH, NATIVE, LITERATURE, HISTORY, INFORMATICS, PROGRAMMING, ROBOTICS, PE],
  primary: [P_MATH, P_READING, P_NATIVE, P_ENGLISH, P_NATURE, P_ART, P_MUSIC, P_PE],
};

export type { SubjectSeed };

export const FIRST_NAMES_F = ["Aziza", "Malika", "Madina", "Sevara", "Nilufar", "Dilnoza", "Shahzoda", "Zarina", "Kamila", "Laylo", "Mohinur", "Sabina", "Anna", "Mariya", "Yasmina", "Gulnora"];
export const FIRST_NAMES_M = ["Timur", "Javohir", "Sardor", "Jasur", "Bekzod", "Aziz", "Temur", "Islom", "Doniyor", "Akmal", "Shoxrux", "Otabek", "Daniil", "Artyom", "Amir", "Bobur"];
export const LAST_NAMES = ["Karimov", "Rahimov", "Yusupov", "Tursunov", "Aliyev", "Nazarov", "Ergashev", "Saidov", "Mirzayev", "Xolmatov", "Abdullayev", "Qodirov", "Sobirov", "Islomov", "Usmonov", "Ivanov", "Kim", "Pak", "Fayzullayev", "Rashidov"];

export const TEACHER_NAMES = ["Nodira Karimova", "Rustam Aliyev", "Elena Pak", "Dilshod Nazarov", "Feruza Saidova", "Sherzod Tursunov", "Irina Kim", "Gulchehra Yusupova", "Anvar Rashidov", "Zuhra Mirzayeva", "Botir Ergashev", "Lola Islomova", "Sanjar Qodirov", "Marina Ivanova"];
