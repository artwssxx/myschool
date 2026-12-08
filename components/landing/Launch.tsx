import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { H2, Lead, Lesson, LOGO_HOLES, Mono, PenCircle } from "./kit";

/* ------------------------------------------------------------------ */
/* 5 урок. Запуск — план по неделям на листе в линейку                 */
/* ------------------------------------------------------------------ */

export function Launch({ lang }: { lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  const weeks: { what: L; note?: L; from: L }[] = [
    {
      what: { ru: "Заявка и демо", uz: "Ariza va demo" },
      note: { ru: "Покажем платформу в цветах вашей школы и обсудим, какие модули нужны.", uz: "Platformani maktabingiz ranglarida ko'rsatamiz va qaysi modullar kerakligini kelishamiz." },
      from: { ru: "контакт ответственного", uz: "mas'ul shaxs kontakti" },
    },
    {
      what: { ru: "Дизайн школы", uz: "Maktab dizayni" },
      note: { ru: "Цвета, шрифты, знак и характер — по фирменному стилю. Без отдельной разработки.", uz: "Ranglar, shriftlar, belgi va xarakter — firma uslubi bo'yicha. Alohida dasturlashsiz." },
      from: { ru: "логотип и цвета, если есть", uz: "logotip va ranglar, agar bo'lsa" },
    },
    {
      what: { ru: "Импорт классов и расписания", uz: "Sinflar va jadval importi" },
      note: { ru: "Классы, учителя и расписание — из Excel. Подключение к eMaktab и EMIS — на пилоте.", uz: "Sinflar, o'qituvchilar va jadval — Exceldan. eMaktab va EMIS bilan ulanish — pilotda." },
      from: { ru: "списки классов и расписание", uz: "sinf ro'yxatlari va jadval" },
    },
    {
      what: { ru: "Запуск", uz: "Ishga tushirish" },
      note: {
        ru: `Ученики, учителя и родители входят на адресе школы — школа.${PRODUCT.rootDomain} или ваш домен.`,
        uz: `O'quvchilar, o'qituvchilar va ota-onalar maktab manzilida kiradi — maktab.${PRODUCT.rootDomain} yoki o'z domeningiz.`,
      },
      from: { ru: "разослать родителям адрес и бота", uz: "ota-onalarga manzil va botni yuborish" },
    },
  ];
  return (
    <Lesson id="launch" lang={lang} bell={{ lesson: 5 }} topic={{ ru: "Запуск", uz: "Ishga tushirish" }}>
      <H2 id="launch-h">{t({ ru: "Запуск без IT-отдела — за месяц", uz: "IT bo'limisiz ishga tushirish — bir oyda" })}</H2>
      <Lead className="mt-5 max-w-[680px]">
        {t({
          ru: "Мы размещаем платформу, обновляем её и следим за безопасностью. От школы нужны список классов, расписание и логотип.",
          uz: "Platformani biz joylashtiramiz, yangilaymiz va xavfsizligini kuzatamiz. Maktabdan sinflar ro'yxati, dars jadvali va logotip kerak.",
        })}
      </Lead>

      {/* Лист в линейку с полем: неделя — на полях, дело — в строке. */}
      <div className="ms-sheet relative mt-10 overflow-hidden">
        <div className="ms-margin hidden sm:block" style={{ left: 124 }} aria-hidden="true" />
        <div className="hidden grid-cols-[124px_minmax(0,1fr)_minmax(0,0.55fr)] border-b border-[var(--rule-2)] sm:grid">
          <span />
          <Mono className="px-6 py-2.5">{t({ ru: "что делаем", uz: "nima qilamiz" })}</Mono>
          <Mono className="px-5 py-2.5">{t({ ru: "что нужно от школы", uz: "maktabdan nima kerak" })}</Mono>
        </div>
        <ol>
          {weeks.map((w, i) => (
            <li key={i} className="grid gap-x-0 border-b border-[var(--rule)] px-4 py-4 last:border-b-0 sm:grid-cols-[124px_minmax(0,1fr)_minmax(0,0.55fr)] sm:px-0 sm:py-0">
              <Mono className="!text-[13px] font-semibold !text-[var(--ink)] sm:px-5 sm:py-5">{t({ ru: `Неделя ${i + 1}`, uz: `${i + 1}-hafta` })}</Mono>
              <div className="mt-1 sm:mt-0 sm:px-6 sm:py-5">
                <div className="ms-serif text-[20px] leading-snug sm:text-[21px]">
                  {t(w.what)}
                  {i === 1 && (
                    <span className="relative ml-3 inline-block px-1 align-baseline">
                      <span className="ms-mono text-[13.5px] text-[var(--ink)]">{t({ ru: "1 день", uz: "1 kun" })}</span>
                      <PenCircle className="absolute -inset-x-2.5 -inset-y-2 h-[calc(100%+16px)] w-[calc(100%+20px)]" />
                    </span>
                  )}
                </div>
                {w.note && <p className="mt-1 text-[15px] leading-snug text-[var(--ink-2)]">{t(w.note)}</p>}
              </div>
              <p className="mt-2 text-[14.5px] leading-snug text-[var(--ink-3)] sm:mt-0 sm:border-l sm:border-[var(--rule)] sm:px-5 sm:py-5">
                <span className="ms-mono mr-1.5 text-[12px] sm:hidden">{t({ ru: "от школы:", uz: "maktabdan:" })}</span>
                {t(w.from)}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <p className="mt-6 max-w-[860px] text-[15.5px] leading-relaxed text-[var(--ink-2)]">
        {t({
          ru: "Хостинг, обновления и безопасность — на нас. Новые функции приходят всем школам сразу. Работает в браузере телефона и компьютера — ничего не нужно устанавливать.",
          uz: "Hosting, yangilanishlar va xavfsizlik — bizning zimmamizda. Yangi imkoniyatlar barcha maktablarga birdaniga keladi. Telefon va kompyuter brauzerida ishlaydi — hech narsa o'rnatish shart emas.",
        })}
      </p>
    </Lesson>
  );
}

/* ------------------------------------------------------------------ */
/* 6 урок. Безопасность — светлый лист, нумерованный текст и штамп     */
/* ------------------------------------------------------------------ */

/** Свой штамп «Данные — школе»: не печать и не герб, просто отметка обещания. */
function Stamp({ lang }: { lang: Lang }) {
  const ring = tr(lang, {
    ru: "ДАННЫЕ — ШКОЛЕ · НЕ ПРОДАЁМ · БЕЗ РЕКЛАМЫ · ",
    uz: "MA'LUMOTLAR — MAKTABGA · SOTMAYMIZ · REKLAMASIZ · ",
  });
  return (
    <svg viewBox="0 0 200 200" className="h-auto w-full max-w-[210px] -rotate-[7deg] text-[var(--pen)]" aria-hidden="true">
      <defs>
        <path id="ms-stamp-ring" d="M100 100m-70 0a70 70 0 1 1 140 0a70 70 0 1 1-140 0" />
        <filter id="ms-stamp-ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.1" result="holes" />
          <feComposite in="SourceGraphic" in2="holes" operator="in" />
        </filter>
      </defs>
      <g filter="url(#ms-stamp-ink)" opacity="0.88">
        <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" strokeWidth="3.2" />
        <circle cx="100" cy="100" r="84" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="100" cy="100" r="52" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <text fill="currentColor" fontFamily="var(--f-jetbrains), monospace" fontSize="11.5" fontWeight="700">
          <textPath href="#ms-stamp-ring" textLength="436" lengthAdjust="spacing">
            {ring}
          </textPath>
        </text>
        <g transform="translate(88 70) scale(2)">
          <rect width="12" height="12" fill="currentColor" />
          <path d={LOGO_HOLES} fill="var(--paper)" />
        </g>
        <text x="100" y="118" textAnchor="middle" fill="currentColor" fontFamily="var(--f-ptserif), serif" fontSize="19">
          my.school
        </text>
        <text x="100" y="135" textAnchor="middle" fill="currentColor" fontFamily="var(--f-jetbrains), monospace" fontSize="9" letterSpacing="1">
          TOSHKENT
        </text>
      </g>
    </svg>
  );
}

export function Security({ lang }: { lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  const items: { title: L; text: L }[] = [
    {
      title: { ru: "По закону о персональных данных.", uz: "Shaxsga doir ma'lumotlar to'g'risidagi qonun bo'yicha." },
      text: {
        ru: "Храним данные учеников по закону Республики Узбекистан о персональных данных.",
        uz: "O'quvchilar ma'lumotlarini O'zbekiston Respublikasining shaxsga doir ma'lumotlar to'g'risidagi qonuniga muvofiq saqlaymiz.",
      },
    },
    {
      title: { ru: "Только то, что нужно для учёбы.", uz: "Faqat o'qish uchun keraklisi." },
      text: { ru: "Не собираем ПИНФЛ, паспортные данные и другое, без чего можно учиться.", uz: "JShShIR, pasport ma'lumotlari va o'qish uchun kerak bo'lmagan boshqa narsalarni yig'maymiz." },
    },
    {
      title: { ru: "Доступ по ролям.", uz: "Rollar bo'yicha kirish." },
      text: { ru: "Ученик видит своё, родитель — своего ребёнка, учитель — свои классы.", uz: "O'quvchi — o'zinikini, ota-ona — farzandiniki, o'qituvchi — o'z sinflarini ko'radi." },
    },
    {
      title: { ru: "Защищённое соединение.", uz: "Himoyalangan ulanish." },
      text: { ru: "Все адреса школы работают только по HTTPS.", uz: "Maktabning barcha manzillari faqat HTTPS orqali ishlaydi." },
    },
    {
      title: { ru: "Данные принадлежат школе.", uz: "Ma'lumotlar maktabga tegishli." },
      text: { ru: "Не продаём данные и не показываем рекламу. Выгрузка — по запросу школы.", uz: "Ma'lumotlarni sotmaymiz va reklama ko'rsatmaymiz. Eksport — maktab so'rovi bo'yicha." },
    },
  ];
  return (
    <Lesson id="security" lang={lang} bell={{ lesson: 6 }} topic={{ ru: "Безопасность", uz: "Xavfsizlik" }}>
      <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_200px] xl:gap-14">
        <div className="min-w-0">
          <H2 id="security-h">{t({ ru: "Данные учеников — под защитой", uz: "O'quvchilar ma'lumotlari himoyada" })}</H2>
          <Lead className="mt-5 max-w-[680px]">
            {t({
              ru: "Школа доверяет нам данные детей. Поэтому мы собираем только то, без чего не обойтись в учёбе, и показываем каждому только его часть.",
              uz: "Maktab bizga bolalar ma'lumotlarini ishonib topshiradi. Shuning uchun faqat o'qish uchun zarur narsani yig'amiz va har kimga faqat o'ziga tegishli qismini ko'rsatamiz.",
            })}
          </Lead>
          <ol className="mt-9 gap-10 border-t border-[var(--rule-2)] pt-6 md:columns-2">
            {items.map((it, i) => (
              <li key={i} className="mb-5 flex break-inside-avoid gap-3 text-[16px] leading-relaxed text-[var(--ink-2)]">
                <span className="ms-mono w-5 flex-none pt-[3px] text-[13px] text-[var(--ink-3)]">{i + 1}.</span>
                <span>
                  <b className="font-semibold text-[var(--ink)]">{t(it.title)}</b> {t(it.text)}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="flex justify-center md:justify-start xl:justify-end xl:pt-24">
          <Stamp lang={lang} />
        </div>
      </div>
    </Lesson>
  );
}
