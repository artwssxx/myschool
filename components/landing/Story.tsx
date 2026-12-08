import { tr, type L, type Lang } from "@/lib/i18n";
import { H2, Lesson, Mono, PenStrike } from "./kit";

// 1 урок. «Как сейчас»: родительский чат, зачёркнутые места, где живут данные школы,
// и разворот классного журнала «что меняется» по ролям.

const CHAT: { who: L; init: string; color: string; text: L; time: string }[] = [
  {
    who: { ru: "Мама Азизы", uz: "Azizaning onasi" },
    init: "A",
    color: "#b4532a",
    text: { ru: "Что задали по алгебре на завтра?", uz: "Algebradan ertaga nima vazifa berildi?" },
    time: "19:02",
  },
  {
    who: { ru: "Папа Тимура", uz: "Temurning dadasi" },
    init: "T",
    color: "#2f7d4f",
    text: { ru: "А контрольную по физике перенесли или нет?", uz: "Fizikadan nazorat ishi ko'chirildimi yoki yo'q?" },
    time: "19:16",
  },
  {
    who: { ru: "Мама Саида", uz: "Saidning onasi" },
    init: "S",
    color: "#7a4bb0",
    text: { ru: "Во сколько в пятницу заканчиваются уроки?", uz: "Juma kuni darslar soat nechada tugaydi?" },
    time: "20:41",
  },
  {
    who: { ru: "Мама Азизы", uz: "Azizaning onasi" },
    init: "A",
    color: "#b4532a",
    text: { ru: "Где посмотреть оценки за четверть?", uz: "Chorak baholarini qayerdan ko'rsa bo'ladi?" },
    time: "22:05",
  },
];

const PLACES: { name: L; what: L; strike: string }[] = [
  { name: { ru: "eMaktab", uz: "eMaktab" }, what: { ru: "оценки для отчётности", uz: "hisobot uchun baholar" }, strike: "104%" },
  { name: { ru: "Excel", uz: "Excel" }, what: { ru: "отчёты и списки классов", uz: "hisobotlar va sinf ro'yxatlari" }, strike: "112%" },
  { name: { ru: "Бумажный журнал", uz: "Qog'oz jurnal" }, what: { ru: "оценки и пропуски", uz: "baholar va davomat" }, strike: "102%" },
  { name: { ru: "4 чата класса", uz: "4 ta sinf chati" }, what: { ru: "расписание, домашка, объявления", uz: "jadval, uy vazifasi, e'lonlar" }, strike: "106%" },
];

