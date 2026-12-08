import { I } from "@/components/icons";
import { plural, tr, type L, type Lang } from "@/lib/i18n";
import type { ModuleKey, SchoolConfig, SchoolTheme } from "@/lib/schools/types";

// Общие мелочи публичной страницы школы: подписи, узор, орнамент, заголовки секций.

export type Variant = SchoolTheme["style"];

export const KIND: Record<SchoolConfig["kind"], L> = {
  school: { ru: "Общеобразовательная школа", uz: "Umumta'lim maktabi" },
  private: { ru: "Частная школа", uz: "Xususiy maktab" },
  lyceum: { ru: "Лицей", uz: "Litsey" },
  primary: { ru: "Начальная школа", uz: "Boshlang'ich maktab" },
};

export function gradesLabel(grades: number[]): L {
  const a = Math.min(...grades);
  const b = Math.max(...grades);
  return { ru: `${a}–${b} классы`, uz: `${a}–${b}-sinflar` };
}

export function loginLabel(school: SchoolConfig): L {
  return { ru: `Войти в ${school.appName}`, uz: "Kabinetga kirish" };
}

export const FOR_TEACHERS: L = { ru: "Для учителей", uz: "O'qituvchilar uchun" };

/** Число с пробелом между тысячами: 1 240. */
export function fmtNum(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/** Ключевые цифры школы для обложки. */
export function schoolStats(school: SchoolConfig, lang: Lang): { value: string; label: string }[] {
  const s = school.stats;
  const out = [
    { value: fmtNum(s.students), label: tr(lang, { ru: plural(s.students, "ученик", "ученика", "учеников"), uz: "o'quvchi" }) },
    { value: fmtNum(s.teachers), label: tr(lang, { ru: plural(s.teachers, "учитель", "учителя", "учителей"), uz: "o'qituvchi" }) },
  ];
  if (s.graduatesAbroad != null)
    out.push({
      value: fmtNum(s.graduatesAbroad),
      label: tr(lang, { ru: `${plural(s.graduatesAbroad, "выпускник учится", "выпускника учатся", "выпускников учатся")} за рубежом`, uz: "bitiruvchi xorijda tahsil olmoqda" }),
    });
  if (s.olympiadMedals != null) out.push({ value: fmtNum(s.olympiadMedals), label: tr(lang, { ru: `${plural(s.olympiadMedals, "медаль", "медали", "медалей")} олимпиад`, uz: "olimpiada medali" }) });
  out.push({ value: String(school.founded), label: tr(lang, { ru: "год основания", uz: "tashkil topgan yil" }) });
  return out;
}

/** Разделы кабинета ученика: что внутри. */
export const MODULES: Partial<Record<ModuleKey, { icon: (p: { size?: number }) => React.ReactNode; title: L; text: L }>> = {
  today: {
    icon: I.Home,
    title: { ru: "День одним экраном", uz: "Kun bir qarashda" },
    text: { ru: "Уроки, задания и новые оценки на сегодня — сразу после входа.", uz: "Bugungi darslar, vazifalar va yangi baholar — kirishingiz bilan." },
  },
  timetable: {
    icon: I.Calendar,
    title: { ru: "Расписание", uz: "Dars jadvali" },
    text: { ru: "Уроки, кабинеты и звонки на неделю, замены и праздники.", uz: "Haftalik darslar, xonalar va qo'ng'iroqlar, almashtirishlar va bayramlar." },
  },
  marks: {
    icon: I.Chart,
    title: { ru: "Оценки", uz: "Baholar" },
    text: { ru: "Средний балл и прогноз четвертной по каждому предмету.", uz: "Har bir fan bo'yicha o'rtacha baho va chorak bahosi prognozi." },
  },
  homework: {
    icon: I.Pencil,
    title: { ru: "Домашние задания", uz: "Uy vazifalari" },
    text: { ru: "Что задано и к какому уроку, с отметкой «сделано».", uz: "Nima berilgan va qaysi darsgacha, «bajarildi» belgisi bilan." },
  },
  attendance: {
    icon: I.CheckCircle,
    title: { ru: "Посещаемость", uz: "Davomat" },
    text: { ru: "Пропуски и опоздания по дням — видно и ученику, и родителям.", uz: "Kunlar bo'yicha qoldirilgan darslar va kechikishlar — o'quvchiga ham, ota-onaga ham ko'rinadi." },
  },
  assistant: {
    icon: I.Sparkles,
    title: { ru: "ИИ-помощник", uz: "AI yordamchi" },
    text: { ru: "Объясняет темы и помогает с домашкой, но не решает за ученика.", uz: "Mavzularni tushuntiradi, uy vazifasida yordam beradi, lekin o'quvchi o'rniga yechmaydi." },
  },
  library: {
    icon: I.Library,
    title: { ru: "Библиотека", uz: "Kutubxona" },
    text: { ru: "Каталог школьной библиотеки, бронь и сроки возврата книг.", uz: "Maktab kutubxonasi katalogi, kitob band qilish va qaytarish muddatlari." },
  },
  news: {
    icon: I.News,
    title: { ru: "Новости школы", uz: "Maktab yangiliklari" },
    text: { ru: "Объявления, события и собрания — без потерянных сообщений в чатах.", uz: "E'lonlar, tadbirlar va yig'ilishlar — chatlarda yo'qolib ketmaydi." },
  },
  admission: {
    icon: I.Cap,
    title: { ru: "Поступление в вуз", uz: "Oliygohga kirish" },
    text: { ru: "Подбор вузов и грантов, моки SAT и IELTS — вместе с UniHelper.", uz: "Oliygoh va grantlar tanlash, SAT va IELTS moklari — UniHelper bilan." },
  },
};

/**
 * Декоративный узор школы (слой absolute inset-0). fade — маска-градиент для плавного угасания узора;
 * вешается на обёртку, потому что сам узор гирих уже нарисован маской.
 */
export function PatternLayer({ pattern, className = "", fade }: { pattern: SchoolTheme["pattern"]; className?: string; fade?: string }) {
  if (pattern === "none") return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={fade ? { maskImage: fade, WebkitMaskImage: fade } : undefined}>
      <div className={`pat-${pattern} absolute inset-0 ${className}`} />
    </div>
  );
}

