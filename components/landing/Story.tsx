import { I } from "@/components/icons";
import { tr, type L, type Lang } from "@/lib/i18n";
import { Container, Eyebrow, H2, Lead } from "./kit";

// «Как сейчас» → «что меняется»: родительский чат и таблица по ролям.

type Icon = (p: { size?: number }) => React.ReactNode;

const CHAT: { who: L; init: L; text: L; time: string }[] = [
  {
    who: { ru: "Мама Азизы", uz: "Azizaning onasi" },
    init: { ru: "А", uz: "A" },
    text: { ru: "Что задали по алгебре на завтра?", uz: "Algebradan ertaga nima vazifa berildi?" },
    time: "19:02",
  },
  {
    who: { ru: "Папа Тимура", uz: "Temurning dadasi" },
    init: { ru: "Т", uz: "T" },
    text: { ru: "А контрольную по физике перенесли или нет?", uz: "Fizikadan nazorat ishi ko'chirildimi yoki yo'q?" },
    time: "19:16",
  },
  {
    who: { ru: "Мама Саида", uz: "Saidning onasi" },
    init: { ru: "С", uz: "S" },
    text: { ru: "Во сколько в пятницу заканчиваются уроки?", uz: "Juma kuni darslar soat nechada tugaydi?" },
    time: "20:41",
  },
  {
    who: { ru: "Мама Азизы", uz: "Azizaning onasi" },
    init: { ru: "А", uz: "A" },
    text: { ru: "Где посмотреть оценки за четверть?", uz: "Chorak baholarini qayerdan ko'rsa bo'ladi?" },
    time: "22:05",
  },
];

const PLACES: { name: L; icon: Icon; tilt: string }[] = [
  { name: { ru: "eMaktab", uz: "eMaktab" }, icon: I.Table, tilt: "-rotate-3" },
  { name: { ru: "Telegram-чаты", uz: "Telegram chatlar" }, icon: I.Send, tilt: "rotate-2" },
  { name: { ru: "Excel", uz: "Excel" }, icon: I.Layers, tilt: "-rotate-1" },
  { name: { ru: "Бумажный журнал", uz: "Qog'oz jurnal" }, icon: I.Book, tilt: "rotate-3" },
];

const ROLES: { role: L; icon: Icon; now: L; next: L }[] = [
  {
    role: { ru: "Директору", uz: "Direktorga" },
    icon: I.landmark,
    now: { ru: "Общей картины нет: данные в eMaktab, Telegram, Excel и на бумаге.", uz: "Umumiy manzara yo'q: ma'lumotlar eMaktab, Telegram, Excel va qog'ozda." },
    next: {
      ru: "Одна платформа в стиле школы: оценки, посещаемость, новости и публичная страница. IT-отдел не нужен.",
      uz: "Maktab uslubidagi yagona platforma: baholar, davomat, yangiliklar va ochiq sahifa. IT bo'limi kerak emas.",
    },
  },
  {
    role: { ru: "Учителям", uz: "O'qituvchilarga" },
    icon: I.Table,
    now: { ru: "Пересылают расписание и отвечают родителям в личке до ночи.", uz: "Dars jadvalini qayta-qayta yuborishadi va kechgacha ota-onalarga javob yozishadi." },
    next: { ru: "Ставят оценку и отметку в журнале — ученик и родители видят сразу.", uz: "Jurnalga baho va davomatni qo'yishadi — o'quvchi va ota-onalar darhol ko'radi." },
  },
  {
    role: { ru: "Родителям", uz: "Ota-onalarga" },
    icon: I.Users,
    now: { ru: "Узнают об оценках из чата или от ребёнка — часто, когда уже поздно.", uz: "Baholar haqida chatdan yoki farzandidan bilishadi — ko'pincha kech bo'lganda." },
    next: {
      ru: "Видят оценки по четвертям, домашние задания и посещаемость своего ребёнка в телефоне.",
      uz: "Farzandining chorak baholari, uy vazifalari va davomatini telefonda ko'rishadi.",
    },
  },
  {
    role: { ru: "Ученикам", uz: "O'quvchilarga" },
    icon: I.User,
    now: { ru: "Расписание в одном месте, домашка в другом, оценки — неизвестно где.", uz: "Dars jadvali bir joyda, uy vazifasi boshqa joyda, baholar esa noma'lum." },
    next: { ru: "Один кабинет: сегодня, расписание, оценки, домашка и ИИ-помощник.", uz: "Yagona kabinet: bugun, dars jadvali, baholar, uy vazifalari va AI yordamchi." },
  },
  {
    role: { ru: "Выпускникам", uz: "Bitiruvchilarga" },
    icon: I.Cap,
    now: {
      ru: "Консультант по поступлению дорог, информация о вузах и грантах разбросана.",
      uz: "Oliygohga kirish bo'yicha maslahatchi qimmat, universitet va grantlar haqidagi ma'lumot tarqoq.",
    },
    next: {
      ru: "План поступления в UniHelper: вузы, гранты, пробные SAT и IELTS, проверка эссе.",
      uz: "UniHelper'da kirish rejasi: universitetlar, grantlar, SAT va IELTS sinovlari, esse tekshiruvi.",
    },
  },
];

