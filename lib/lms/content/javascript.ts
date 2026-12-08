import type { Course } from "../types";
import { cards, code, l, numberQ, orderQ, quiz, single, text, video } from "./build";

// «JavaScript: функции и массивы» — курс по коду приглашения (кружок программирования).
// Задачи с кодом проверяются тестами в браузере ученика (Web Worker с таймаутом).

export const javascript: Course = {
  id: "js-functions",
  code: "JS",
  audienceKind: "secondary",
  visibility: "invite",
  inviteCode: "JS-OLYMP",
  title: l("JavaScript: функции и массивы", "JavaScript: funksiyalar va massivlar"),
  summary: l(
    "Практический курс кружка программирования: пишем функции и работаем с массивами. Каждая задача проверяется автоматическими тестами прямо в браузере.",
    "Dasturlash to'garagining amaliy kursi: funksiyalar yozamiz va massivlar bilan ishlaymiz. Har bir masala to'g'ridan-to'g'ri brauzerda avtomatik testlar bilan tekshiriladi.",
  ),
  subjectIds: ["programming", "informatics"],
  level: "intermediate",
  grades: [9, 10, 11],
  audience: l(
    "Участникам кружка и тем, кто уже знает основы любого языка (переменные, условия, циклы).",
    "To'garak a'zolari va istalgan tilning asoslarini (o'zgaruvchilar, shartlar, sikllar) biladiganlar uchun.",
  ),
  requirements: [l("Основы программирования: условия и циклы", "Dasturlash asoslari: shartlar va sikllar"), l("Код приглашения от учителя", "O'qituvchidan taklif kodi")],
  outcomes: [
    l("Объявлять функции и стрелочные функции", "Funksiyalar va strelkali funksiyalarni e'lon qilish"),
    l("Писать функции с условиями и возвращать результат", "Shartli funksiyalar yozish va natija qaytarish"),
    l("Перебирать массивы и считать по ним статистику", "Massivlarni aylanib chiqish va ular bo'yicha statistika hisoblash"),
    l("Применять map, filter и reduce", "map, filter va reduce'ni qo'llash"),
  ],
  hoursPerWeek: 2,
  weeks: 3,
  authors: [{ subject: ["programming", "informatics"] }],
  passPct: 70,
  changelog: [{ version: 1, daysAgo: 40, note: l("Первая версия курса", "Kursning birinchi versiyasi") }],
  modules: [
    {
      id: "functions",
      title: l("Функции", "Funksiyalar"),
      lessons: [
        {
          id: "declare",
          title: l("Объявление функций", "Funksiyalarni e'lon qilish"),
          minutes: 25,
          blocks: [
            text(
              "decl-text",
              l(
                `## Функция — это именованный кусок кода
~~~js
function area(width, height) {
  return width * height;
}
console.log(area(3, 4)); // 12
~~~
- \`width\` и \`height\` — **параметры**, \`3\` и \`4\` — **аргументы**;
- \`return\` возвращает результат и завершает функцию;
- без \`return\` функция вернёт \`undefined\`.

## Стрелочные функции
Короткая запись того же самого:
~~~js
const area = (width, height) => width * height;
~~~

## Шаблонные строки
Строку с подстановками пишут в обратных кавычках:
~~~js
const name = "Aziz";
console.log(\`Salom, \${name}!\`); // Salom, Aziz!
~~~`,
                `## Funksiya — nomlangan kod bo'lagi
~~~js
function area(width, height) {
  return width * height;
}
console.log(area(3, 4)); // 12
~~~
- \`width\` va \`height\` — **parametrlar**, \`3\` va \`4\` — **argumentlar**;
- \`return\` natijani qaytaradi va funksiyani tugatadi;
- \`return\` bo'lmasa, funksiya \`undefined\` qaytaradi.

## Strelkali funksiyalar
Xuddi shuning qisqa yozilishi:
~~~js
const area = (width, height) => width * height;
~~~

## Shablon satrlar
O'rniga qo'yishli satr teskari qo'shtirnoqda yoziladi:
~~~js
const name = "Aziz";
console.log(\`Salom, \${name}!\`); // Salom, Aziz!
~~~`,
              ),
            ),
            video("decl-video", "https://www.youtube.com/watch?v=W6NZfCO5SIk", l("JavaScript для начинающих", "Boshlovchilar uchun JavaScript"), 48, l("На английском. Функциям посвящена вторая половина видео.", "Ingliz tilida. Videoning ikkinchi yarmi funksiyalarga bag'ishlangan.")),
            code(
              "decl-code",
              l("Приветствие", "Salomlashish"),
              l(
                "Напишите функцию `greet(name)`, которая возвращает строку `Salom, <имя>!`. Например, `greet(\"Aziz\")` возвращает `\"Salom, Aziz!\"`.",
                "`greet(name)` funksiyasini yozing, u `Salom, <ism>!` satrini qaytarsin. Masalan, `greet(\"Aziz\")` `\"Salom, Aziz!\"` qaytaradi.",
              ),
              "function greet(name) {\n  // ваш код\n}\n",
              "greet",
              [
                { args: ["Aziz"], expected: "Salom, Aziz!" },
                { args: ["Malika"], expected: "Salom, Malika!" },
                { args: [""], expected: "Salom, !", hidden: true },
                { args: ["Dunyo"], expected: "Salom, Dunyo!", hidden: true },
              ],
              2,
            ),
          ],
        },
        {
          id: "branching",
          title: l("Условия внутри функций", "Funksiya ichidagi shartlar"),
          minutes: 25,
          blocks: [
            text(
              "br-text",
              l(
                `## Ранний return
Функция может вернуть результат в любом месте — дальше код не выполняется:
~~~js
function sign(x) {
  if (x > 0) return 1;
  if (x < 0) return -1;
  return 0;
}
~~~
Так удобно записывать «лесенку» условий: каждое следующее \`if\` проверяется, только если предыдущие не сработали.`,
                `## Erta return
Funksiya natijani istalgan joyda qaytarishi mumkin — undan keyingi kod bajarilmaydi:
~~~js
function sign(x) {
  if (x > 0) return 1;
  if (x < 0) return -1;
  return 0;
}
~~~
Shartlar «zinapoyasi»ni shunday yozish qulay: har bir keyingi \`if\` faqat oldingilari ishlamagan bo'lsa tekshiriladi.`,
              ),
            ),
            code(
              "br-code",
              l("Оценка по баллам", "Ball bo'yicha baho"),
              l(
                "Напишите `grade(score)`: по баллам 0–100 верните оценку: 86 и выше — `5`, от 71 — `4`, от 56 — `3`, иначе `2`.",
                "`grade(score)` funksiyasini yozing: 0–100 ball bo'yicha baho qaytaring: 86 va undan yuqori — `5`, 71 dan — `4`, 56 dan — `3`, aks holda `2`.",
              ),
              "function grade(score) {\n  // ваш код\n}\n",
              "grade",
              [
                { args: [100], expected: 5 },
                { args: [86], expected: 5 },
                { args: [85], expected: 4 },
                { args: [56], expected: 3 },
                { args: [55], expected: 2, hidden: true },
                { args: [71], expected: 4, hidden: true },
                { args: [0], expected: 2, hidden: true },
              ],
              3,
            ),
            quiz("br-quiz", l("Проверим понимание", "Tushunishni tekshiramiz"), [
              single(
                "br-q1",
                l("Что вернёт функция без `return`?", "`return` bo'lmagan funksiya nima qaytaradi?"),
                [l("`null`", "`null`"), l("`0`", "`0`"), l("`undefined`", "`undefined`"), l("Ошибку", "Xato")],
                2,
              ),
              numberQ("br-q2", l("Что вернёт `sign(-12)` из примера урока?", "Darsdagi misoldan `sign(-12)` nima qaytaradi?"), -1),
            ]),
          ],
        },
      ],
    },
    {
      id: "arrays",
      title: l("Массивы", "Massivlar"),
      lessons: [
        {
          id: "loop-arrays",
          title: l("Перебор массива", "Massivni aylanib chiqish"),
          minutes: 25,
          blocks: [
            text(
              "arr-text",
              l(
                `## Массив — список значений
~~~js
const marks = [5, 4, 5, 3];
marks.length;   // 4
marks[0];       // 5 — нумерация с нуля
marks.push(4);  // добавить в конец
~~~

## for...of
~~~js
let sum = 0;
for (const m of marks) {
  sum += m;
}
~~~

Округление до двух знаков: \`Math.round(x * 100) / 100\`.`,
                `## Massiv — qiymatlar ro'yxati
~~~js
const marks = [5, 4, 5, 3];
marks.length;   // 4
marks[0];       // 5 — raqamlash noldan
marks.push(4);  // oxiriga qo'shish
~~~

## for...of
~~~js
let sum = 0;
for (const m of marks) {
  sum += m;
}
~~~

Ikki xonagacha yaxlitlash: \`Math.round(x * 100) / 100\`.`,
              ),
            ),
            code(
              "arr-code",
              l("Средний балл", "O'rtacha baho"),
              l(
                "Напишите `average(marks)`: средний балл массива, округлённый до двух знаков. Для пустого массива верните `0`.",
                "`average(marks)` funksiyasini yozing: massivning ikki xonagacha yaxlitlangan o'rtacha bahosi. Bo'sh massiv uchun `0` qaytaring.",
              ),
              "function average(marks) {\n  // ваш код\n}\n",
              "average",
              [
                { args: [[5, 4, 5]], expected: 4.67 },
                { args: [[3, 4]], expected: 3.5 },
                { args: [[5]], expected: 5 },
                { args: [[]], expected: 0, hidden: true },
                { args: [[2, 3, 3, 5, 5, 5]], expected: 3.83, hidden: true },
              ],
              3,
            ),
            quiz("arr-quiz", l("Массивы", "Massivlar"), [
              numberQ("arr-q1", l("Чему равно `[3, 1, 4, 1, 5].length`?", "`[3, 1, 4, 1, 5].length` nimaga teng?"), 5),
              numberQ("arr-q2", l("Чему равно `[3, 1, 4, 1, 5][2]`?", "`[3, 1, 4, 1, 5][2]` nimaga teng?"), 4),
            ]),
          ],
        },
        {
          id: "map-filter",
          title: l("map, filter, reduce", "map, filter, reduce"),
          minutes: 30,
          blocks: [
            text(
              "mf-text",
              l(
                `## Методы массивов
~~~js
const nums = [1, 2, 3, 4, 5];
nums.map(x => x * 10);          // [10, 20, 30, 40, 50]
nums.filter(x => x % 2 === 1);  // [1, 3, 5]
nums.reduce((s, x) => s + x, 0); // 15
~~~
- \`map\` — превращает каждый элемент;
- \`filter\` — оставляет подходящие;
- \`reduce\` — сворачивает массив в одно значение.

Их можно соединять в цепочку: \`nums.filter(...).map(...)\`.`,
                `## Massiv metodlari
~~~js
const nums = [1, 2, 3, 4, 5];
nums.map(x => x * 10);          // [10, 20, 30, 40, 50]
nums.filter(x => x % 2 === 1);  // [1, 3, 5]
nums.reduce((s, x) => s + x, 0); // 15
~~~
- \`map\` — har bir elementni o'zgartiradi;
- \`filter\` — mos kelganlarini qoldiradi;
- \`reduce\` — massivni bitta qiymatga yig'adi.

Ularni zanjir qilib ulash mumkin: \`nums.filter(...).map(...)\`.`,
              ),
            ),
            cards("mf-cards", l("Методы массивов", "Massiv metodlari"), [
              [l("`map`", "`map`"), l("новый массив из преобразованных элементов", "o'zgartirilgan elementlardan yangi massiv")],
              [l("`filter`", "`filter`"), l("новый массив из подходящих элементов", "mos elementlardan yangi massiv")],
              [l("`reduce`", "`reduce`"), l("одно значение: сумма, максимум…", "bitta qiymat: yig'indi, maksimum…")],
              [l("`find`", "`find`"), l("первый подходящий элемент", "birinchi mos element")],
              [l("`includes`", "`includes`"), l("есть ли значение в массиве", "massivda qiymat bormi")],
            ]),
            code(
              "mf-code",
              l("Квадраты чётных", "Juft sonlar kvadratlari"),
              l("Напишите `evenSquares(arr)`: верните квадраты только чётных чисел, в том же порядке. Для `[1, 2, 3, 4]` ответ — `[4, 16]`.", "`evenSquares(arr)` ni yozing: faqat juft sonlarning kvadratlarini shu tartibda qaytaring. `[1, 2, 3, 4]` uchun javob — `[4, 16]`."),
              "const evenSquares = (arr) => {\n  // ваш код\n};\n",
              "evenSquares",
              [
                { args: [[1, 2, 3, 4]], expected: [4, 16] },
                { args: [[]], expected: [] },
                { args: [[-2, 5, 6]], expected: [4, 36], hidden: true },
                { args: [[7, 9]], expected: [], hidden: true },
              ],
              3,
            ),
            quiz("mf-quiz", l("Цепочка методов", "Metodlar zanjiri"), [
              orderQ("mf-q1", l("Расставьте вызовы так, чтобы получить сумму квадратов нечётных чисел.", "Toq sonlar kvadratlari yig'indisini olish uchun chaqiruvlarni joylashtiring."), [
                l("`nums`", "`nums`"),
                l("`.filter(x => x % 2 === 1)`", "`.filter(x => x % 2 === 1)`"),
                l("`.map(x => x * x)`", "`.map(x => x * x)`"),
                l("`.reduce((s, x) => s + x, 0)`", "`.reduce((s, x) => s + x, 0)`"),
              ]),
            ]),
          ],
        },
      ],
    },
  ],
};
