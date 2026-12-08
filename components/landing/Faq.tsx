import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { H2, Lesson } from "./kit";

const QA: { q: L; a: L }[] = [
  {
    q: { ru: "Чем my.school отличается от eMaktab?", uz: "my.school eMaktabdan nimasi bilan farq qiladi?" },
    a: {
      ru: "eMaktab — государственная система учёта, и она одинакова для всех школ. my.school — цифровой кампус для учеников, родителей и учителей в стиле вашей школы: кабинет, журнал, новости, библиотека, поступление. Обязательную отчётность мы не заменяем, а готовим подключение к eMaktab и EMIS, чтобы данные не вводить дважды, — его проверяем на пилоте.",
      uz: "eMaktab — davlat hisob tizimi va u barcha maktablar uchun bir xil. my.school esa maktabingiz uslubidagi o'quvchilar, ota-onalar va o'qituvchilar uchun raqamli kampus: kabinet, jurnal, yangiliklar, kutubxona, oliygohga kirish. Majburiy hisobotni almashtirmaymiz — ma'lumotlarni ikki marta kiritmaslik uchun eMaktab va EMIS bilan ulanishni tayyorlayapmiz, uni pilotda sinaymiz.",
    },
  },
  {
    q: { ru: "Сколько это стоит?", uz: "Bu qancha turadi?" },
    a: {
      ru: "Пилот для первых школ — бесплатно. Дальше — по запросу: стоимость зависит от числа учеников и нужных модулей.",
      uz: "Birinchi maktablar uchun pilot — bepul. Keyin — so'rov bo'yicha: narx o'quvchilar soni va kerakli modullarga bog'liq.",
    },
  },
  {
    q: { ru: "Подойдёт ли государственной школе?", uz: "Davlat maktabiga mos keladimi?" },
    a: {
      ru: "Да. Платформа рассчитана на государственные и частные школы, лицеи и начальные школы. Модули включаются под школу: например, начальной школе раздел поступления не нужен.",
      uz: "Ha. Platforma davlat va xususiy maktablar, litseylar va boshlang'ich maktablar uchun mo'ljallangan. Modullar maktabga moslab yoqiladi: masalan, boshlang'ich maktabga oliygohga kirish bo'limi kerak emas.",
    },
  },
  {
    q: { ru: "Как быстро можно запуститься?", uz: "Qanchalik tez ishga tushirsa bo'ladi?" },
    a: {
      ru: "Дизайн в стиле школы собираем за день. Сроки импорта зависят от того, в каком виде у школы классы и расписание, — обсудим на первом звонке.",
      uz: "Maktab uslubidagi dizaynni bir kunda tayyorlaymiz. Import muddati sinflar va dars jadvali qanday ko'rinishda ekaniga bog'liq — birinchi qo'ng'iroqda kelishamiz.",
    },
  },
  {
    q: { ru: "Можно ли на своём домене?", uz: "O'z domenimizda ishlasa bo'ladimi?" },
    a: {
      ru: `Да. Сразу — на адресе школа.${PRODUCT.rootDomain}, а при желании — на домене школы. Ссылки, логотип и название везде будут ваши.`,
      uz: `Ha. Darhol — maktab.${PRODUCT.rootDomain} manzilida, xohlasangiz — maktab domenida. Havolalar, logotip va nom hamma joyda sizniki bo'ladi.`,
    },
  },
  {
    q: { ru: "Как устроено поступление через UniHelper?", uz: "UniHelper orqali oliygohga kirish qanday ishlaydi?" },
    a: {
      ru: "У 9–11 классов в кабинете появляется раздел «Поступление». Внутри — UniHelper: подбор вузов и грантов за рубежом, пробные SAT и IELTS, проверка эссе и дорожная карта. Раздел оформлен в цветах и с логотипом школы, с пометкой «на платформе UniHelper».",
      uz: "9–11-sinflar kabinetida «Oliygohga kirish» bo'limi paydo bo'ladi. Ichida — UniHelper: xorijdagi universitet va grantlarni tanlash, SAT va IELTS sinovlari, esse tekshiruvi va yo'l xaritasi. Bo'lim maktab ranglari va logotipi bilan, «UniHelper platformasida» belgisi bilan bezatilgan.",
    },
  },
  {
    q: { ru: "На каких языках работает платформа?", uz: "Platforma qaysi tillarda ishlaydi?" },
    a: {
      ru: "На русском и узбекском (латиница). Язык переключается в один клик, у каждого пользователя — свой.",
      uz: "Rus va o'zbek (lotin) tillarida. Til bir bosishda almashtiriladi, har bir foydalanuvchida — o'ziniki.",
    },
  },
  {
    q: { ru: "Есть ли бот и приложение в Telegram?", uz: "Telegramda bot va ilova bormi?" },
    a: {
      ru: "Да. У каждой школы свой бот: расписание, оценки, домашка и вечерняя сводка, а кабинет открывается прямо в Telegram как мини-приложение. Без Telegram всё работает в браузере телефона — устанавливать ничего не нужно.",
      uz: "Ha. Har bir maktabning o'z boti bor: jadval, baholar, uy vazifasi va kechki xulosa, kabinet esa Telegramning o'zida mini-ilova sifatida ochiladi. Telegramsiz hammasi telefon brauzerida ishlaydi — hech narsa o'rnatish shart emas.",
    },
  },
];

export default function Faq({ lang }: { lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  return (
    <Lesson id="faq" lang={lang} bell={{ lesson: 7 }} topic={{ ru: "Вопросы", uz: "Savollar" }}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <H2 id="faq-h">{t({ ru: "Частые вопросы", uz: "Ko'p beriladigan savollar" })}</H2>
        <p className="text-[15.5px] text-[var(--ink-2)] sm:pb-2">
          {t({ ru: "Не нашли ответ? ", uz: "Javob topmadingizmi? " })}
          <a href="#contact" className="ms-link">
            {t({ ru: "Напишите нам", uz: "Bizga yozing" })}
          </a>
        </p>
      </div>
      <div className="mt-8 max-w-[880px] border-t border-[var(--rule-2)]">
        {QA.map((x, i) => (
          <details key={i} className="ms-faq group border-b border-[var(--rule)]" open={i < 3}>
            <summary className="flex min-h-[60px] cursor-pointer items-start justify-between gap-5 py-4">
              <span className="ms-serif text-[19px] font-bold leading-snug sm:text-[20px]">{t(x.q)}</span>
              <span className="ms-faq-sign ms-mono mt-0.5 w-5 flex-none text-center text-[20px] leading-6 text-[var(--ink-3)] group-hover:text-[var(--ink)]" aria-hidden="true" />
            </summary>
            <p className="max-w-[720px] pb-6 text-[16px] leading-relaxed text-[var(--ink-2)] sm:pr-12">{t(x.a)}</p>
          </details>
        ))}
      </div>
    </Lesson>
  );
}
