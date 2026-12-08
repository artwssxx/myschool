import { I } from "@/components/icons";
import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { Container, Eyebrow, H2 } from "./kit";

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
    q: { ru: "Будет ли приложение в Telegram?", uz: "Telegramda ilova bo'ladimi?" },
    a: {
      ru: "Да, кабинет появится как мини-приложение в Telegram. А пока он открывается в браузере телефона — устанавливать ничего не нужно.",
      uz: "Ha, kabinet Telegram mini-ilovasi sifatida paydo bo'ladi. Hozircha u telefon brauzerida ochiladi — hech narsa o'rnatish shart emas.",
    },
  },
];

export default function Faq({ lang }: { lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  return (
    <section id="faq" className="scroll-mt-20 py-20 sm:py-28">
      <Container className="grid gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16">
        <div>
          <Eyebrow>{t({ ru: "Вопросы", uz: "Savollar" })}</Eyebrow>
          <H2 className="mt-4">{t({ ru: "Частые вопросы", uz: "Ko'p beriladigan savollar" })}</H2>
          <p className="mt-5 text-[16px] leading-relaxed text-ink-2">
            {t({ ru: "Не нашли ответ? Оставьте заявку — ответим лично.", uz: "Javob topmadingizmi? Ariza qoldiring — shaxsan javob beramiz." })}
          </p>
          <a href="#contact" className="btn btn-sec mt-6">
            {t({ ru: "Задать вопрос", uz: "Savol berish" })}
            <I.ArrowRight size={16} />
          </a>
        </div>
        <div className="border-t border-line">
          {QA.map((x, i) => (
            <details key={i} className="group border-b border-line" open={i === 0}>
              <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-[16.5px] font-extrabold leading-snug sm:text-[17.5px] [&::-webkit-details-marker]:hidden">
                {t(x.q)}
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full border border-line-2 text-ink-2 transition-transform group-open:rotate-180">
                  <I.ChevronDown size={18} />
                </span>
              </summary>
              <p className="max-w-[680px] pb-6 text-[15.5px] sm:pr-12 leading-relaxed text-ink-2">{t(x.a)}</p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
