import type { Course } from "../types";
import { blanksQ, cards, l, matchQ, numberQ, open, orderQ, quiz, same, single, text, video } from "./build";

// Курсы для начальной школы: простые слова, короткие шаги, много тренировки.

export const timesTables: Course = {
  id: "times-tables",
  code: "MULT",
  audienceKind: "primary",
  visibility: "school",
  inviteCode: "MULT-3",
  title: l("Таблица умножения", "Ko'paytirish jadvali"),
  summary: l(
    "Понимаем, что такое умножение, учим таблицу по частям и узнаём секреты, которые помогают не зубрить: переставляем множители, считаем девятки на пальцах.",
    "Ko'paytirish nimaligini tushunamiz, jadvalni qismlab o'rganamiz va yodlamaslikka yordam beradigan sirlarni bilib olamiz: ko'paytuvchilarning o'rnini almashtiramiz, to'qqizlarni barmoqda sanaymiz.",
  ),
  subjectIds: ["p_math"],
  level: "beginner",
  grades: [2, 3, 4],
  audience: l("Ученикам 2–4 классов. Можно проходить вместе с родителями.", "2–4-sinf o'quvchilari uchun. Ota-onalar bilan birga o'tish mumkin."),
  requirements: [l("Уметь складывать числа до 100", "100 gacha sonlarni qo'sha olish")],
  outcomes: [
    l("Понимать умножение как сложение одинаковых чисел", "Ko'paytirishni bir xil sonlarni qo'shish deb tushunish"),
    l("Быстро умножать на 2, 5, 9 и 10", "2, 5, 9 va 10 ga tez ko'paytirish"),
    l("Знать таблицу умножения до 10 × 10", "10 × 10 gacha ko'paytirish jadvalini bilish"),
  ],
  hoursPerWeek: 1,
  weeks: 4,
  authors: [{ subject: ["p_math"] }],
  passPct: 60,
  changelog: [
    { version: 1, daysAgo: 50, note: l("Первая версия курса", "Kursning birinchi versiyasi") },
    { version: 2, daysAgo: 8, note: l("Добавлены карточки для тренировки", "Mashq uchun kartochkalar qo'shildi") },
  ],
  modules: [
    {
      id: "what",
      title: l("Что такое умножение", "Ko'paytirish nima"),
      lessons: [
        {
          id: "repeated-addition",
          title: l("Умножение — быстрое сложение", "Ko'paytirish — tez qo'shish"),
          minutes: 10,
          blocks: [
            text(
              "ra-text",
              l(
                `## Сколько всего яблок?
На 4 тарелках лежит по 3 яблока. Можно сложить: $3 + 3 + 3 + 3 = 12$.

А можно **умножить**: $3 · 4 = 12$. Читаем: «три умножить на четыре равно двенадцати».

- первое число — **сколько в одной группе** (3 яблока);
- второе — **сколько групп** (4 тарелки);
- ответ — **произведение**.`,
                `## Jami nechta olma?
4 ta likopchada 3 tadan olma bor. Qo'shish mumkin: $3 + 3 + 3 + 3 = 12$.

Yoki **ko'paytirish** mumkin: $3 · 4 = 12$. O'qiymiz: «uchni to'rtga ko'paytirsak, o'n ikki bo'ladi».

- birinchi son — **bitta guruhda nechta** (3 ta olma);
- ikkinchisi — **nechta guruh** (4 ta likopcha);
- javob — **ko'paytma**.`,
              ),
            ),
            quiz(
              "ra-quiz",
              l("Попробуй сам", "O'zing sinab ko'r"),
              [
                numberQ("ra-q1", l("$2 + 2 + 2 + 2 + 2 = 2 · ?$", "$2 + 2 + 2 + 2 + 2 = 2 · ?$"), 5),
                numberQ("ra-q2", l("В 3 коробках по 6 карандашей. Сколько всего карандашей?", "3 ta qutida 6 tadan qalam bor. Jami nechta qalam?"), 18),
                single(
                  "ra-q3",
                  l("Какая запись подходит к «5 + 5 + 5»?", "«5 + 5 + 5» ga qaysi yozuv mos keladi?"),
                  [l("$5 · 3$", "$5 · 3$"), l("$5 + 3$", "$5 + 3$"), l("$3 − 5$", "$3 − 5$")],
                  0,
                ),
              ],
              { attempts: 0, showAnswers: "always", shuffle: false },
            ),
          ],
        },
        {
          id: "by-2-5-10",
          title: l("Умножаем на 2, 5 и 10", "2, 5 va 10 ga ko'paytiramiz"),
          minutes: 15,
          blocks: [
            text(
              "easy-text",
              l(
                `## Самые лёгкие столбики
- **На 2** — это удвоить число: $7 · 2 = 7 + 7 = 14$.
- **На 10** — припиши ноль: $6 · 10 = 60$.
- **На 5** — половина от умножения на 10: $8 · 10 = 80$, половина — $40$. Значит, $8 · 5 = 40$.

> Ответы при умножении на 5 всегда заканчиваются на 0 или 5.`,
                `## Eng oson ustunlar
- **2 ga** — sonni ikki marta oshirish: $7 · 2 = 7 + 7 = 14$.
- **10 ga** — oxiriga nol qo'sh: $6 · 10 = 60$.
- **5 ga** — 10 ga ko'paytirishning yarmi: $8 · 10 = 80$, yarmi — $40$. Demak, $8 · 5 = 40$.

> 5 ga ko'paytirganda javoblar doim 0 yoki 5 bilan tugaydi.`,
              ),
            ),
            cards("easy-cards", l("Повторяем", "Takrorlaymiz"), [
              [same("2 · 7"), same("14")],
              [same("5 · 6"), same("30")],
              [same("10 · 4"), same("40")],
              [same("5 · 9"), same("45")],
              [same("2 · 8"), same("16")],
              [same("5 · 7"), same("35")],
            ]),
            quiz("easy-quiz", l("Тренировка", "Mashq"), [
              numberQ("easy-q1", same("$9 · 2$"), 18),
              numberQ("easy-q2", same("$7 · 10$"), 70),
              numberQ("easy-q3", same("$6 · 5$"), 30),
              numberQ("easy-q4", l("У звезды 5 лучей. Сколько лучей у 8 звёзд?", "Yulduzning 5 ta nuri bor. 8 ta yulduzning nechta nuri bor?"), 40),
            ], { attempts: 0, showAnswers: "always" }),
          ],
        },
      ],
    },
    {
      id: "secrets",
      title: l("Секреты таблицы", "Jadval sirlari"),
      lessons: [
        {
          id: "swap",
          title: l("От перестановки не меняется", "O'rin almashtirishdan o'zgarmaydi"),
          minutes: 10,
          blocks: [
            text(
              "swap-text",
              l(
                `## Переставь множители
$3 · 7 = 21$ и $7 · 3 = 21$. Ряды из 3 яблок по 7 штук — это то же самое, что 7 рядов по 3.

Это значит, что учить нужно **вдвое меньше**: если знаешь $4 · 9$, то знаешь и $9 · 4$.`,
                `## Ko'paytuvchilarning o'rnini almashtir
$3 · 7 = 21$ va $7 · 3 = 21$. 7 tadan 3 qator olma — bu 3 tadan 7 qator bilan bir xil.

Demak, **ikki baravar kam** yodlash kerak: $4 · 9$ ni bilsang, $9 · 4$ ni ham bilasan.`,
              ),
            ),
            quiz("swap-quiz", l("Найди пару", "Juftini top"), [
              matchQ("swap-q1", l("Соедини примеры с одинаковым ответом.", "Javobi bir xil misollarni ulang."), [
                [same("$3 · 8$"), same("$8 · 3$")],
                [same("$6 · 4$"), same("$4 · 6$")],
                [same("$9 · 2$"), same("$2 · 9$")],
              ]),
              numberQ("swap-q2", l("Если $6 · 7 = 42$, то $7 · 6 = ?$", "Agar $6 · 7 = 42$ bo'lsa, $7 · 6 = ?$"), 42),
            ]),
          ],
        },
        {
          id: "nines",
          title: l("Девятки на пальцах", "Barmoqdagi to'qqizlar"),
          minutes: 15,
          blocks: [
            text(
              "nine-text",
              l(
                `## Фокус с пальцами
Положи обе руки перед собой. Чтобы умножить 9 на число, **загни палец с этим номером** (считая слева).
- пальцы **слева** от загнутого — десятки;
- пальцы **справа** — единицы.

$9 · 4$: загибаем 4-й палец. Слева 3 пальца, справа 6. Ответ — $36$.

> Ещё секрет: в ответах таблицы на 9 сумма цифр всегда 9: $18$, $27$, $36$, $45$…`,
                `## Barmoqlar bilan fokus
Ikkala qo'lingni oldingga qo'y. 9 ni songa ko'paytirish uchun **shu raqamdagi barmoqni buk** (chapdan sanab).
- bukilgan barmoqdan **chapdagi** barmoqlar — o'nliklar;
- **o'ngdagilar** — birliklar.

$9 · 4$: 4-barmoqni bukamiz. Chapda 3 ta barmoq, o'ngda 6 ta. Javob — $36$.

> Yana bir sir: 9 ga ko'paytirish jadvali javoblarida raqamlar yig'indisi doim 9: $18$, $27$, $36$, $45$…`,
              ),
            ),
            quiz("nine-quiz", l("Девятки", "To'qqizlar"), [
              numberQ("nine-q1", same("$9 · 6$"), 54),
              numberQ("nine-q2", same("$9 · 8$"), 72),
              single("nine-q3", l("Какой палец загнуть для $9 · 7$?", "$9 · 7$ uchun qaysi barmoqni bukish kerak?"), [l("7-й", "7-chi"), l("9-й", "9-chi"), l("2-й", "2-chi")], 0),
            ]),
          ],
        },
        {
          id: "training",
          title: l("Большая тренировка", "Katta mashq"),
          minutes: 20,
          blocks: [
            quiz(
              "train-quiz",
              l("Проверь себя", "O'zingni tekshir"),
              [
                numberQ("train-q1", same("$6 · 7$"), 42),
                numberQ("train-q2", same("$8 · 6$"), 48),
                numberQ("train-q3", same("$7 · 8$"), 56),
                orderQ("train-q4", l("Расставь от меньшего к большему.", "Kichigidan kattasiga qarab joylashtir."), [same("$3 · 4$"), same("$5 · 3$"), same("$4 · 6$"), same("$7 · 5$")]),
                blanksQ("train-q5", l("Вставь пропущенные числа.", "Tushib qolgan sonlarni qo'y."), same("$4 · [[1]] = 28$,   $[[2]] · 9 = 81$"), [["7"], ["9"]]),
              ],
              { attempts: 3, passPct: 70, showAnswers: "end" },
            ),
            open(
              "train-open",
              l("Задача из жизни", "Hayotiy masala"),
              l("Придумай задачу на умножение про свою семью или класс и реши её. Например: «В классе 4 ряда парт, в каждом по 6 парт…»", "Oilang yoki sinfing haqida ko'paytirishga masala o'ylab top va uni yech. Masalan: «Sinfda 4 qator parta bor, har birida 6 tadan…»"),
              [l("Задача понятная", "Masala tushunarli"), l("Решение верное", "Yechim to'g'ri")],
              3,
              ["У нас дома 3 кошки, у каждой 4 лапы. 3 · 4 = 12 лап.", "Sinfda 5 qator, har birida 4 ta parta. 5 · 4 = 20 parta.", "У меня 2 брата и у каждого 5 машинок, всего 10."],
            ),
          ],
        },
      ],
    },
  ],
};

