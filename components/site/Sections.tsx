import Link from "next/link";
import { I } from "@/components/icons";
import Logo from "@/components/school/Logo";
import { PRODUCT } from "@/lib/brand";
import type { NewsItem } from "@/lib/data/types";
import { fmtDay, tr, type L, type Lang } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";
import { FOR_TEACHERS, loginLabel, MODULES, PatternLayer, SectionHead, SOFT_TONES } from "./parts";

type P = { school: SchoolConfig; lang: Lang; base: string };

const wrap = "mx-auto max-w-6xl px-4 sm:px-6";
const sectionPad = "scroll-mt-28 py-14 sm:py-20";

const TAGS: Record<NewsItem["tag"], { label: L; tone: string }> = {
  event: { label: { ru: "Событие", uz: "Tadbir" }, tone: "bg-acc-soft text-acc-text" },
  announcement: { label: { ru: "Объявление", uz: "E'lon" }, tone: "bg-pri-soft text-pri-text" },
  achievement: { label: { ru: "Достижение", uz: "Yutuq" }, tone: "bg-good-soft text-good" },
  admission: { label: { ru: "Поступление", uz: "Qabul" }, tone: "bg-warn-soft text-warn" },
};

/** «Жизнь школы»: три последние новости. */
export function LifeSection({ school, lang, base, news, index }: P & { news: NewsItem[]; index: number }) {
  const v = school.theme.style;
  const t = (s: L) => tr(lang, s);
  const latest = [...news].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  if (!latest.length) return null;
  return (
    <section id="life" className={`${sectionPad} ${wrap}`}>
      <SectionHead
        v={v}
        index={index}
        kicker={t({ ru: "Новости", uz: "Yangiliklar" })}
        title={t({ ru: "Жизнь школы", uz: "Maktab hayoti" })}
        sub={t({ ru: "События, объявления и достижения учеников.", uz: "Tadbirlar, e'lonlar va o'quvchilar yutuqlari." })}
      />
      <div className="grid gap-4 md:grid-cols-3">
        {latest.map((n) => (
          <article key={n.id} className="card card-pad flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className={`chip ${TAGS[n.tag].tone}`}>{t(TAGS[n.tag].label)}</span>
              <time dateTime={n.date} className="text-[13px] font-semibold text-muted">
                {fmtDay(lang, n.date)}
              </time>
            </div>
            <h3 className="h-display text-[19px] leading-snug">{t(n.title)}</h3>
            <p className="line-clamp-4 text-[14.5px] leading-relaxed text-muted">{t(n.body)}</p>
          </article>
        ))}
      </div>
      {school.modules.includes("news") && (
        <div className={`mt-6 ${v === "classic" ? "text-center" : ""}`}>
          <Link href={`${base}/app/news`} className="inline-flex min-h-10 items-center gap-1 text-[15px] font-bold text-pri-text hover:underline">
            {t({ ru: "Все новости — в кабинете", uz: "Barcha yangiliklar — kabinetda" })}
            <I.ChevronRight size={17} />
          </Link>
        </div>
      )}
    </section>
  );
}

