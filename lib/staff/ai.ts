import { z } from "zod";
import { tr, type L, type Lang } from "@/lib/i18n";
import { rand } from "./rand";

// ИИ для урока: генератор вопросов, план урока, раздаточный лист, проверка работы по критериям.
// Без ключа Gemini (или при ошибке) — ответы по шаблонам на данных предмета: задачи с числами для
// математики и физики, небольшой банк фактов по темам, открытые вопросы для остальных тем.
// Чистые функции: без сети и React.

export const AI_TOOLS = ["questions", "plan", "handout", "check"] as const;
export type AiTool = (typeof AI_TOOLS)[number];

export const TeacherAiRequest = z.object({
  slug: z.string().min(1).max(64),
  lang: z.enum(["ru", "uz"]),
  tool: z.enum(AI_TOOLS),
  subject: z.string().trim().min(1).max(80),
  topic: z.string().trim().min(1).max(200),
  grade: z.number().int().min(1).max(11),
  count: z.number().int().min(3).max(15).optional(),
  minutes: z.number().int().min(30).max(90).optional(),
  task: z.string().max(2000).optional(),
  work: z.string().max(8000).optional(),
  criteria: z.array(z.string().trim().min(1).max(200)).max(8).optional(),
});
export type TeacherAiRequest = z.infer<typeof TeacherAiRequest>;

export interface Question {
  q: string;
  options: string[];
  /** Индекс верного варианта; −1 — открытый вопрос. */
  answer: number;
  /** Пояснение или ориентир ответа. */
  explain?: string;
}

export interface CheckScore {
  criterion: string;
  score: number;
  max: number;
  note: string;
}

export interface CheckResult {
  scores: CheckScore[];
  percent: number;
  grade: 2 | 3 | 4 | 5;
}

export interface AiResult {
  text: string;
  mode: "ai" | "demo";
  check?: CheckResult;
}

const T = (lang: Lang, ru: string, uz: string) => tr(lang, { ru, uz });

// ——— Вопросы ———

type Gen = (r: () => number, lang: Lang) => Question;

const int = (r: () => number, a: number, b: number) => a + Math.floor(r() * (b - a + 1));

/** Варианты: верный + отвлекающие без повторов, перемешаны. */
function mcq(r: () => number, q: string, right: string, wrong: string[], explain?: string): Question {
  const uniq = [...new Set(wrong.filter((w) => w !== right))].slice(0, 3);
  const opts = [right, ...uniq];
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return { q, options: opts, answer: opts.indexOf(right), explain };
}

const sign = (n: number) => (n < 0 ? `− ${-n}` : `+ ${n}`);