export default function Story({ lang }: { lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  return (
    <section id="why" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-16">
          <div className="min-w-0">
            <Eyebrow>{t({ ru: "Как сейчас", uz: "Hozir qanday" })}</Eyebrow>
            <H2 className="mt-4">{t({ ru: "Школьная жизнь разбросана по чатам и таблицам", uz: "Maktab hayoti chatlar va jadvallarga sochilib ketgan" })}</H2>
            <Lead className="mt-5 max-w-[560px]">
              {t({
                ru: "Оценки — в eMaktab, расписание — в Telegram, домашка — в тетради, отчёты — в Excel. Родители каждый день спрашивают одно и то же, а учителя отвечают вместо того, чтобы учить.",
                uz: "Baholar — eMaktabda, dars jadvali — Telegramda, uy vazifasi — daftarda, hisobotlar — Excelda. Ota-onalar har kuni bir xil savollarni berishadi, o'qituvchilar esa dars berish o'rniga javob yozishadi.",
              })}
            </Lead>
            <ul className="mt-8 flex flex-wrap gap-2.5" aria-label={t({ ru: "Где сейчас данные школы", uz: "Maktab ma'lumotlari hozir qayerda" })}>
              {PLACES.map((p) => (
                <li
                  key={p.name.ru}
                  className={`flex items-center gap-2 rounded-btn border border-dashed border-line-2 bg-surface px-3.5 py-2 text-[14.5px] font-bold text-ink-2 ${p.tilt}`}
                >
                  <span className="text-muted">
                    <p.icon size={17} />
                  </span>
                  {t(p.name)}
                </li>
              ))}
            </ul>
          </div>

          <figure className="min-w-0">
            <div className="card overflow-hidden">
              <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-pri-soft text-pri-text">
                  <I.Users size={19} />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-extrabold">{t({ ru: "Родители 7-Б", uz: "7-B ota-onalari" })}</div>
                  <div className="text-[12.5px] text-muted">{t({ ru: "один вечер в чате класса", uz: "sinf chatida bir oqshom" })}</div>
                </div>
              </div>
              <ul className="flex flex-col gap-3 bg-bg-2 px-4 py-5">
                {CHAT.map((m, i) => (
                  <li key={i} className="flex max-w-[92%] items-end gap-2">
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-surface text-[12px] font-extrabold text-ink-2" aria-hidden="true">
                      {t(m.init)}
                    </span>
                    <div className="min-w-0 rounded-card rounded-bl-[4px] bg-surface px-3.5 py-2.5 shadow-[0_1px_2px_color-mix(in_srgb,var(--text)_8%,transparent)]">
                      <div className="text-[12.5px] font-bold text-pri-text">{t(m.who)}</div>
                      <div className="text-[15px] leading-snug">{t(m.text)}</div>
                      <div className="mt-0.5 text-right text-[11px] tabular-nums text-muted">{m.time}</div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="flex items-start gap-3 bg-pri-soft px-4 py-4 text-[14.5px] leading-snug">
                <span className="mt-px flex-none text-pri-text">
                  <I.CheckCircle size={19} />
                </span>
                <span>
                  {t({
                    ru: "В my.school на эти вопросы отвечает кабинет: расписание, домашка, оценки и контрольные видны ученику и родителям без чата.",
                    uz: "my.school'da bu savollarga kabinet javob beradi: dars jadvali, uy vazifasi, baholar va nazorat ishlari o'quvchi va ota-onalarga chatsiz ko'rinadi.",
                  })}
                </span>
              </div>
            </div>
            <figcaption className="mt-3 text-[12.5px] text-muted">
              {t({ ru: "Типичные вопросы из родительских чатов. Имена условные.", uz: "Ota-onalar chatlaridagi odatiy savollar. Ismlar shartli." })}
            </figcaption>
          </figure>
        </div>

        <div className="mt-20 sm:mt-28">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <H2 className="max-w-[720px]">{t({ ru: "Что меняется — для каждого в школе", uz: "Maktabdagi har bir kishi uchun nima o'zgaradi" })}</H2>
          </div>
          <div className="mt-8 overflow-hidden rounded-card border border-line bg-surface">
            <div className="hidden grid-cols-[220px_minmax(0,1fr)_minmax(0,1fr)] border-b border-line bg-surface-2 px-6 py-3 text-[12.5px] font-extrabold uppercase tracking-[0.12em] text-muted md:grid">
              <span />
              <span>{t({ ru: "Сейчас", uz: "Hozir" })}</span>
              <span className="text-pri-text">{t({ ru: "С my.school", uz: "my.school bilan" })}</span>
            </div>
            <ul>
              {ROLES.map((r, i) => (
                <li key={i} className={`grid gap-3 px-5 py-5 md:grid-cols-[220px_minmax(0,1fr)_minmax(0,1fr)] md:gap-6 md:px-6 ${i ? "border-t border-line" : ""}`}>
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 flex-none items-center justify-center rounded-chip bg-pri-soft text-pri-text">
                      <r.icon size={19} />
                    </span>
                    <span className="h-display text-[17px]">{t(r.role)}</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-[15px] leading-snug text-muted">
                    <span className="mt-0.5 flex-none">
                      <I.Close size={16} />
                    </span>
                    <span>
                      <span className="mr-1 font-bold md:hidden">{t({ ru: "Сейчас:", uz: "Hozir:" })}</span>
                      {t(r.now)}
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 text-[15px] font-semibold leading-snug">
                    <span className="mt-0.5 flex-none text-good">
                      <I.Check size={17} />
                    </span>
                    <span>{t(r.next)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
