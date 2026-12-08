import type { Course } from "../types";
import { blanksQ, cards, l, matchQ, multiple, numberQ, open, orderQ, quiz, single, text, textQ } from "./build";

// «Алгебра: квадратные уравнения» — повторение курса 8 класса: от определения до текстовых задач.

export const quadratic: Course = {
  id: "quadratic",
  code: "ALG",
  audienceKind: "secondary",
  visibility: "school",
  inviteCode: "ALG-2026",
  title: l("Алгебра: квадратные уравнения", "Algebra: kvadrat tenglamalar"),
  summary: l(
    "Короткий курс-повторение: неполные уравнения, дискриминант, теорема Виета и текстовые задачи. Каждый урок — объяснение, разобранный пример и тест с проверкой.",
    "Qisqa takrorlash kursi: to'liqsiz tenglamalar, diskriminant, Viyet teoremasi va matnli masalalar. Har bir dars — tushuntirish, yechilgan misol va tekshiriladigan test.",
  ),
  subjectIds: ["algebra", "p_math"],
  level: "beginner",
  grades: [8, 9, 10],
  audience: l(
    "Ученикам 8–10 классов: тем, кто проходит тему впервые, и тем, кто готовится к контрольной или вступительным экзаменам.",
    "8–10-sinf o'quvchilari uchun: mavzuni ilk bor o'rganayotganlar va nazorat ishi yoki kirish imtihonlariga tayyorlanayotganlar uchun.",
  ),
  requirements: [
    l("Уметь решать линейные уравнения", "Chiziqli tenglamalarni yecha olish"),
    l("Знать, что такое квадратный корень", "Kvadrat ildiz nima ekanini bilish"),
  ],
  outcomes: [
    l("Отличать полные и неполные квадратные уравнения и находить коэффициенты", "To'liq va to'liqsiz kvadrat tenglamalarni farqlash va koeffitsientlarni topish"),
    l("Решать уравнения через дискриминант и понимать, сколько у них корней", "Tenglamalarni diskriminant orqali yechish va ildizlar sonini aniqlash"),
    l("Подбирать корни по теореме Виета", "Viyet teoremasi yordamida ildizlarni tanlash"),
    l("Составлять уравнение по условию текстовой задачи", "Matnli masala sharti bo'yicha tenglama tuzish"),
  ],
  hoursPerWeek: 3,
  weeks: 3,
  authors: [{ subject: ["algebra", "p_math"] }],
  passPct: 60,
  changelog: [
    { version: 1, daysAgo: 70, note: l("Первая версия курса", "Kursning birinchi versiyasi") },
    { version: 2, daysAgo: 30, note: l("Добавлен урок «Текстовые задачи»", "«Matnli masalalar» darsi qo'shildi") },
    { version: 3, daysAgo: 6, note: l("Исправлен пример в уроке «Формула корней», добавлены карточки с формулами", "«Ildizlar formulasi» darsidagi misol tuzatildi, formulalar kartochkalari qo'shildi") },
  ],
  modules: [
    {
      id: "basics",
      title: l("Что такое квадратное уравнение", "Kvadrat tenglama nima"),
      lessons: [
        {
          id: "definition",
          title: l("Определение и коэффициенты", "Ta'rif va koeffitsientlar"),
          minutes: 15,
          blocks: [
            text(
              "def-text",
              l(
                `## Квадратное уравнение
Уравнение вида $ax² + bx + c = 0$, где $a ≠ 0$, называется **квадратным**.

- $a$ — старший коэффициент (при $x²$);
- $b$ — второй коэффициент (при $x$);
- $c$ — свободный член.

> Если $a = 0$, уравнение перестаёт быть квадратным и становится линейным: $bx + c = 0$.

### Как найти коэффициенты
Сначала перенесите всё в левую часть, чтобы справа остался ноль. Например, $2x² = 7x − 3$ превращается в $2x² − 7x + 3 = 0$.

Знак входит в коэффициент:
- в $3x² − 5x + 2 = 0$: $a = 3$, $b = −5$, $c = 2$;
- в $x² − 9 = 0$: $a = 1$, $b = 0$, $c = −9$;
- в $−x² + 4x = 0$: $a = −1$, $b = 4$, $c = 0$.

Если $b = 0$ или $c = 0$, уравнение называют **неполным** — его можно решить проще, без общей формулы.`,
                `## Kvadrat tenglama
$ax² + bx + c = 0$ ko'rinishidagi tenglama, bunda $a ≠ 0$, **kvadrat tenglama** deyiladi.

- $a$ — bosh koeffitsient ($x²$ oldidagi);
- $b$ — ikkinchi koeffitsient ($x$ oldidagi);
- $c$ — ozod had.

> Agar $a = 0$ bo'lsa, tenglama kvadrat bo'lmay qoladi va chiziqli tenglamaga aylanadi: $bx + c = 0$.

### Koeffitsientlarni qanday topish mumkin
Avval hamma hadlarni chap tomonga o'tkazing, o'ng tomonda nol qolsin. Masalan, $2x² = 7x − 3$ tenglama $2x² − 7x + 3 = 0$ ko'rinishiga keladi.

Ishora koeffitsientga kiradi:
- $3x² − 5x + 2 = 0$ da: $a = 3$, $b = −5$, $c = 2$;
- $x² − 9 = 0$ da: $a = 1$, $b = 0$, $c = −9$;
- $−x² + 4x = 0$ da: $a = −1$, $b = 4$, $c = 0$.

Agar $b = 0$ yoki $c = 0$ bo'lsa, tenglama **to'liqsiz** deyiladi — uni umumiy formulasiz, osonroq yechish mumkin.`,
              ),
            ),
            quiz(
              "def-quiz",
              l("Проверим себя", "O'zimizni tekshiramiz"),
              [
                single(
                  "def-q1",
                  l("Какое из уравнений квадратное?", "Qaysi tenglama kvadrat tenglama?"),
                  [l("$5x − 2 = 0$", "$5x − 2 = 0$"), l("$x³ + x = 1$", "$x³ + x = 1$"), l("$4 − x² = 3x$", "$4 − x² = 3x$"), l("$1/x² = 4$", "$1/x² = 4$")],
                  2,
                  { explain: l("$4 − x² = 3x$ → $−x² − 3x + 4 = 0$, здесь $a = −1 ≠ 0$.", "$4 − x² = 3x$ → $−x² − 3x + 4 = 0$, bu yerda $a = −1 ≠ 0$.") },
                ),
                blanksQ(
                  "def-q2",
                  l("Выпишите коэффициенты уравнения $2x² − 7x + 3 = 0$.", "$2x² − 7x + 3 = 0$ tenglamaning koeffitsientlarini yozing."),
                  l("a = [[1]], b = [[2]], c = [[3]]", "a = [[1]], b = [[2]], c = [[3]]"),
                  [["2"], ["-7", "−7"], ["3"]],
                  { explain: l("Знак «минус» относится к коэффициенту: $b = −7$.", "«Minus» ishorasi koeffitsientga tegishli: $b = −7$.") },
                ),
                numberQ("def-q3", l("Чему равен коэффициент $b$ в уравнении $x² = 6x − 8$?", "$x² = 6x − 8$ tenglamada $b$ koeffitsient nimaga teng?"), -6, 0, {
                  explain: l("Переносим всё влево: $x² − 6x + 8 = 0$, значит $b = −6$.", "Hammasini chapga o'tkazamiz: $x² − 6x + 8 = 0$, demak $b = −6$."),
                }),
                matchQ(
                  "def-q4",
                  l("Сопоставьте уравнение и его вид.", "Tenglamani uning turi bilan moslang."),
                  [
                    [l("$x² − 16 = 0$", "$x² − 16 = 0$"), l("неполное: $b = 0$", "to'liqsiz: $b = 0$")],
                    [l("$x² + 5x = 0$", "$x² + 5x = 0$"), l("неполное: $c = 0$", "to'liqsiz: $c = 0$")],
                    [l("$x² + 2x − 3 = 0$", "$x² + 2x − 3 = 0$"), l("полное", "to'liq")],
                  ],
                ),
              ],
              { attempts: 0, showAnswers: "always" },
            ),
          ],
        },
        {
          id: "incomplete",
          title: l("Неполные квадратные уравнения", "To'liqsiz kvadrat tenglamalar"),
          minutes: 20,
          blocks: [
            text(
              "inc-text",
              l(
                `## Три случая
**1. $b = 0$: $ax² + c = 0$.** Выражаем $x² = −c/a$.
- если $−c/a > 0$ — два корня: $x = ±√(−c/a)$;
- если $−c/a < 0$ — действительных корней нет (квадрат не бывает отрицательным).

Пример: $x² − 49 = 0$ → $x² = 49$ → $x = 7$ или $x = −7$. А у $x² + 4 = 0$ корней нет.

**2. $c = 0$: $ax² + bx = 0$.** Выносим $x$ за скобки: $x(ax + b) = 0$. Произведение равно нулю, когда один из множителей равен нулю:
$x = 0$ или $x = −b/a$.

Пример: $x² − 5x = 0$ → $x(x − 5) = 0$ → $x = 0$ или $x = 5$.

**3. $b = c = 0$: $ax² = 0$.** Единственный корень $x = 0$.

> Частая ошибка — делить обе части на $x$. Так теряется корень $x = 0$.`,
                `## Uchta holat
**1. $b = 0$: $ax² + c = 0$.** $x² = −c/a$ ni topamiz.
- agar $−c/a > 0$ bo'lsa — ikkita ildiz: $x = ±√(−c/a)$;
- agar $−c/a < 0$ bo'lsa — haqiqiy ildizlar yo'q (kvadrat manfiy bo'lmaydi).

Misol: $x² − 49 = 0$ → $x² = 49$ → $x = 7$ yoki $x = −7$. $x² + 4 = 0$ ning esa ildizlari yo'q.

**2. $c = 0$: $ax² + bx = 0$.** $x$ ni qavsdan tashqariga chiqaramiz: $x(ax + b) = 0$. Ko'paytma ko'paytuvchilardan biri nolga teng bo'lganda nolga teng:
$x = 0$ yoki $x = −b/a$.

Misol: $x² − 5x = 0$ → $x(x − 5) = 0$ → $x = 0$ yoki $x = 5$.

**3. $b = c = 0$: $ax² = 0$.** Yagona ildiz $x = 0$.

> Ko'p uchraydigan xato — ikkala tomonni $x$ ga bo'lish. Shunda $x = 0$ ildiz yo'qoladi.`,
              ),
            ),
            quiz("inc-quiz", l("Неполные уравнения", "To'liqsiz tenglamalar"), [
              numberQ("inc-q1", l("Найдите положительный корень уравнения $x² − 49 = 0$.", "$x² − 49 = 0$ tenglamaning musbat ildizini toping."), 7),
              multiple(
                "inc-q2",
                l("Отметьте все корни уравнения $x² − 5x = 0$.", "$x² − 5x = 0$ tenglamaning barcha ildizlarini belgilang."),
                [l("0", "0"), l("5", "5"), l("−5", "−5"), l("1/5", "1/5")],
                [0, 1],
                { explain: l("$x(x − 5) = 0$ → $x = 0$ или $x = 5$.", "$x(x − 5) = 0$ → $x = 0$ yoki $x = 5$.") },
              ),
              single(
                "inc-q3",
                l("Сколько действительных корней у уравнения $x² + 4 = 0$?", "$x² + 4 = 0$ tenglamaning nechta haqiqiy ildizi bor?"),
                [l("Два", "Ikkita"), l("Один", "Bitta"), l("Ни одного", "Birorta ham yo'q")],
                2,
                { explain: l("$x² = −4$, а квадрат числа не бывает отрицательным.", "$x² = −4$, sonning kvadrati esa manfiy bo'lmaydi.") },
              ),
              numberQ("inc-q4", l("Решите $3x² − 12 = 0$ и запишите больший корень.", "$3x² − 12 = 0$ ni yeching va kattaroq ildizni yozing."), 2, 0, {
                explain: l("$x² = 4$, корни $±2$, больший — 2.", "$x² = 4$, ildizlar $±2$, kattasi — 2."),
              }),
            ]),
          ],
        },
      ],
    },
    {
      id: "discriminant",
      title: l("Дискриминант", "Diskriminant"),
      lessons: [
        {
          id: "formula",
          title: l("Формула корней", "Ildizlar formulasi"),
          minutes: 25,
          blocks: [
            text(
              "form-text",
              l(
                `## Дискриминант
Для уравнения $ax² + bx + c = 0$ считаем **дискриминант**:

$D = b² − 4ac$

Если $D ≥ 0$, корни находятся по формуле:

$x = (−b ± √D) / (2a)$

### Пример
Решим $x² − 6x + 5 = 0$.
1. Коэффициенты: $a = 1$, $b = −6$, $c = 5$.
2. $D = (−6)² − 4 · 1 · 5 = 36 − 20 = 16$, $√D = 4$.
3. $x₁ = (6 + 4) / 2 = 5$, $x₂ = (6 − 4) / 2 = 1$.
4. Проверка: $5² − 6 · 5 + 5 = 25 − 30 + 5 = 0$ — верно.

> Не забывайте, что $−b$ при $b = −6$ равно $+6$. Это самая частая ошибка в формуле.`,
                `## Diskriminant
$ax² + bx + c = 0$ tenglama uchun **diskriminant**ni hisoblaymiz:

$D = b² − 4ac$

Agar $D ≥ 0$ bo'lsa, ildizlar quyidagi formula bilan topiladi:

$x = (−b ± √D) / (2a)$

### Misol
$x² − 6x + 5 = 0$ ni yechamiz.
1. Koeffitsientlar: $a = 1$, $b = −6$, $c = 5$.
2. $D = (−6)² − 4 · 1 · 5 = 36 − 20 = 16$, $√D = 4$.
3. $x₁ = (6 + 4) / 2 = 5$, $x₂ = (6 − 4) / 2 = 1$.
4. Tekshirish: $5² − 6 · 5 + 5 = 25 − 30 + 5 = 0$ — to'g'ri.

> $b = −6$ bo'lganda $−b$ ning $+6$ ga tengligini unutmang. Formuladagi eng ko'p uchraydigan xato shu.`,
              ),
            ),
            quiz(
              "form-quiz",
              l("Считаем дискриминант", "Diskriminantni hisoblaymiz"),
              [
                numberQ("form-q1", l("Найдите дискриминант уравнения $x² − 6x + 5 = 0$.", "$x² − 6x + 5 = 0$ tenglamaning diskriminantini toping."), 16),
                numberQ("form-q2", l("Найдите дискриминант уравнения $2x² + 3x − 2 = 0$.", "$2x² + 3x − 2 = 0$ tenglamaning diskriminantini toping."), 25, 0, {
                  explain: l("$D = 3² − 4 · 2 · (−2) = 9 + 16 = 25$.", "$D = 3² − 4 · 2 · (−2) = 9 + 16 = 25$."),
                }),
                numberQ(
                  "form-q3",
                  l("Найдите положительный корень уравнения $2x² + 3x − 4 = 0$ с точностью до сотых.", "$2x² + 3x − 4 = 0$ tenglamaning musbat ildizini yuzdan birgacha aniqlikda toping."),
                  0.85,
                  0.01,
                  { points: 2, explain: l("$D = 9 + 32 = 41$, $x = (−3 + √41) / 4 ≈ (−3 + 6,403) / 4 ≈ 0,85$.", "$D = 9 + 32 = 41$, $x = (−3 + √41) / 4 ≈ (−3 + 6,403) / 4 ≈ 0,85$.") },
                ),
                orderQ("form-q4", l("Расставьте шаги решения по порядку.", "Yechish bosqichlarini tartib bilan joylashtiring."), [
                  l("Привести уравнение к виду $ax² + bx + c = 0$", "Tenglamani $ax² + bx + c = 0$ ko'rinishiga keltirish"),
                  l("Выписать $a$, $b$, $c$", "$a$, $b$, $c$ ni yozib olish"),
                  l("Вычислить $D = b² − 4ac$", "$D = b² − 4ac$ ni hisoblash"),
                  l("Найти корни по формуле", "Ildizlarni formula bo'yicha topish"),
                  l("Сделать проверку", "Tekshirish"),
                ]),
              ],
              { attempts: 3, passPct: 70, showAnswers: "end" },
            ),
          ],
        },
        {
          id: "roots-count",
          title: l("Сколько корней?", "Nechta ildiz?"),
          minutes: 15,
          blocks: [
            text(
              "cnt-text",
              l(
                `## Знак дискриминанта
| Дискриминант | Корни |
| --- | --- |
| $D > 0$ | два разных корня |
| $D = 0$ | один корень $x = −b / (2a)$ |
| $D < 0$ | действительных корней нет |

Пример: $x² − 4x + 4 = 0$. $D = 16 − 16 = 0$, значит корень один: $x = 4 / 2 = 2$. Это и понятно: $x² − 4x + 4 = (x − 2)²$.

### Удобный приём
Если $b$ чётное, считайте «четверть дискриминанта»: $D/4 = (b/2)² − ac$, а корни — $x = (−b/2 ± √(D/4)) / a$. Числа получаются меньше.`,
                `## Diskriminant ishorasi
| Diskriminant | Ildizlar |
| --- | --- |
| $D > 0$ | ikkita turli ildiz |
| $D = 0$ | bitta ildiz $x = −b / (2a)$ |
| $D < 0$ | haqiqiy ildizlar yo'q |

Misol: $x² − 4x + 4 = 0$. $D = 16 − 16 = 0$, demak ildiz bitta: $x = 4 / 2 = 2$. Bu tushunarli: $x² − 4x + 4 = (x − 2)²$.

### Qulay usul
Agar $b$ juft bo'lsa, «diskriminantning choragi»ni hisoblang: $D/4 = (b/2)² − ac$, ildizlar esa $x = (−b/2 ± √(D/4)) / a$. Sonlar kichikroq chiqadi.`,
              ),
            ),
            quiz("cnt-quiz", l("Сколько корней?", "Nechta ildiz?"), [
              matchQ("cnt-q1", l("Сопоставьте дискриминант и число корней.", "Diskriminantni ildizlar soni bilan moslang."), [
                [l("$D = 25$", "$D = 25$"), l("два корня", "ikkita ildiz")],
                [l("$D = 0$", "$D = 0$"), l("один корень", "bitta ildiz")],
                [l("$D = −7$", "$D = −7$"), l("нет действительных корней", "haqiqiy ildizlar yo'q")],
              ]),
              single(
                "cnt-q2",
                l("Сколько корней у уравнения $x² + x + 1 = 0$?", "$x² + x + 1 = 0$ tenglamaning nechta ildizi bor?"),
                [l("Два", "Ikkita"), l("Один", "Bitta"), l("Нет действительных корней", "Haqiqiy ildizlar yo'q")],
                2,
                { explain: l("$D = 1 − 4 = −3 < 0$.", "$D = 1 − 4 = −3 < 0$.") },
              ),
              numberQ("cnt-q3", l("При каком $c$ уравнение $x² − 6x + c = 0$ имеет ровно один корень?", "$c$ ning qanday qiymatida $x² − 6x + c = 0$ tenglama faqat bitta ildizga ega?"), 9, 0, {
                points: 2,
                explain: l("$D = 36 − 4c = 0$ → $c = 9$.", "$D = 36 − 4c = 0$ → $c = 9$."),
              }),
            ]),
          ],
        },
        {
          id: "practice",
          title: l("Практика: решаем уравнения", "Amaliyot: tenglamalarni yechamiz"),
          minutes: 30,
          blocks: [
            cards("prac-cards", l("Формулы для повторения", "Takrorlash uchun formulalar"), [
              [l("Дискриминант", "Diskriminant"), l("$D = b² − 4ac$", "$D = b² − 4ac$")],
              [l("Корни при $D > 0$", "$D > 0$ bo'lganda ildizlar"), l("$x = (−b ± √D) / (2a)$", "$x = (−b ± √D) / (2a)$")],
              [l("Корень при $D = 0$", "$D = 0$ bo'lganda ildiz"), l("$x = −b / (2a)$", "$x = −b / (2a)$")],
              [l("Если $D < 0$", "Agar $D < 0$ bo'lsa"), l("действительных корней нет", "haqiqiy ildizlar yo'q")],
              [l("$D/4$ при чётном $b$", "Juft $b$ da $D/4$"), l("$D/4 = (b/2)² − ac$", "$D/4 = (b/2)² − ac$")],
              [l("Неполное $ax² + bx = 0$", "To'liqsiz $ax² + bx = 0$"), l("$x = 0$ или $x = −b/a$", "$x = 0$ yoki $x = −b/a$")],
            ]),
            open(
              "prac-open",
              l("Решение с объяснением", "Izohli yechim"),
              l(
                "Решите уравнение $3x² − 7x + 2 = 0$. Запишите все шаги: коэффициенты, дискриминант, оба корня и проверку одного из корней подстановкой.",
                "$3x² − 7x + 2 = 0$ tenglamani yeching. Barcha bosqichlarni yozing: koeffitsientlar, diskriminant, ikkala ildiz va ildizlardan birini qo'yib tekshirish.",
              ),
              [
                l("Верно найдены $a$, $b$, $c$ и $D$", "$a$, $b$, $c$ va $D$ to'g'ri topilgan"),
                l("Верно найдены оба корня: 2 и 1/3", "Ikkala ildiz to'g'ri topilgan: 2 va 1/3"),
                l("Есть проверка подстановкой", "Qo'yib tekshirish bor"),
                l("Решение записано последовательно", "Yechim izchil yozilgan"),
              ],
              5,
              [
                "a = 3, b = −7, c = 2. D = 49 − 24 = 25, √D = 5. x₁ = (7 + 5) / 6 = 2, x₂ = (7 − 5) / 6 = 1/3. Проверка: 3·4 − 14 + 2 = 0, верно.",
                "D = b² − 4ac = 49 − 4·3·2 = 25. x = (7 ± 5)/6, значит x = 2 и x = 0,33. Проверку не делал, не успел.",
                "a=3 b=-7 c=2, D = 49 + 24 = 73, x = (7 ± √73)/6",
                "3x² − 7x + 2 = 0. a=3, b=−7, c=2. D=25. x₁=2, x₂=1/3. Tekshirish: x=2 da 12 − 14 + 2 = 0.",
                "Сначала нашла D = 25. Потом x1 = (7+5)/6 = 2, x2 = (7-5)/6 = 2/6 = 1/3. Проверила x = 1/3: 3·1/9 − 7/3 + 2 = 1/3 − 7/3 + 6/3 = 0.",
              ],
            ),
          ],
        },
      ],
    },
    {
      id: "vieta",
      title: l("Теорема Виета и задачи", "Viyet teoremasi va masalalar"),
      lessons: [
        {
          id: "vieta",
          title: l("Теорема Виета", "Viyet teoremasi"),
          minutes: 20,
          blocks: [
            text(
              "vieta-text",
              l(
                `## Сумма и произведение корней
Для **приведённого** уравнения $x² + px + q = 0$ (где $a = 1$):

- $x₁ + x₂ = −p$
- $x₁ · x₂ = q$

Для любого квадратного уравнения: $x₁ + x₂ = −b/a$, $x₁ · x₂ = c/a$.

### Подбор корней
Уравнение $x² − 9x + 14 = 0$: ищем два числа с суммой $9$ и произведением $14$. Это $2$ и $7$. Проверка: $2 + 7 = 9$, $2 · 7 = 14$.

> Теорема Виета работает, когда корни есть ($D ≥ 0$). Если подобрать не получается за минуту — считайте дискриминант.`,
                `## Ildizlar yig'indisi va ko'paytmasi
**Keltirilgan** $x² + px + q = 0$ tenglama uchun ($a = 1$):

- $x₁ + x₂ = −p$
- $x₁ · x₂ = q$

Istalgan kvadrat tenglama uchun: $x₁ + x₂ = −b/a$, $x₁ · x₂ = c/a$.

### Ildizlarni tanlash
$x² − 9x + 14 = 0$ tenglama: yig'indisi $9$ ga, ko'paytmasi $14$ ga teng ikki son qidiramiz. Bular $2$ va $7$. Tekshirish: $2 + 7 = 9$, $2 · 7 = 14$.

> Viyet teoremasi ildizlar mavjud bo'lganda ($D ≥ 0$) ishlaydi. Bir daqiqada tanlay olmasangiz — diskriminantni hisoblang.`,
              ),
            ),
            quiz(
              "vieta-quiz",
              l("Теорема Виета", "Viyet teoremasi"),
              [
                numberQ("vieta-q1", l("Чему равна сумма корней уравнения $x² − 9x + 14 = 0$?", "$x² − 9x + 14 = 0$ tenglama ildizlarining yig'indisi nechaga teng?"), 9),
                numberQ("vieta-q2", l("Чему равно произведение корней того же уравнения?", "Shu tenglama ildizlarining ko'paytmasi nechaga teng?"), 14),
                textQ(
                  "vieta-q3",
                  l("Подберите корни уравнения $x² − 9x + 14 = 0$. Запишите через точку с запятой, например: 1; 3", "$x² − 9x + 14 = 0$ tenglamaning ildizlarini tanlang. Nuqtali vergul bilan yozing, masalan: 1; 3"),
                  ["2; 7"],
                  { pattern: "\\s*(2\\s*[;,]\\s*7|7\\s*[;,]\\s*2)\\s*", points: 2 },
                ),
                single(
                  "vieta-q4",
                  l("Корни уравнения $x² + 5x + 6 = 0$ — это…", "$x² + 5x + 6 = 0$ tenglamaning ildizlari…"),
                  [l("2 и 3", "2 va 3"), l("−2 и −3", "−2 va −3"), l("−1 и −6", "−1 va −6"), l("1 и 6", "1 va 6")],
                  1,
                  { explain: l("Сумма $−5$, произведение $6$: это $−2$ и $−3$.", "Yig'indi $−5$, ko'paytma $6$: bular $−2$ va $−3$.") },
                ),
              ],
              { attempts: 2, showAnswers: "end" },
            ),
          ],
        },
        {
          id: "word-problems",
          title: l("Текстовые задачи", "Matnli masalalar"),
          minutes: 30,
          blocks: [
            text(
              "word-text",
              l(
                `## От условия к уравнению
**Задача.** Площадь прямоугольного участка — $60$ м², длина на $4$ м больше ширины. Найдите ширину.

1. Обозначим ширину $x$ м, тогда длина $x + 4$ м.
2. Площадь: $x(x + 4) = 60$, то есть $x² + 4x − 60 = 0$.
3. $D = 16 + 240 = 256$, $√D = 16$, $x₁ = (−4 + 16)/2 = 6$, $x₂ = (−4 − 16)/2 = −10$.
4. Ширина не может быть отрицательной, поэтому $x = 6$.

**Ответ:** ширина 6 м, длина 10 м.

### План для любой задачи
- выберите неизвестное и подпишите единицы;
- выразите остальные величины через него;
- составьте уравнение и решите его;
- проверьте, подходят ли корни **по смыслу** задачи.`,
                `## Shartdan tenglamaga
**Masala.** To'g'ri to'rtburchak shaklidagi yer maydonining yuzi $60$ m², uzunligi enidan $4$ m ga ko'p. Enini toping.

1. Enini $x$ m deb belgilaymiz, unda uzunligi $x + 4$ m.
2. Yuz: $x(x + 4) = 60$, ya'ni $x² + 4x − 60 = 0$.
3. $D = 16 + 240 = 256$, $√D = 16$, $x₁ = (−4 + 16)/2 = 6$, $x₂ = (−4 − 16)/2 = −10$.
4. En manfiy bo'lishi mumkin emas, shuning uchun $x = 6$.

**Javob:** eni 6 m, uzunligi 10 m.

### Har qanday masala uchun reja
- noma'lumni tanlang va o'lchov birligini yozing;
- qolgan kattaliklarni u orqali ifodalang;
- tenglama tuzing va yeching;
- ildizlar masala **ma'nosiga** mos kelishini tekshiring.`,
              ),
            ),
            quiz(
              "word-quiz",
              l("Решаем задачи", "Masalalar yechamiz"),
              [
                numberQ(
                  "word-q1",
                  l("Произведение двух последовательных натуральных чисел равно 132. Найдите меньшее из них.", "Ketma-ket ikki natural sonning ko'paytmasi 132 ga teng. Ularning kichigini toping."),
                  11,
                  0,
                  { points: 2, explain: l("$x(x + 1) = 132$ → $x² + x − 132 = 0$ → $x = 11$.", "$x(x + 1) = 132$ → $x² + x − 132 = 0$ → $x = 11$.") },
                ),
                numberQ(
                  "word-q2",
                  l("Мяч бросили вверх, его высота $h = 20t − 5t²$ метров. Через сколько секунд он упадёт на землю?", "To'p yuqoriga otildi, uning balandligi $h = 20t − 5t²$ metr. Necha sekunddan keyin u yerga tushadi?"),
                  4,
                  0,
                  { unit: l("с", "s"), points: 2, explain: l("$20t − 5t² = 0$ → $5t(4 − t) = 0$ → $t = 4$ (момент $t = 0$ — бросок).", "$20t − 5t² = 0$ → $5t(4 − t) = 0$ → $t = 4$ ($t = 0$ — otilgan payt).") },
                ),
                single(
                  "word-q3",
                  l("Почему в задаче про участок мы отбросили корень −10?", "Yer maydoni haqidagi masalada nega −10 ildizni tashlab yubordik?"),
                  [l("Длина стороны не может быть отрицательной", "Tomon uzunligi manfiy bo'lishi mumkin emas"), l("Он не удовлетворяет уравнению", "U tenglamani qanoatlantirmaydi"), l("Так проще считать", "Shunday hisoblash osonroq")],
                  0,
                ),
              ],
              { attempts: 2, showAnswers: "passed" },
            ),
            open(
              "word-open",
              l("Своя задача", "O'z masalangiz"),
              l(
                "Придумайте задачу из жизни (площадь, движение, покупки), которая сводится к квадратному уравнению. Запишите условие, уравнение, решение и ответ. Объясните, почему один из корней не подходит (если так получилось).",
                "Hayotdan olingan (yuz, harakat, xaridlar) va kvadrat tenglamaga keltiriladigan masala o'ylab toping. Shartni, tenglamani, yechimni va javobni yozing. Ildizlardan biri nega mos kelmasligini tushuntiring (agar shunday bo'lsa).",
              ),
              [
                l("Условие понятное и реалистичное", "Shart tushunarli va hayotiy"),
                l("Уравнение составлено верно", "Tenglama to'g'ri tuzilgan"),
                l("Решение и ответ верные, лишний корень объяснён", "Yechim va javob to'g'ri, ortiqcha ildiz izohlangan"),
              ],
              5,
              [
                "Ковёр прямоугольный, площадь 12 м², длина на 1 м больше ширины. x(x+1) = 12, x² + x − 12 = 0, D = 49, x = 3 или x = −4. Ширина 3 м, длина 4 м. −4 не подходит, ширина не бывает отрицательной.",
                "Велосипедист проехал 30 км... (не дописал условие) x² − 5x − 150 = 0, x = 15.",
                "Kvadrat shaklidagi xonaning yuzi 25 m², tomoni x. x² = 25, x = 5 yoki x = −5. Javob: 5 m, chunki tomon manfiy bo'lmaydi.",
              ],
            ),
          ],
        },
      ],
    },
  ],
};