const GENERATORS: { test: RegExp; gen: Gen }[] = [
  {
    test: /квадратн|kvadrat/i,
    gen: (r, lang) => {
      const p = int(r, 1, 7);
      const q = int(r, -6, 6) || 2;
      const b = -(p + q);
      const c = p * q;
      const eq = `x² ${sign(b)}x ${sign(c)} = 0`;
      const fmt = (a: number, d: number) => `x₁ = ${Math.min(a, d)}, x₂ = ${Math.max(a, d)}`;
      return mcq(r, T(lang, `Решите уравнение ${eq}`, `${eq} tenglamani yeching`), fmt(p, q), [fmt(-p, -q), fmt(p, -q), fmt(p + 1, q - 1)], T(lang, `По теореме Виета: x₁ + x₂ = ${p + q}, x₁·x₂ = ${c}`, `Viyet teoremasiga ko'ra: x₁ + x₂ = ${p + q}, x₁·x₂ = ${c}`));
    },
  },
  {
    test: /виет|viyet/i,
    gen: (r, lang) => {
      const p = int(r, 1, 8);
      const q = int(r, 1, 8);
      const eq = `x² − ${p + q}x + ${p * q} = 0`;
      return mcq(r, T(lang, `Чему равна сумма корней уравнения ${eq}?`, `${eq} tenglama ildizlari yig'indisi nechaga teng?`), String(p + q), [String(-(p + q)), String(p * q), String(p + q + 1)]);
    },
  },
  {
    test: /прогресс|progressiya/i,
    gen: (r, lang) => {
      const a = int(r, 1, 9);
      const d = int(r, 2, 6);
      const n = int(r, 6, 12);
      const an = a + (n - 1) * d;
      return mcq(r, T(lang, `Арифметическая прогрессия: a₁ = ${a}, d = ${d}. Найдите a${sub(n)}.`, `Arifmetik progressiya: a₁ = ${a}, d = ${d}. a${sub(n)} ni toping.`), String(an), [String(a + n * d), String(an - d), String(a * n)], "aₙ = a₁ + (n − 1)·d");
    },
  },
  {
    test: /неравенств|tengsizlik/i,
    gen: (r, lang) => {
      const k = int(r, 2, 5);
      const b = int(r, 1, 9);
      const x = int(r, 2, 8);
      const c = k * x - b;
      return mcq(r, T(lang, `Решите неравенство ${k}x − ${b} > ${c}`, `${k}x − ${b} > ${c} tengsizlikni yeching`), `x > ${x}`, [`x < ${x}`, `x > ${x + 1}`, `x > ${-x}`]);
    },
  },
  {
    test: /систем|sistema/i,
    gen: (r, lang) => {
      const x = int(r, 1, 9);
      const y = int(r, 1, 9);
      return mcq(r, T(lang, `Решите систему: x + y = ${x + y}, x − y = ${x - y}`, `Sistemani yeching: x + y = ${x + y}, x − y = ${x - y}`), `(${x}; ${y})`, [`(${y}; ${x})`, `(${x + 1}; ${y - 1})`, `(${-x}; ${y})`]);
    },
  },
  {
    test: /функци|funksiya/i,
    gen: (r, lang) => {
      const k = int(r, 2, 6);
      const b = int(r, -5, 7);
      const x = int(r, -3, 5);
      return mcq(r, T(lang, `Найдите значение функции y = ${k}x ${sign(b)} при x = ${x}`, `y = ${k}x ${sign(b)} funksiyaning x = ${x} dagi qiymatini toping`), String(k * x + b), [String(k * x - b), String(k + x + b), String(k * (x + 1) + b)]);
    },
  },
  {
    test: /пифагор|pifagor/i,
    gen: (r, lang) => {
      const [a, b, c] = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15]][int(r, 0, 4)];
      return mcq(r, T(lang, `Катеты прямоугольного треугольника ${a} и ${b}. Найдите гипотенузу.`, `To'g'ri burchakli uchburchak katetlari ${a} va ${b}. Gipotenuzani toping.`), String(c), [String(a + b), String(c + 1), String(Math.abs(b - a) + 1)], "c² = a² + b²");
    },
  },
  {
    test: /площад|yuzi/i,
    gen: (r, lang) => {
      const a = int(r, 3, 12);
      const h = int(r, 2, 10) * 2;
      return mcq(r, T(lang, `Основание треугольника ${a} см, высота ${h} см. Найдите площадь.`, `Uchburchak asosi ${a} sm, balandligi ${h} sm. Yuzini toping.`), `${(a * h) / 2} см²`.replace("см", lang === "uz" ? "sm" : "см"), [`${a * h}`, `${a + h}`, `${(a * h) / 2 + a}`].map((v) => `${v} ${lang === "uz" ? "sm²" : "см²"}`), "S = ½·a·h");
    },
  },
  {
    test: /подоби|o'xshash/i,
    gen: (r, lang) => {
      const k = int(r, 2, 4);
      const a = int(r, 3, 9);
      return mcq(r, T(lang, `Треугольники подобны с коэффициентом ${k}. Сторона меньшего — ${a} см. Чему равна соответствующая сторона большего?`, `Uchburchaklar ${k} koeffitsiyent bilan o'xshash. Kichigining tomoni ${a} sm. Kattasining mos tomoni nechaga teng?`), String(a * k), [String(a + k), String(a * k * k), String(a)]);
    },
  },
  {
    test: /ньютон|nyuton/i,
    gen: (r, lang) => {
      const m = int(r, 2, 10);
      const a = int(r, 2, 6);
      return mcq(r, T(lang, `Тело массой ${m} кг движется с ускорением ${a} м/с². Какая сила на него действует?`, `Massasi ${m} kg bo'lgan jism ${a} m/s² tezlanish bilan harakatlanmoqda. Unga qanday kuch ta'sir qiladi?`), `${m * a} Н`.replace("Н", lang === "uz" ? "N" : "Н"), [`${m + a}`, `${m / a}`.slice(0, 4), `${m * a * 2}`].map((v) => `${v} ${lang === "uz" ? "N" : "Н"}`), "F = m·a");
    },
  },
  {
    test: /импульс|impuls/i,
    gen: (r, lang) => {
      const m = int(r, 2, 8);
      const v = int(r, 2, 9);
      return mcq(r, T(lang, `Масса тела ${m} кг, скорость ${v} м/с. Найдите импульс.`, `Jism massasi ${m} kg, tezligi ${v} m/s. Impulsni toping.`), `${m * v} кг·м/с`.replace("кг·м/с", lang === "uz" ? "kg·m/s" : "кг·м/с"), [`${m + v}`, `${(m * v * v) / 2}`, `${m * v * 2}`].map((x) => `${x} ${lang === "uz" ? "kg·m/s" : "кг·м/с"}`), "p = m·v");
    },
  },
  {
    test: /работа и мощн|ish va quvvat/i,
    gen: (r, lang) => {
      const f = int(r, 10, 50);
      const s = int(r, 2, 10);
      return mcq(r, T(lang, `Сила ${f} Н переместила тело на ${s} м. Какую работу она совершила?`, `${f} N kuch jismni ${s} m ga ko'chirdi. U qancha ish bajardi?`), `${f * s} ${lang === "uz" ? "J" : "Дж"}`, [`${f + s}`, `${f * s * 2}`, `${Math.round(f / s)}`].map((x) => `${x} ${lang === "uz" ? "J" : "Дж"}`), "A = F·s");
    },
  },
  {
    test: /электрическ|elektr/i,
    gen: (r, lang) => {
      const i = int(r, 1, 5);
      const rr = int(r, 2, 12);
      return mcq(r, T(lang, `Сопротивление ${rr} Ом, сила тока ${i} А. Каково напряжение?`, `Qarshilik ${rr} Om, tok kuchi ${i} A. Kuchlanish qancha?`), `${i * rr} ${lang === "uz" ? "V" : "В"}`, [`${i + rr}`, `${rr - i}`, `${i * rr * 2}`].map((x) => `${x} ${lang === "uz" ? "V" : "В"}`), "U = I·R");
    },
  },
  {
    test: /умножен|ko'paytirish/i,
    gen: (r, lang) => {
      const a = int(r, 2, 9);
      const b = int(r, 3, 9);
      return mcq(r, T(lang, `Сколько будет ${a} × ${b}?`, `${a} × ${b} necha bo'ladi?`), String(a * b), [String(a * b + a), String(a * b - b), String(a + b)]);
    },
  },
  {
    test: /сложени|qo'shish/i,
    gen: (r, lang) => {
      const a = int(r, 12, 58);
      const b = int(r, 11, 40);
      return mcq(r, T(lang, `Сколько будет ${a} + ${b}?`, `${a} + ${b} necha bo'ladi?`), String(a + b), [String(a + b + 10), String(a + b - 1), String(a + b - 10)]);
    },
  },
  {
    test: /единиц.*длин|uzunlik/i,
    gen: (r, lang) => {
      const m = int(r, 2, 9);
      return mcq(r, T(lang, `Сколько сантиметров в ${m} м?`, `${m} m da necha santimetr bor?`), String(m * 100), [String(m * 10), String(m * 1000), String(m)]);
    },
  },
  {
    test: /движени|harakat/i,
    gen: (r, lang) => {
      const v = int(r, 3, 9) * 10;
      const t = int(r, 2, 5);
      return mcq(r, T(lang, `Машина едет ${v} км/ч. Сколько километров она проедет за ${t} ч?`, `Mashina soatiga ${v} km tezlikda yuradi. ${t} soatda necha km yuradi?`), String(v * t), [String(v + t), String(v * (t + 1)), String(v * t - 10)], "s = v·t");
    },
  },
];