export const readEnglish: Course = {
  id: "read-english",
  code: "ENG",
  audienceKind: "primary",
  visibility: "school",
  inviteCode: "ABC-READ",
  title: l("Читаем по-английски", "Inglizcha o'qiymiz"),
  summary: l(
    "Учимся читать по-английски через звуки букв (phonics): короткие слова, первые фразы и маленький рассказ. Песня, карточки и весёлые задания.",
    "Ingliz tilida harflar tovushlari (phonics) orqali o'qishni o'rganamiz: qisqa so'zlar, birinchi iboralar va kichik hikoya. Qo'shiq, kartochkalar va qiziqarli topshiriqlar.",
  ),
  subjectIds: ["p_english"],
  level: "beginner",
  grades: [1, 2, 3, 4],
  audience: l("Ученикам 1–4 классов, которые знают английский алфавит.", "Ingliz alifbosini biladigan 1–4-sinf o'quvchilari uchun."),
  requirements: [l("Знать английские буквы", "Ingliz harflarini bilish")],
  outcomes: [
    l("Знать звуки букв A–F", "A–F harflarining tovushlarini bilish"),
    l("Читать короткие слова: cat, dog, sun", "Qisqa so'zlarni o'qish: cat, dog, sun"),
    l("Читать и понимать простые предложения", "Oddiy gaplarni o'qish va tushunish"),
  ],
  hoursPerWeek: 1,
  weeks: 4,
  authors: [{ subject: ["p_english"] }, { role: "course_author" }],
  passPct: 60,
  changelog: [{ version: 1, daysAgo: 35, note: l("Первая версия курса", "Kursning birinchi versiyasi") }],
  modules: [
    {
      id: "sounds",
      title: l("Буквы и звуки", "Harflar va tovushlar"),
      lessons: [
        {
          id: "letters-a-f",
          title: l("Звуки букв A–F", "A–F harflari tovushlari"),
          minutes: 10,
          blocks: [
            text(
              "af-text",
              l(
                `## Буква и её звук
У каждой буквы есть **имя** и **звук**. Буква *B* называется «би», а звучит как [б]: **b**all, **b**ag.

| Буква | Звук | Слово |
| --- | --- | --- |
| A a | [э] | **a**pple — яблоко |
| B b | [б] | **b**all — мяч |
| C c | [к] | **c**at — кошка |
| D d | [д] | **d**og — собака |
| E e | [е] | **e**gg — яйцо |
| F f | [ф] | **f**ish — рыба |`,
                `## Harf va uning tovushi
Har bir harfning **nomi** va **tovushi** bor. *B* harfi «bi» deb ataladi, lekin [b] kabi eshitiladi: **b**all, **b**ag.

| Harf | Tovush | So'z |
| --- | --- | --- |
| A a | [e] | **a**pple — olma |
| B b | [b] | **b**all — to'p |
| C c | [k] | **c**at — mushuk |
| D d | [d] | **d**og — it |
| E e | [e] | **e**gg — tuxum |
| F f | [f] | **f**ish — baliq |`,
              ),
            ),
            video("af-video", "https://www.youtube.com/watch?v=hq3yfQnllfQ", l("Песенка про звуки букв", "Harflar tovushlari haqida qo'shiq"), 4, l("Пой вместе с песней и показывай на картинки.", "Qo'shiq bilan birga kuyla va rasmlarni ko'rsat.")),
            quiz(
              "af-quiz",
              l("Какой звук?", "Qaysi tovush?"),
              [
                single("af-q1", l("Какое слово начинается со звука [б]?", "Qaysi so'z [b] tovushi bilan boshlanadi?"), [same("cat"), same("ball"), same("dog")], 1),
                single("af-q2", l("С какой буквы начинается слово *fish*?", "*fish* so'zi qaysi harf bilan boshlanadi?"), [same("F"), same("E"), same("D")], 0),
                matchQ("af-q3", l("Соедини слово и перевод.", "So'zni tarjimasi bilan ula."), [
                  [same("apple"), l("яблоко", "olma")],
                  [same("egg"), l("яйцо", "tuxum")],
                  [same("dog"), l("собака", "it")],
                ]),
              ],
              { attempts: 0, showAnswers: "always" },
            ),
          ],
        },
        {
          id: "cvc",
          title: l("Короткие слова", "Qisqa so'zlar"),
          minutes: 15,
          blocks: [
            text(
              "cvc-text",
              l(
                `## Сливаем звуки
Короткое слово читаем по звукам и соединяем их:

**c – a – t** → **cat** (кошка)

**s – u – n** → **sun** (солнце)

**p – i – g** → **pig** (поросёнок)

> Сначала скажи каждый звук медленно, потом быстрее — и получится слово.`,
                `## Tovushlarni qo'shamiz
Qisqa so'zni tovushlar bo'yicha o'qib, ularni qo'shamiz:

**c – a – t** → **cat** (mushuk)

**s – u – n** → **sun** (quyosh)

**p – i – g** → **pig** (cho'chqa bolasi)

> Avval har bir tovushni sekin ayt, keyin tezroq — va so'z hosil bo'ladi.`,
              ),
            ),
            cards("cvc-cards", l("Читаем слова", "So'zlarni o'qiymiz"), [
              [same("cat"), l("кошка", "mushuk")],
              [same("sun"), l("солнце", "quyosh")],
              [same("pig"), l("поросёнок", "cho'chqa bolasi")],
              [same("bed"), l("кровать", "karavot")],
              [same("hat"), l("шляпа", "shlyapa")],
              [same("box"), l("коробка", "quti")],
            ]),
            quiz("cvc-quiz", l("Собери слово", "So'zni yig'"), [
              orderQ("cvc-q1", l("Расставь буквы, чтобы получилось *sun*.", "*sun* hosil bo'lishi uchun harflarni joylashtir."), [same("s"), same("u"), same("n")]),
              single("cvc-q2", l("Что значит *hat*?", "*hat* nimani bildiradi?"), [l("шляпа", "shlyapa"), l("кошка", "mushuk"), l("кровать", "karavot")], 0),
            ]),
          ],
        },
      ],
    },
    {
      id: "sentences",
      title: l("Первые предложения", "Birinchi gaplar"),
      lessons: [
        {
          id: "i-can-see",
          title: same("I can see…"),
          minutes: 15,
          blocks: [
            text(
              "see-text",
              l(
                `## Слова, которые надо узнавать сразу
Некоторые слова встречаются очень часто: **I** (я), **can** (могу), **see** (вижу), **a** (один, какой-то), **the**.

- I can see a cat. — Я вижу кошку.
- I can see a red ball. — Я вижу красный мяч.
- I can see the sun. — Я вижу солнце.`,
                `## Darhol tanish kerak bo'lgan so'zlar
Ba'zi so'zlar juda ko'p uchraydi: **I** (men), **can** (olaman), **see** (ko'raman), **a** (bitta, qandaydir), **the**.

- I can see a cat. — Men mushukni ko'ryapman.
- I can see a red ball. — Men qizil to'pni ko'ryapman.
- I can see the sun. — Men quyoshni ko'ryapman.`,
              ),
            ),
            quiz("see-quiz", l("Допиши", "To'ldir"), [
              blanksQ("see-q1", l("Вставь пропущенное слово.", "Tushib qolgan so'zni qo'y."), same("I [[1]] see a dog."), [["can"]]),
              orderQ("see-q2", l("Составь предложение.", "Gap tuz."), [same("I"), same("can"), same("see"), same("a"), same("pig.")]),
            ]),
          ],
        },
        {
          id: "story",
          title: l("Мой первый рассказ", "Mening birinchi hikoyam"),
          minutes: 15,
          blocks: [
            text(
              "story-text",
              l(
                `## Прочитай рассказ
> **My cat**
>
> I have a cat. The cat is big and red. My cat can run. My cat can jump. It can sit on the bed. I like my cat!

Новые слова: *have* — иметь, *big* — большой, *run* — бегать, *jump* — прыгать, *sit* — сидеть, *like* — нравиться.`,
                `## Hikoyani o'qi
> **My cat**
>
> I have a cat. The cat is big and red. My cat can run. My cat can jump. It can sit on the bed. I like my cat!

Yangi so'zlar: *have* — ega bo'lmoq, *big* — katta, *run* — yugurmoq, *jump* — sakramoq, *sit* — o'tirmoq, *like* — yoqmoq.`,
              ),
            ),
            quiz(
              "story-quiz",
              l("Понял ли ты рассказ?", "Hikoyani tushundingmi?"),
              [
                single("story-q1", l("Какого цвета кошка?", "Mushuk qanday rangda?"), [same("red"), same("black"), same("white")], 0),
                single("story-q2", l("Где может сидеть кошка?", "Mushuk qayerda o'tira oladi?"), [same("on the bed"), same("in the box"), same("on the sun")], 0),
                single("story-q3", l("Что кошка НЕ умеет делать в рассказе?", "Hikoyada mushuk nimani qila OLMAYDI?"), [same("run"), same("jump"), same("swim")], 2),
              ],
              { attempts: 2, showAnswers: "end" },
            ),
          ],
        },
      ],
    },
  ],
};