/** «Для учеников и родителей»: что внутри кабинета (только включённые разделы). */
export function CabinetSection({ school, lang, base, index }: P & { index: number }) {
  const v = school.theme.style;
  const t = (s: L) => tr(lang, s);
  const mods = school.modules.filter((m) => m in MODULES);
  const iconBox = (i: number) => (v === "playful" ? SOFT_TONES[i % SOFT_TONES.length] : v === "modern" ? "bg-surface-2 text-pri-text" : "border border-line text-pri-text bg-pri-soft");
  return (
    <section id="cabinet" className={`${sectionPad} ${v === "classic" ? "border-y border-line bg-surface" : ""}`}>
      <div className={wrap}>
        <SectionHead
          v={v}
          index={index}
          kicker={school.appName}
          title={t({ ru: "Для учеников и родителей", uz: "O'quvchilar va ota-onalar uchun" })}
          sub={t({
            ru: `Вся школьная жизнь ребёнка — в одном месте: с телефона и компьютера, на русском и узбекском.`,
            uz: `Farzandingizning butun maktab hayoti — bir joyda: telefon va kompyuterdan, rus va o'zbek tillarida.`,
          })}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {mods.map((m, i) => {
            const M = MODULES[m]!;
            return (
              <div key={m} className={`flex gap-4 ${v === "classic" ? "border-b border-line py-4 sm:border-0 sm:py-3" : "card card-pad"}`}>
                <span className={`flex h-11 w-11 flex-none items-center justify-center rounded-chip ${iconBox(i)}`}>
                  <M.icon size={21} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[16px] font-bold text-ink">{t(M.title)}</h3>
                  <p className="mt-1 text-[14px] leading-relaxed text-muted">{t(M.text)}</p>
                </div>
              </div>
            );
          })}
        </div>
        <div className={`mt-8 flex flex-col gap-4 rounded-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${v === "playful" ? "bg-pri-soft" : "border border-line bg-bg"}`}>
          <div>
            <div className="text-[16px] font-bold">{t({ ru: "Вход по аккаунту школы", uz: "Maktab akkaunti orqali kirish" })}</div>
            <p className="mt-1 text-[14px] text-muted">
              {t({
                ru: "Логин выдаёт классный руководитель. Учителя ведут электронный журнал и посещаемость.",
                uz: "Loginni sinf rahbari beradi. O'qituvchilar elektron jurnal va davomatni yuritadi.",
              })}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`${base}/login`} className="btn btn-pri">
              {t(loginLabel(school))}
            </Link>
            <Link href={`${base}/login?as=teacher`} className="btn btn-sec">
              {t(FOR_TEACHERS)}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const ADMISSION_POINTS: L[] = [
  { ru: "Подбор вузов и грантов — в Узбекистане и за рубежом", uz: "O'zbekiston va xorijdagi oliygoh hamda grantlarni tanlash" },
  { ru: "Пробные SAT и IELTS с разбором ошибок", uz: "Xatolar tahlili bilan SAT va IELTS sinov imtihonlari" },
  { ru: "Проверка эссе и портфолио активностей", uz: "Esse tekshiruvi va faolliklar portfoliosi" },
  { ru: "Дорожная карта с дедлайнами и ИИ-советник", uz: "Muddatlar bilan yo'l xaritasi va AI maslahatchi" },
];

/** Поступление в вузы через UniHelper (только если включено у школы). */
export function AdmissionSection({ school, lang, base }: P) {
  if (!school.admission.enabled) return null;
  const v = school.theme.style;
  const t = (s: L) => tr(lang, s);
  const band = v === "modern" ? "card" : "bg-pri text-pri-ink";
  const soft = v === "modern" ? "text-muted" : "opacity-85";
  const abroad = school.stats.graduatesAbroad;
  return (
    <section id="admission" className={`${sectionPad} ${wrap}`}>
      <div className={`relative overflow-hidden rounded-card px-6 py-10 sm:px-12 sm:py-14 ${band}`}>
        {v === "modern" ? (
          <PatternLayer pattern={school.theme.pattern} fade="linear-gradient(to left, black, transparent 70%)" />
        ) : (
          <I.Cap size={300} className="pointer-events-none absolute -bottom-16 -right-12 opacity-10" />
        )}
        <div className="relative grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <div>
            <span className={`chip ${v === "modern" ? "bg-pri-soft text-pri-text" : "border border-current/30"}`}>
              <I.Cap size={15} />
              {t({ ru: "Поступление в вузы", uz: "Oliygohga kirish" })}
            </span>
            <h2 className="h-display mt-4 text-[28px] sm:text-[42px]">
              {t({ ru: `${school.shortName} × UniHelper: путь в вуз начинается в школе`, uz: `${school.shortName} × UniHelper: oliygohga yo'l maktabdan boshlanadi` })}
            </h2>
            <p className={`mt-4 max-w-2xl text-[16px] leading-relaxed ${soft}`}>
              {t({
                ru: "Внутри кабинета ученика — раздел поступления на платформе UniHelper, в оформлении школы. Старшеклассники готовятся к поступлению в вузы Узбекистана и за рубежом по личному плану.",
                uz: "O'quvchi kabinetida — UniHelper platformasidagi, maktab uslubida bezatilgan qabul bo'limi. Yuqori sinf o'quvchilari O'zbekiston va xorijdagi oliygohlarga shaxsiy reja asosida tayyorlanadi.",
              })}
            </p>
            <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {ADMISSION_POINTS.map((p, i) => (
                <li key={i} className="flex items-start gap-2.5 text-[15px] font-semibold">
                  <span className={`mt-0.5 flex-none ${v === "modern" ? "text-pri-text" : ""}`}>
                    <I.Check size={18} />
                  </span>
                  {t(p)}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-5 lg:items-end lg:text-right">
            {abroad != null && (
              <div>
                <div className={`h-display text-[56px] tabular-nums sm:text-[72px] ${v === "modern" ? "text-pri-text" : ""}`}>{abroad}</div>
                <div className={`max-w-[26ch] text-[14px] font-semibold ${soft}`}>
                  {t({ ru: "выпускников последних лет учатся в зарубежных вузах", uz: "so'nggi yillar bitiruvchilari xorijiy oliygohlarda tahsil olmoqda" })}
                </div>
              </div>
            )}
            <Link href={`${base}/app/admission`} className={`btn ${v === "modern" ? "btn-pri" : "btn-sec"} self-start lg:self-end`}>
              {t({ ru: "Открыть раздел «Поступление»", uz: "«Oliygohga kirish» bo'limini ochish" })}
              <I.ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Контакты: адрес, телефон, почта, Telegram. */
export function ContactsSection({ school, lang, index }: Omit<P, "base"> & { index: number }) {
  const v = school.theme.style;
  const t = (s: L) => tr(lang, s);
  const items: { icon: (p: { size?: number }) => React.ReactNode; label: string; value: string; href?: string }[] = [
    { icon: I.Pin, label: t({ ru: "Адрес", uz: "Manzil" }), value: `${t(school.city)}, ${t(school.address)}` },
    { icon: I.Phone, label: t({ ru: "Телефон", uz: "Telefon" }), value: school.phone, href: `tel:${school.phone.replace(/[^\d+]/g, "")}` },
    { icon: I.Mail, label: t({ ru: "Почта", uz: "Elektron pochta" }), value: school.email, href: `mailto:${school.email}` },
  ];
  if (school.telegram) items.push({ icon: I.Send, label: "Telegram", value: `@${school.telegram}`, href: `https://t.me/${school.telegram}` });
  if (school.website) items.push({ icon: I.Globe, label: t({ ru: "Сайт", uz: "Sayt" }), value: school.website.replace(/^https?:\/\//, ""), href: school.website });
  const cols = items.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3";
  return (
    <section id="contacts" className={`${sectionPad} ${wrap}`}>
      <SectionHead
        v={v}
        index={index}
        kicker={t({ ru: "Контакты", uz: "Aloqa" })}
        title={t({ ru: "Приходите знакомиться", uz: "Tanishishga keling" })}
        sub={t({ ru: "Покажем школу, расскажем о приёме и ответим на вопросы.", uz: "Maktabni ko'rsatamiz, qabul haqida aytib beramiz va savollarga javob beramiz." })}
      />
      <div className={`grid gap-3 sm:grid-cols-2 ${cols}`}>
        {items.map((c) => {
          const body = (
            <>
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-chip bg-pri-soft text-pri-text">
                <c.icon size={19} />
              </span>
              <span className="min-w-0">
                <span className="block text-[12.5px] font-bold uppercase tracking-wider text-muted">{c.label}</span>
                <span className="mt-0.5 block break-words text-[15.5px] font-semibold text-ink">{c.value}</span>
              </span>
            </>
          );
          return c.href ? (
            <a
              key={c.label}
              href={c.href}
              className="card card-pad flex items-start gap-3 hover:bg-surface-2 lg:flex-col"
              {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {body}
            </a>
          ) : (
            <div key={c.label} className="card card-pad flex items-start gap-3 lg:flex-col">
              {body}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Подвал: «Работает на my.school» и пометка демо. */
export function SiteFooter({ school, lang, base, year }: P & { year: string }) {
  const t = (s: L) => tr(lang, s);
  // На своём домене школы «/» — это сама школа, поэтому ведём на корневой домен продукта.
  const product = base === "" ? `https://${PRODUCT.rootDomain}` : "/";
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 text-[14px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <Logo school={school} size={28} />
          <span>
            © {year} {t(school.name)}
          </span>
        </div>
        <div className="flex flex-col gap-1 sm:items-end">
          <a href={product} className="inline-flex min-h-8 items-center gap-1 font-bold text-ink-2 hover:text-ink">
            {t({ ru: `Работает на ${PRODUCT.name}`, uz: `${PRODUCT.name} asosida ishlaydi` })}
            <I.ChevronRight size={15} />
          </a>
          {school.demo && (
            <span className="inline-flex items-center gap-1.5 text-[13px]">
              <I.Info size={15} />
              {t({ ru: "Демо-школа: название и данные вымышленные", uz: "Demo maktab: nomi va ma'lumotlar o'ylab topilgan" })}
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