function sub(n: number): string {
  return String(n).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)]);
}

/** Банк фактов: темы без чисел. Вопросы — на двух языках. */
const FACTS: { test: RegExp; items: { q: L; right: L; wrong: L[] }[] }[] = [
  {
    test: /фотосинтез|fotosintez/i,
    items: [
      { q: { ru: "Где в клетке происходит фотосинтез?", uz: "Fotosintez hujayraning qayerida sodir bo'ladi?" }, right: { ru: "В хлоропластах", uz: "Xloroplastlarda" }, wrong: [{ ru: "В ядре", uz: "Yadroda" }, { ru: "В митохондриях", uz: "Mitoxondriyalarda" }, { ru: "В вакуоли", uz: "Vakuolda" }] },
      { q: { ru: "Какой газ выделяется при фотосинтезе?", uz: "Fotosintezda qaysi gaz ajralib chiqadi?" }, right: { ru: "Кислород", uz: "Kislorod" }, wrong: [{ ru: "Углекислый газ", uz: "Karbonat angidrid" }, { ru: "Азот", uz: "Azot" }, { ru: "Водород", uz: "Vodorod" }] },
    ],
  },
  {
    test: /клетк|hujayra/i,
    items: [
      { q: { ru: "Где хранится наследственная информация клетки?", uz: "Hujayraning irsiy axboroti qayerda saqlanadi?" }, right: { ru: "В ядре", uz: "Yadroda" }, wrong: [{ ru: "В клеточной стенке", uz: "Hujayra devorida" }, { ru: "В цитоплазме", uz: "Sitoplazmada" }, { ru: "В рибосомах", uz: "Ribosomalarda" }] },
      { q: { ru: "Какой органоид называют «энергетической станцией» клетки?", uz: "Qaysi organoid hujayraning «energiya stansiyasi» deyiladi?" }, right: { ru: "Митохондрия", uz: "Mitoxondriya" }, wrong: [{ ru: "Хлоропласт", uz: "Xloroplast" }, { ru: "Ядро", uz: "Yadro" }, { ru: "Лизосома", uz: "Lizosoma" }] },
    ],
  },
  {
    test: /мендел|mendel|генетик|genetika/i,
    items: [{ q: { ru: "Как называется признак, который проявляется у гибридов первого поколения?", uz: "Birinchi avlod duragaylarida namoyon bo'ladigan belgi qanday ataladi?" }, right: { ru: "Доминантный", uz: "Dominant" }, wrong: [{ ru: "Рецессивный", uz: "Retsessiv" }, { ru: "Сцепленный", uz: "Birikkan" }, { ru: "Мутантный", uz: "Mutant" }] }],
  },
  {
    test: /периодическ|davriy/i,
    items: [
      { q: { ru: "Кто открыл периодический закон химических элементов?", uz: "Kimyoviy elementlarning davriy qonunini kim kashf etgan?" }, right: { ru: "Д. И. Менделеев", uz: "D. I. Mendeleyev" }, wrong: [{ ru: "М. В. Ломоносов", uz: "M. V. Lomonosov" }, { ru: "А. Лавуазье", uz: "A. Lavuaze" }, { ru: "Д. Дальтон", uz: "J. Dalton" }] },
      { q: { ru: "Что определяет номер периода элемента?", uz: "Element davr raqami nimani bildiradi?" }, right: { ru: "Число электронных слоёв", uz: "Elektron qavatlar sonini" }, wrong: [{ ru: "Число протонов", uz: "Protonlar sonini" }, { ru: "Валентность", uz: "Valentlikni" }, { ru: "Массу атома", uz: "Atom massasini" }] },
    ],
  },
  {
    test: /present perfect/i,
    items: [
      { q: { ru: "Выберите верный вариант: I ___ already finished my homework.", uz: "To'g'ri variantni tanlang: I ___ already finished my homework." }, right: { ru: "have", uz: "have" }, wrong: [{ ru: "has", uz: "has" }, { ru: "did", uz: "did" }, { ru: "am", uz: "am" }] },
      { q: { ru: "Выберите верный вариант: She ___ to London twice.", uz: "To'g'ri variantni tanlang: She ___ to London twice." }, right: { ru: "has been", uz: "has been" }, wrong: [{ ru: "have been", uz: "have been" }, { ru: "was been", uz: "was been" }, { ru: "is been", uz: "is been" }] },
    ],
  },
  {
    test: /conditional|shart gap/i,
    items: [{ q: { ru: "Выберите верный вариант: If it rains tomorrow, we ___ at home.", uz: "To'g'ri variantni tanlang: If it rains tomorrow, we ___ at home." }, right: { ru: "will stay", uz: "will stay" }, wrong: [{ ru: "stay", uz: "stay" }, { ru: "would stayed", uz: "would stayed" }, { ru: "stayed", uz: "stayed" }] }],
  },
  {
    test: /темур|temur/i,
    items: [
      { q: { ru: "В каком году родился Амир Темур?", uz: "Amir Temur qaysi yilda tug'ilgan?" }, right: { ru: "1336", uz: "1336" }, wrong: [{ ru: "1370", uz: "1370" }, { ru: "1405", uz: "1405" }, { ru: "1220", uz: "1220" }] },
      { q: { ru: "Какой город стал столицей государства Амира Темура?", uz: "Amir Temur davlatining poytaxti qaysi shahar bo'lgan?" }, right: { ru: "Самарканд", uz: "Samarqand" }, wrong: [{ ru: "Бухара", uz: "Buxoro" }, { ru: "Хива", uz: "Xiva" }, { ru: "Ташкент", uz: "Toshkent" }] },
    ],
  },
  {
    test: /шёлков|шелков|ipak/i,
    items: [{ q: { ru: "Какие два региона связывал Великий шёлковый путь?", uz: "Buyuk ipak yo'li qaysi ikki mintaqani bog'lagan?" }, right: { ru: "Китай и Средиземноморье", uz: "Xitoy va O'rta yer dengizi" }, wrong: [{ ru: "Индию и Сибирь", uz: "Hindiston va Sibir" }, { ru: "Египет и Японию", uz: "Misr va Yaponiya" }, { ru: "Персию и Скандинавию", uz: "Fors va Skandinaviya" }] }],
  },
  {
    test: /цикл|sikl|python/i,
    items: [
      { q: { ru: "Сколько раз выполнится тело цикла for i in range(5)?", uz: "for i in range(5) sikl tanasi necha marta bajariladi?" }, right: { ru: "5", uz: "5" }, wrong: [{ ru: "4", uz: "4" }, { ru: "6", uz: "6" }, { ru: "Бесконечно", uz: "Cheksiz" }] },
      { q: { ru: "Какой оператор досрочно завершает цикл?", uz: "Qaysi operator siklni muddatidan oldin tugatadi?" }, right: { ru: "break", uz: "break" }, wrong: [{ ru: "continue", uz: "continue" }, { ru: "pass", uz: "pass" }, { ru: "return 0", uz: "return 0" }] },
    ],
  },
  {
    test: /сортировк|saralash/i,
    items: [{ q: { ru: "Какова сложность сортировки пузырьком в худшем случае?", uz: "Pufakcha usulida saralashning eng yomon holatdagi murakkabligi qanday?" }, right: { ru: "O(n²)", uz: "O(n²)" }, wrong: [{ ru: "O(n)", uz: "O(n)" }, { ru: "O(log n)", uz: "O(log n)" }, { ru: "O(n log n)", uz: "O(n log n)" }] }],
  },
  {
    test: /списк|словар|ro'yxat|lug'at/i,
    items: [{ q: { ru: "Что вернёт len([3, 5, 7])?", uz: "len([3, 5, 7]) nimani qaytaradi?" }, right: { ru: "3", uz: "3" }, wrong: [{ ru: "15", uz: "15" }, { ru: "7", uz: "7" }, { ru: "2", uz: "2" }] }],
  },
  {
    test: /времена года|fasl/i,
    items: [{ q: { ru: "Какой месяц — первый месяц зимы?", uz: "Qishning birinchi oyi qaysi?" }, right: { ru: "Декабрь", uz: "Dekabr" }, wrong: [{ ru: "Январь", uz: "Yanvar" }, { ru: "Ноябрь", uz: "Noyabr" }, { ru: "Февраль", uz: "Fevral" }] }],
  },
];

