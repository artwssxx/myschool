import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdmissionPreview from "@/components/site/AdmissionPreview";
import { I } from "@/components/icons";
import Logo from "@/components/school/Logo";
import { PatternLayer } from "@/components/site/parts";
import { admissionUrl } from "@/lib/brand";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr, type L } from "@/lib/i18n";

// Поступление в вузы: витрина раздела UniHelper в голосе школы и переход в UniHelper,
// оформленный в стиле школы (UniHelper берёт бренд из /api/schools/<slug>/brand).

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Поступление в вуз", uz: "Oliygohga kirish" }) };
}

const FEATURES: { icon: (p: { size?: number }) => React.ReactNode; title: L; text: L }[] = [
  {
    icon: I.Globe,
    title: { ru: "Подбор вузов и грантов", uz: "Oliygoh va grantlar tanlash" },
    text: { ru: "За рубежом и в Узбекистане: требования, сроки, стипендии и гранты под ваш профиль.", uz: "Xorijda va O'zbekistonda: talablar, muddatlar, profilingizga mos stipendiya va grantlar." },
  },
  {
    icon: I.Clock,
    title: { ru: "Моки SAT и IELTS", uz: "SAT va IELTS moklari" },
    text: { ru: "Пробные тесты в формате экзамена с разбором ошибок и примерной оценкой.", uz: "Imtihon formatidagi sinov testlari, xatolar tahlili va taxminiy baho bilan." },
  },
  {
    icon: I.Pencil,
    title: { ru: "Проверка эссе", uz: "Esse tekshiruvi" },
    text: { ru: "Разбор структуры, аргументов и языка мотивационных писем.", uz: "Motivatsion xatlarning tuzilishi, dalillari va tilini tahlil qilish." },
  },
  {
    icon: I.Trophy,
    title: { ru: "Портфолио и активности", uz: "Portfolio va faolliklar" },
    text: { ru: "Олимпиады, проекты, волонтёрство — всё, что усиливает заявку.", uz: "Olimpiadalar, loyihalar, volontyorlik — arizani kuchaytiradigan hamma narsa." },
  },
  {
    icon: I.Calendar,
    title: { ru: "Дорожная карта с дедлайнами", uz: "Muddatlar bilan yo'l xaritasi" },
    text: { ru: "План по месяцам до подачи документов и напоминания о сроках.", uz: "Hujjat topshirishgacha oyma-oy reja va muddatlar haqida eslatmalar." },
  },
  {
    icon: I.Sparkles,
    title: { ru: "ИИ-советник", uz: "AI maslahatchi" },
    text: { ru: "Отвечает на вопросы о поступлении и подсказывает, что усилить в профиле.", uz: "Qabul haqidagi savollarga javob beradi va profilda nimani kuchaytirish kerakligini aytadi." },
  },
];

const STEPS: { title: L; text: L }[] = [
  { title: { ru: "Войдите", uz: "Kiring" }, text: { ru: "Через Telegram, Google или почту — за минуту.", uz: "Telegram, Google yoki pochta orqali — bir daqiqada." } },
  {
    title: { ru: "Заполните анкету", uz: "Anketani to'ldiring" },
    text: { ru: "Оценки, экзамены, активности и пожелания по странам и специальностям.", uz: "Baholar, imtihonlar, faolliklar hamda davlat va yo'nalish bo'yicha istaklar." },
  },
  {
    title: { ru: "Получите план", uz: "Reja oling" },
    text: { ru: "Список вузов, сила профиля и шаги на каждый месяц.", uz: "Oliygohlar ro'yxati, profil kuchi va har oy uchun qadamlar." },
  },
];

/** Что делать в каком классе. */
const ROADMAP: { grade: number; text: L }[] = [
  { grade: 9, text: { ru: "Английский, профильные предметы, первые олимпиады", uz: "Ingliz tili, profil fanlar, birinchi olimpiadalar" } },
  { grade: 10, text: { ru: "SAT/IELTS, активности, список вузов", uz: "SAT/IELTS, faolliklar, oliygohlar ro'yxati" } },
  { grade: 11, text: { ru: "Эссе, подача документов, гранты", uz: "Esse, hujjat topshirish, grantlar" } },
];

