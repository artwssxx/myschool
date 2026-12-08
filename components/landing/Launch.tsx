import { I } from "@/components/icons";
import { PRODUCT, PRODUCT_THEME } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { Container, Eyebrow, H2, Lead, Themed } from "./kit";

type Icon = (p: { size?: number }) => React.ReactNode;

/* ------------------------------------------------------------------ */
/* Как проходит запуск                                                  */
/* ------------------------------------------------------------------ */

export function Launch({ lang }: { lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  const steps: { title: L; text: L; badge?: L }[] = [
    {
      title: { ru: "Заявка", uz: "Ariza" },
      text: {
        ru: "Свяжемся, покажем демо и обсудим, какие модули нужны вашей школе.",
        uz: "Bog'lanamiz, demoni ko'rsatamiz va maktabingizga qaysi modullar kerakligini kelishamiz.",
      },
    },
    {
      title: { ru: "Дизайн школы", uz: "Maktab dizayni" },
      badge: { ru: "1 день", uz: "1 kun" },
      text: {
        ru: "Цвета, шрифты, логотип и характер — по фирменному стилю школы. Без отдельной разработки.",
        uz: "Ranglar, shriftlar, logotip va xarakter — maktabning firma uslubi bo'yicha. Alohida dasturlashsiz.",
      },
    },
    {
      title: { ru: "Импорт классов и расписания", uz: "Sinflar va jadval importi" },
      text: {
        ru: "Переносим классы, учителей и расписание из Excel. Подключение к eMaktab и EMIS — на пилоте.",
        uz: "Sinflar, o'qituvchilar va dars jadvalini Exceldan ko'chiramiz. eMaktab va EMIS bilan ulanish — pilotda.",
      },
    },
    {
      title: { ru: "Запуск", uz: "Ishga tushirish" },
      text: {
        ru: `Ученики, учителя и родители входят на адресе школы — школа.${PRODUCT.rootDomain} или на вашем домене.`,
        uz: `O'quvchilar, o'qituvchilar va ota-onalar maktab manzilida kiradi — maktab.${PRODUCT.rootDomain} yoki o'z domeningizda.`,
      },
    },
  ];
  const perks: { icon: Icon; text: L }[] = [
    { icon: I.Layers, text: { ru: "Хостинг, обновления и безопасность — на нас", uz: "Hosting, yangilanishlar va xavfsizlik — bizning zimmamizda" } },
    { icon: I.Sparkles, text: { ru: "Новые функции приходят всем школам сразу", uz: "Yangi imkoniyatlar barcha maktablarga birdaniga keladi" } },
    { icon: I.Globe, text: { ru: "Работает в браузере — ничего не нужно устанавливать", uz: "Brauzerda ishlaydi — hech narsa o'rnatish shart emas" } },
  ];
  return (
    <section id="launch" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:items-end lg:gap-16">
          <div>
            <Eyebrow>{t({ ru: "Запуск", uz: "Ishga tushirish" })}</Eyebrow>
            <H2 className="mt-4">{t({ ru: "Запуск без IT-отдела", uz: "IT bo'limisiz ishga tushirish" })}</H2>
          </div>
          <Lead>
            {t({
              ru: "Мы размещаем платформу, обновляем её и следим за безопасностью. От школы нужны список классов, расписание и логотип.",
              uz: "Platformani biz joylashtiramiz, yangilaymiz va xavfsizligini kuzatamiz. Maktabdan sinflar ro'yxati, dars jadvali va logotip kerak.",
            })}
          </Lead>
        </div>

        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          {steps.map((s, i) => (
            <li
              key={i}
              className="relative flex flex-col gap-3 rounded-card border border-line bg-surface p-5 lg:rounded-none lg:border-0 lg:border-t-2 lg:border-ink lg:bg-transparent lg:px-0 lg:pr-8 lg:pt-6"
            >
              <div className="flex items-center gap-3">
                <span className="h-display text-[40px] leading-none text-pri-text tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                {s.badge && <span className="chip bg-acc text-acc-ink">{t(s.badge)}</span>}
              </div>
              <h3 className="h-display text-[19px] leading-snug">{t(s.title)}</h3>
              <p className="text-[15px] leading-relaxed text-ink-2">{t(s.text)}</p>
            </li>
          ))}
        </ol>

        <ul className="mt-10 grid gap-3 rounded-card bg-surface-2 p-4 sm:grid-cols-3 sm:gap-4 sm:p-5">
          {perks.map((p, i) => (
            <li key={i} className="flex items-center gap-3 text-[14.5px] font-semibold text-ink-2">
              <span className="flex h-9 w-9 flex-none items-center justify-center rounded-chip bg-surface text-pri-text">
                <p.icon size={17} />
              </span>
              {t(p.text)}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Безопасность и данные — тёмная полоса в теме продукта               */
/* ------------------------------------------------------------------ */

export function Security({ lang }: { lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  const items: { icon: Icon; title: L; text: L }[] = [
    {
      icon: I.Lock,
      title: { ru: "По закону о персональных данных", uz: "Shaxsga doir ma'lumotlar to'g'risidagi qonun bo'yicha" },
      text: {
        ru: "Храним данные учеников по закону Республики Узбекистан о персональных данных.",
        uz: "O'quvchilar ma'lumotlarini O'zbekiston Respublikasining shaxsga doir ma'lumotlar to'g'risidagi qonuniga muvofiq saqlaymiz.",
      },
    },
    {
      icon: I.Shield,
      title: { ru: "Только то, что нужно для учёбы", uz: "Faqat o'qish uchun keraklisi" },
      text: {
        ru: "Не собираем ПИНФЛ, паспортные данные и другое, без чего можно учиться.",
        uz: "JShShIR, pasport ma'lumotlari va o'qish uchun kerak bo'lmagan boshqa narsalarni yig'maymiz.",
      },
    },
    {
      icon: I.Users,
      title: { ru: "Доступ по ролям", uz: "Rollar bo'yicha kirish" },
      text: {
        ru: "Ученик видит своё, родитель — своего ребёнка, учитель — свои классы.",
        uz: "O'quvchi — o'zinikini, ota-ona — farzandiniki, o'qituvchi — o'z sinflarini ko'radi.",
      },
    },
    {
      icon: I.Globe,
      title: { ru: "Защищённое соединение", uz: "Himoyalangan ulanish" },
      text: { ru: "Все адреса школы работают только по HTTPS.", uz: "Maktabning barcha manzillari faqat HTTPS orqali ishlaydi." },
    },
    {
      icon: I.Layers,
      title: { ru: "Данные принадлежат школе", uz: "Ma'lumotlar maktabga tegishli" },
      text: {
        ru: "Не продаём данные и не показываем рекламу. Выгрузка — по запросу школы.",
        uz: "Ma'lumotlarni sotmaymiz va reklama ko'rsatmaymiz. Eksport — maktab so'rovi bo'yicha.",
      },
    },
  ];
  return (
    <section id="security" className="scroll-mt-20">
      <Themed theme={PRODUCT_THEME} scheme="dark" className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
            maskImage: "radial-gradient(ellipse 70% 90% at 100% 0%, black, transparent 70%)",
            WebkitMaskImage: "radial-gradient(ellipse 70% 90% at 100% 0%, black, transparent 70%)",
          }}
          aria-hidden="true"
        >
          <div className="pat-girih absolute inset-0" />
        </div>
        <Container className="relative grid gap-12 py-20 sm:py-28 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div>
            <Eyebrow>{t({ ru: "Безопасность", uz: "Xavfsizlik" })}</Eyebrow>
            <H2 className="mt-4">{t({ ru: "Данные учеников — под защитой", uz: "O'quvchilar ma'lumotlari himoyada" })}</H2>
            <Lead className="mt-5">
              {t({
                ru: "Школа доверяет нам данные детей. Поэтому мы собираем только то, без чего не обойтись в учёбе, и показываем каждому только его часть.",
                uz: "Maktab bizga bolalar ma'lumotlarini ishonib topshiradi. Shuning uchun faqat o'qish uchun zarur narsani yig'amiz va har kimga faqat o'ziga tegishli qismini ko'rsatamiz.",
              })}
            </Lead>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-card bg-line sm:grid-cols-2">
            {items.map((it, i) => (
              <li key={i} className={`flex gap-4 bg-surface p-5 sm:p-6 ${i === items.length - 1 ? "sm:col-span-2" : ""}`}>
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-chip bg-pri-soft text-pri-text">
                  <it.icon size={19} />
                </span>
                <div className="min-w-0">
                  <div className="text-[16px] font-extrabold leading-snug">{t(it.title)}</div>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">{t(it.text)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </Themed>
    </section>
  );
}