/** Открытые вопросы к любой теме (когда нет генератора и фактов). */
function openQuestions(topic: string, lang: Lang): Question[] {
  const t = `«${topic}»`;
  const list: L[] = [
    { ru: `Объясните своими словами главное понятие темы ${t}.`, uz: `${t} mavzusining asosiy tushunchasini o'z so'zlaringiz bilan tushuntiring.` },
    { ru: `Приведите пример из жизни, где встречается ${t}.`, uz: `Hayotdan ${t} uchraydigan misol keltiring.` },
    { ru: `Какие ошибки чаще всего допускают в теме ${t}? Как их избежать?`, uz: `${t} mavzusida qanday xatolar ko'p uchraydi? Ulardan qanday qochish mumkin?` },
    { ru: `Составьте план ответа по теме ${t} из трёх пунктов.`, uz: `${t} mavzusi bo'yicha uch banddan iborat javob rejasini tuzing.` },
    { ru: `Что нового вы узнали в теме ${t} по сравнению с прошлым уроком?`, uz: `O'tgan darsga nisbatan ${t} mavzusida nimani yangi bildingiz?` },
    { ru: `Сформулируйте два вопроса по теме ${t} для одноклассника.`, uz: `${t} mavzusi bo'yicha sinfdoshingiz uchun ikkita savol tuzing.` },
    { ru: `Где пригодится знание темы ${t} в других предметах?`, uz: `${t} mavzusini bilish boshqa fanlarda qayerda kerak bo'ladi?` },
  ];
  const hint = { ru: "Ориентир: верное определение, пример, вывод.", uz: "Mezon: to'g'ri ta'rif, misol, xulosa." };
  return list.map((q) => ({ q: tr(lang, q), options: [], answer: -1, explain: tr(lang, hint) }));
}

