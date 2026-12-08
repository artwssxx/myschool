import { parseText } from "./text-format";
import type { EText } from "./types";

// Тексты электронных материалов школы. Все тексты — собственные (конспекты и пособия, написанные
// для демо), сказка «Zumrad va Qimmat» — пересказ народного сюжета своими словами.
// Защищённые тексты здесь не воспроизводятся.

const SRC: Record<string, string> = {
  essay: `
# Что такое эссе
Эссе — это короткий текст, в котором автор отвечает на вопрос и объясняет, почему он думает именно так. В эссе важны не красивые слова сами по себе, а ясная мысль и то, как вы её доказываете.

Хорошее эссе можно пересказать в двух предложениях: «Я считаю, что… Потому что…». Если пересказать не получается, значит, главная мысль ещё не найдена.

В школе эссе пишут на уроках литературы, родного и иностранного языка, истории. На экзаменах объём обычно ограничен: 150–350 слов. Поэтому каждое предложение должно работать на главную мысль.

# Тема и главная мысль
Прочитайте тему дважды и подчеркните ключевые слова. Тема «Нужно ли читать классику в XXI веке?» спрашивает не о том, что такое классика, а о том, нужна ли она сегодня.

Сформулируйте тезис — одно предложение с вашим ответом. Тезис должен быть спорным: с ним можно не согласиться. «Классика — это старые книги» — не тезис. «Классику стоит читать, потому что она учит понимать людей, непохожих на нас» — тезис.

### Как проверить тезис
- Отвечает ли он прямо на вопрос темы?
- Можно ли с ним поспорить?
- Хватит ли у вас двух-трёх аргументов, чтобы его доказать?

# План: вступление, основная часть, заключение
Вступление занимает 2–4 предложения. Подведите читателя к теме и закончите вступление тезисом.

Основная часть — это два или три абзаца. Каждый абзац начинается с микротезиса — предложения, которое называет один аргумент. Дальше идёт пример и объяснение, как пример доказывает аргумент.

Заключение повторяет главную мысль другими словами и показывает, что из неё следует. Новых аргументов в заключении не бывает.

> Схема: вступление, тезис, аргумент 1 с примером, аргумент 2 с примером, (аргумент 3), вывод.

# Аргументы и примеры
Аргумент — это причина, по которой тезис верен. Пример — случай, который эту причину показывает: эпизод из книги, исторический факт, наблюдение из жизни.

Сильнее всего работают конкретные примеры. Не «многие герои литературы страдали из-за гордости», а «Печорин отталкивает друзей, потому что боится показаться слабым». Чем точнее пример, тем меньше нужно слов.

После примера обязательно объясните связь: «Этот эпизод показывает, что…». Без объяснения пример остаётся просто пересказом.

### Где брать примеры
- Произведения из школьной программы — их знает и проверяющий.
- События истории Узбекистана и мира — с датами, если вы в них уверены.
- Собственный опыт — коротко и по делу.

# Язык и стиль
Пишите простыми предложениями. Длинное предложение с тремя придаточными легко запутать, а ошибку в нём сложно заметить.

Связывайте абзацы словами-переходами: «во-первых», «кроме того», «однако», «поэтому», «таким образом». Они помогают читателю следить за ходом мысли.

Избегайте пустых фраз: «с давних времён люди задумывались…», «в наше время эта тема актуальна как никогда». Они занимают место и ничего не доказывают.

# Проверка перед сдачей
Оставьте пять минут на проверку. Прочитайте текст медленно, как будто его написал кто-то другой.

- Есть ли тезис в конце вступления?
- В каждом ли абзаце один аргумент и пример?
- Объяснено ли, как пример доказывает аргумент?
- Не повторяются ли слова в соседних предложениях?
- Укладывается ли текст в объём?
- Проверены ли запятые перед «что», «который», «потому что»?

Эссе — это навык, а не талант. Пишите одно короткое эссе в неделю, и через месяц писать станет заметно легче.
`,

  ielts: `
# The task
In IELTS Writing Task 2 you write an essay of at least 250 words in response to a statement or question. You have about 40 minutes for it, and it counts for more of your Writing score than Task 1.

Examiners look at four things: Task Response (did you answer the question fully?), Coherence and Cohesion (is the essay easy to follow?), Lexical Resource (range and accuracy of vocabulary) and Grammatical Range and Accuracy.

This guide was written by the English department of our school for students in grades 9–11. It is short on purpose: read it once, then practise.

# Know the question type
Most Task 2 questions belong to one of four types. Recognising the type tells you what your essay must contain.

- Opinion: "To what extent do you agree or disagree?" Give a clear position and keep it to the end.
- Discussion: "Discuss both views and give your own opinion." Explain both sides fairly, then say which you support.
- Problem and solution: "What problems does this cause? What can be done?" Name two problems and match each with a solution.
- Two-part question: "Why is this happening? Is it a positive development?" Answer both questions, in separate paragraphs.

A common reason for a low Task Response score is answering a slightly different question. Underline every part of the prompt and tick it off as you plan.

# Plan in five minutes
Spending five minutes on a plan saves time later. Write your position in one sentence. Then write two main ideas, each with a reason and a short example.

> Position: Cities should invest in public transport rather than new roads.
> Idea 1: Buses and metro move more people per lane, so congestion falls (example: a dedicated bus lane).
> Idea 2: Cleaner air improves public health (example: fewer cars near schools).

If you cannot find an example for an idea in one minute, choose a different idea.

# Paragraph structure
Use four or five paragraphs: an introduction, two or three body paragraphs and a conclusion.

The introduction paraphrases the question and states your position. Two or three sentences are enough.

Each body paragraph starts with a topic sentence, then explains it, gives an example and links back to the question. Keep one main idea per paragraph.

The conclusion restates your position in new words and summarises the main ideas. Do not add new arguments.

# Linking ideas
Linking words help the examiner follow your logic, but too many of them sound mechanical. Use them where they show a real relationship between ideas.

- Adding: in addition, furthermore, moreover.
- Contrasting: however, on the other hand, although.
- Cause and result: because of this, as a result, therefore.
- Examples: for instance, such as, a good example is.

Pronouns and synonyms also create cohesion: "This policy…", "Such measures…", "The authorities…".

# Common mistakes
- Writing fewer than 250 words. Count the words in your practice essays until you know how your handwriting looks at 250.
- Memorised introductions. Examiners recognise them, and they rarely fit the question.
- Lists of advanced words used incorrectly. Accurate simple vocabulary scores better than inaccurate rare words.
- No clear position in an opinion essay. Saying "there are advantages and disadvantages" is not an opinion.
- Forgetting to check articles (a, an, the) and subject-verb agreement.

# A sample answer
> Question: Some people think that schools should teach practical skills such as cooking and managing money. Others believe schools should focus on academic subjects. Discuss both views and give your opinion.

Schools have limited time, so deciding what to teach always involves a choice. While some argue that practical skills deserve a place in the timetable, others feel that academic subjects should remain the priority. In my view, schools should keep academic subjects at the centre but include short practical courses.

Supporters of academic education point out that subjects such as mathematics, science and languages open the door to further study. University entrance depends on these subjects, and they train students to think logically. For example, solving algebra problems teaches students to break a difficult task into steps, which is useful far beyond the classroom.

On the other hand, many young people leave school without knowing how to plan a budget or cook a simple meal. These skills affect daily life directly, and not every family has time to teach them. A short course on personal finance, for instance, could help students avoid debt in the future.

In conclusion, both kinds of learning matter. I believe the best approach is to protect the core academic curriculum while adding practical modules in the final years, so that students are ready both for university and for independent life.
`,

  quadratic: `
# Kvadrat tenglama nima
ax² + bx + c = 0 ko'rinishidagi tenglama kvadrat tenglama deyiladi. Bu yerda x — noma'lum, a, b va c — sonlar, shu bilan birga a ≠ 0.

a — bosh koeffitsiyent, b — ikkinchi koeffitsiyent, c — ozod had. Agar a = 0 bo'lsa, tenglama chiziqli bo'lib qoladi.

Masalan, 2x² − 3x + 1 = 0 tenglamada a = 2, b = −3, c = 1.

# Diskriminant
Kvadrat tenglamani yechish uchun avval diskriminantni hisoblaymiz:

> D = b² − 4ac

Diskriminant ishorasiga qarab ildizlar soni aniqlanadi:

- D > 0 bo'lsa, tenglama ikkita turli haqiqiy ildizga ega: x = (−b ± √D) / (2a).
- D = 0 bo'lsa, bitta ildiz bor: x = −b / (2a).
- D < 0 bo'lsa, haqiqiy ildizlar yo'q.

### Misol 1
x² − 5x + 6 = 0. Bu yerda a = 1, b = −5, c = 6. D = 25 − 24 = 1. Demak, x = (5 ± 1) / 2, ya'ni x₁ = 3, x₂ = 2.

### Misol 2
2x² + 3x − 2 = 0. D = 9 + 16 = 25. x = (−3 ± 5) / 4, ya'ni x₁ = 0,5, x₂ = −2.

### Misol 3
x² + 4x + 4 = 0. D = 16 − 16 = 0. Yagona ildiz: x = −4 / 2 = −2.

### Misol 4
x² + x + 1 = 0. D = 1 − 4 = −3 < 0, haqiqiy ildizlar yo'q.

# To'liqsiz kvadrat tenglamalar
Agar b yoki c nolga teng bo'lsa, tenglamani diskriminantsiz ham tez yechish mumkin.

- ax² + c = 0: x² = −c / a. Masalan, x² − 9 = 0 dan x = 3 yoki x = −3.
- ax² + bx = 0: x(ax + b) = 0. Masalan, 3x² − 12x = 0 dan 3x(x − 4) = 0, ya'ni x = 0 yoki x = 4.
- ax² = 0: yagona ildiz x = 0.

# Viyet teoremasi
Agar x₁ va x₂ — ax² + bx + c = 0 tenglamaning ildizlari bo'lsa, u holda:

> x₁ + x₂ = −b / a,  x₁ · x₂ = c / a

Keltirilgan tenglamada (a = 1) bu yanada sodda: ildizlar yig'indisi −b ga, ko'paytmasi c ga teng.

Viyet teoremasi javobni tekshirish uchun qulay. Birinchi misolda 3 + 2 = 5 = −(−5) va 3 · 2 = 6 = c. Demak, ildizlar to'g'ri topilgan.

# Mustaqil ish uchun
Quyidagi tenglamalarni yeching va javobni Viyet teoremasi bilan tekshiring.

- x² − 7x + 10 = 0
- x² + 2x − 15 = 0
- 4x² − 4x + 1 = 0
- 5x² − 20 = 0
- x² − 6x = 0

Javoblar: 5 va 2; 3 va −5; 0,5; 2 va −2; 0 va 6.
`,

  newton: `
# Зачем нужны законы Ньютона
Законы Ньютона описывают, как движутся тела под действием сил. С их помощью можно рассчитать разгон автомобиля, торможение велосипеда или силу, с которой лифт давит на пассажира.

В этом конспекте — три закона, формулы и разобранные задачи. Ускорение свободного падения принимаем равным g ≈ 9,8 м/с², а в простых задачах — 10 м/с².

# Первый закон: инерция
Если на тело не действуют силы или их действие скомпенсировано, тело покоится или движется равномерно и прямолинейно.

Это свойство называют инерцией. Пассажиры автобуса наклоняются вперёд при резком торможении: их тела продолжают двигаться с прежней скоростью, хотя автобус уже замедляется.

Системы отсчёта, в которых выполняется первый закон, называют инерциальными. Для школьных задач Землю можно считать инерциальной системой.

# Второй закон: сила и ускорение
Ускорение тела прямо пропорционально равнодействующей всех сил и обратно пропорционально массе тела:

> a = F / m, или F = m · a

Сила измеряется в ньютонах: 1 Н — это сила, которая сообщает телу массой 1 кг ускорение 1 м/с².

### Задача 1
На тележку массой 2 кг действует сила 6 Н. Найдите ускорение.

Решение: a = F / m = 6 / 2 = 3 м/с².

### Задача 2
Автомобиль массой 1200 кг разгоняется с ускорением 2 м/с². Какая равнодействующая сила на него действует?

Решение: F = m · a = 1200 · 2 = 2400 Н.

# Третий закон: действие и противодействие
Тела действуют друг на друга с силами, равными по модулю и противоположными по направлению. Эти силы приложены к разным телам, поэтому они не компенсируют друг друга.

Когда вы отталкиваетесь от стенки бассейна, вы давите на стенку, а стенка с такой же силой толкает вас. Поэтому вы и начинаете плыть.

Ракета выбрасывает газы назад, а газы толкают ракету вперёд. Это тоже третий закон.

# Вес и сила тяжести
Сила тяжести — это сила, с которой Земля притягивает тело: F = m · g. Вес — сила, с которой тело давит на опору или растягивает подвес.

Если тело покоится на горизонтальной опоре, вес по модулю равен силе тяжести. В лифте, который разгоняется вверх, вес больше: P = m(g + a).

### Задача 3
Ученик массой 50 кг стоит в лифте, который поднимается с ускорением 1 м/с². Найдите его вес (g = 10 м/с²).

Решение: P = m(g + a) = 50 · (10 + 1) = 550 Н.

# Проверьте себя
- Почему при резком старте автобуса пассажиров отбрасывает назад?
- С каким ускорением движется тело массой 4 кг под действием силы 10 Н?
- Почему силы действия и противодействия не уравновешивают друг друга?

Ответы: по инерции тела сохраняют прежнюю скорость; 2,5 м/с²; они приложены к разным телам.
`,

  python: `
# Первая программа
Python — язык программирования с простым и понятным синтаксисом. На нём пишут сайты, анализируют данные, управляют роботами и решают олимпиадные задачи.

Первая программа выводит текст на экран:

\`\`\`
print("Salom, dunyo!")
\`\`\`

Функция print показывает на экране то, что записано в скобках. Текст берут в кавычки.

# Переменные и ввод
Переменная — это имя, под которым хранится значение. Знак = означает «присвоить».

\`\`\`
name = input("Как тебя зовут? ")
age = int(input("Сколько тебе лет? "))
print("Привет,", name)
print("Через 5 лет тебе будет", age + 5)
\`\`\`

Функция input всегда возвращает строку. Чтобы получить число, строку переводят в целое с помощью int.

# Условия
Команда if выполняет блок кода, только если условие истинно. Отступ в четыре пробела показывает, какие строки входят в блок.

\`\`\`
mark = int(input("Оценка: "))
if mark == 5:
    print("Отлично!")
elif mark >= 3:
    print("Хорошо, но можно лучше")
else:
    print("Нужно повторить тему")
\`\`\`

Сравнения: == (равно), != (не равно), <, >, <=, >=.

# Циклы
Цикл for повторяет действия для каждого элемента. Функция range(1, 6) даёт числа от 1 до 5 — правая граница не входит.

\`\`\`
for i in range(1, 6):
    print(i, "в квадрате =", i * i)
\`\`\`

Цикл while повторяет действия, пока условие истинно:

\`\`\`
n = 1
while n < 100:
    n = n * 2
print(n)
\`\`\`

Эта программа выведет 128: первое число вида 2ⁿ, которое не меньше 100.

# Списки
Список хранит несколько значений по порядку. Нумерация элементов начинается с нуля.

\`\`\`
marks = [5, 4, 5, 3, 5]
print(marks[0])
print(len(marks))
print(sum(marks) / len(marks))
marks.append(4)
\`\`\`

Здесь выводятся первая оценка, количество оценок и средний балл; append добавляет элемент в конец списка.

# Функции
Функция — именованный кусок кода, который можно вызывать много раз. Ключевое слово return возвращает результат.

\`\`\`
def average(values):
    return sum(values) / len(values)

print(average([5, 4, 4]))
\`\`\`

# Задачи для практики
- Напишите программу, которая спрашивает два числа и выводит большее из них.
- Выведите таблицу умножения на 7 с помощью цикла for.
- Дан список оценок. Посчитайте, сколько в нём пятёрок.
- Напишите функцию is_even(n), которая возвращает True для чётных чисел.
`,

  tashkent: `
# Qadimgi Choch
Toshkent — Markaziy Osiyodagi eng qadimgi shaharlardan biri. Uning atrofidagi vohani qadimda Choch yoki Shosh deb atashgan. Chirchiq daryosi vodiysidagi unumdor yerlar bu yerda dehqonchilik va hunarmandchilik rivojlanishiga yordam bergan.

2009-yilda Toshkentning 2200 yilligi keng nishonlandi. Bu sana arxeologlar topgan qadimiy manzilgohlar asosida belgilangan.

# Buyuk ipak yo'li
Shahar Xitoy va O'rta yer dengizi o'rtasidagi savdo yo'llari kesishgan joyda joylashgan. Karvonlar bu yerga ipak, chinni, ziravorlar olib kelgan, bu yerdan esa paxta matolari, qurol-aslaha va qishloq xo'jaligi mahsulotlari olib ketilgan.

O'rta asrlarda shahar Binkat deb ham atalgan. Keyinroq u Toshkent deb atala boshlagan; bu nom ko'pincha "tosh shahar" deb tushuntiriladi.

# Eski shahar
Eski shaharning markazida Chorsu bozori joylashgan. Uning katta gumbazli binosi bugun ham shaharning ramzlaridan biri.

Hazrati Imom majmuasi — Toshkentning muhim tarixiy maskanlaridan biri. Majmuadagi kutubxonada qadimiy qo'lyozmalar, jumladan, mashhur Usmon Qur'oni saqlanadi.

Eski shahar mahallalarida hunarmandlar avloddan avlodga kasbini o'rgatib kelgan: kulollar, misgarlar, zargarlar, do'ppido'zlar.

# Zilzila va yangi shahar
1966-yil 26-aprelda Toshkentda kuchli zilzila sodir bo'ldi. Ko'plab uylar vayron bo'ldi, minglab oilalar boshpanasiz qoldi.

Shaharni tiklashda butun mamlakatdan quruvchilar ishtirok etdi. Qisqa vaqt ichida yangi turar joy mavzelari, keng ko'chalar va bog'lar barpo etildi. Keyingi yillarda Chilonzor, Yunusobod kabi katta mavzelar kengaydi.

# Zamonaviy Toshkent
1977-yilda Toshkent metrosi ochildi — u Markaziy Osiyodagi birinchi metro bo'ldi. Ko'plab bekatlar milliy naqshlar va rangli bezaklar bilan bezatilgan.

1985-yilda balandligi 375 metr bo'lgan Toshkent teleminorasi qurib bitkazildi. U hanuzgacha shaharning eng baland inshootlaridan biri.

Bugun Toshkent — O'zbekiston poytaxti, millionlab aholi yashaydigan shahar, universitetlar, teatrlar, muzeylar va yangi texnologik markazlar shahri.

# Savollar
- Qadimda Toshkent vohasi qanday nomlangan?
- Nima uchun shahar savdo uchun qulay joyda bo'lgan?
- 1966-yilgi zilziladan keyin shahar qanday o'zgardi?
- Sizning mahallangiz yoki ko'changiz tarixi haqida nimalarni bilasiz? Kattalardan so'rab, qisqa hikoya yozing.
`,

  zumrad: `
# Zumrad
Qadim zamonda bir chol yashar ekan. Uning Zumrad ismli qizi bor ekan. Zumradning onasi erta vafot etgan, chol esa boshqa ayolga uylangan ekan. O'gay onaning ham bir qizi bor ekan, uning ismi Qimmat.

Zumrad mehnatkash va mehribon qiz bo'lib, uyning barcha ishlarini qilarkan: suv tashirkan, non yoparkan, sigirni sog'arkan. Qimmat esa kun bo'yi dangasalik qilib yotarkan.

O'gay ona Zumradni yomon ko'rarkan. Bir kuni u cholga: "Qizingni o'rmonga olib borib qoldirib kel", — debdi. Chol qayg'ursa ham, xotiniga qarshi chiqolmabdi.

# O'rmondagi kulba
Zumrad o'rmonda yolg'iz qolibdi. U qo'rqsa ham yig'lab o'tirmabdi, yo'l izlab ketibdi. Kechga yaqin u kichkina kulbaga duch kelibdi. Kulbada oppoq sochli bir kampir yashar ekan.

— Kel, qizim, — debdi kampir. — Charchagan ko'rinasan.

Zumrad kampirga salom beribdi, uning uyini supurib, o'choqqa o't yoqib, ovqat pishiribdi. Kampirning sochlarini tarab qo'yibdi. Kampir Zumradning odobi va mehnatini ko'rib, xursand bo'libdi.

# Ikki sandiq
Ertasi kuni kampir Zumradga ikki sandiqni ko'rsatibdi: biri katta va chiroyli, ikkinchisi kichkina va oddiy.

— Qaysi birini xohlasang, olgin, — debdi kampir.

Zumrad kamtarlik bilan kichkina sandiqni tanlabdi. Kampir uni duo qilib, uyiga kuzatib qo'yibdi. Uyga yetganda Zumrad sandiqni ochibdi — ichidan qimmatbaho toshlar va chiroyli kiyimlar chiqibdi. Chol qizini ko'rib, quvonib ketibdi.

# Qimmatning sayohati
O'gay ona buni ko'rib, hasad qilibdi va o'z qizini ham o'rmonga jo'natibdi. Qimmat kampirning kulbasiga kelibdi, ammo salom ham bermabdi.

— Menga ovqat ber, men charchadim! — debdi Qimmat.

U hech qanday ish qilmabdi, kampirga qo'pol gapiribdi. Ertasi kuni u o'ylamay katta sandiqni olibdi. Uyga yetib, sandiqni ochishganda ichidan ilonlar va chayonlar chiqibdi.

# Ertakdan saboq
Ertak bizga mehnat, odob va kamtarlik oxir-oqibat yaxshilik keltirishini, dangasalik va qo'pollik esa kishini baxtsiz qilishini o'rgatadi.

- Zumrad qanday qiz edi? Uni uchta so'z bilan ta'riflang.
- Nima uchun Zumrad kichkina sandiqni tanladi?
- Siz kampirning o'rnida bo'lganingizda nima qilardingiz?
- Zumradning rasmini chizing.
`,

  kids: `
# Как Тимур искал осень
Утром Тимур спросил бабушку: «Где живёт осень?» Бабушка улыбнулась: «Поищи сам».

Тимур вышел во двор. На тротуаре лежали жёлтые листья чинары. «Вот где она!» — подумал Тимур. Но потом он увидел, что у соседки на подоконнике лежит большая жёлтая айва. А на базаре продавали гранаты, красные, как фонарики.

Вечером Тимур сказал бабушке: «Осень живёт везде. Она во дворе, на подоконнике и на базаре». Бабушка кивнула: «Значит, ты её нашёл».

> Вопрос: где Тимур нашёл осень? Назови три места.

# Пуговица
У кота Мурзика была любимая игрушка — большая зелёная пуговица. Он гонял её по полу, пока она не закатилась под шкаф.

Мурзик лёг возле шкафа и стал ждать. Он ждал час, потом ещё час. Пуговица не выкатывалась.

Тогда пришла Мадина, достала линейку и вытащила пуговицу. Мурзик громко замурлыкал. «Иногда нужно не ждать, а попросить помощи», — сказала Мадина.

> Вопрос: чему научился Мурзик?

# Самая длинная тень
Аня и Сардор играли на школьном дворе. «Моя тень длиннее!» — сказал Сардор. «Нет, моя!» — ответила Аня.

Учитель предложил: «Давайте измерим тени утром, в обед и вечером». Утром тени были длинные. В обед — совсем короткие. А вечером снова вытянулись через весь двор.

«Значит, длина тени зависит не от нас, а от солнца», — догадалась Аня. «Когда солнце высоко, тень короткая», — добавил Сардор.

> Вопрос: когда тень самая короткая?

# Дождь
Ночью пошёл дождь. Утром улица стала чистой, а воздух — свежим. Лужи блестели, как зеркала.

Лола надела резиновые сапоги и пошла в школу. По дороге она увидела, как воробьи купаются в луже. Они хлопали крыльями и брызгались.

«Дождь — это праздник для воробьёв», — подумала Лола и улыбнулась.

> Вопрос: что делали воробьи после дождя?

# Новая книга
В пятницу класс пошёл в школьную библиотеку. Библиотекарь показала полку с новыми книгами.

Бекзод выбрал книгу про динозавров, Зарина — сказки, а Ислом долго не мог решить. «Возьми ту, у которой самая интересная первая страница», — посоветовала библиотекарь.

Ислом прочитал первые строчки трёх книг и выбрал ту, где мальчик нашёл карту сокровищ. Дома он читал её до самого ужина.

> Вопрос: как Ислом выбрал книгу? Как выбираешь книги ты?
`,

  words: `
# Colours
Red, blue, green, yellow, orange, purple, pink, black, white, brown.

The sun is yellow. The sky is blue. The grass is green. My bag is red.

> Find something red in your classroom. Say: "It is red."

# Toys
A ball, a doll, a car, a kite, a robot, a teddy bear, a puzzle, a train.

I have got a ball. My sister has got a doll. Look at my kite! It is big and orange.

> Draw your favourite toy. Write its name and its colour.

# My family
Mother, father, sister, brother, grandmother, grandfather, baby.

This is my mother. She is kind. This is my grandfather. He is tall. I love my family.

> Say three sentences about your family: "This is my…".

# Numbers
One, two, three, four, five, six, seven, eight, nine, ten.

I have got two hands and ten fingers. There are seven days in a week. A cat has got four legs.

> Count the windows in your classroom. How many are there?

# A short story: Anna's kite
Anna has got a new kite. It is red and yellow. She goes to the park with her brother.

The wind is strong. The kite flies up, up, up! "Look!" says Anna. "My kite is in the sky!"

Her brother laughs. "It is a bird!" he says. "No," says Anna, "it is my kite."

> Questions: What colour is Anna's kite? Who goes to the park with Anna?
`,

  diary: `
# O'qish kundaligi nima
O'qish kundaligi — o'qigan kitoblaringiz haqida yozib boradigan daftar. Unda kitob nomi, muallifi va sizga nima yoqqani yoziladi.

Kundalik yuritish kitobni yaxshiroq eslab qolishga, fikrni so'z bilan aytishga va ko'proq o'qishga yordam beradi.

# Kundalikka nimalarni yozamiz
Har bir kitob uchun bitta sahifa ajrating. Sahifaga quyidagilarni yozing:

- Kitob nomi va muallifi.
- Qachon o'qishni boshladingiz va tugatdingiz.
- Bosh qahramonlar: ular kim, qanday?
- Eng qiziq joy: bir-ikki gap bilan yozing.
- Kitob nimani o'rgatdi?
- Kitobga baho bering: bitta yulduzchadan beshtagacha.
- Eng yoqqan qahramoningiz rasmini chizing.

# Namuna
> Kitob: «Zumrad va Qimmat», o'zbek xalq ertagi.
> Qahramonlar: Zumrad — mehnatkash va odobli qiz; Qimmat — dangasa va qo'pol.
> Eng qiziq joy: Zumrad kichkina sandiqni tanlagani.
> Kitob o'rgatdi: yaxshilik va mehnat albatta qadrlanadi.
> Bahom: beshta yulduzcha.

# Ota-onalarga maslahat
Bolangiz bilan birga o'qing: bir sahifani siz, keyingisini u o'qisin.

O'qib bo'lgach, savol bering: "Sen qahramon o'rnida nima qilarding?" To'g'ri yoki noto'g'ri javob yo'q — muhimi, bola o'z fikrini aytsin.

Kundalikni maqtang va har oy birga varaqlang. Ko'p kitob o'qilganini ko'rish bolani ruhlantiradi.
`,

  mathgames: `
# Разминка
Решите в уме и проверьте ответы в конце главы.

- У Азизы было 7 яблок. Она дала брату 3 яблока. Сколько яблок осталось у Азизы?
- На ветке сидели 5 воробьёв. Прилетели ещё 4. Сколько стало воробьёв?
- В коробке 10 карандашей. Красных — 6, остальные синие. Сколько синих карандашей?

Ответы: 4 яблока; 9 воробьёв; 4 синих карандаша.

# Загадки с подвохом
Прочитайте внимательно: в каждой загадке есть хитрость.

- Что тяжелее: килограмм ваты или килограмм гвоздей?
- У трёх братьев есть по одной сестре. Сколько всего детей в семье?
- Петух снёс яйцо на крыше. В какую сторону оно покатится?

Ответы: они весят одинаково — по килограмму; четверо детей — у братьев одна и та же сестра; петухи не несут яиц.

# Игра «Цепочка»
Играют двое или больше. Первый называет число от 1 до 10. Следующий прибавляет к нему 2 и называет результат. Третий снова прибавляет 2 — и так по кругу.

Кто ошибётся, начинает новую цепочку. Когда станет легко, прибавляйте 3, а потом — 5.

> Попробуйте: 4, 6, 8, … Какое число будет пятым?

Ответ: 12.

# Таблица умножения в игре
Возьмите два кубика. Бросьте их и перемножьте выпавшие числа. Кто первым правильно назовёт ответ, получает очко.

Игра помогает запомнить таблицу умножения быстрее, чем простое повторение.

# Задачи на смекалку
- Мама испекла 12 самсы и разложила их поровну на 3 тарелки. Сколько самсы на каждой тарелке?
- Урок длится 45 минут. Прошло 20 минут. Сколько минут осталось?
- Улитка ползёт по столбу высотой 5 метров. Днём поднимается на 2 метра, а ночью сползает на 1 метр. За сколько дней она доберётся до вершины?

Ответы: по 4 самсы; 25 минут; за 4 дня — на четвёртый день она поднимется с 3 метров до 5 и уже не сползёт.
`,
};

const cache = new Map<string, EText>();

/** Текст электронного материала по id (null — нет такого текста). */
export function getText(id: string): EText | null {
  if (!(id in SRC)) return null;
  let t = cache.get(id);
  if (!t) {
    t = parseText(id, SRC[id]);
    cache.set(id, t);
  }
  return t;
}

export const TEXT_IDS = Object.keys(SRC);
