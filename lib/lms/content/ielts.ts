import type { Course } from "../types";
import { blanksQ, cards, l, matchQ, multiple, numberQ, open, quiz, same, single, text, textQ } from "./build";

// «IELTS Reading: стратегии» — формат экзамена и приёмы для основных типов заданий.
// Тексты для чтения — на английском (как на экзамене), объяснения — на русском и узбекском.

const TFNG = [same("TRUE"), same("FALSE"), same("NOT GIVEN")];

const ARAL = `> **The Aral Sea**
>
> Once the fourth-largest lake in the world, the Aral Sea lies between Uzbekistan and Kazakhstan. In the 1960s, the two rivers that fed it, the Amu Darya and the Syr Darya, were diverted to irrigate cotton fields. Deprived of fresh water, the sea began to shrink. By 2007 it had declined to about 10% of its original size and split into several separate lakes. As the water retreated, salinity rose sharply and most fish species disappeared, destroying a fishing industry that had once employed around 40,000 people. In 2005, Kazakhstan completed the Kokaral Dam, which has helped the North Aral Sea to partially recover.`;

const METRO = `> **The Tashkent Metro**
>
> The Tashkent Metro opened in 1977 and was the first metro system in Central Asia. Its stations are famous for their decoration: each one has its own theme, from cotton to cosmonauts. For many years, taking photographs inside the stations was forbidden, but the ban was lifted in 2018. Since then, the metro has expanded significantly, with new lines including an overground circle line.`;

const SLEEP = `> **A** Scientists have long known that sleep is important for health, but only recently have they understood its role in learning. During deep sleep, the brain replays the experiences of the day and transfers new information from short-term to long-term memory.
>
> **B** Teenagers are particularly affected by this. Their body clocks naturally shift later during adolescence, which means that early school start times can leave many students chronically tired. Some schools that moved their first lesson to 9 a.m. reported better attendance and higher test results.
>
> **C** So what can students do? Experts recommend going to bed at the same time every night, avoiding screens for an hour before sleep, and reviewing difficult material in the evening rather than late at night, so that the brain has time to process it.`;

const PAPER = `> **Samarkand paper**
>
> In the 8th century, paper-making reached Samarkand. According to tradition, Chinese prisoners captured after the Battle of Talas in 751 taught the craft to local artisans. Samarkand paper, made from mulberry bark and cotton, became famous across the Islamic world for its smoothness and durability. From Samarkand, the technology spread to Baghdad, Damascus and eventually Europe.
>
> Today, in the village of Konigil near Samarkand, a workshop has revived the traditional method, and visitors can watch paper being made by hand using water-powered mills.`;

