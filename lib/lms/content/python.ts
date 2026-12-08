import type { Course } from "../types";
import { blanksQ, cards, l, matchQ, multiple, numberQ, open, orderQ, quiz, single, text, textQ, video } from "./build";

// «Python: первые шаги» — переменные, условия, циклы. Задачи «что напечатает программа»,
// порядок строк, пропуски в коде; итог — своя программа на проверку учителю.

export const python: Course = {
  id: "python-start",
  code: "PY",
  audienceKind: "secondary",
  visibility: "school",
  inviteCode: "PY-START",
  title: l("Python: первые шаги", "Python: ilk qadamlar"),
  summary: l(
    "Пишем первые программы на Python: переменные и типы, ввод и вывод, условия и циклы. Много маленьких задач «что выведет программа» и итоговый мини-проект.",
    "Python'da birinchi dasturlarni yozamiz: o'zgaruvchilar va turlar, kiritish va chiqarish, shartlar va sikllar. «Dastur nima chiqaradi» degan ko'plab kichik masalalar va yakuniy mini-loyiha.",
  ),
  subjectIds: ["informatics", "programming"],
  level: "beginner",
  grades: [7, 8, 9, 10, 11],
  audience: l(
    "Тем, кто никогда не программировал или пробовал Scratch. Подходит для 7–11 классов и для подготовки к олимпиаде по информатике первого уровня.",
    "Hech qachon dasturlash bilan shug'ullanmaganlar yoki Scratch'ni sinab ko'rganlar uchun. 7–11-sinflar va informatika bo'yicha birinchi bosqich olimpiadasiga tayyorlanish uchun mos.",
  ),
  requirements: [l("Компьютер или телефон с браузером", "Brauzerli kompyuter yoki telefon"), l("Знание математики на уровне 6 класса", "6-sinf darajasidagi matematika bilimi")],
  outcomes: [
    l("Писать программы с вводом, вычислениями и выводом", "Kiritish, hisoblash va chiqarishga ega dasturlar yozish"),
    l("Понимать типы данных int, float, str, bool", "int, float, str, bool ma'lumot turlarini tushunish"),
    l("Использовать if/elif/else и логические операции", "if/elif/else va mantiqiy amallardan foydalanish"),
    l("Повторять действия циклами for и while", "Amallarni for va while sikllari bilan takrorlash"),
  ],
  hoursPerWeek: 2,
  weeks: 4,
  authors: [{ subject: ["informatics", "programming"] }, { role: "course_author" }],
  passPct: 70,
  changelog: [
    { version: 1, daysAgo: 95, note: l("Первая версия курса", "Kursning birinchi versiyasi") },
    { version: 2, daysAgo: 12, note: l("Новый урок о логических операциях", "Mantiqiy amallar haqida yangi dars") },
  ],
  modules: [
    {
      id: "intro",
      title: l("Знакомство с Python", "Python bilan tanishuv"),
      lessons: [
        {
          id: "first-program",
          title: l("Первая программа", "Birinchi dastur"),
          minutes: 15,
          blocks: [
            text(
              "fp-text",
              l(
                `## Почему Python
Python — один из самых популярных языков: на нём пишут сайты, анализируют данные, обучают нейросети и автоматизируют рутину. Код на Python читается почти как английский текст.

## Первая программа
~~~python
print("Salom, dunyo!")
print(2 + 3)
~~~

Функция \`print\` выводит на экран то, что стоит в скобках. Текст берём в кавычки, числа и выражения — без кавычек: \`print(2 + 3)\` выведет \`5\`, а \`print("2 + 3")\` — строку \`2 + 3\`.

> Где писать код: онлайн-редакторы (например, programiz.com или replit.com), IDLE на компьютере или Pydroid 3 на телефоне.`,
                `## Nega Python
Python — eng mashhur tillardan biri: unda saytlar yaratiladi, ma'lumotlar tahlil qilinadi, neyron tarmoqlar o'qitiladi va zerikarli ishlar avtomatlashtiriladi. Python kodi deyarli inglizcha matn kabi o'qiladi.

## Birinchi dastur
~~~python
print("Salom, dunyo!")
print(2 + 3)
~~~

\`print\` funksiyasi qavs ichidagini ekranga chiqaradi. Matn qo'shtirnoqqa olinadi, sonlar va ifodalar — qo'shtirnoqsiz: \`print(2 + 3)\` \`5\` ni chiqaradi, \`print("2 + 3")\` esa \`2 + 3\` qatorini.

> Kodni qayerda yozish mumkin: onlayn muharrirlar (masalan, programiz.com yoki replit.com), kompyuterda IDLE yoki telefonda Pydroid 3.`,
              ),
            ),
            video("fp-video", "https://www.youtube.com/watch?v=kqtD5dpn9C8", l("Python за час: обзор языка", "Bir soatda Python: tilga umumiy nazar"), 60, l("Видео на английском, включите субтитры. Достаточно посмотреть первые 15 минут.", "Video ingliz tilida, subtitrlarni yoqing. Dastlabki 15 daqiqani ko'rish kifoya.")),
            quiz(
              "fp-quiz",
              l("Что выведет программа?", "Dastur nima chiqaradi?"),
              [
                numberQ("fp-q1", l("Что выведет `print(2 + 3 * 4)`?", "`print(2 + 3 * 4)` nima chiqaradi?"), 14, 0, { explain: l("Сначала умножение: $3 · 4 = 12$, потом $2 + 12 = 14$.", "Avval ko'paytirish: $3 · 4 = 12$, keyin $2 + 12 = 14$.") }),
                single(
                  "fp-q2",
                  l("Что выведет `print(\"7\" + \"3\")`?", "`print(\"7\" + \"3\")` nima chiqaradi?"),
                  [l("10", "10"), l("73", "73"), l("Ошибку", "Xato"), l("7 + 3", "7 + 3")],
                  1,
                  { explain: l("Строки при сложении склеиваются.", "Satrlar qo'shilganda bir-biriga ulanadi.") },
                ),
                textQ("fp-q3", l("Как называется функция, которая выводит текст на экран? Напишите только имя.", "Ekranga matn chiqaradigan funksiya qanday ataladi? Faqat nomini yozing."), ["print", "print()"]),
              ],
              { attempts: 0, showAnswers: "always" },
            ),
          ],
        },
        {
          id: "variables",
          title: l("Переменные и типы", "O'zgaruvchilar va turlar"),
          minutes: 20,
          blocks: [
            text(
              "var-text",
              l(
                `## Переменные
Переменная — это имя для значения. Знак \`=\` означает «положить значение в переменную»:
~~~python
name = "Aziza"
age = 15
height = 1.62
is_student = True
~~~

## Основные типы
| Тип | Пример | Что это |
| --- | --- | --- |
| \`int\` | \`15\` | целое число |
| \`float\` | \`1.62\` | дробное число (через точку) |
| \`str\` | \`"Aziza"\` | строка, текст |
| \`bool\` | \`True\` | логическое: \`True\` или \`False\` |

## Ввод с клавиатуры
\`input()\` всегда возвращает **строку**. Чтобы считать число, преобразуйте его:
~~~python
n = int(input())
print(n * 2)
~~~

> \`7 / 2\` даёт \`3.5\`, \`7 // 2\` — целую часть \`3\`, а \`7 % 2\` — остаток \`1\`.`,
                `## O'zgaruvchilar
O'zgaruvchi — qiymat uchun nom. \`=\` belgisi «qiymatni o'zgaruvchiga joylash» degani:
~~~python
name = "Aziza"
age = 15
height = 1.62
is_student = True
~~~

## Asosiy turlar
| Tur | Misol | Bu nima |
| --- | --- | --- |
| \`int\` | \`15\` | butun son |
| \`float\` | \`1.62\` | kasr son (nuqta bilan) |
| \`str\` | \`"Aziza"\` | satr, matn |
| \`bool\` | \`True\` | mantiqiy: \`True\` yoki \`False\` |

## Klaviaturadan kiritish
\`input()\` har doim **satr** qaytaradi. Sonni o'qish uchun uni o'zgartiring:
~~~python
n = int(input())
print(n * 2)
~~~

> \`7 / 2\` \`3.5\` beradi, \`7 // 2\` — butun qism \`3\`, \`7 % 2\` esa — qoldiq \`1\`.`,
              ),
            ),
            cards("var-cards", l("Операторы Python", "Python operatorlari"), [
              [l("`//`", "`//`"), l("целочисленное деление: `7 // 2 = 3`", "butun bo'lish: `7 // 2 = 3`")],
              [l("`%`", "`%`"), l("остаток от деления: `7 % 2 = 1`", "bo'lishdagi qoldiq: `7 % 2 = 1`")],
              [l("`**`", "`**`"), l("степень: `2 ** 10 = 1024`", "daraja: `2 ** 10 = 1024`")],
              [l("`int(\"42\")`", "`int(\"42\")`"), l("строку в целое число 42", "satrni butun son 42 ga")],
              [l("`str(42)`", "`str(42)`"), l("число в строку \"42\"", "sonni \"42\" satriga")],
              [l("`type(x)`", "`type(x)`"), l("тип значения", "qiymat turi")],
            ]),
            quiz("var-quiz", l("Переменные и типы", "O'zgaruvchilar va turlar"), [
              single("var-q1", l("Какой тип у значения `3.0`?", "`3.0` qiymatining turi qanday?"), [l("int", "int"), l("float", "float"), l("str", "str"), l("bool", "bool")], 1),
              textQ("var-q2", l("Какой тип возвращает `input()`? Напишите название типа.", "`input()` qanday tur qaytaradi? Tur nomini yozing."), ["str", "строка", "satr", "string"]),
              numberQ("var-q3", l("Что выведет `print(17 // 5)`?", "`print(17 // 5)` nima chiqaradi?"), 3),
              numberQ("var-q4", l("Что выведет `print(17 % 5)`?", "`print(17 % 5)` nima chiqaradi?"), 2),
              blanksQ(
                "var-q5",
                l("Допишите программу, которая читает целое число и печатает его квадрат.", "Butun sonni o'qib, uning kvadratini chiqaradigan dasturni to'ldiring."),
                l("n = [[1]](input())\nprint(n [[2]] 2)", "n = [[1]](input())\nprint(n [[2]] 2)"),
                [["int"], ["**"]],
              ),
            ]),
          ],
        },
      ],
    },
    {
      id: "conditions",
      title: l("Условия", "Shartlar"),
      lessons: [
        {
          id: "if-else",
          title: l("if, elif, else", "if, elif, else"),
          minutes: 20,
          blocks: [
            text(
              "if-text",
              l(
                `## Ветвление
~~~python
score = int(input())
if score >= 86:
    print("5")
elif score >= 71:
    print("4")
elif score >= 56:
    print("3")
else:
    print("2")
~~~

- после условия ставим двоеточие \`:\`;
- тело условия сдвигаем на **4 пробела** — по отступам Python понимает, что относится к \`if\`;
- \`elif\` проверяется, только если предыдущие условия ложны;
- \`else\` срабатывает, когда не подошло ничего.

Сравнения: \`==\` (равно), \`!=\` (не равно), \`<\`, \`>\`, \`<=\`, \`>=\`.

> Не путайте \`=\` (присваивание) и \`==\` (сравнение).`,
                `## Tarmoqlanish
~~~python
score = int(input())
if score >= 86:
    print("5")
elif score >= 71:
    print("4")
elif score >= 56:
    print("3")
else:
    print("2")
~~~

- shartdan keyin ikki nuqta \`:\` qo'yiladi;
- shart tanasi **4 ta probel** bilan suriladi — Python chekinishlar orqali nima \`if\` ga tegishli ekanini tushunadi;
- \`elif\` faqat oldingi shartlar yolg'on bo'lsa tekshiriladi;
- \`else\` hech narsa mos kelmaganda ishlaydi.

Taqqoslashlar: \`==\` (teng), \`!=\` (teng emas), \`<\`, \`>\`, \`<=\`, \`>=\`.

> \`=\` (o'zlashtirish) va \`==\` (taqqoslash)ni adashtirmang.`,
              ),
            ),
            quiz(
              "if-quiz",
              l("Условия", "Shartlar"),
              [
                numberQ("if-q1", l("Что выведет программа из урока, если ввести 71?", "Darsdagi dasturga 71 kiritilsa, u nima chiqaradi?"), 4),
                orderQ(
                  "if-q2",
                  l("Соберите программу: прочитать число и сказать, чётное оно или нет.", "Dasturni yig'ing: sonni o'qing va u juft yoki toq ekanini ayting."),
                  [l("`n = int(input())`", "`n = int(input())`"), l("`if n % 2 == 0:`", "`if n % 2 == 0:`"), l("`    print(\"чётное\")`", "`    print(\"juft\")`"), l("`else:`", "`else:`"), l("`    print(\"нечётное\")`", "`    print(\"toq\")`")],
                  { points: 2 },
                ),
                single(
                  "if-q3",
                  l("Что не так в строке `if x = 5:`?", "`if x = 5:` qatorida nima noto'g'ri?"),
                  [l("Нужно `==` вместо `=`", "`=` o'rniga `==` kerak"), l("Нет скобок вокруг условия", "Shart atrofida qavs yo'q"), l("Двоеточие лишнее", "Ikki nuqta ortiqcha")],
                  0,
                ),
              ],
              { attempts: 3, showAnswers: "end" },
            ),
          ],
        },
        {
          id: "logic",
          title: l("Логические операции", "Mantiqiy amallar"),
          minutes: 15,
          blocks: [
            text(
              "logic-text",
              l(
                `## and, or, not
- \`a and b\` — истинно, когда **оба** истинны;
- \`a or b\` — истинно, когда **хотя бы одно** истинно;
- \`not a\` — меняет истину на ложь и наоборот.

~~~python
age = 16
has_ticket = True
if age >= 12 and has_ticket:
    print("Проходите")
~~~

Python умеет и двойные сравнения: \`10 <= x <= 20\` — то же, что \`x >= 10 and x <= 20\`.`,
                `## and, or, not
- \`a and b\` — **ikkalasi** rost bo'lganda rost;
- \`a or b\` — **hech bo'lmaganda bittasi** rost bo'lganda rost;
- \`not a\` — rostni yolg'onga va aksincha o'zgartiradi.

~~~python
age = 16
has_ticket = True
if age >= 12 and has_ticket:
    print("Kiring")
~~~

Python qo'sh taqqoslashni ham biladi: \`10 <= x <= 20\` — \`x >= 10 and x <= 20\` bilan bir xil.`,
              ),
            ),
            quiz("logic-quiz", l("Истина или ложь", "Rost yoki yolg'on"), [
              multiple(
                "logic-q1",
                l("Пусть `x = 7`. Какие выражения истинны (`True`)?", "`x = 7` bo'lsin. Qaysi ifodalar rost (`True`)?"),
                [l("`x > 5 and x < 10`", "`x > 5 and x < 10`"), l("`x % 2 == 0`", "`x % 2 == 0`"), l("`x == 7 or x == 8`", "`x == 7 or x == 8`"), l("`not x > 3`", "`not x > 3`")],
                [0, 2],
              ),
              matchQ("logic-q2", l("Сопоставьте оператор и его смысл.", "Operatorni uning ma'nosi bilan moslang."), [
                [l("`and`", "`and`"), l("оба условия", "ikkala shart")],
                [l("`or`", "`or`"), l("хотя бы одно", "hech bo'lmaganda bittasi")],
                [l("`not`", "`not`"), l("отрицание", "inkor")],
                [l("`!=`", "`!=`"), l("не равно", "teng emas")],
              ]),
            ]),
          ],
        },
      ],
    },
    {
      id: "loops",
      title: l("Циклы", "Sikllar"),
      lessons: [
        {
          id: "for-range",
          title: l("Цикл for и range", "for sikli va range"),
          minutes: 20,
          blocks: [
            text(
              "for-text",
              l(
                `## Повторяем действия
~~~python
for i in range(5):
    print(i)
~~~
Выведет числа \`0 1 2 3 4\` — каждое на своей строке.

- \`range(n)\` — от 0 до n − 1;
- \`range(a, b)\` — от a до b − 1;
- \`range(a, b, step)\` — с шагом: \`range(0, 10, 2)\` даёт \`0 2 4 6 8\`.

### Накопление суммы
~~~python
total = 0
for k in range(1, 101):
    total += k
print(total)  # 5050
~~~`,
                `## Amallarni takrorlaymiz
~~~python
for i in range(5):
    print(i)
~~~
\`0 1 2 3 4\` sonlarini chiqaradi — har biri alohida qatorda.

- \`range(n)\` — 0 dan n − 1 gacha;
- \`range(a, b)\` — a dan b − 1 gacha;
- \`range(a, b, step)\` — qadam bilan: \`range(0, 10, 2)\` natijasi \`0 2 4 6 8\`.

### Yig'indini to'plash
~~~python
total = 0
for k in range(1, 101):
    total += k
print(total)  # 5050
~~~`,
              ),
            ),
            quiz("for-quiz", l("Цикл for", "for sikli"), [
              numberQ("for-q1", l("Чему равно `sum(range(1, 5))`?", "`sum(range(1, 5))` nimaga teng?"), 10, 0, { explain: l("$1 + 2 + 3 + 4 = 10$ — число 5 не входит.", "$1 + 2 + 3 + 4 = 10$ — 5 soni kirmaydi.") }),
              textQ("for-q2", l("Какие числа даёт `range(2, 11, 4)`? Запишите через пробел.", "`range(2, 11, 4)` qaysi sonlarni beradi? Probel bilan yozing."), ["2 6 10"], { pattern: "\\s*2[\\s,]+6[\\s,]+10\\s*" }),
              numberQ("for-q3", l("Сколько раз выполнится тело цикла `for i in range(3, 15):`?", "`for i in range(3, 15):` siklining tanasi necha marta bajariladi?"), 12),
            ]),
          ],
        },
        {
          id: "while-project",
          title: l("Цикл while и мини-проект", "while sikli va mini-loyiha"),
          minutes: 35,
          blocks: [
            text(
              "while-text",
              l(
                `## while — «пока»
\`while\` повторяет тело, пока условие истинно:
~~~python
n = 1
while n < 100:
    n *= 2
print(n)  # 128
~~~

Если условие никогда не станет ложным, программа зациклится. Следите, чтобы переменная в условии менялась внутри цикла.

### Угадай число
~~~python
secret = 37
guess = int(input("Ваш вариант: "))
while guess != secret:
    if guess < secret:
        print("Больше")
    else:
        print("Меньше")
    guess = int(input("Ещё раз: "))
print("Угадали!")
~~~`,
                `## while — «toki»
\`while\` shart rost bo'lgunicha tanani takrorlaydi:
~~~python
n = 1
while n < 100:
    n *= 2
print(n)  # 128
~~~

Agar shart hech qachon yolg'on bo'lmasa, dastur cheksiz siklga tushadi. Shartdagi o'zgaruvchi sikl ichida o'zgarishini kuzating.

### Sonni top
~~~python
secret = 37
guess = int(input("Sizning variantingiz: "))
while guess != secret:
    if guess < secret:
        print("Kattaroq")
    else:
        print("Kichikroq")
    guess = int(input("Yana bir bor: "))
print("Topdingiz!")
~~~`,
              ),
            ),
            quiz(
              "while-quiz",
              l("Итоговый тест", "Yakuniy test"),
              [
                numberQ("while-q1", l("Что выведет первая программа урока, если заменить `n < 100` на `n < 20`?", "Darsdagi birinchi dasturda `n < 100` ni `n < 20` ga almashtirsak, u nima chiqaradi?"), 32),
                single(
                  "while-q2",
                  l("Что произойдёт с `while x > 0: print(x)`, если `x = 3`?", "`x = 3` bo'lsa, `while x > 0: print(x)` bilan nima bo'ladi?"),
                  [l("Выведет 3, 2, 1", "3, 2, 1 ni chiqaradi"), l("Будет печатать 3 бесконечно", "3 ni cheksiz chiqaradi"), l("Ничего не выведет", "Hech narsa chiqarmaydi")],
                  1,
                  { explain: l("`x` внутри цикла не меняется — условие всегда истинно.", "`x` sikl ichida o'zgarmaydi — shart doim rost.") },
                ),
                multiple(
                  "while-q3",
                  l("Какие циклы выполнятся ровно 3 раза?", "Qaysi sikllar aynan 3 marta bajariladi?"),
                  [l("`for i in range(3):`", "`for i in range(3):`"), l("`for i in range(1, 3):`", "`for i in range(1, 3):`"), l("`for i in range(0, 6, 2):`", "`for i in range(0, 6, 2):`"), l("`for c in \"abc\":`", "`for c in \"abc\":`")],
                  [0, 2, 3],
                  { points: 2 },
                ),
              ],
              { attempts: 2, passPct: 70, showAnswers: "end" },
            ),
            open(
              "while-open",
              l("Мини-проект: таблица умножения", "Mini-loyiha: ko'paytirish jadvali"),
              l(
                "Напишите программу: она читает число `n` и выводит таблицу умножения для него от 1 до 10 в формате `n x k = результат`. Вставьте код и коротко объясните, как он работает.",
                "Dastur yozing: u `n` sonini o'qiydi va uning uchun 1 dan 10 gacha ko'paytirish jadvalini `n x k = natija` ko'rinishida chiqaradi. Kodni qo'ying va qanday ishlashini qisqacha tushuntiring.",
              ),
              [l("Программа работает для любого n", "Dastur istalgan n uchun ishlaydi"), l("Используется цикл, а не 10 строк print", "10 ta print emas, sikl ishlatilgan"), l("Понятное объяснение", "Tushunarli izoh")],
              5,
              [
                "n = int(input())\nfor k in range(1, 11):\n    print(n, 'x', k, '=', n * k)\nЦикл идёт по k от 1 до 10 и печатает строку.",
                "n = int(input())\nk = 1\nwhile k <= 10:\n    print(f\"{n} x {k} = {n*k}\")\n    k += 1",
                "print(5*1)\nprint(5*2)\nprint(5*3) ... для 5 работает",
              ],
            ),
          ],
        },
      ],
    },
  ],
};