/** Вопросы к теме по шаблонам: задачи с числами → факты → открытые вопросы. */
export function templateQuestions(inp: { subject: string; topic: string; count: number; lang: Lang; seed?: string }): Question[] {
  const r = rand(`q:${inp.seed ?? ""}:${inp.subject}:${inp.topic}`);
  const gen = GENERATORS.find((g) => g.test.test(inp.topic));
  const out: Question[] = [];
  const seen = new Set<string>();
  if (gen) {
    for (let i = 0; i < inp.count * 4 && out.length < inp.count; i++) {
      const q = gen.gen(r, inp.lang);
      if (seen.has(q.q)) continue;
      seen.add(q.q);
      out.push(q);
    }
    return out;
  }
  const facts = FACTS.find((f) => f.test.test(inp.topic));
  if (facts) for (const it of facts.items) out.push(mcq(r, tr(inp.lang, it.q), tr(inp.lang, it.right), it.wrong.map((w) => tr(inp.lang, w))));
  for (const q of openQuestions(inp.topic, inp.lang)) if (out.length < inp.count) out.push(q);
  return out.slice(0, inp.count);
}

const LETTERS = ["A", "B", "C", "D"];

export function questionsMarkdown(qs: Question[], head: { subject: string; topic: string; grade: number; lang: Lang }, withAnswers = true): string {
  const L = head.lang;
  const lines = [`# ${T(L, "Вопросы", "Savollar")}: ${head.topic}`, `${head.subject} · ${T(L, `${head.grade} класс`, `${head.grade}-sinf`)}`, ""];
  qs.forEach((q, i) => {
    lines.push(`${i + 1}. ${q.q}`);
    q.options.forEach((o, j) => lines.push(`   ${LETTERS[j]}) ${o}`));
    if (withAnswers) {
      if (q.answer >= 0) lines.push(`   ${T(L, "Ответ", "Javob")}: ${LETTERS[q.answer]}${q.explain ? ` — ${q.explain}` : ""}`);
      else if (q.explain) lines.push(`   ${q.explain}`);
    }
    lines.push("");
  });
  return lines.join("\n").trim() + "\n";
}

// ——— План урока ———

export interface PlanStage {
  title: string;
  minutes: number;
  what: string;
}