function gradeHint(grade: number): L {
  if (grade <= 8)
    return {
      ru: "До подачи документов ещё далеко — самое время для английского, олимпиад и кружков.",
      uz: "Hujjat topshirishga hali uzoq — ingliz tili, olimpiadalar va to'garaklar uchun ayni vaqt.",
    };
  if (grade === 9)
    return {
      ru: "9 класс — время подтянуть английский, выбрать профиль и начать копить активности.",
      uz: "9-sinf — ingliz tilini kuchaytirish, yo'nalish tanlash va faolliklarni to'plashni boshlash vaqti.",
    };
  if (grade === 10) return { ru: "10 класс — лучшее время начать: SAT/IELTS, активности, список вузов.", uz: "10-sinf — boshlash uchun eng yaxshi vaqt: SAT/IELTS, faolliklar, oliygohlar ro'yxati." };
  return {
    ru: "11 класс — сезон подачи: итоговые экзамены, эссе и дедлайны. Начните с дорожной карты.",
    uz: "11-sinf — hujjat topshirish mavsumi: yakuniy imtihonlar, esse va muddatlar. Yo'l xaritasidan boshlang.",
  };
}

export default async function Admission({ params }: { params: SchoolParams }) {
  const { school, lang, data } = await schoolCtx(params);
  if (!school.admission.enabled) notFound();
  const t = (s: L) => tr(lang, s);
  const url = admissionUrl(school.slug);
  const grade = data.classGroup.grade;
  const sn = school.shortName;

  const cta = (
    <a href={url} className="btn btn-pri">
      {t({ ru: "Открыть UniHelper", uz: "UniHelperni ochish" })}
      <I.ArrowRight size={18} />
    </a>
  );
  const note = (
    <p className="flex items-start gap-2 text-[13px] leading-relaxed text-muted">
      <span className="mt-0.5 flex-none">
        <I.Lock size={15} />
      </span>
      <span>
        {t({
          ru: `Откроется UniHelper в оформлении ${sn}. Аккаунт UniHelper — отдельный, данные дневника не передаются без вашего согласия.`,
          uz: `UniHelper ${sn} uslubida ochiladi. UniHelper akkaunti alohida, kundalik ma'lumotlari roziligingizsiz uzatilmaydi.`,
        })}
      </span>
    </p>
  );

  return (
    <div className="grid gap-5">
      {/* Обложка: голос школы и переход в UniHelper */}
      <section className="card relative overflow-hidden">
        <PatternLayer
          pattern={school.theme.pattern}
          className={school.theme.pattern === "girih" ? "opacity-[.1]" : "opacity-60"}
          fade="radial-gradient(ellipse 60% 90% at 0% 0%, black, transparent 70%)"
        />
        <div className="relative grid gap-8 p-5 sm:p-8 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-chip border border-line bg-surface px-2.5 py-1 text-[13px] font-bold text-ink-2">
              <Logo school={school} size={20} />
              {sn} <span className="text-muted">×</span> UniHelper
            </div>
            <h1 className="h-display mt-4 text-[30px] sm:text-[40px]">
              {t({ ru: "Поступление в вузы", uz: "Oliygohga kirish" })}
              <span className="text-pri-text"> — {sn} × UniHelper</span>
            </h1>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-ink-2">
              {t({
                ru: `${sn} подключила для старшеклассников UniHelper — персонального консультанта по поступлению. Вузы Узбекистана и зарубежья, гранты, экзамены и эссе — в одном месте и в оформлении нашей школы.`,
                uz: `${sn} yuqori sinf o'quvchilari uchun UniHelper — shaxsiy qabul maslahatchisini uladi. O'zbekiston va xorij oliygohlari, grantlar, imtihonlar va esse — bir joyda va maktabimiz uslubida.`,
              })}
            </p>
            {school.admission.note && <p className="mt-3 max-w-xl text-[15px] text-muted">{t(school.admission.note)}</p>}
            <div className="mt-6 flex flex-col items-start gap-3">
              {cta}
              <div className="max-w-md">{note}</div>
            </div>
          </div>
          <AdmissionPreview school={school} lang={lang} />
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Готовность демо-ученика */}
        <section className="card card-pad">
          <div className="flex items-center gap-2 text-[14px] font-bold text-ink-2">
            <span className="text-muted">
              <I.Cap size={17} />
            </span>
            {t({ ru: "С чего начать", uz: "Nimadan boshlash kerak" })}
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="h-display text-[34px] tabular-nums">{t(data.classGroup.name)}</span>
            <span className="text-[14px] font-semibold text-muted">{t({ ru: "ваш класс", uz: "sinfingiz" })}</span>
          </div>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{t(gradeHint(grade))}</p>
          <ol className="mt-4 grid gap-2">
            {ROADMAP.map((r) => {
              const now = r.grade === grade;
              const past = r.grade < grade;
              return (
                <li key={r.grade} className={`flex items-start gap-3 rounded-btn px-3 py-2.5 ${now ? "bg-pri-soft" : ""}`}>
                  <span
                    className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-[13px] font-extrabold ${now ? "bg-pri text-pri-ink" : past ? "bg-good-soft text-good" : "border border-line-2 text-muted"}`}
                  >
                    {past ? <I.Check size={15} /> : r.grade}
                  </span>
                  <span className={`text-[14px] leading-snug ${now ? "font-bold text-ink" : "text-muted"}`}>
                    <span className="block text-[12px] font-bold uppercase tracking-wider">{t({ ru: `${r.grade} класс`, uz: `${r.grade}-sinf` })}</span>
                    {t(r.text)}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="flex flex-col gap-5 lg:col-span-2">
          {/* Как это работает */}
          <section className="card card-pad flex-1">
            <div className="flex items-center gap-2 text-[14px] font-bold text-ink-2">
              <span className="text-muted">
                <I.Layers size={17} />
              </span>
              {t({ ru: "Как это работает", uz: "Bu qanday ishlaydi" })}
            </div>
            <ol className="mt-4 grid gap-4 sm:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={i} className="rounded-card bg-surface-2 p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-pri text-[15px] font-extrabold text-pri-ink">{i + 1}</span>
                  <div className="mt-3 text-[16px] font-bold">{t(s.title)}</div>
                  <p className="mt-1 text-[14px] leading-relaxed text-muted">{t(s.text)}</p>
                </li>
              ))}
            </ol>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-[13px] font-semibold text-muted">
              <span>{t({ ru: "Вход:", uz: "Kirish:" })}</span>
              <span className="chip bg-surface-2 text-ink-2">
                <I.Send size={14} />
                Telegram
              </span>
              <span className="chip bg-surface-2 text-ink-2">
                <I.Globe size={14} />
                Google
              </span>
              <span className="chip bg-surface-2 text-ink-2">
                <I.Mail size={14} />
                {t({ ru: "Почта", uz: "Pochta" })}
              </span>
            </div>
          </section>

          {/* Ещё раз — переход */}
          <section className="card card-pad flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <div className="text-[17px] font-bold">{t({ ru: "Готовы составить свой план?", uz: "O'z rejangizni tuzishga tayyormisiz?" })}</div>
              <p className="mt-1 text-[14px] text-muted">
                {t({ ru: "Начните с анкеты — по ней UniHelper составит список вузов и план.", uz: "Anketadan boshlang — uning asosida UniHelper oliygohlar ro'yxati va reja tuzadi." })}
              </p>
            </div>
            <div className="flex-none">{cta}</div>
          </section>
        </div>
      </div>

      {/* Что внутри */}
      <section>
        <h2 className="h-display mb-3 mt-2 text-[22px] sm:text-[26px]">{t({ ru: "Что внутри", uz: "Ichida nimalar bor" })}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <div key={i} className="card card-pad flex gap-4">
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-chip bg-pri-soft text-pri-text">
                <f.icon size={21} />
              </span>
              <div className="min-w-0">
                <h3 className="text-[16px] font-bold">{t(f.title)}</h3>
                <p className="mt-1 text-[14px] leading-relaxed text-muted">{t(f.text)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