export const ielts: Course = {
  id: "ielts-reading",
  code: "IELTS",
  audienceKind: "secondary",
  visibility: "school",
  inviteCode: "IELTS-R",
  title: l("IELTS Reading: стратегии", "IELTS Reading: strategiyalar"),
  summary: l(
    "Как устроен Reading, как читать быстро (skimming и scanning) и как решать основные типы заданий: True/False/Not Given, Matching headings, Sentence completion. В конце — пробный текст.",
    "Reading qanday tuzilgan, qanday tez o'qish kerak (skimming va scanning) va asosiy topshiriq turlarini qanday yechish: True/False/Not Given, Matching headings, Sentence completion. Oxirida — sinov matni.",
  ),
  subjectIds: ["english"],
  level: "intermediate",
  grades: [9, 10, 11],
  audience: l(
    "Старшеклассникам с английским не ниже B1, которые планируют сдавать IELTS в ближайший год.",
    "Ingliz tili B1 dan past bo'lmagan va yaqin bir yilda IELTS topshirishni rejalashtirayotgan yuqori sinf o'quvchilari uchun.",
  ),
  requirements: [l("Английский на уровне B1 (Intermediate)", "B1 (Intermediate) darajasida ingliz tili")],
  outcomes: [
    l("Знать формат Reading и распределять 60 минут", "Reading formatini bilish va 60 daqiqani taqsimlash"),
    l("Находить ответы приёмами skimming и scanning", "Javoblarni skimming va scanning usullari bilan topish"),
    l("Уверенно различать FALSE и NOT GIVEN", "FALSE va NOT GIVEN ni ishonch bilan farqlash"),
    l("Подбирать заголовки к абзацам и дописывать предложения по тексту", "Abzatslarga sarlavha tanlash va matn bo'yicha gaplarni to'ldirish"),
  ],
  hoursPerWeek: 3,
  weeks: 4,
  authors: [{ subject: ["english"] }, { role: "course_author" }],
  passPct: 65,
  changelog: [
    { version: 1, daysAgo: 120, note: l("Первая версия курса", "Kursning birinchi versiyasi") },
    { version: 2, daysAgo: 21, note: l("Новый пробный текст о самаркандской бумаге", "Samarqand qog'ozi haqida yangi sinov matni") },
  ],
  modules: [
    {
      id: "format",
      title: l("Как устроен Reading", "Reading qanday tuzilgan"),
      lessons: [
        {
          id: "exam-format",
          title: l("Формат экзамена и время", "Imtihon formati va vaqt"),
          minutes: 15,
          blocks: [
            text(
              "fmt-text",
              l(
                `## Reading за 60 минут
- **3 текста** и **40 вопросов**; тексты становятся сложнее к концу.
- **60 минут** на всё. В отличие от Listening, дополнительного времени на перенос ответов в бланк **нет**.
- В Academic — тексты из журналов, книг и научно-популярных статей; в General Training — объявления, инструкции, статьи.
- Орфография важна: ответ с ошибкой не засчитывается.

## Баллы
| Верных ответов (Academic) | Примерный балл |
| --- | --- |
| 23 из 40 | 6.0 |
| 30 из 40 | 7.0 |
| 35 из 40 | 8.0 |

> План времени: 17–18 минут на первый текст, 20 — на второй, 22 — на третий. Не застревайте на одном вопросе дольше минуты.`,
                `## 60 daqiqada Reading
- **3 ta matn** va **40 ta savol**; matnlar oxiriga qarab qiyinlashadi.
- Hammasiga **60 daqiqa**. Listening'dan farqli o'laroq, javoblarni blankaga ko'chirish uchun qo'shimcha vaqt **yo'q**.
- Academic'da — jurnallar, kitoblar va ilmiy-ommabop maqolalardan matnlar; General Training'da — e'lonlar, yo'riqnomalar, maqolalar.
- Imlo muhim: xato yozilgan javob hisoblanmaydi.

## Ballar
| To'g'ri javoblar (Academic) | Taxminiy ball |
| --- | --- |
| 40 dan 23 | 6.0 |
| 40 dan 30 | 7.0 |
| 40 dan 35 | 8.0 |

> Vaqt rejasi: birinchi matnga 17–18 daqiqa, ikkinchisiga 20, uchinchisiga 22. Bitta savolda bir daqiqadan ortiq qolib ketmang.`,
              ),
            ),
            quiz(
              "fmt-quiz",
              l("Формат экзамена", "Imtihon formati"),
              [
                numberQ("fmt-q1", l("Сколько вопросов в Reading?", "Reading'da nechta savol bor?"), 40),
                numberQ("fmt-q2", l("Сколько минут длится Reading?", "Reading necha daqiqa davom etadi?"), 60, 0, { unit: l("мин", "daq") }),
                single(
                  "fmt-q3",
                  l("Есть ли в Reading отдельное время на перенос ответов в бланк?", "Reading'da javoblarni blankaga ko'chirish uchun alohida vaqt bormi?"),
                  [l("Да, 10 минут", "Ha, 10 daqiqa"), l("Да, 2 минуты", "Ha, 2 daqiqa"), l("Нет", "Yo'q")],
                  2,
                ),
                multiple(
                  "fmt-q4",
                  l("Какие из этих заданий встречаются в Reading?", "Bu topshiriqlardan qaysilari Reading'da uchraydi?"),
                  [same("True / False / Not Given"), same("Matching headings"), same("Sentence completion"), l("Эссе на 250 слов", "250 so'zli esse")],
                  [0, 1, 2],
                ),
              ],
              { attempts: 0, showAnswers: "always" },
            ),
          ],
        },
        {
          id: "skim-scan",
          title: l("Skimming и scanning", "Skimming va scanning"),
          minutes: 25,
          blocks: [
            text(
              "ss-text",
              l(
                `## Два способа быстрого чтения
**Skimming** — пробежать текст за 1–2 минуты, чтобы понять общую мысль: заголовок, первое и последнее предложения абзацев.

**Scanning** — искать конкретное: имена, даты, числа, термины. Глаза «сканируют» текст по ключевому слову, не читая всё подряд.

> В вопросах слова часто заменены синонимами: в тексте *shrink*, в вопросе *become smaller*. Ищите смысл, а не точное совпадение.

## Потренируемся
${ARAL}`,
                `## Tez o'qishning ikki usuli
**Skimming** — umumiy fikrni tushunish uchun matnni 1–2 daqiqada ko'zdan kechirish: sarlavha, abzatslarning birinchi va oxirgi gaplari.

**Scanning** — aniq narsani qidirish: ismlar, sanalar, sonlar, atamalar. Ko'z hammasini ketma-ket o'qimasdan, kalit so'z bo'yicha matnni «skanerlaydi».

> Savollarda so'zlar ko'pincha sinonimlar bilan almashtiriladi: matnda *shrink*, savolda *become smaller*. Aynan o'xshashlikni emas, ma'noni qidiring.

## Mashq qilamiz
${ARAL}`,
              ),
            ),
            quiz(
              "ss-quiz",
              l("Scanning: The Aral Sea", "Scanning: The Aral Sea"),
              [
                single(
                  "ss-q1",
                  l("Skimming: о чём текст в целом?", "Skimming: matn umuman nima haqida?"),
                  [
                    same("How cotton is grown in Central Asia"),
                    same("How the Aral Sea shrank and what happened next"),
                    same("The history of fishing in Kazakhstan"),
                  ],
                  1,
                ),
                textQ("ss-q2", l("Scanning: в какое десятилетие реки начали отводить? Напишите, например: 1980s", "Scanning: qaysi o'n yillikda daryolar burib yuborila boshlandi? Masalan: 1980s"), ["1960s", "the 1960s", "1960"], { pattern: "(the\\s+)?1960'?s?" }),
                numberQ("ss-q3", l("Scanning: какую долю (в %) от исходного размера составляло море к 2007 году?", "Scanning: 2007-yilga kelib dengiz dastlabki hajmining necha foizini tashkil qilgan?"), 10, 0, { unit: same("%") }),
                textQ("ss-q4", l("Какое сооружение помогло Северному Аралу? (2–3 слова)", "Shimoliy Orolga qaysi inshoot yordam berdi? (2–3 so'z)"), ["Kokaral Dam", "the Kokaral Dam", "Kokaral"]),
              ],
              { attempts: 2, showAnswers: "end" },
            ),
            cards("ss-cards", l("Слова из текста", "Matndagi so'zlar"), [
              [same("shrink"), l("уменьшаться, сжиматься", "kichraymoq, qisqarmoq")],
              [same("divert"), l("отводить, перенаправлять", "burib yubormoq, yo'naltirmoq")],
              [same("irrigate"), l("орошать", "sug'ormoq")],
              [same("salinity"), l("солёность", "sho'rlanish")],
              [same("recover"), l("восстанавливаться", "tiklanmoq")],
              [same("decline"), l("сокращаться, снижаться", "kamaymoq, pasaymoq")],
            ]),
          ],
        },
      ],
    },
    {
      id: "types",
      title: l("Типы заданий", "Topshiriq turlari"),
      lessons: [
        {
          id: "tfng",
          title: same("True / False / Not Given"),
          minutes: 25,
          blocks: [
            text(
              "tfng-text",
              l(
                `## Три варианта ответа
- **TRUE** — утверждение совпадает с текстом (часто другими словами);
- **FALSE** — текст говорит **противоположное**;
- **NOT GIVEN** — в тексте **нет информации**, чтобы решить.

> Главная ловушка — свои знания. Даже если утверждение верно в жизни, но в тексте этого нет — это NOT GIVEN.

Обращайте внимание на слова *all, some, always, never, only*: одно такое слово меняет ответ.

${METRO}`,
                `## Uchta javob varianti
- **TRUE** — fikr matnga mos keladi (ko'pincha boshqa so'zlar bilan);
- **FALSE** — matnda **teskarisi** aytilgan;
- **NOT GIVEN** — matnda qaror qilish uchun **ma'lumot yo'q**.

> Asosiy tuzoq — o'z bilimingiz. Fikr hayotda to'g'ri bo'lsa ham, matnda bo'lmasa — bu NOT GIVEN.

*all, some, always, never, only* so'zlariga e'tibor bering: bitta shunday so'z javobni o'zgartiradi.

${METRO}`,
              ),
            ),
            quiz(
              "tfng-quiz",
              same("True / False / Not Given"),
              [
                single("tfng-q1", same("The Tashkent Metro was the first metro system in Central Asia."), TFNG, 0),
                single("tfng-q2", same("All metro stations are decorated in the same style."), TFNG, 1, {
                  explain: l("В тексте: у каждой станции своя тема — это противоположно.", "Matnda: har bir bekatning o'z mavzusi bor — bu teskarisi."),
                }),
                single("tfng-q3", same("Taking photos in the metro was allowed before 2018."), TFNG, 1),
                single("tfng-q4", same("The metro carries more passengers than city buses."), TFNG, 2, {
                  explain: l("О пассажирах в тексте ничего нет — NOT GIVEN.", "Matnda yo'lovchilar haqida hech narsa yo'q — NOT GIVEN."),
                }),
              ],
              { attempts: 2, passPct: 75, showAnswers: "end" },
            ),
          ],
        },
        {
          id: "headings",
          title: same("Matching headings"),
          minutes: 25,
          blocks: [
            text(
              "head-text",
              l(
                `## Заголовки к абзацам
1. Сначала прочитайте **все заголовки** и отметьте, чем они отличаются.
2. В абзаце читайте первое и последнее предложения — там обычно главная мысль.
3. Не выбирайте заголовок по одному совпавшему слову: он должен описывать **весь** абзац.

${SLEEP}`,
                `## Abzatslarga sarlavhalar
1. Avval **barcha sarlavhalarni** o'qing va ular nimasi bilan farq qilishini belgilang.
2. Abzatsda birinchi va oxirgi gaplarni o'qing — asosiy fikr odatda o'sha yerda.
3. Sarlavhani bitta mos so'z bo'yicha tanlamang: u **butun** abzatsni tasvirlashi kerak.

${SLEEP}`,
              ),
            ),
            quiz(
              "head-quiz",
              same("Matching headings"),
              [
                matchQ("head-q1", l("Подберите заголовок к каждому абзацу.", "Har bir abzatsga sarlavha tanlang."), [
                  [same("Paragraph A"), same("How sleep helps memory")],
                  [same("Paragraph B"), same("Why teenagers struggle with early mornings")],
                  [same("Paragraph C"), same("Practical advice for better sleep")],
                ]),
                single("head-q2", l("Какое слово в абзаце B означает «долгое время, постоянно»?", "B abzatsdagi qaysi so'z «uzoq vaqt, doimiy» degan ma'noni bildiradi?"), [same("chronically"), same("naturally"), same("particularly")], 0),
              ],
              { attempts: 2, showAnswers: "end" },
            ),
          ],
        },
        {
          id: "completion",
          title: same("Sentence completion"),
          minutes: 20,
          blocks: [
            text(
              "comp-text",
              l(
                `## Допишите предложение
- Смотрите ограничение: *NO MORE THAN TWO WORDS* — не больше двух слов (число записывается цифрами и считается одним словом).
- Слова берутся **из текста** без изменений.
- Проверьте грамматику: предложение с вашим ответом должно читаться правильно.

Используйте текст про сон из прошлого урока.`,
                `## Gapni to'ldiring
- Cheklovga qarang: *NO MORE THAN TWO WORDS* — ikki so'zdan ko'p emas (son raqam bilan yoziladi va bitta so'z hisoblanadi).
- So'zlar **matndan** o'zgarishsiz olinadi.
- Grammatikani tekshiring: javobingiz bilan gap to'g'ri o'qilishi kerak.

O'tgan darsdagi uyqu haqidagi matndan foydalaning.`,
              ),
            ),
            quiz("comp-quiz", same("Sentence completion"), [
              blanksQ(
                "comp-q1",
                l("Заполните пропуски: NO MORE THAN TWO WORDS.", "Bo'sh joylarni to'ldiring: NO MORE THAN TWO WORDS."),
                same("During deep sleep, new information moves to [[1]] memory. Some schools moved the first lesson to [[2]]. Experts advise avoiding [[3]] for an hour before sleep."),
                [{ accept: ["long-term", "long term"] }, { accept: ["9 a.m.", "9 am", "9am"], pattern: "(9|nine)\\s*(a\\.?\\s*m\\.?)?" }, { accept: ["screens"] }],
              ),
            ]),
          ],
        },
      ],
    },
    {
      id: "practice",
      title: l("Практика", "Amaliyot"),
      lessons: [
        {
          id: "mock",
          title: l("Пробный текст", "Sinov matni"),
          minutes: 30,
          blocks: [
            text("mock-text", l(`## Прочитайте текст и ответьте на вопросы\nЗасеките 12 минут — как на экзамене.\n\n${PAPER}`, `## Matnni o'qing va savollarga javob bering\n12 daqiqani belgilang — xuddi imtihondagidek.\n\n${PAPER}`)),
            quiz(
              "mock-quiz",
              l("Пробное задание", "Sinov topshirig'i"),
              [
                single("mock-q1", same("Paper-making reached Samarkand before the 8th century."), TFNG, 1),
                single("mock-q2", same("Samarkand paper was more expensive than Chinese paper."), TFNG, 2),
                numberQ("mock-q3", same("In which year did the Battle of Talas take place?"), 751),
                textQ("mock-q4", same("Besides cotton, what was Samarkand paper made from? (NO MORE THAN TWO WORDS)"), ["mulberry bark"], { pattern: "(the\\s+)?mulberry(\\s+bark)?" }),
                blanksQ("mock-q5", same("Complete the sentence (ONE WORD)."), same("Visitors can watch paper being made by hand using [[1]] mills."), [["water-powered", "water powered"]]),
              ],
              { attempts: 1, passPct: 60, showAnswers: "end", shuffle: false },
            ),
            open(
              "mock-open",
              same("Summary"),
              l(
                "Напишите краткое изложение текста на английском: 3–4 предложения (40–60 слов) своими словами.",
                "Matnning qisqacha bayonini ingliz tilida yozing: o'z so'zlaringiz bilan 3–4 gap (40–60 so'z).",
              ),
              [
                l("Передана главная мысль текста", "Matnning asosiy fikri berilgan"),
                l("Есть 2–3 ключевых факта", "2–3 ta asosiy fakt bor"),
                l("Своими словами, без копирования предложений", "O'z so'zlari bilan, gaplarni ko'chirmasdan"),
                l("Грамматика и орфография", "Grammatika va imlo"),
              ],
              5,
              [
                "Paper-making came to Samarkand in the 8th century, probably from Chinese prisoners. Samarkand paper was made from mulberry bark and cotton and was famous for being smooth and strong. Later the technology moved to Baghdad and Europe. Today a workshop in Konigil makes paper in the old way.",
                "The text is about paper. Samarkand paper is very good. People can visit Konigil.",
                "In 751 after the Battle of Talas Chinese prisoners taught locals to make paper. Samarkand paper became popular in the Islamic world because it was smooth and durable, and the craft spread to Baghdad, Damascus and Europe. Now it is revived in Konigil with water mills.",
              ],
            ),
          ],
        },
      ],
    },
  ],
};