const STAGES: { ru: string; uz: string; w: number; whatRu: string; whatUz: string }[] = [
  { ru: "Организационный момент", uz: "Tashkiliy qism", w: 2, whatRu: "Приветствие, отметка присутствующих, цель урока на доске.", whatUz: "Salomlashish, davomatni belgilash, dars maqsadi doskada." },
  { ru: "Проверка домашнего задания", uz: "Uy vazifasini tekshirish", w: 5, whatRu: "Взаимопроверка в парах, разбор одной типичной ошибки.", whatUz: "Juftlikda o'zaro tekshirish, bitta tipik xatoni tahlil qilish." },
  { ru: "Актуализация знаний", uz: "Bilimlarni faollashtirish", w: 5, whatRu: "3–4 коротких вопроса по прошлой теме, связь с новой.", whatUz: "O'tgan mavzu bo'yicha 3–4 qisqa savol, yangi mavzu bilan bog'lash." },
  { ru: "Объяснение нового материала", uz: "Yangi mavzuni tushuntirish", w: 12, whatRu: "Ключевые понятия, пример на доске, опорный конспект.", whatUz: "Asosiy tushunchalar, doskada misol, tayanch konspekt." },
  { ru: "Первичное закрепление", uz: "Birlamchi mustahkamlash", w: 8, whatRu: "Решаем вместе 2–3 задания, ученики объясняют ход решения.", whatUz: "Birgalikda 2–3 ta topshiriq yechamiz, o'quvchilar yechim yo'lini tushuntiradi." },
  { ru: "Самостоятельная работа", uz: "Mustaqil ish", w: 8, whatRu: "Раздаточный лист: задания двух уровней сложности.", whatUz: "Tarqatma varaq: ikki darajadagi topshiriqlar." },
  { ru: "Итоги и рефлексия", uz: "Yakun va refleksiya", w: 3, whatRu: "Что получилось, что было трудно; оценки за урок.", whatUz: "Nima chiqdi, nima qiyin bo'ldi; dars uchun baholar." },
  { ru: "Домашнее задание", uz: "Uy vazifasi", w: 2, whatRu: "Задание с пояснением и сроком сдачи.", whatUz: "Izoh va topshirish muddati bilan vazifa." },
];

/** Этапы урока: длительности по долям, сумма — ровно minutes. */
export function planStages(minutes: number, lang: Lang): PlanStage[] {
  const total = STAGES.reduce((s, x) => s + x.w, 0);
  const st = STAGES.map((x) => ({ title: tr(lang, x), minutes: Math.max(1, Math.round((x.w / total) * minutes)), what: lang === "uz" ? x.whatUz : x.whatRu }));
  const diff = minutes - st.reduce((s, x) => s + x.minutes, 0);
  st[3].minutes += diff;
  return st;
}

export function planMarkdown(inp: { subject: string; topic: string; grade: number; minutes: number; lang: Lang }): string {
  const L = inp.lang;
  const t = `«${inp.topic}»`;
  const lines = [
    `# ${T(L, "План урока", "Dars rejasi")}: ${inp.topic}`,
    `${inp.subject} · ${T(L, `${inp.grade} класс`, `${inp.grade}-sinf`)} · ${T(L, `${inp.minutes} минут`, `${inp.minutes} daqiqa`)}`,
    "",
    `## ${T(L, "Цели", "Maqsadlar")}`,
    `- ${T(L, `Образовательная: ученики понимают ключевые понятия темы ${t} и применяют их в типовых заданиях.`, `Ta'limiy: o'quvchilar ${t} mavzusining asosiy tushunchalarini tushunadi va ularni odatiy topshiriqlarda qo'llaydi.`)}`,
    `- ${T(L, "Развивающая: умение объяснять ход решения и находить ошибки.", "Rivojlantiruvchi: yechim yo'lini tushuntirish va xatolarni topish ko'nikmasi.")}`,
    `- ${T(L, "Воспитательная: работа в паре, уважение к ответам одноклассников.", "Tarbiyaviy: juftlikda ishlash, sinfdoshlar javobiga hurmat.")}`,
    "",
    `## ${T(L, "Ход урока", "Dars borishi")}`,
  ];
  for (const s of planStages(inp.minutes, L)) lines.push(`- **${s.title}** — ${s.minutes} ${T(L, "мин", "daq")}. ${s.what}`);
  lines.push(
    "",
    `## ${T(L, "Материалы", "Materiallar")}`,
    `- ${T(L, "Учебник и тетради", "Darslik va daftarlar")}`,
    `- ${T(L, "Презентация или схема на доске", "Taqdimot yoki doskadagi sxema")}`,
    `- ${T(L, "Раздаточный лист с заданиями", "Topshiriqlar bilan tarqatma varaq")}`,
    "",
    `## ${T(L, "Оценивание", "Baholash")}`,
    `- ${T(L, "Устные ответы и решение у доски — оценка за урок.", "Og'zaki javoblar va doskada yechish — dars uchun baho.")}`,
    `- ${T(L, "Самостоятельная работа — проверка в конце урока или к следующему уроку.", "Mustaqil ish — dars oxirida yoki keyingi darsgacha tekshiriladi.")}`,
  );
  return lines.join("\n") + "\n";
}