/** Классический орнамент: линия — ромб — линия. */
export function Ornament({ className = "", wide = false }: { className?: string; wide?: boolean }) {
  const line = wide ? "w-20 sm:w-28" : "w-10";
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className={`h-px ${line} bg-acc/70`} />
      <span className="h-1.5 w-1.5 rotate-45 bg-acc/70" />
      <span className="h-2.5 w-2.5 rotate-45 border border-acc bg-acc-soft" />
      <span className="h-1.5 w-1.5 rotate-45 bg-acc/70" />
      <span className={`h-px ${line} bg-acc/70`} />
    </div>
  );
}

/** Заголовок секции в характере школы. */
export function SectionHead({ v, index, kicker, title, sub }: { v: Variant; index: number; kicker: string; title: string; sub?: string }) {
  if (v === "classic") {
    return (
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <div className="text-[12px] font-bold uppercase tracking-[.2em] text-acc-text">{kicker}</div>
        <h2 className="h-display mt-3 text-[30px] sm:text-[40px]">{title}</h2>
        <Ornament className="mt-4" />
        {sub && <p className="mt-4 text-[16px] leading-relaxed text-muted">{sub}</p>}
      </div>
    );
  }
  if (v === "modern") {
    return (
      <div className="mb-10 grid gap-4 border-t border-line pt-6 lg:grid-cols-[200px_1fr]">
        <div className="text-[13px] font-bold uppercase tracking-wider text-pri-text">
          {String(index).padStart(2, "0")} <span className="text-muted">/ {kicker}</span>
        </div>
        <div>
          <h2 className="h-display text-[30px] sm:text-[46px]">{title}</h2>
          {sub && <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-muted">{sub}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className="mb-8 max-w-2xl">
      <span className="chip bg-acc-soft text-acc-text">{kicker}</span>
      <h2 className="h-display mt-3 text-[30px] sm:text-[40px]">{title}</h2>
      {sub && <p className="mt-3 text-[16px] leading-relaxed text-muted">{sub}</p>}
    </div>
  );
}

/** Мягкие тона для «игривых» плиток по кругу. */
export const SOFT_TONES = ["bg-pri-soft text-pri-text", "bg-acc-soft text-acc-text", "bg-good-soft text-good", "bg-warn-soft text-warn"];
