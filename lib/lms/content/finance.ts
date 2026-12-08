import type { Course } from "../types";
import { cards, l, matchQ, multiple, numberQ, open, quiz, single, text, video } from "./build";

// «Финансовая грамотность» — бюджет, сбережения и проценты, кредиты и защита от мошенников.
// Суммы — в сумах, примеры — из жизни школьника в Ташкенте.

export const finance: Course = {
  id: "money-basics",
  code: "FIN",
  audienceKind: "secondary",
  visibility: "school",
  inviteCode: "FIN-2026",
  title: l("Финансовая грамотность", "Moliyaviy savodxonlik"),
  summary: l(
    "Как вести личный бюджет, копить с помощью процентов, понимать реальную цену кредита и рассрочки и не попасться мошенникам. Задачи — в сумах, на примерах из жизни.",
    "Shaxsiy byudjetni qanday yuritish, foizlar yordamida jamg'arish, kredit va muddatli to'lovning haqiqiy narxini tushunish va firibgarlarga aldanib qolmaslik. Masalalar — so'mda, hayotiy misollarda.",
  ),
  subjectIds: ["tarbiya", "history", "p_math"],
  topic: l("Финансы", "Moliya"),
  icon: "Chart",
  level: "beginner",
  grades: [7, 8, 9, 10, 11],
  audience: l(
    "Всем ученикам 7–11 классов. Курс проходят на классных часах, его можно проходить вместе с родителями.",
    "7–11-sinflarning barcha o'quvchilari uchun. Kurs sinf soatlarida o'tiladi, uni ota-onalar bilan birga o'tish mumkin.",
  ),
  requirements: [l("Уметь считать проценты", "Foizlarni hisoblay olish")],
  outcomes: [
    l("Составлять бюджет на месяц и отличать нужды от желаний", "Bir oylik byudjet tuzish va ehtiyojlarni xohishlardan farqlash"),
    l("Считать простые и сложные проценты", "Oddiy va murakkab foizlarni hisoblash"),
    l("Сравнивать реальную стоимость кредита и рассрочки", "Kredit va muddatli to'lovning haqiqiy narxini taqqoslash"),
    l("Распознавать мошеннические сообщения и звонки", "Firibgarlik xabarlari va qo'ng'iroqlarini aniqlash"),
  ],
  hoursPerWeek: 1,
  weeks: 6,
  authors: [{ curator: true }, { role: "course_author" }],
  passPct: 60,
  changelog: [
    { version: 1, daysAgo: 60, note: l("Первая версия курса", "Kursning birinchi versiyasi") },
    { version: 2, daysAgo: 9, note: l("Обновлён урок о мошенничестве: новые схемы с SMS-кодами", "Firibgarlik haqidagi dars yangilandi: SMS-kodlar bilan yangi sxemalar") },
  ],
  modules: [
    {
      id: "budget",
      title: l("Личный бюджет", "Shaxsiy byudjet"),
      lessons: [
        {
          id: "income-expenses",
          title: l("Доходы и расходы", "Daromad va xarajatlar"),
          minutes: 15,
          blocks: [
            text(
              "inc-text",
              l(
                `## Бюджет — это план
Бюджет показывает, сколько денег приходит (**доходы**) и куда они уходят (**расходы**). Если расходы больше доходов — появляются долги.

### Бюджет ученика на месяц
| Статья | Сумма, сум |
| --- | --- |
| Карманные деньги от родителей | 400 000 |
| Обеды в школе | −180 000 |
| Транспорт (метро и автобус) | −60 000 |
| Мобильная связь | −40 000 |
| Развлечения | −70 000 |
| **Остаток** | **50 000** |

### Нужды и желания
- **Нужды** — без чего не обойтись: еда, проезд, связь для учёбы.
- **Желания** — приятное, но необязательное: новая игра, кофе с друзьями, ещё одни кроссовки.

> Простое правило: записывайте все траты хотя бы две недели. Обычно 10–20% денег уходит «незаметно».`,
                `## Byudjet — bu reja
Byudjet qancha pul kelishini (**daromadlar**) va u qayerga ketishini (**xarajatlar**) ko'rsatadi. Agar xarajatlar daromaddan ko'p bo'lsa — qarzlar paydo bo'ladi.

### O'quvchining bir oylik byudjeti
| Modda | Summa, so'm |
| --- | --- |
| Ota-onadan cho'ntak puli | 400 000 |
| Maktabda tushlik | −180 000 |
| Transport (metro va avtobus) | −60 000 |
| Mobil aloqa | −40 000 |
| Ko'ngilochar | −70 000 |
| **Qoldiq** | **50 000** |

### Ehtiyojlar va xohishlar
- **Ehtiyojlar** — ularsiz bo'lmaydigan narsalar: ovqat, yo'l kira, o'qish uchun aloqa.
- **Xohishlar** — yoqimli, lekin majburiy emas: yangi o'yin, do'stlar bilan qahva, yana bir juft krossovka.

> Oddiy qoida: kamida ikki hafta barcha xarajatlarni yozib boring. Odatda pulning 10–20 foizi «sezilmasdan» ketadi.`,
              ),
            ),
            quiz(
              "inc-quiz",
              l("Считаем бюджет", "Byudjetni hisoblaymiz"),
              [
                numberQ(
                  "inc-q1",
                  l("Карманные деньги — 300 000 сум, обеды — 150 000, проезд — 50 000, связь — 30 000. Сколько остаётся?", "Cho'ntak puli — 300 000 so'm, tushlik — 150 000, yo'l kira — 50 000, aloqa — 30 000. Qancha qoladi?"),
                  70000,
                  0,
                  { unit: l("сум", "so'm") },
                ),
                multiple(
                  "inc-q2",
                  l("Отметьте нужды (а не желания).", "Ehtiyojlarni belgilang (xohishlarni emas)."),
                  [l("Проезд до школы", "Maktabgacha yo'l kira"), l("Новая видеоигра", "Yangi videoo'yin"), l("Обед", "Tushlik"), l("Третья пара кроссовок", "Uchinchi juft krossovka"), l("Тетради к учебному году", "O'quv yili uchun daftarlar")],
                  [0, 2, 4],
                ),
              ],
              { attempts: 0, showAnswers: "always" },
            ),
          ],
        },
        {
          id: "rule-50-30-20",
          title: l("Правило 50/30/20", "50/30/20 qoidasi"),
          minutes: 15,
          blocks: [
            text(
              "rule-text",
              l(
                `## Как делить деньги
Популярное правило для взрослого бюджета:
- **50%** — нужды (жильё, еда, транспорт);
- **30%** — желания;
- **20%** — сбережения и цели.

Например, при доходе 6 000 000 сум в месяц: 3 000 000 — на нужды, 1 800 000 — на желания, 1 200 000 — отложить.

> Откладывайте **в начале** месяца, сразу как пришли деньги, а не «то, что останется» — обычно не остаётся ничего.`,
                `## Pulni qanday taqsimlash
Kattalar byudjeti uchun mashhur qoida:
- **50%** — ehtiyojlar (uy-joy, ovqat, transport);
- **30%** — xohishlar;
- **20%** — jamg'arma va maqsadlar.

Masalan, oyiga 6 000 000 so'm daromad bo'lsa: 3 000 000 — ehtiyojlarga, 1 800 000 — xohishlarga, 1 200 000 — jamg'armaga.

> Pulni oy **boshida**, pul kelishi bilanoq ajrating, «qolganini» emas — odatda hech narsa qolmaydi.`,
              ),
            ),
            quiz("rule-quiz", l("50/30/20", "50/30/20"), [
              numberQ("rule-q1", l("Сколько отложить по правилу 50/30/20 при доходе 2 000 000 сум?", "2 000 000 so'm daromadda 50/30/20 qoidasiga ko'ra qancha jamg'arish kerak?"), 400000, 0, { unit: l("сум", "so'm") }),
              matchQ("rule-q2", l("Отнесите траты к категориям.", "Xarajatlarni toifalarga ajrating."), [
                [l("Оплата квартиры", "Kvartira to'lovi"), l("нужды (50%)", "ehtiyojlar (50%)")],
                [l("Билеты в кино", "Kino chiptalari"), l("желания (30%)", "xohishlar (30%)")],
                [l("Вклад на учёбу", "O'qish uchun omonat"), l("сбережения (20%)", "jamg'arma (20%)")],
              ]),
            ]),
          ],
        },
      ],
    },
    {
      id: "savings",
      title: l("Сбережения и проценты", "Jamg'arma va foizlar"),
      lessons: [
        {
          id: "interest",
          title: l("Простые и сложные проценты", "Oddiy va murakkab foizlar"),
          minutes: 20,
          blocks: [
            text(
              "int-text",
              l(
                `## Простые проценты
Проценты начисляются только на первоначальную сумму:

$S = P · (1 + r · n)$

1 000 000 сум под 20% годовых на 2 года: $1 000 000 · (1 + 0,2 · 2) = 1 400 000$.

## Сложные проценты
Проценты начисляются и на уже полученные проценты («капитализация»):

$S = P · (1 + r)ⁿ$

Те же деньги: $1 000 000 · 1,2² = 1 440 000$ — на 40 000 больше.

> Чем дольше срок, тем заметнее разница: за 10 лет при 20% сложные проценты превращают 1 млн примерно в 6,2 млн, простые — только в 3 млн.`,
                `## Oddiy foizlar
Foizlar faqat boshlang'ich summaga hisoblanadi:

$S = P · (1 + r · n)$

1 000 000 so'm yillik 20% bilan 2 yilga: $1 000 000 · (1 + 0,2 · 2) = 1 400 000$.

## Murakkab foizlar
Foizlar olingan foizlarga ham hisoblanadi («kapitallashuv»):

$S = P · (1 + r)ⁿ$

Xuddi shu pul: $1 000 000 · 1,2² = 1 440 000$ — 40 000 ga ko'p.

> Muddat qancha uzoq bo'lsa, farq shuncha sezilarli: 20% da 10 yilda murakkab foizlar 1 mln ni taxminan 6,2 mln ga aylantiradi, oddiylari esa faqat 3 mln ga.`,
              ),
            ),
            video("int-video", "https://www.youtube.com/watch?v=GtaoP0skPWc", l("Что такое проценты (Khan Academy)", "Foiz nima (Khan Academy)"), 10, l("На английском, с субтитрами.", "Ingliz tilida, subtitrlar bilan.")),
            quiz(
              "int-quiz",
              l("Считаем проценты", "Foizlarni hisoblaymiz"),
              [
                numberQ("int-q1", l("500 000 сум под 10% годовых (простые проценты) на 3 года. Какая сумма будет в конце?", "500 000 so'm yillik 10% (oddiy foiz) bilan 3 yilga. Oxirida qancha bo'ladi?"), 650000, 0, { unit: l("сум", "so'm") }),
                numberQ(
                  "int-q2",
                  l("1 000 000 сум под 20% годовых со сложными процентами на 3 года. Сколько будет на счёте? Ответ — в тысячах сумов, до десятых.", "1 000 000 so'm yillik 20% murakkab foiz bilan 3 yilga. Hisobda qancha bo'ladi? Javob — ming so'mda, o'ndan birgacha."),
                  1728,
                  0.5,
                  { unit: l("тыс. сум", "ming so'm"), points: 2, explain: l("$1 000 000 · 1,2³ = 1 728 000$ сум.", "$1 000 000 · 1,2³ = 1 728 000$ so'm.") },
                ),
                single(
                  "int-q3",
                  l("Где сумма вырастет больше за 5 лет при одинаковой ставке?", "Bir xil stavkada 5 yilda qayerda summa ko'proq o'sadi?"),
                  [l("Простые проценты", "Oddiy foizlar"), l("Сложные проценты", "Murakkab foizlar"), l("Одинаково", "Bir xil")],
                  1,
                ),
              ],
              { attempts: 3, showAnswers: "end" },
            ),
          ],
        },
        {
          id: "inflation",
          title: l("Вклад и инфляция", "Omonat va inflyatsiya"),
          minutes: 15,
          blocks: [
            text(
              "infl-text",
              l(
                `## Почему деньги «дешевеют»
**Инфляция** — рост цен. Если за год цены выросли на 10%, то на ту же сумму можно купить на 10% меньше.

Реальная доходность вклада ≈ ставка вклада − инфляция. Вклад под 20% при инфляции 10% даёт около **10%** реального роста.

Деньги «в тумбочке» под инфляцией только теряют ценность. Банковский вклад защищает от этого, а вклады в банках Узбекистана застрахованы государством.`,
                `## Nega pul «arzonlashadi»
**Inflyatsiya** — narxlarning oshishi. Agar bir yilda narxlar 10% oshgan bo'lsa, xuddi shu summaga 10% kamroq narsa sotib olish mumkin.

Omonatning real daromadi ≈ omonat stavkasi − inflyatsiya. 10% inflyatsiyada 20% li omonat taxminan **10%** real o'sish beradi.

«Tortmadagi» pul inflyatsiya ostida faqat qadrsizlanadi. Bank omonati bundan himoya qiladi, O'zbekiston banklaridagi omonatlar esa davlat tomonidan sug'urtalangan.`,
              ),
            ),
            cards("infl-cards", l("Финансовые термины", "Moliyaviy atamalar"), [
              [l("Инфляция", "Inflyatsiya"), l("рост цен, деньги покупают меньше", "narxlar oshishi, pulga kamroq narsa olinadi")],
              [l("Вклад (депозит)", "Omonat (depozit)"), l("деньги в банке под процент", "bankda foiz bilan saqlanadigan pul")],
              [l("Капитализация", "Kapitallashuv"), l("проценты прибавляются к вкладу", "foizlar omonatga qo'shiladi")],
              [l("Годовая ставка", "Yillik stavka"), l("сколько % банк платит за год", "bank bir yilda necha % to'laydi")],
              [l("Реальная доходность", "Real daromadlilik"), l("ставка минус инфляция", "stavka minus inflyatsiya")],
            ]),
            quiz("infl-quiz", l("Инфляция", "Inflyatsiya"), [
              numberQ("infl-q1", l("Вклад под 18% годовых, инфляция 10%. Примерная реальная доходность, %?", "Omonat yillik 18%, inflyatsiya 10%. Taxminiy real daromadlilik, %?"), 8, 0.5, { unit: l("%", "%") }),
            ]),
          ],
        },
      ],
    },
    {
      id: "safety",
      title: l("Кредиты и безопасность", "Kreditlar va xavfsizlik"),
      lessons: [
        {
          id: "credit",
          title: l("Кредит и рассрочка", "Kredit va muddatli to'lov"),
          minutes: 20,
          blocks: [
            text(
              "cred-text",
              l(
                `## Сколько стоит покупка в долг
Телефон стоит 3 000 000 сум. Магазин предлагает «рассрочку на 12 месяцев по 300 000».

$300 000 · 12 = 3 600 000$ — переплата **600 000 сум**, то есть 20% от цены.

### Перед кредитом спросите себя
- Сколько я переплачу всего — в сумах, а не в «удобных платежах»?
- Есть ли штрафы за просрочку?
- Смогу ли я платить, если доход уменьшится?

> Брать в долг на желания — дорого. Часто выгоднее 4–5 месяцев откладывать и купить без переплаты.`,
                `## Qarzga xarid qancha turadi
Telefon 3 000 000 so'm turadi. Do'kon «12 oyga 300 000 dan muddatli to'lov»ni taklif qiladi.

$300 000 · 12 = 3 600 000$ — ortiqcha to'lov **600 000 so'm**, ya'ni narxning 20 foizi.

### Kredit olishdan oldin o'zingizdan so'rang
- Jami qancha ortiqcha to'layman — «qulay to'lovlar»da emas, so'mda?
- Kechiktirish uchun jarimalar bormi?
- Daromadim kamaysa, to'lay olamanmi?

> Xohishlar uchun qarz olish — qimmat. Ko'pincha 4–5 oy jamg'arib, ortiqcha to'lovsiz sotib olish foydaliroq.`,
              ),
            ),
            quiz("cred-quiz", l("Считаем переплату", "Ortiqcha to'lovni hisoblaymiz"), [
              numberQ("cred-q1", l("Ноутбук стоит 6 000 000 сум, рассрочка — 10 платежей по 720 000. Какова переплата?", "Noutbuk 6 000 000 so'm turadi, muddatli to'lov — 720 000 dan 10 ta to'lov. Ortiqcha to'lov qancha?"), 1200000, 0, { unit: l("сум", "so'm") }),
              single(
                "cred-q2",
                l("Что важнее всего сравнивать между двумя предложениями кредита?", "Ikki kredit taklifi orasida eng muhimi nimani taqqoslash kerak?"),
                [l("Размер ежемесячного платежа", "Oylik to'lov miqdori"), l("Полную сумму выплат", "To'lovlarning to'liq summasi"), l("Цвет банковской карты", "Bank kartasining rangi")],
                1,
              ),
            ]),
          ],
        },
        {
          id: "fraud",
          title: l("Мошенничество: как не попасться", "Firibgarlik: qanday aldanmaslik kerak"),
          minutes: 20,
          blocks: [
            text(
              "fraud-text",
              l(
                `## Признаки мошенников
- просят **код из SMS** или данные карты (срок действия, три цифры на обороте);
- торопят: «карта заблокирована, срочно!», «выигрыш сгорит через час»;
- представляются банком, полицией или «службой безопасности»;
- присылают ссылку на сайт, похожий на настоящий, но с чужим адресом;
- просят перевести деньги «в долг» от имени друга в Telegram.

## Что делать
1. Не сообщайте коды и не переходите по ссылкам.
2. Положите трубку и сами позвоните в банк по номеру на обороте карты.
3. Расскажите родителям; если деньги ушли — сразу звоните в банк, чтобы заблокировать карту.

> Настоящий банк **никогда** не спрашивает код из SMS.`,
                `## Firibgarlar belgilari
- **SMS-kod** yoki karta ma'lumotlarini (amal qilish muddati, orqa tomondagi uchta raqam) so'raydi;
- shoshiltiradi: «karta bloklandi, tezda!», «yutuq bir soatda kuyib ketadi»;
- o'zini bank, militsiya yoki «xavfsizlik xizmati» deb tanishtiradi;
- haqiqiysiga o'xshash, lekin boshqa manzildagi saytga havola yuboradi;
- Telegram'da do'st nomidan «qarzga» pul o'tkazishni so'raydi.

## Nima qilish kerak
1. Kodlarni aytmang va havolalarga o'tmang.
2. Go'shakni qo'ying va bankka o'zingiz karta orqasidagi raqam bo'yicha qo'ng'iroq qiling.
3. Ota-onangizga ayting; agar pul ketgan bo'lsa — kartani bloklash uchun darhol bankka qo'ng'iroq qiling.

> Haqiqiy bank SMS-kodni **hech qachon** so'ramaydi.`,
              ),
            ),
            quiz(
              "fraud-quiz",
              l("Распознай мошенника", "Firibgarni aniqla"),
              [
                multiple(
                  "fraud-q1",
                  l("Какие сообщения — признаки мошенничества?", "Qaysi xabarlar firibgarlik belgisi?"),
                  [
                    l("«Назовите код из SMS, чтобы отменить подозрительную операцию»", "«Shubhali operatsiyani bekor qilish uchun SMS-kodni ayting»"),
                    l("«Ваша зарплата зачислена» без ссылок и просьб", "Havolasiz va iltimossiz «Ish haqingiz tushdi»"),
                    l("«Вы выиграли телефон, оплатите доставку по ссылке»", "«Siz telefon yutib oldingiz, yetkazib berishni havola orqali to'lang»"),
                    l("Друг в Telegram срочно просит 500 000 «до вечера»", "Telegram'dagi do'st shoshilinch «kechgacha» 500 000 so'raydi"),
                  ],
                  [0, 2, 3],
                  { points: 2 },
                ),
                single(
                  "fraud-q2",
                  l("Звонит «сотрудник банка» и говорит, что карту пытаются взломать. Что делать?", "«Bank xodimi» qo'ng'iroq qilib, kartani buzishga urinishyapti deydi. Nima qilish kerak?"),
                  [l("Продиктовать код, чтобы он помог", "Yordam berishi uchun kodni aytish"), l("Положить трубку и позвонить в банк самому", "Go'shakni qo'yib, bankka o'zi qo'ng'iroq qilish"), l("Перевести деньги на «безопасный счёт»", "Pulni «xavfsiz hisob»ga o'tkazish")],
                  1,
                ),
              ],
              { attempts: 2, showAnswers: "end" },
            ),
            open(
              "fraud-open",
              l("Разбор случая", "Vaziyat tahlili"),
              l(
                "Опишите реальную или выдуманную историю мошенничества (звонок, SMS, сообщение в Telegram). Какие признаки выдают мошенника и что нужно было сделать?",
                "Haqiqiy yoki o'ylab topilgan firibgarlik voqeasini tasvirlang (qo'ng'iroq, SMS, Telegram'dagi xabar). Firibgarni qaysi belgilar fosh qiladi va nima qilish kerak edi?",
              ),
              [l("Описана конкретная ситуация", "Aniq vaziyat tasvirlangan"), l("Названы минимум два признака мошенничества", "Firibgarlikning kamida ikki belgisi aytilgan"), l("Правильные действия", "To'g'ri harakatlar")],
              5,
              [
                "Бабушке позвонили и сказали, что её карту блокируют и нужно назвать код из SMS. Признаки: торопили и просили код. Надо было положить трубку и позвонить в банк по номеру на карте.",
                "Mening do'stimga Telegram'da «siz iPhone yutdingiz» degan xabar keldi, havolada karta raqamini so'rashdi. Belgilar: yutuq, havola, karta ma'lumotlari. Hech narsa yozmaslik va xabarni o'chirish kerak.",
                "Мошенники звонят. Нельзя говорить код.",
              ],
            ),
          ],
        },
      ],
    },
  ],
};