// ——— Раздаточный лист ———

export function handoutMarkdown(inp: { subject: string; topic: string; grade: number; count: number; lang: Lang }): string {
  const L = inp.lang;
  const qs = templateQuestions({ subject: inp.subject, topic: inp.topic, count: inp.count, lang: L, seed: "handout" });
  const lines = [
    `# ${inp.topic}`,
    `${inp.subject} · ${T(L, `${inp.grade} класс`, `${inp.grade}-sinf`)}`,
    "",
    `${T(L, "Фамилия, имя", "Familiya, ism")}: ______________________   ${T(L, "Дата", "Sana")}: ________`,
    "",
    `## ${T(L, "Задания", "Topshiriqlar")}`,
  ];
  qs.forEach((q, i) => {
    lines.push(`${i + 1}. ${q.q}`);
    if (q.options.length) q.options.forEach((o, j) => lines.push(`   ${LETTERS[j]}) ${o}`));
    else lines.push("   ________________________________________________", "   ________________________________________________");
    lines.push("");
  });
  const keyed = qs.map((q, i) => (q.answer >= 0 ? `${i + 1} — ${LETTERS[q.answer]}` : null)).filter(Boolean);
  if (keyed.length) lines.push("---", `${T(L, "Ответы для учителя", "O'qituvchi uchun javoblar")}: ${keyed.join("; ")}`);
  return lines.join("\n").trim() + "\n";
}

// ——— Проверка работы по критериям ———

export const DEFAULT_CRITERIA: L[] = [
  { ru: "Полнота ответа", uz: "Javobning to'liqligi" },
  { ru: "Соответствие теме", uz: "Mavzuga mosligi" },
  { ru: "Оформление и грамотность", uz: "Rasmiylashtirish va savodxonlik" },
  { ru: "Обоснование и выводы", uz: "Asoslash va xulosalar" },
];