const ROLES: { role: L; now: L; next: L }[] = [
  {
    role: { ru: "Директору", uz: "Direktorga" },
    now: { ru: "Общей картины нет: данные в eMaktab, Telegram, Excel и на бумаге.", uz: "Umumiy manzara yo'q: ma'lumotlar eMaktab, Telegram, Excel va qog'ozda." },
    next: {
      ru: "Одна платформа в стиле школы: оценки, посещаемость, новости и сайт. IT-отдел не нужен.",
      uz: "Maktab uslubidagi yagona platforma: baholar, davomat, yangiliklar va sayt. IT bo'limi kerak emas.",
    },
  },
  {
    role: { ru: "Учителям", uz: "O'qituvchilarga" },
    now: { ru: "Пересылают расписание и до ночи отвечают родителям в личке.", uz: "Dars jadvalini qayta-qayta yuborishadi va kechgacha ota-onalarga javob yozishadi." },
    next: { ru: "Ставят оценку и отметку в журнале — ученик и родители видят сразу.", uz: "Jurnalga baho va davomatni qo'yishadi — o'quvchi va ota-onalar darhol ko'radi." },
  },
  {
    role: { ru: "Родителям", uz: "Ota-onalarga" },
    now: { ru: "Узнают об оценках из чата или от ребёнка — часто, когда уже поздно.", uz: "Baholar haqida chatdan yoki farzandidan bilishadi — ko'pincha kech bo'lganda." },
    next: { ru: "Видят оценки, домашку и пропуски своего ребёнка в телефоне и в Telegram.", uz: "Farzandining baholari, uy vazifasi va davomatini telefonda va Telegramda ko'rishadi." },
  },
  {
    role: { ru: "Ученикам", uz: "O'quvchilarga" },
    now: { ru: "Расписание в одном месте, домашка в другом, оценки — неизвестно где.", uz: "Dars jadvali bir joyda, uy vazifasi boshqa joyda, baholar esa noma'lum." },
    next: { ru: "Один кабинет: сегодня, расписание, оценки, домашка и ИИ-помощник.", uz: "Yagona kabinet: bugun, dars jadvali, baholar, uy vazifalari va AI yordamchi." },
  },
  {
    role: { ru: "Выпускникам", uz: "Bitiruvchilarga" },
    now: {
      ru: "Консультант по поступлению дорог, сведения о вузах и грантах разбросаны.",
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
    <Lesson id="why" lang={lang} bell={{ lesson: 1 }} topic={{ ru: "Как сейчас", uz: "Hozir qanday" }}>
      <H2 id="why-h" className="max-w-[760px]">
        {t({ ru: "Школьная жизнь разбросана по чатам и таблицам", uz: "Maktab hayoti chatlar va jadvallarga sochilib ketgan" })}
      </H2>

      <div className="mt-10 grid items-start gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,440px)] xl:gap-14">
        <div className="min-w-0">
          <p className="ms-lead max-w-[540px]">
            {t({
              ru: "Оценки — в eMaktab, расписание — в Telegram, домашка — в тетради, отчёты — в Excel. Родители каждый день спрашивают одно и то же, а учителя отвечают вместо того, чтобы учить.",
              uz: "Baholar — eMaktabda, dars jadvali — Telegramda, uy vazifasi — daftarda, hisobotlar — Excelda. Ota-onalar har kuni bir xil savollarni berishadi, o'qituvchilar esa dars berish o'rniga javob yozishadi.",
            })}
          </p>

          <ul className="mt-9 border-t border-[var(--rule)]" aria-label={t({ ru: "Где сейчас живут данные школы", uz: "Maktab ma'lumotlari hozir qayerda" })}>
            {PLACES.map((p) => (
              <li key={p.name.ru} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 border-b border-[var(--rule)] py-3.5">
                <span className="relative inline-block">
                  <del className="ms-serif text-[24px] leading-tight text-[var(--ink-2)] no-underline sm:text-[27px]">{t(p.name)}</del>
                  <PenStrike className="absolute left-[-3%] top-[46%] h-[12px]" style={{ width: p.strike }} />
                </span>
                <Mono>{t(p.what)}</Mono>
              </li>
            ))}
          </ul>

          <p className="mt-7 max-w-[520px] text-[16.5px] leading-relaxed text-[var(--ink)]">
            {t({
              ru: "В my.school на эти вопросы отвечают кабинет и бот школы: расписание, домашка, оценки и контрольные видны ученику и родителям без чата.",
              uz: "my.school'da bu savollarga kabinet va maktab boti javob beradi: dars jadvali, uy vazifasi, baholar va nazorat ishlari o'quvchi va ota-onalarga chatsiz ko'rinadi.",
            })}
          </p>
        </div>

        {/* Родительский чат в Telegram — узнаваемая картина одного вечера. */}
        <figure className="min-w-0 max-w-[560px]">
          <div className="overflow-hidden border border-[var(--rule-2)] bg-[var(--sheet)]">
            <div className="flex items-center gap-3 border-b border-[var(--rule)] px-4 py-2.5">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#3d7fb8] text-[15px] font-semibold text-white" aria-hidden="true">
                {t({ ru: "7Б", uz: "7B" })}
              </span>
              <div className="min-w-0">
                <div className="truncate text-[15.5px] font-semibold">{t({ ru: "Родители 7-Б", uz: "7-B ota-onalari" })}</div>
                <div className="text-[13px] text-[var(--ink-3)]">{t({ ru: "29 участников", uz: "29 a'zo" })}</div>
              </div>
            </div>
            <div className="bg-[#e7e2d3] px-3 py-4 sm:px-4">
              <div className="mb-3 text-center">
                <span className="rounded-full bg-[rgba(23,33,63,0.28)] px-2.5 py-0.5 text-[12.5px] font-medium text-white">{t({ ru: "Вторник", uz: "Seshanba" })}</span>
              </div>
              <ul className="flex flex-col gap-2">
                {CHAT.map((m, i) => (
                  <li key={i} className="flex max-w-[92%] items-end gap-2">
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-[13px] font-semibold text-white" style={{ background: m.color }} aria-hidden="true">
                      {m.init}
                    </span>
                    <div className="min-w-0 rounded-[12px] rounded-bl-[4px] bg-white px-3 py-1.5 shadow-[0_1px_1px_rgba(23,33,63,0.12)]">
                      <div className="text-[13px] font-semibold" style={{ color: m.color }}>
                        {t(m.who)}
                      </div>
                      <div className="text-[15px] leading-snug text-[#141a2e]">
                        {t(m.text)}
                        <span className="float-right ml-3 mt-1.5 text-[11.5px] tabular-nums text-[#636a7e]">{m.time}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <figcaption className="mt-3 text-[13.5px] text-[var(--ink-3)]">
            {t({ ru: "Типичные вопросы из родительских чатов. Имена условные.", uz: "Ota-onalar chatlaridagi odatiy savollar. Ismlar shartli." })}
          </figcaption>
        </figure>
      </div>

      {/* Разворот классного журнала: слева «сейчас», справа «с my.school». */}
      <div className="mt-20 sm:mt-24">
        <h3 className="ms-h3 max-w-[720px]">{t({ ru: "Что меняется — для каждого в школе", uz: "Maktabdagi har bir kishi uchun nima o'zgaradi" })}</h3>

        <table className="ms-journal mt-8 hidden md:table">
          <thead>
            <tr>
              <th className="w-10 px-3 py-2.5 text-center">№</th>
              <th className="w-[180px] px-4 py-2.5">{t({ ru: "Кому", uz: "Kimga" })}</th>
              <th className="px-4 py-2.5">{t({ ru: "Сейчас", uz: "Hozir" })}</th>
              <th className="px-4 py-2.5 shadow-[inset_14px_0_12px_-12px_rgba(23,33,63,0.22)]">{t({ ru: "С my.school", uz: "my.school bilan" })}</th>
            </tr>
          </thead>
          <tbody>
            {ROLES.map((r, i) => (
              <tr key={i}>
                <td className="ms-mono px-3 py-4 text-center text-[13px] text-[var(--ink-3)]">{i + 1}</td>
                <th scope="row" className="ms-serif px-4 py-4 text-left text-[19px] font-normal leading-snug">
                  {t(r.role)}
                </th>
                <td className="px-4 py-4 text-[15.5px] leading-snug text-[var(--ink-3)]">{t(r.now)}</td>
                <td className="px-4 py-4 text-[15.5px] leading-snug text-[var(--ink)] shadow-[inset_14px_0_12px_-12px_rgba(23,33,63,0.22)]">{t(r.next)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* На телефоне — те же строки журнала одна под другой. */}
        <ol className="mt-6 border-t border-[var(--rule-2)] md:hidden">
          {ROLES.map((r, i) => (
            <li key={i} className="border-b border-[var(--rule)] py-4">
              <div className="flex items-baseline gap-3">
                <Mono>{i + 1}</Mono>
                <span className="ms-serif text-[20px]">{t(r.role)}</span>
              </div>
              <p className="mt-2 text-[15px] leading-snug text-[var(--ink-3)]">
                <span className="ms-mono mr-1.5 text-[12px]">{t({ ru: "сейчас", uz: "hozir" })}</span>
                {t(r.now)}
              </p>
              <p className="mt-1.5 text-[15px] leading-snug">
                <span className="ms-mono mr-1.5 text-[12px] text-[var(--pen)]">my.school</span>
                {t(r.next)}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </Lesson>
  );
}