function words(s: string): string[] {
  return s.toLowerCase().match(/[\p{L}\p{N}'ʻʼ]+/gu) ?? [];
}

/** Проверка по правилам: подсказка учителю, не оценка. */
export function checkWork(inp: { topic: string; task?: string; work: string; criteria: string[] }): CheckResult {
  const text = inp.work.trim();
  const ws = words(text);
  const keys = [...new Set(words(`${inp.topic} ${inp.task ?? ""}`).filter((w) => w.length >= 4))];
  const hits = keys.filter((k) => ws.some((w) => w.startsWith(k.slice(0, Math.max(4, k.length - 2)))));
  const sentences = text.split(/[.!?]+\s/).filter((s) => s.trim());
  const capital = sentences.filter((s) => /^\s*[\p{Lu}\p{N}«"(]/u.test(s)).length;
  const longRun = sentences.some((s) => words(s).length > 45);
  const reasoning = /(потому|поэтому|следовательно|так как|значит|вывод|because|therefore|chunki|shuning uchun|demak|xulosa|=)/i.test(text);
  const scores: CheckScore[] = inp.criteria.map((c, i) => {
    const lc = c.toLowerCase();
    const kind = /полнот|to'liq|объём|hajm/.test(lc) ? 0 : /тем|mavzu|верн|правил|to'g'ri/.test(lc) ? 1 : /оформ|грамот|rasmiy|savod/.test(lc) ? 2 : /обосн|вывод|asos|xulosa|логик|mantiq/.test(lc) ? 3 : i % 4;
    if (kind === 0) {
      const s = ws.length >= 80 ? 3 : ws.length >= 35 ? 2 : ws.length >= 10 ? 1 : 0;
      return { criterion: c, score: s, max: 3, note: String(ws.length) };
    }
    if (kind === 1) {
      const ratio = keys.length ? hits.length / keys.length : ws.length >= 20 ? 0.6 : 0.2;
      const s = ratio >= 0.6 ? 3 : ratio >= 0.35 ? 2 : ratio > 0 ? 1 : 0;
      return { criterion: c, score: s, max: 3, note: keys.length ? `${hits.length}/${keys.length}` : "" };
    }
    if (kind === 2) {
      const ratio = sentences.length ? capital / sentences.length : 0;
      const s = Math.max(0, (ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1) - (longRun ? 1 : 0) - (ws.length < 5 ? 1 : 0));
      return { criterion: c, score: s, max: 3, note: "" };
    }
    const s = reasoning ? (sentences.length >= 3 ? 3 : 2) : sentences.length >= 3 ? 1 : 0;
    return { criterion: c, score: s, max: 3, note: "" };
  });
  const got = scores.reduce((s, x) => s + x.score, 0);
  const max = scores.reduce((s, x) => s + x.max, 0) || 1;
  const percent = Math.round((got / max) * 100);
  const grade = (percent >= 85 ? 5 : percent >= 65 ? 4 : percent >= 45 ? 3 : 2) as 2 | 3 | 4 | 5;
  return { scores, percent, grade };
}

export function checkMarkdown(res: CheckResult, lang: Lang): string {
  const L = lang;
  const lines = [`# ${T(L, "Проверка по критериям", "Mezonlar bo'yicha tekshiruv")}`, ""];
  for (const s of res.scores) lines.push(`- ${s.criterion}: ${s.score}/${s.max}`);
  lines.push("", `${T(L, "Итого", "Jami")}: ${res.percent}% · ${T(L, "предлагаемая оценка", "taklif etilgan baho")}: ${res.grade}`);
  lines.push("", T(L, "Это подсказка по формальным признакам (объём, ключевые слова темы, оформление, наличие выводов). Решение об оценке — за учителем.", "Bu rasmiy belgilar bo'yicha maslahat (hajm, mavzu kalit so'zlari, rasmiylashtirish, xulosalar). Baho bo'yicha qaror — o'qituvchida."));
  return lines.join("\n") + "\n";
}

// ——— Ответ по шаблонам ———

export function templateAnswer(req: TeacherAiRequest): AiResult {
  const { lang, subject, topic, grade } = req;
  if (req.tool === "questions") return { mode: "demo", text: questionsMarkdown(templateQuestions({ subject, topic, count: req.count ?? 5, lang }), { subject, topic, grade, lang }) };
  if (req.tool === "plan") return { mode: "demo", text: planMarkdown({ subject, topic, grade, minutes: req.minutes ?? 45, lang }) };
  if (req.tool === "handout") return { mode: "demo", text: handoutMarkdown({ subject, topic, grade, count: req.count ?? 6, lang }) };
  const criteria = req.criteria?.length ? req.criteria : DEFAULT_CRITERIA.map((c) => tr(lang, c));
  const check = checkWork({ topic, task: req.task, work: req.work ?? "", criteria });
  return { mode: "demo", text: checkMarkdown(check, lang), check };
}

// ——— Gemini ———

export function aiPrompt(req: TeacherAiRequest): string {
  const L = req.lang;
  const langLine = L === "uz" ? "Javob tili: o'zbek tili (lotin yozuvi, o' va g' harflari bilan)." : "Язык ответа: русский.";
  const head = `Ты — помощник учителя общеобразовательной школы в Ташкенте (Узбекистан). Предмет: ${req.subject}. Класс: ${req.grade}. Тема: ${req.topic}. ${langLine} Формат: Markdown без HTML, без эмодзи. Не выдумывай факты; если не уверен — так и напиши.`;
  if (req.tool === "questions")
    return `${head}\nСоставь ${req.count ?? 5} вопросов по теме для проверки понимания: в основном с 4 вариантами ответа (A–D), можно 1–2 открытых. После каждого вопроса — строка «Ответ: <буква>» и короткое пояснение. Учитывай возраст учеников.`;
  if (req.tool === "plan")
    return `${head}\nСоставь план урока на ${req.minutes ?? 45} минут по шаблону: «Цели» (образовательная, развивающая, воспитательная), «Ход урока» — этапы списком с минутами (сумма ровно ${req.minutes ?? 45}) и что делают учитель и ученики, «Материалы», «Оценивание», «Домашнее задание».`;
  if (req.tool === "handout")
    return `${head}\nСоставь раздаточный лист для учеников: заголовок, строка для имени и даты, короткая памятка по теме (3–5 пунктов), ${req.count ?? 6} заданий от простого к сложному с местом для ответа. В конце после линии «---» — ответы для учителя.`;
  const criteria = (req.criteria?.length ? req.criteria : DEFAULT_CRITERIA.map((c) => tr(L, c))).map((c, i) => `${i + 1}. ${c}`).join("\n");
  return `${head}\nПроверь работу ученика по критериям, каждый — от 0 до 3 баллов с одним предложением пояснения. В конце строка «Оценка: N» (N от 2 до 5) и 2–3 совета ученику. Это подсказка учителю, не окончательная оценка. Не повторяй личные данные.\nЗадание: ${req.task || "—"}\nКритерии:\n${criteria}\nРабота ученика (между линиями):\n-----\n${req.work ?? ""}\n-----`;
}

export function geminiRequestBody(req: TeacherAiRequest) {
  return {
    contents: [{ role: "user", parts: [{ text: aiPrompt(req) }] }],
    generationConfig: { temperature: req.tool === "check" ? 0.2 : 0.6, maxOutputTokens: 2048 },
  };
}

export function parseGeminiText(json: unknown): string | null {
  const parts = (json as { candidates?: { content?: { parts?: { text?: string }[] } }[] })?.candidates?.[0]?.content?.parts;
  const text = parts?.map((p) => p.text ?? "").join("").trim();
  if (!text) return null;
  // Без HTML: модель могла вставить теги.
  return text.replace(/<[^>]{1,200}>/g, "").slice(0, 12_000);
}

/** «Оценка: 4» / «Baho: 4» из ответа модели. */
export function gradeFromText(text: string): 2 | 3 | 4 | 5 | null {
  const m = /(оценка|baho)\s*[:—-]\s*([2-5])\b/i.exec(text);
  return m ? (Number(m[2]) as 2 | 3 | 4 | 5) : null;
}
