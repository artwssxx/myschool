import type { L } from "@/lib/i18n";

// Учебные материалы к темам уроков демо-школ: вступление, определения «термин — это определение»
// и несколько фактов. Из них собираются источники конспектов (lib/notebooks/sources.ts) и готовые
// колоды карточек (lib/flashcards/ready.ts). Ключ — название темы по-русски, как в каталоге предметов.
// Позже материалы придут из базы школы (материалы уроков учителя), формат текста тот же.

export interface TopicNote {
  intro: L;
  /** Термин и определение. В тексте материала: «Термин — это определение.» / «Termin — bu ta'rif.» */
  terms: { t: L; d: L }[];
  extra: L[];
}

type T = [tRu: string, tUz: string, dRu: string, dUz: string];
type X = [ru: string, uz: string];

function n(intro: X, terms: T[], extra: X[] = []): TopicNote {
  return {
    intro: { ru: intro[0], uz: intro[1] },
    terms: terms.map(([tRu, tUz, dRu, dUz]) => ({ t: { ru: tRu, uz: tUz }, d: { ru: dRu, uz: dUz } })),
    extra: extra.map(([ru, uz]) => ({ ru, uz })),
  };
}

export const NOTES: Record<string, TopicNote> = {
  // ── Алгебра
  "Квадратные уравнения": n(
    ["Квадратные уравнения решают через дискриминант или по теореме Виета.", "Kvadrat tenglamalar diskriminant yoki Viyet teoremasi orqali yechiladi."],
    [
      ["Квадратное уравнение", "Kvadrat tenglama", "уравнение вида ax² + bx + c = 0, где a ≠ 0", "a ≠ 0 bo'lganda ax² + bx + c = 0 ko'rinishidagi tenglama"],
      ["Дискриминант", "Diskriminant", "число D = b² − 4ac, по которому определяют количество корней", "ildizlar sonini aniqlaydigan D = b² − 4ac soni"],
      ["Корень уравнения", "Tenglama ildizi", "значение переменной, при котором уравнение становится верным равенством", "tenglamani to'g'ri tenglikka aylantiradigan o'zgaruvchi qiymati"],
    ],
    [
      ["Если D > 0, уравнение имеет два корня; если D = 0, один корень; если D < 0, действительных корней нет.", "Agar D > 0 bo'lsa, tenglama ikkita ildizga ega; D = 0 bo'lsa, bitta ildiz; D < 0 bo'lsa, haqiqiy ildizlar yo'q."],
      ["Корни находят по формуле x = (−b ± √D) / 2a.", "Ildizlar x = (−b ± √D) / 2a formulasi bilan topiladi."],
    ],
  ),
  "Теорема Виета": n(
    ["Теорема Виета связывает корни квадратного уравнения с его коэффициентами.", "Viyet teoremasi kvadrat tenglama ildizlarini uning koeffitsiyentlari bilan bog'laydi."],
    [
      ["Теорема Виета", "Viyet teoremasi", "утверждение, что для уравнения x² + px + q = 0 сумма корней равна −p, а произведение равно q", "x² + px + q = 0 tenglama uchun ildizlar yig'indisi −p ga, ko'paytmasi q ga tengligi haqidagi tasdiq"],
      ["Приведённое квадратное уравнение", "Keltirilgan kvadrat tenglama", "квадратное уравнение, у которого старший коэффициент равен 1", "bosh koeffitsiyenti 1 ga teng kvadrat tenglama"],
    ],
    [
      ["Теорема Виета помогает подбирать корни устно и проверять решение.", "Viyet teoremasi ildizlarni og'zaki tanlash va yechimni tekshirishga yordam beradi."],
      ["Обратная теорема Виета позволяет составить уравнение по известным корням.", "Viyetning teskari teoremasi ma'lum ildizlar bo'yicha tenglama tuzishga imkon beradi."],
    ],
  ),
  Неравенства: n(
    ["Неравенства показывают, какое выражение больше, и решаются похоже на уравнения.", "Tengsizliklar qaysi ifoda kattaligini ko'rsatadi va tenglamalarga o'xshab yechiladi."],
    [
      ["Линейное неравенство", "Chiziqli tengsizlik", "неравенство вида ax + b > 0 (или <, ≥, ≤)", "ax + b > 0 (yoki <, ≥, ≤) ko'rinishidagi tengsizlik"],
      ["Решение неравенства", "Tengsizlik yechimi", "множество всех значений переменной, при которых неравенство верно", "tengsizlik to'g'ri bo'ladigan o'zgaruvchining barcha qiymatlari to'plami"],
      ["Метод интервалов", "Intervallar usuli", "способ решения, при котором прямую делят нулями выражения и проверяют знак на каждом промежутке", "ifoda nollari bilan son o'qini bo'laklarga bo'lib, har bir oraliqda ishorani tekshirish usuli"],
    ],
    [["При умножении обеих частей неравенства на отрицательное число знак неравенства меняется на противоположный.", "Tengsizlikning ikkala qismi manfiy songa ko'paytirilganda tengsizlik belgisi teskarisiga o'zgaradi."]],
  ),
  "Функция и её график": n(
    ["График функции показывает, как меняется y при изменении x.", "Funksiya grafigi x o'zgarganda y qanday o'zgarishini ko'rsatadi."],
    [
      ["Функция", "Funksiya", "правило, по которому каждому значению x соответствует единственное значение y", "har bir x qiymatiga yagona y qiymatini mos qo'yadigan qoida"],
      ["Область определения", "Aniqlanish sohasi", "все значения аргумента, при которых функция имеет смысл", "funksiya ma'noga ega bo'ladigan argumentning barcha qiymatlari"],
      ["Парабола", "Parabola", "график квадратичной функции y = ax² + bx + c", "y = ax² + bx + c kvadrat funksiyaning grafigi"],
    ],
    [["Если a > 0, ветви параболы направлены вверх, если a < 0, вниз.", "Agar a > 0 bo'lsa, parabola tarmoqlari yuqoriga, a < 0 bo'lsa, pastga yo'nalgan."]],
  ),
  "Арифметическая прогрессия": n(
    ["Прогрессии описывают последовательности, которые растут по правилу.", "Progressiyalar qoida bo'yicha o'sadigan ketma-ketliklarni tavsiflaydi."],
    [
      ["Арифметическая прогрессия", "Arifmetik progressiya", "последовательность, в которой каждый член, начиная со второго, равен предыдущему плюс одно и то же число d", "ikkinchisidan boshlab har bir hadi oldingi hadga bir xil d sonini qo'shishdan hosil bo'ladigan ketma-ketlik"],
      ["Разность прогрессии", "Progressiya ayirmasi", "число d, на которое отличаются соседние члены", "qo'shni hadlar farq qiladigan d soni"],
    ],
    [
      ["n-й член находят по формуле aₙ = a₁ + (n − 1)d.", "n-hadi aₙ = a₁ + (n − 1)d formulasi bilan topiladi."],
      ["Сумма первых n членов равна Sₙ = (a₁ + aₙ) · n / 2.", "Dastlabki n ta had yig'indisi Sₙ = (a₁ + aₙ) · n / 2 ga teng."],
    ],
  ),
  "Системы уравнений": n(
    ["Систему решают, когда нужно найти значения, подходящие сразу к нескольким уравнениям.", "Sistema bir vaqtning o'zida bir nechta tenglamaga mos keladigan qiymatlarni topish kerak bo'lganda yechiladi."],
    [
      ["Система уравнений", "Tenglamalar sistemasi", "несколько уравнений, для которых ищут общее решение", "umumiy yechimi izlanadigan bir nechta tenglama"],
      ["Метод подстановки", "O'rniga qo'yish usuli", "способ, при котором одну переменную выражают через другую и подставляют во второе уравнение", "bir o'zgaruvchini boshqasi orqali ifodalab, ikkinchi tenglamaga qo'yish usuli"],
      ["Метод сложения", "Qo'shish usuli", "способ, при котором уравнения складывают так, чтобы одна переменная исчезла", "bir o'zgaruvchi yo'qoladigan qilib tenglamalarni qo'shish usuli"],
    ],
  ),
  // ── Геометрия
  "Подобие треугольников": n(
    ["Подобные фигуры имеют одинаковую форму, но разный размер.", "O'xshash shakllar bir xil shaklga, lekin har xil o'lchamga ega."],
    [
      ["Подобные треугольники", "O'xshash uchburchaklar", "треугольники, у которых углы равны, а стороны пропорциональны", "burchaklari teng, tomonlari esa proporsional bo'lgan uchburchaklar"],
      ["Коэффициент подобия", "O'xshashlik koeffitsiyenti", "отношение соответствующих сторон подобных фигур", "o'xshash shakllar mos tomonlarining nisbati"],
    ],
    [
      ["Первый признак подобия: два угла одного треугольника равны двум углам другого.", "O'xshashlikning birinchi alomati: bir uchburchakning ikki burchagi ikkinchisining ikki burchagiga teng."],
      ["Площади подобных фигур относятся как квадрат коэффициента подобия.", "O'xshash shakllar yuzlarining nisbati o'xshashlik koeffitsiyentining kvadratiga teng."],
    ],
  ),
  "Теорема Пифагора": n(
    ["Теорема Пифагора работает только для прямоугольных треугольников.", "Pifagor teoremasi faqat to'g'ri burchakli uchburchaklar uchun o'rinli."],
    [
      ["Теорема Пифагора", "Pifagor teoremasi", "утверждение, что в прямоугольном треугольнике квадрат гипотенузы равен сумме квадратов катетов", "to'g'ri burchakli uchburchakda gipotenuza kvadrati katetlar kvadratlari yig'indisiga tengligi haqidagi tasdiq"],
      ["Гипотенуза", "Gipotenuza", "сторона прямоугольного треугольника, лежащая напротив прямого угла", "to'g'ri burchakli uchburchakning to'g'ri burchak qarshisidagi tomoni"],
      ["Катет", "Katet", "сторона прямоугольного треугольника, прилежащая к прямому углу", "to'g'ri burchakli uchburchakning to'g'ri burchakka yopishgan tomoni"],
    ],
    [["Формула теоремы: c² = a² + b², самый известный пример — тройка 3, 4, 5.", "Teorema formulasi: c² = a² + b², eng mashhur misol — 3, 4, 5 uchligi."]],
  ),
  "Площадь многоугольников": n(
    ["Площадь многоугольника часто находят, разбивая его на треугольники.", "Ko'pburchak yuzi ko'pincha uni uchburchaklarga bo'lish orqali topiladi."],
    [
      ["Площадь", "Yuz", "величина, показывающая, какую часть плоскости занимает фигура", "shakl tekislikning qancha qismini egallashini ko'rsatadigan kattalik"],
      ["Площадь треугольника", "Uchburchak yuzi", "половина произведения основания на высоту: S = a · h / 2", "asos bilan balandlik ko'paytmasining yarmi: S = a · h / 2"],
      ["Площадь трапеции", "Trapetsiya yuzi", "произведение полусуммы оснований на высоту", "asoslar yarim yig'indisining balandlikka ko'paytmasi"],
    ],
    [["Площадь параллелограмма равна произведению стороны на высоту, проведённую к ней.", "Parallelogramm yuzi tomon bilan unga tushirilgan balandlik ko'paytmasiga teng."]],
  ),
  Векторы: n(
    ["Векторы описывают величины, у которых важны и размер, и направление.", "Vektorlar kattaligi ham, yo'nalishi ham muhim bo'lgan kattaliklarni tavsiflaydi."],
    [
      ["Вектор", "Vektor", "направленный отрезок, у которого есть длина и направление", "uzunligi va yo'nalishi bor yo'naltirilgan kesma"],
      ["Коллинеарные векторы", "Kollinear vektorlar", "векторы, лежащие на одной прямой или на параллельных прямых", "bir to'g'ri chiziqda yoki parallel to'g'ri chiziqlarda yotgan vektorlar"],
      ["Скалярное произведение", "Skalyar ko'paytma", "произведение длин векторов на косинус угла между ними", "vektorlar uzunliklari bilan ular orasidagi burchak kosinusining ko'paytmasi"],
    ],
    [["Векторы складывают по правилу треугольника или параллелограмма.", "Vektorlar uchburchak yoki parallelogramm qoidasi bo'yicha qo'shiladi."]],
  ),
  // ── Физика
  "Законы Ньютона": n(
    ["Три закона Ньютона описывают, как силы меняют движение тел.", "Nyutonning uchta qonuni kuchlar jismlar harakatini qanday o'zgartirishini tavsiflaydi."],
    [
      ["Первый закон Ньютона", "Nyutonning birinchi qonuni", "закон инерции: тело сохраняет покой или равномерное прямолинейное движение, если действие других тел скомпенсировано", "inersiya qonuni: boshqa jismlar ta'siri muvozanatlashganda jism tinchlikni yoki to'g'ri chiziqli tekis harakatni saqlaydi"],
      ["Второй закон Ньютона", "Nyutonning ikkinchi qonuni", "закон, по которому ускорение тела пропорционально силе и обратно пропорционально массе: F = ma", "jism tezlanishi kuchga to'g'ri, massaga teskari proporsional ekanini ifodalovchi qonun: F = ma"],
      ["Третий закон Ньютона", "Nyutonning uchinchi qonuni", "закон, по которому тела действуют друг на друга с равными по модулю и противоположными по направлению силами", "jismlar bir-biriga moduli teng va yo'nalishi qarama-qarshi kuchlar bilan ta'sir qilishini ifodalovchi qonun"],
      ["Инерция", "Inersiya", "свойство тела сохранять скорость, если на него не действуют силы", "kuchlar ta'sir qilmaganda jismning tezligini saqlash xossasi"],
    ],
    [["Сила измеряется в ньютонах (Н).", "Kuch nyutonlarda (N) o'lchanadi."]],
  ),
  "Импульс тела": n(
    ["Импульс помогает описывать удары, выстрелы и реактивное движение.", "Impuls zarbalar, otishlar va reaktiv harakatni tavsiflashga yordam beradi."],
    [
      ["Импульс", "Impuls", "произведение массы тела на его скорость: p = mv", "jism massasining tezligiga ko'paytmasi: p = mv"],
      ["Закон сохранения импульса", "Impulsning saqlanish qonuni", "закон, по которому суммарный импульс замкнутой системы тел не меняется", "yopiq sistemadagi jismlarning umumiy impulsi o'zgarmasligini ifodalovchi qonun"],
      ["Реактивное движение", "Reaktiv harakat", "движение, возникающее при отделении от тела его части с некоторой скоростью", "jismdan uning bir qismi ma'lum tezlik bilan ajralganda vujudga keladigan harakat"],
    ],
    [["Импульс измеряется в кг·м/с.", "Impuls kg·m/s da o'lchanadi."]],
  ),
  "Работа и мощность": n(
    ["Работа и мощность показывают, сколько энергии передано и как быстро.", "Ish va quvvat qancha energiya va qanchalik tez uzatilganini ko'rsatadi."],
    [
      ["Механическая работа", "Mexanik ish", "величина, равная произведению силы на путь в направлении силы: A = Fs", "kuchning kuch yo'nalishidagi yo'lga ko'paytmasiga teng kattalik: A = Fs"],
      ["Мощность", "Quvvat", "работа, совершаемая за единицу времени: N = A / t", "vaqt birligida bajarilgan ish: N = A / t"],
      ["Джоуль", "Joul", "единица работы и энергии, равная работе силы 1 Н на пути 1 м", "1 N kuchning 1 m yo'lda bajargan ishiga teng ish va energiya birligi"],
    ],
    [["Мощность измеряется в ваттах: 1 Вт = 1 Дж/с.", "Quvvat vattlarda o'lchanadi: 1 Vt = 1 J/s."]],
  ),
  "Электрический ток": n(
    ["Электрическая цепь состоит из источника тока, проводов и потребителей.", "Elektr zanjiri tok manbai, simlar va iste'molchilardan iborat."],
    [
      ["Электрический ток", "Elektr toki", "упорядоченное движение заряженных частиц", "zaryadlangan zarralarning tartibli harakati"],
      ["Сила тока", "Tok kuchi", "заряд, проходящий через сечение проводника за единицу времени; измеряется в амперах", "o'tkazgich kesimidan vaqt birligida o'tadigan zaryad; amperlarda o'lchanadi"],
      ["Закон Ома", "Om qonuni", "закон, по которому сила тока на участке цепи равна напряжению, делённому на сопротивление: I = U / R", "zanjir qismidagi tok kuchi kuchlanishni qarshilikka bo'lganiga tengligini ifodalovchi qonun: I = U / R"],
    ],
    [["Напряжение измеряют вольтметром, силу тока измеряют амперметром.", "Kuchlanish voltmetr bilan, tok kuchi esa ampermetr bilan o'lchanadi."]],
  ),
  // ── Химия
  "Периодическая система": n(
    ["Положение элемента в таблице подсказывает его свойства.", "Elementning jadvaldagi o'rni uning xossalariga ishora qiladi."],
    [
      ["Периодическая система", "Davriy sistema", "таблица химических элементов, упорядоченных по возрастанию заряда ядра", "yadro zaryadi ortib borishi tartibida joylashtirilgan kimyoviy elementlar jadvali"],
      ["Период", "Davr", "горизонтальный ряд элементов с одинаковым числом электронных слоёв", "elektron qavatlari soni bir xil bo'lgan elementlarning gorizontal qatori"],
      ["Группа", "Guruh", "вертикальный столбец элементов со сходными свойствами", "xossalari o'xshash elementlarning vertikal ustuni"],
    ],
    [["Периодический закон открыл Д. И. Менделеев в 1869 году.", "Davriy qonunni D. I. Mendeleyev 1869-yilda kashf etgan."]],
  ),
  "Химическая связь": n(
    ["Тип химической связи определяет свойства вещества.", "Kimyoviy bog'lanish turi moddaning xossalarini belgilaydi."],
    [
      ["Ковалентная связь", "Kovalent bog'lanish", "связь за счёт общих электронных пар между атомами", "atomlar o'rtasidagi umumiy elektron juftlar hisobiga hosil bo'ladigan bog'lanish"],
      ["Ионная связь", "Ion bog'lanish", "связь между ионами с противоположными зарядами", "qarama-qarshi zaryadli ionlar orasidagi bog'lanish"],
      ["Электроотрицательность", "Elektromanfiylik", "способность атома притягивать к себе электроны", "atomning elektronlarni o'ziga tortish qobiliyati"],
    ],
    [["Металлическая связь характерна для металлов и объясняет их электропроводность.", "Metall bog'lanish metallarga xos bo'lib, ularning elektr o'tkazuvchanligini tushuntiradi."]],
  ),
  "Окислительно-восстановительные реакции": n(
    ["В окислительно-восстановительных реакциях электроны переходят от одних атомов к другим.", "Oksidlanish-qaytarilish reaksiyalarida elektronlar bir atomlardan boshqalariga o'tadi."],
    [
      ["Окислительно-восстановительная реакция", "Oksidlanish-qaytarilish reaksiyasi", "реакция, в которой меняются степени окисления атомов", "atomlarning oksidlanish darajalari o'zgaradigan reaksiya"],
      ["Окислитель", "Oksidlovchi", "вещество, которое принимает электроны", "elektronlarni qabul qiladigan modda"],
      ["Восстановитель", "Qaytaruvchi", "вещество, которое отдаёт электроны", "elektronlarni beradigan modda"],
    ],
    [["Коэффициенты в таких реакциях подбирают методом электронного баланса.", "Bunday reaksiyalarda koeffitsiyentlar elektron balans usuli bilan tanlanadi."]],
  ),
  // ── Биология
  "Строение клетки": n(
    ["Все живые организмы состоят из клеток.", "Barcha tirik organizmlar hujayralardan tashkil topgan."],
    [
      ["Клетка", "Hujayra", "основная структурная и функциональная единица живых организмов", "tirik organizmlarning asosiy tuzilish va funksional birligi"],
      ["Ядро", "Yadro", "органоид, в котором хранится наследственная информация (ДНК)", "irsiy axborot (DNK) saqlanadigan organoid"],
      ["Митохондрия", "Mitoxondriya", "органоид, в котором вырабатывается энергия для клетки", "hujayra uchun energiya ishlab chiqaradigan organoid"],
    ],
    [["У растительных клеток есть клеточная стенка и хлоропласты, которых нет у животных клеток.", "O'simlik hujayralarida hayvon hujayralarida bo'lmagan hujayra devori va xloroplastlar bor."]],
  ),
  Фотосинтез: n(
    ["Фотосинтез даёт растениям пищу, а всем живым существам — кислород.", "Fotosintez o'simliklarga oziq, barcha tirik mavjudotlarga esa kislorod beradi."],
    [
      ["Фотосинтез", "Fotosintez", "процесс образования органических веществ из углекислого газа и воды на свету", "yorug'likda karbonat angidrid va suvdan organik moddalar hosil bo'lish jarayoni"],
      ["Хлорофилл", "Xlorofill", "зелёный пигмент, который поглощает энергию света", "yorug'lik energiyasini yutadigan yashil pigment"],
      ["Хлоропласт", "Xloroplast", "органоид растительной клетки, в котором идёт фотосинтез", "o'simlik hujayrasining fotosintez boradigan organoidi"],
    ],
    [["В ходе фотосинтеза растения выделяют кислород.", "Fotosintez jarayonida o'simliklar kislorod ajratadi."]],
  ),
  "Генетика: законы Менделя": n(
    ["Грегор Мендель открыл законы наследования, скрещивая горох.", "Gregor Mendel no'xatni chatishtirib, irsiyat qonunlarini kashf etgan."],
    [
      ["Ген", "Gen", "участок ДНК, который отвечает за определённый признак", "ma'lum belgi uchun javob beradigan DNK qismi"],
      ["Доминантный признак", "Dominant belgi", "признак, который проявляется у гибрида первого поколения", "birinchi avlod duragayida namoyon bo'ladigan belgi"],
      ["Рецессивный признак", "Retsessiv belgi", "признак, который подавляется доминантным", "dominant belgi tomonidan bostiriladigan belgi"],
    ],
    [["Во втором поколении при моногибридном скрещивании наблюдается расщепление 3 : 1.", "Monoduragay chatishtirishda ikkinchi avlodda 3 : 1 nisbatda ajralish kuzatiladi."]],
  ),
  // ── Английский
  "Present Perfect": n(
    ["Present Perfect связывает прошлое с настоящим.", "Present Perfect o'tmishni hozirgi zamon bilan bog'laydi."],
    [
      ["Present Perfect", "Present Perfect", "время для действий в прошлом, результат которых важен сейчас; форма have/has + V3", "natijasi hozir muhim bo'lgan o'tgan harakatlar uchun zamon; shakli have/has + V3"],
      ["Already", "Already", "наречие «уже», ставится между have и V3", "«allaqachon» ma'nosidagi ravish, have va V3 orasiga qo'yiladi"],
      ["Since", "Since", "предлог «с (какого-то момента)»: since 2020", "«...dan beri» ma'nosidagi predlog: since 2020"],
      ["For", "For", "предлог «в течение»: for two years", "«davomida» ma'nosidagi predlog: for two years"],
    ],
    [["Present Perfect не используют с точным временем в прошлом (yesterday, in 2019).", "Present Perfect o'tgan zamondagi aniq vaqt bilan (yesterday, in 2019) ishlatilmaydi."]],
  ),
  "Essay: opinion": n(
    ["Эссе-мнение строится вокруг одной главной мысли и аргументов.", "Fikr essesi bitta asosiy fikr va dalillar atrofida quriladi."],
    [
      ["Opinion essay", "Opinion essay", "эссе, в котором автор высказывает и аргументирует своё мнение", "muallif o'z fikrini bildirib, uni asoslaydigan esse"],
      ["Thesis statement", "Thesis statement", "предложение во введении с главной мыслью эссе", "kirish qismidagi essening asosiy fikri berilgan gap"],
      ["Linking words", "Linking words", "слова-связки: firstly, moreover, however, in conclusion", "bog'lovchi so'zlar: firstly, moreover, however, in conclusion"],
    ],
    [["Структура эссе: введение, два-три абзаца с аргументами, контраргумент и заключение.", "Esse tuzilishi: kirish, dalillar bilan ikki-uch xatboshi, qarshi dalil va xulosa."]],
  ),
  "Reading: science news": n(
    ["Научные новости читают в два прохода: сначала общая идея, потом детали.", "Ilmiy yangiliklar ikki bosqichda o'qiladi: avval umumiy g'oya, keyin tafsilotlar."],
    [
      ["Skimming", "Skimming", "быстрое чтение, чтобы понять общую идею текста", "matnning umumiy g'oyasini tushunish uchun tez o'qish"],
      ["Scanning", "Scanning", "поиск в тексте конкретной информации: дат, имён, чисел", "matndan aniq ma'lumotni izlash: sanalar, ismlar, raqamlar"],
      ["Headline", "Headline", "заголовок новости, кратко передающий её суть", "yangilik mazmunini qisqa ifodalaydigan sarlavha"],
    ],
  ),
  "Listening practice": n(
    ["Аудирование тренируют от общего смысла к деталям.", "Tinglab tushunish umumiy ma'nodan tafsilotlarga qarab mashq qilinadi."],
    [
      ["Gist listening", "Gist listening", "слушание для понимания общего смысла", "umumiy ma'noni tushunish uchun tinglash"],
      ["Detailed listening", "Detailed listening", "слушание для понимания деталей: чисел, имён, причин", "tafsilotlarni tushunish uchun tinglash: raqamlar, ismlar, sabablar"],
      ["Signpost words", "Signpost words", "слова-указатели в речи: first, then, finally, but", "nutqdagi yo'naltiruvchi so'zlar: first, then, finally, but"],
    ],
  ),
  Conditionals: n(
    ["Условные предложения в английском делят на типы по реальности условия.", "Ingliz tilidagi shart gaplar shartning realligiga qarab turlarga bo'linadi."],
    [
      ["Zero Conditional", "Zero Conditional", "условие для общих истин: If + Present Simple, Present Simple", "umumiy haqiqatlar uchun shart: If + Present Simple, Present Simple"],
      ["First Conditional", "First Conditional", "реальное условие в будущем: If + Present Simple, will + V", "kelajakdagi real shart: If + Present Simple, will + V"],
      ["Second Conditional", "Second Conditional", "нереальное условие в настоящем: If + Past Simple, would + V", "hozirgi zamondagi noreal shart: If + Past Simple, would + V"],
    ],
  ),
  // ── Родной (узбекский) язык
  "Сложное предложение": n(
    ["Сложные предложения состоят из нескольких простых.", "Qo'shma gaplar bir nechta sodda gapdan tuziladi."],
    [
      ["Сложное предложение", "Qo'shma gap", "предложение из двух и более простых, связанных по смыслу и интонации", "mazmun va ohang jihatdan bog'langan ikki va undan ortiq sodda gapdan tuzilgan gap"],
      ["Сложносочинённое предложение", "Bog'langan qo'shma gap", "сложное предложение с равноправными частями, связанными союзами va, lekin, yoki", "teng huquqli qismlari va, lekin, yoki bog'lovchilari bilan bog'langan qo'shma gap"],
      ["Сложноподчинённое предложение", "Ergash gapli qo'shma gap", "сложное предложение, в котором одна часть зависит от другой", "bir qismi ikkinchisiga tobe bo'lgan qo'shma gap"],
    ],
  ),
  Причастие: n(
    ["Причастие в узбекском языке совмещает признаки глагола и прилагательного.", "Sifatdosh fe'l va sifat belgilarini o'zida birlashtiradi."],
    [
      ["Причастие", "Sifatdosh", "форма глагола, которая обозначает признак предмета по действию", "predmet belgisini harakat orqali bildiradigan fe'l shakli"],
      ["Аффиксы причастия", "Sifatdosh qo'shimchalari", "суффиксы -gan, -yotgan, -digan, -(a)r, -mas", "-gan, -yotgan, -digan, -(a)r, -mas qo'shimchalari"],
    ],
    [["Пример: o'qigan kitob — прочитанная книга.", "Misol: o'qigan kitob, yozilayotgan xat."]],
  ),
  "Деловое письмо": n(
    ["Деловые документы пишут по образцу и с обязательными реквизитами.", "Ish yuritish hujjatlari namuna bo'yicha va majburiy rekvizitlar bilan yoziladi."],
    [
      ["Заявление", "Ariza", "документ с просьбой, адресованный организации или должностному лицу", "tashkilot yoki mansabdor shaxsga yo'llangan iltimos bayon etilgan hujjat"],
      ["Объяснительная записка", "Tushuntirish xati", "документ, в котором объясняют причину события или поступка", "voqea yoki xatti-harakat sababi tushuntiriladigan hujjat"],
      ["Реквизиты", "Rekvizitlar", "обязательные части документа: адресат, автор, дата, подпись", "hujjatning majburiy qismlari: kimga, kimdan, sana, imzo"],
    ],
  ),
  // ── Русский язык
  "Сложноподчинённое предложение": n(
    ["В сложноподчинённом предложении есть главная и придаточная части.", "Ergash gapli qo'shma gapda bosh va ergash qismlar bor."],
    [
      ["Сложноподчинённое предложение", "Ergash gapli qo'shma gap", "сложное предложение, в котором придаточная часть зависит от главной", "ergash gap bosh gapga tobe bo'lgan qo'shma gap"],
      ["Придаточное предложение", "Ergash gap", "зависимая часть, которая отвечает на вопрос от главной", "bosh gapdan berilgan savolga javob bo'ladigan tobe qism"],
      ["Подчинительный союз", "Ergashtiruvchi bog'lovchi", "союз, присоединяющий придаточную часть: что, чтобы, потому что, когда", "ergash gapni bog'laydigan bog'lovchi: что, чтобы, потому что, когда"],
    ],
    [["Придаточная часть отделяется от главной запятой.", "Ergash gap bosh gapdan vergul bilan ajratiladi."]],
  ),
  "Деепричастный оборот": n(
    ["Деепричастный оборот добавляет к действию второе, дополнительное действие.", "Ravishdosh oborot asosiy harakatga qo'shimcha harakat qo'shadi."],
    [
      ["Деепричастие", "Ravishdosh", "форма глагола, обозначающая добавочное действие: читая, прочитав", "qo'shimcha harakatni bildiradigan fe'l shakli: читая, прочитав"],
      ["Деепричастный оборот", "Ravishdosh oborot", "деепричастие с зависимыми словами", "ravishdosh va unga tobe so'zlar"],
    ],
    [
      ["Деепричастный оборот всегда выделяется запятыми.", "Ravishdosh oborot doim vergul bilan ajratiladi."],
      ["Действие деепричастия и сказуемого должно относиться к одному лицу.", "Ravishdosh va kesim harakati bir shaxsga tegishli bo'lishi kerak."],
    ],
  ),
  // ── Литература
  "Абдулла Кадыри «Минувшие дни»": n(
    ["Роман «Минувшие дни» открыл историю узбекского романа.", "«O'tkan kunlar» romani o'zbek romanchiligi tarixini boshlab bergan."],
    [
      ["«Минувшие дни»", "«O'tkan kunlar»", "первый узбекский роман, написанный Абдуллой Кадыри в 1922–1925 годах", "Abdulla Qodiriy 1922–1925-yillarda yozgan birinchi o'zbek romani"],
      ["Отабек", "Otabek", "главный герой романа, молодой ташкентский купец", "romanning bosh qahramoni, yosh toshkentlik savdogar"],
      ["Кумуш", "Kumush", "героиня романа, жена Отабека", "roman qahramoni, Otabekning rafiqasi"],
    ],
    [["Действие романа происходит в Ташкенте и Маргилане в середине XIX века.", "Roman voqealari XIX asr o'rtalarida Toshkent va Marg'ilonda bo'lib o'tadi."]],
  ),
  "Чулпан: лирика": n(
    ["Лирика Чулпана говорит о свободе, родине и пробуждении народа.", "Cho'lpon lirikasi ozodlik, vatan va xalq uyg'onishi haqida."],
    [
      ["Чулпан", "Cho'lpon", "узбекский поэт и писатель начала XX века, настоящее имя Абдулхамид Сулаймон", "XX asr boshidagi o'zbek shoiri va yozuvchisi, asl ismi Abdulhamid Sulaymon"],
      ["Лирика", "Lirika", "род литературы, передающий чувства и переживания автора", "muallifning his-tuyg'ulari va kechinmalarini ifodalovchi adabiy tur"],
      ["«Пробуждение»", "«Uyg'onish»", "первый сборник стихов Чулпана (1922)", "Cho'lponning birinchi she'rlar to'plami (1922)"],
    ],
  ),
  "Пушкин «Капитанская дочка»": n(
    ["«Капитанская дочка» соединяет историческую хронику и историю любви.", "«Kapitan qizi» tarixiy voqealar va muhabbat hikoyasini birlashtiradi."],
    [
      ["«Капитанская дочка»", "«Kapitan qizi»", "исторический роман Пушкина о восстании Пугачёва (1836)", "Pushkinning Pugachyov qo'zg'oloni haqidagi tarixiy romani (1836)"],
      ["Пётр Гринёв", "Pyotr Grinyov", "главный герой и рассказчик романа", "romanning bosh qahramoni va hikoyachisi"],
      ["Эпиграф", "Epigraf", "цитата перед произведением или главой, подсказывающая его смысл", "asar yoki bob oldidan keltirilib, uning ma'nosiga ishora qiladigan iqtibos"],
    ],
    [["Главная мысль романа выражена в пословице «Береги честь смолоду».", "Romanning asosiy g'oyasi «Nomusni yoshlikdan asra» maqolida ifodalangan."]],
  ),
  // ── История
  "Государство Амира Темура": n(
    ["Держава Темура объединила Мавераннахр и стала центром науки и архитектуры.", "Temur saltanati Movarounnahrni birlashtirib, ilm-fan va me'morchilik markaziga aylandi."],
    [
      ["Амир Темур", "Amir Temur", "государственный деятель и полководец XIV века, основатель державы со столицей в Самарканде", "XIV asr davlat arbobi va sarkardasi, poytaxti Samarqand bo'lgan saltanat asoschisi"],
      ["«Уложение Темура»", "«Temur tuzuklari»", "свод правил управления государством и войском", "davlat va qo'shinni boshqarish qoidalari to'plami"],
      ["Самарканд", "Samarqand", "столица государства Темура, где были построены Биби-Ханым и Гур-Эмир", "Temur davlatining poytaxti, unda Bibixonim va Go'ri Amir qurilgan"],
    ],
    [["Темур пришёл к власти в Мавераннахре в 1370 году.", "Temur 1370-yilda Movarounnahrda hokimiyatga kelgan."]],
  ),
  Шейбаниды: n(
    ["В XVI веке в Мавераннахре правила династия Шейбанидов.", "XVI asrda Movarounnahrda Shayboniylar sulolasi hukmronlik qilgan."],
    [
      ["Шейбаниды", "Shayboniylar", "династия, правившая в Мавераннахре в XVI веке; основатель Мухаммад Шейбани-хан", "XVI asrda Movarounnahrda hukmronlik qilgan sulola; asoschisi Muhammad Shayboniyxon"],
      ["Бухара", "Buxoro", "столица государства Шейбанидов с середины XVI века", "XVI asr o'rtalaridan Shayboniylar davlatining poytaxti"],
      ["Абдуллахан II", "Abdullaxon II", "правитель, при котором государство Шейбанидов достигло наибольшей силы", "Shayboniylar davlati eng qudratli bo'lgan davrdagi hukmdor"],
    ],
  ),
  "Великий шёлковый путь": n(
    ["Великий шёлковый путь проходил через города Узбекистана.", "Buyuk ipak yo'li O'zbekiston shaharlari orqali o'tgan."],
    [
      ["Великий шёлковый путь", "Buyuk ipak yo'li", "система торговых путей, связывавшая Китай со Средиземноморьем", "Xitoyni O'rta yer dengizi bilan bog'lagan savdo yo'llari tizimi"],
      ["Караван-сарай", "Karvonsaroy", "постоялый двор для торговых караванов", "savdo karvonlari uchun mehmonxona"],
    ],
    [["Через Самарканд, Бухару и Хиву шли товары, идеи и технологии.", "Samarqand, Buxoro va Xiva orqali tovarlar, g'oyalar va texnologiyalar o'tgan."]],
  ),
  // ── География
  "Климат Центральной Азии": n(
    ["Центральная Азия далеко от океанов, поэтому климат здесь сухой и континентальный.", "Markaziy Osiyo okeanlardan uzoq, shuning uchun bu yerda iqlim quruq va kontinental."],
    [
      ["Резко континентальный климат", "Keskin kontinental iqlim", "климат с жарким летом, холодной зимой и малым количеством осадков", "yozi issiq, qishi sovuq va yog'inlari kam iqlim"],
      ["Амплитуда температур", "Harorat amplitudasi", "разница между самой высокой и самой низкой температурой", "eng yuqori va eng past harorat orasidagi farq"],
      ["Аридный климат", "Arid iqlim", "сухой климат, в котором испарение больше осадков", "bug'lanish yog'indan ko'p bo'lgan quruq iqlim"],
    ],
  ),
  "Население мира": n(
    ["Население мира растёт, а люди всё чаще живут в городах.", "Dunyo aholisi o'sib bormoqda, odamlar esa tobora ko'proq shaharlarda yashamoqda."],
    [
      ["Естественный прирост", "Tabiiy o'sish", "разница между числом родившихся и умерших", "tug'ilganlar va vafot etganlar soni o'rtasidagi farq"],
      ["Урбанизация", "Urbanizatsiya", "рост городов и доли городского населения", "shaharlar va shahar aholisi ulushining o'sishi"],
      ["Плотность населения", "Aholi zichligi", "число жителей на 1 км² территории", "1 km² hududga to'g'ri keladigan aholi soni"],
    ],
    [["Население Земли превысило 8 миллиардов человек в 2022 году.", "Yer aholisi 2022-yilda 8 milliard kishidan oshdi."]],
  ),
  // ── Информатика
  "Циклы в Python": n(
    ["Циклы избавляют от повторения одинаковых команд.", "Sikllar bir xil buyruqlarni takrorlashdan xalos qiladi."],
    [
      ["Цикл", "Sikl", "конструкция, которая повторяет блок команд несколько раз", "buyruqlar blokini bir necha marta takrorlaydigan konstruksiya"],
      ["Цикл for", "for sikli", "цикл, который проходит по элементам последовательности, например range(10)", "ketma-ketlik elementlari bo'ylab o'tadigan sikl, masalan range(10)"],
      ["Цикл while", "while sikli", "цикл, который выполняется, пока условие истинно", "shart rost bo'lguncha bajariladigan sikl"],
    ],
    [["Команда break прерывает цикл, а continue переходит к следующей итерации.", "break buyrug'i siklni to'xtatadi, continue esa keyingi iteratsiyaga o'tadi."]],
  ),
  "Списки и словари": n(
    ["Списки и словари хранят много значений в одной переменной.", "Ro'yxatlar va lug'atlar bitta o'zgaruvchida ko'p qiymatlarni saqlaydi."],
    [
      ["Список", "Ro'yxat", "упорядоченная изменяемая коллекция элементов: [1, 2, 3]", "tartiblangan o'zgaruvchan elementlar to'plami: [1, 2, 3]"],
      ["Словарь", "Lug'at", "коллекция пар «ключ: значение», например {'a': 1}", "«kalit: qiymat» juftliklari to'plami, masalan {'a': 1}"],
      ["Индекс", "Indeks", "номер элемента в списке; счёт начинается с нуля", "ro'yxatdagi element raqami; sanoq noldan boshlanadi"],
    ],
    [["Метод append добавляет элемент в конец списка.", "append metodi ro'yxat oxiriga element qo'shadi."]],
  ),
  "Алгоритмы сортировки": n(
    ["Алгоритмы сортировки отличаются скоростью и простотой.", "Saralash algoritmlari tezligi va soddaligi bilan farq qiladi."],
    [
      ["Сортировка", "Saralash", "упорядочивание элементов по возрастанию или убыванию", "elementlarni o'sish yoki kamayish tartibida joylashtirish"],
      ["Сортировка пузырьком", "Pufakchali saralash", "алгоритм, который многократно меняет местами соседние элементы, стоящие не по порядку", "tartibsiz turgan qo'shni elementlarni qayta-qayta almashtiradigan algoritm"],
      ["Быстрая сортировка", "Tez saralash", "алгоритм, который делит массив относительно опорного элемента и работает в среднем за O(n log n)", "massivni tayanch element atrofida bo'ladigan va o'rtacha O(n log n) vaqtda ishlaydigan algoritm"],
    ],
  ),
  // ── Программирование
  "Графы: обход в ширину": n(
    ["Графы описывают дороги, сети и связи между объектами.", "Graflar yo'llar, tarmoqlar va obyektlar orasidagi bog'lanishlarni tavsiflaydi."],
    [
      ["Граф", "Graf", "набор вершин и рёбер, которые их соединяют", "uchlar va ularni bog'laydigan qirralar to'plami"],
      ["Обход в ширину", "Kenglik bo'yicha aylanish", "алгоритм BFS, который посещает вершины слоями с помощью очереди", "navbat yordamida uchlarni qatlamma-qatlam ko'rib chiqadigan BFS algoritmi"],
      ["Очередь", "Navbat", "структура данных по принципу «первым пришёл, первым вышел» (FIFO)", "«birinchi kelgan birinchi chiqadi» tamoyilidagi ma'lumotlar tuzilmasi (FIFO)"],
    ],
    [["BFS находит кратчайший путь в невзвешенном графе.", "BFS vaznsiz grafda eng qisqa yo'lni topadi."]],
  ),
  "Динамическое программирование": n(
    ["Динамическое программирование ускоряет решения, которые иначе считали бы одно и то же много раз.", "Dinamik dasturlash bir xil narsani ko'p marta hisoblaydigan yechimlarni tezlashtiradi."],
    [
      ["Динамическое программирование", "Dinamik dasturlash", "метод решения задачи через решения меньших подзадач с запоминанием ответов", "javoblarni eslab qolib, kichikroq qism masalalar yechimi orqali masala yechish usuli"],
      ["Мемоизация", "Memoizatsiya", "сохранение результатов вычислений, чтобы не считать их повторно", "hisoblash natijalarini qayta hisoblamaslik uchun saqlab qo'yish"],
      ["Переход", "O'tish", "формула, по которой ответ для состояния выражается через предыдущие состояния", "holat javobi oldingi holatlar orqali ifodalanadigan formula"],
    ],
  ),
  "Git и командная работа": n(
    ["Git позволяет нескольким людям работать над одним кодом и не терять изменения.", "Git bir nechta odamga bitta kod ustida ishlash va o'zgarishlarni yo'qotmaslik imkonini beradi."],
    [
      ["Git", "Git", "система контроля версий, которая хранит историю изменений кода", "kod o'zgarishlari tarixini saqlaydigan versiyalarni boshqarish tizimi"],
      ["Коммит", "Kommit", "сохранённый снимок изменений с описанием", "tavsifi bilan saqlangan o'zgarishlar surati"],
      ["Ветка", "Tarmoq (branch)", "отдельная линия разработки, которую потом сливают с основной", "keyinchalik asosiy bilan birlashtiriladigan alohida ishlab chiqish yo'nalishi"],
      ["Pull request", "Pull request", "запрос на слияние изменений с обсуждением и ревью кода", "muhokama va kod ko'rigi bilan o'zgarishlarni birlashtirish so'rovi"],
    ],
  ),
  "Веб: HTML и CSS": n(
    ["Любая веб-страница — это HTML-разметка и CSS-стили.", "Har qanday veb-sahifa HTML belgilash va CSS uslublaridan iborat."],
    [
      ["HTML", "HTML", "язык разметки, который описывает структуру веб-страницы", "veb-sahifa tuzilishini tavsiflaydigan belgilash tili"],
      ["CSS", "CSS", "язык стилей, который задаёт внешний вид страницы", "sahifaning tashqi ko'rinishini belgilaydigan uslublar tili"],
      ["Flexbox", "Flexbox", "способ раскладки элементов в строку или столбец", "elementlarni qator yoki ustun bo'ylab joylashtirish usuli"],
    ],
  ),
  // ── Робототехника
  "Датчики и Arduino": n(
    ["Робот узнаёт о мире через датчики, а решения принимает микроконтроллер.", "Robot dunyo haqida datchiklar orqali biladi, qarorlarni esa mikrokontroller qabul qiladi."],
    [
      ["Arduino", "Arduino", "плата с микроконтроллером для управления датчиками и моторами", "datchiklar va motorlarni boshqarish uchun mikrokontrollerli plata"],
      ["Датчик", "Datchik", "устройство, которое преобразует физическую величину в электрический сигнал", "fizik kattalikni elektr signaliga aylantiradigan qurilma"],
      ["Ультразвуковой дальномер", "Ultratovushli masofa o'lchagich", "датчик, измеряющий расстояние по времени возврата звуковой волны", "tovush to'lqinining qaytish vaqti bo'yicha masofani o'lchaydigan datchik"],
    ],
  ),
  "ПИД-регулятор": n(
    ["ПИД-регулятор помогает роботу плавно ехать по линии и держать скорость.", "PID-regulyator robotga chiziq bo'ylab ravon yurish va tezlikni ushlab turishga yordam beradi."],
    [
      ["ПИД-регулятор", "PID-regulyator", "алгоритм управления, который учитывает ошибку, её сумму и скорость изменения", "xatoni, uning yig'indisini va o'zgarish tezligini hisobga oladigan boshqaruv algoritmi"],
      ["Пропорциональная составляющая", "Proporsional tashkil etuvchi", "часть сигнала, пропорциональная текущей ошибке", "joriy xatoga proporsional bo'lgan signal qismi"],
      ["Интегральная составляющая", "Integral tashkil etuvchi", "часть сигнала, которая накапливает ошибку и убирает постоянное отклонение", "xatoni to'plab, doimiy og'ishni yo'qotadigan signal qismi"],
    ],
  ),
  // ── Начальная школа
  "Сложение в пределах 100": n(
    ["Числа до 100 складывают по разрядам: десятки с десятками, единицы с единицами.", "100 gacha sonlar xonalar bo'yicha qo'shiladi: o'nliklar o'nliklar bilan, birliklar birliklar bilan."],
    [
      ["Слагаемое", "Qo'shiluvchi", "число, которое складывают", "qo'shiladigan son"],
      ["Сумма", "Yig'indi", "результат сложения", "qo'shish natijasi"],
      ["Десяток", "O'nlik", "десять единиц", "o'nta birlik"],
    ],
    [["От перестановки слагаемых сумма не меняется.", "Qo'shiluvchilarning o'rni almashgani bilan yig'indi o'zgarmaydi."]],
  ),
  "Таблица умножения": n(
    ["Таблицу умножения учат по столбикам, от простых к трудным.", "Ko'paytirish jadvali ustunlar bo'yicha, osondan qiyinga qarab o'rganiladi."],
    [
      ["Произведение", "Ko'paytma", "результат умножения", "ko'paytirish natijasi"],
      ["6 × 7", "6 × 7", "42", "42"],
      ["7 × 7", "7 × 7", "49", "49"],
      ["7 × 8", "7 × 8", "56", "56"],
      ["8 × 6", "8 × 6", "48", "48"],
      ["9 × 6", "9 × 6", "54", "54"],
      ["8 × 9", "8 × 9", "72", "72"],
    ],
  ),
  "Задачи на движение": n(
    ["В задачах на движение связаны три величины: скорость, время и расстояние.", "Harakatga oid masalalarda uchta kattalik bog'langan: tezlik, vaqt va masofa."],
    [
      ["Скорость", "Tezlik", "расстояние, которое проходят за единицу времени", "vaqt birligida bosib o'tiladigan masofa"],
      ["Расстояние", "Masofa", "скорость, умноженная на время", "tezlikning vaqtga ko'paytmasi"],
      ["Время", "Vaqt", "расстояние, делённое на скорость", "masofaning tezlikka bo'linmasi"],
    ],
  ),
  "Единицы длины": n(
    ["Длину измеряют линейкой, рулеткой и шагами.", "Uzunlik chizg'ich, ruletka va qadamlar bilan o'lchanadi."],
    [
      ["Метр", "Metr", "сто сантиметров", "yuz santimetr"],
      ["Сантиметр", "Santimetr", "десять миллиметров", "o'n millimetr"],
      ["Километр", "Kilometr", "тысяча метров", "ming metr"],
    ],
  ),
  "Сказки народов Узбекистана": n(
    ["Народные сказки учат доброте, труду и смелости.", "Xalq ertaklari mehribonlik, mehnat va jasoratga o'rgatadi."],
    [
      ["Сказка", "Ertak", "волшебная или поучительная история, придуманная народом", "xalq to'qigan sehrli yoki ibratli hikoya"],
      ["«Зумрад и Киммат»", "«Zumrad va Qimmat»", "сказка о трудолюбивой Зумрад и ленивой Киммат", "mehnatkash Zumrad va dangasa Qimmat haqidagi ertak"],
      ["Мораль", "Ibrat", "главный урок, которому учит сказка", "ertak o'rgatadigan asosiy saboq"],
    ],
  ),
  "Стихи о природе": n(
    ["Стихи о природе помогают увидеть красоту каждого времени года.", "Tabiat haqidagi she'rlar har bir faslning go'zalligini ko'rishga yordam beradi."],
    [
      ["Стихотворение", "She'r", "текст с ритмом и рифмой", "ritm va qofiyaga ega matn"],
      ["Рифма", "Qofiya", "созвучие окончаний строк", "satr oxirlarining ohangdoshligi"],
      ["Строфа", "Band", "группа строк в стихотворении", "she'rdagi satrlar guruhi"],
    ],
  ),
  "Звуки и буквы": n(
    ["Звуки мы слышим и произносим, а буквы видим и пишем.", "Tovushlarni eshitamiz va aytamiz, harflarni esa ko'ramiz va yozamiz."],
    [
      ["Звук", "Tovush", "то, что мы слышим и произносим", "biz eshitadigan va talaffuz qiladigan narsa"],
      ["Буква", "Harf", "знак, которым обозначают звук на письме", "yozuvda tovushni bildiradigan belgi"],
      ["Гласный звук", "Unli tovush", "звук, который можно тянуть и петь: а, о, у", "cho'zib aytish va kuylash mumkin bo'lgan tovush: a, o, u"],
    ],
  ),
  "Имя существительное": n(
    ["Существительные называют людей, животных, предметы и явления.", "Otlar odamlar, hayvonlar, narsalar va hodisalarni nomlaydi."],
    [
      ["Имя существительное", "Ot", "часть речи, которая обозначает предмет и отвечает на вопросы кто? что?", "predmetni bildiradigan va kim? nima? so'roqlariga javob beradigan so'z turkumi"],
      ["Имя собственное", "Atoqli ot", "название, которое пишется с большой буквы: Ташкент, Алишер", "bosh harf bilan yoziladigan nom: Toshkent, Alisher"],
    ],
  ),
  "Colours and toys": n(
    ["Учим названия цветов и игрушек на английском.", "Ranglar va o'yinchoqlar nomlarini ingliz tilida o'rganamiz."],
    [
      ["Red", "Red", "красный", "qizil"],
      ["Blue", "Blue", "синий", "ko'k"],
      ["Green", "Green", "зелёный", "yashil"],
      ["Yellow", "Yellow", "жёлтый", "sariq"],
      ["Ball", "Ball", "мяч", "to'p"],
      ["Doll", "Doll", "кукла", "qo'g'irchoq"],
    ],
  ),
  "My family": n(
    ["Учим рассказывать о своей семье на английском.", "Ingliz tilida oilamiz haqida gapirishni o'rganamiz."],
    [
      ["Mother", "Mother", "мама", "ona"],
      ["Father", "Father", "папа", "ota"],
      ["Sister", "Sister", "сестра", "opa yoki singil"],
      ["Brother", "Brother", "брат", "aka yoki uka"],
      ["Grandmother", "Grandmother", "бабушка", "buvi"],
    ],
  ),
  "Времена года": n(
    ["В году четыре времени года, и каждое длится три месяца.", "Yilda to'rt fasl bor va har biri uch oy davom etadi."],
    [
      ["Зима", "Qish", "самое холодное время года: декабрь, январь, февраль", "eng sovuq fasl: dekabr, yanvar, fevral"],
      ["Весна", "Bahor", "время года с марта по май, когда просыпается природа", "martdan maygacha, tabiat uyg'onadigan fasl"],
      ["Лето", "Yoz", "самое тёплое время года: июнь, июль, август", "eng issiq fasl: iyun, iyul, avgust"],
      ["Осень", "Kuz", "время года с сентября по ноябрь, когда опадают листья", "sentabrdan noyabrgacha, barglar to'kiladigan fasl"],
    ],
  ),
  "Животные зимой": n(
    ["Зимой животные по-разному спасаются от холода.", "Qishda hayvonlar sovuqdan turlicha himoyalanadi."],
    [
      ["Спячка", "Qishki uyqu", "долгий сон зимой, как у медведя и ежа", "ayiq va tipratikandagi kabi qishdagi uzoq uyqu"],
      ["Перелётные птицы", "Ko'chmanchi qushlar", "птицы, которые улетают на зиму в тёплые края", "qishda issiq o'lkalarga uchib ketadigan qushlar"],
      ["Линька", "Tullash", "смена шерсти или перьев: например, заяц зимой становится белым", "jun yoki patlarning almashishi: masalan, quyon qishda oq bo'ladi"],
    ],
  ),
};

/** Определение одной строкой: «Термин — это определение.» / «Termin — bu ta'rif.» */
export function definitionSentence(lang: "ru" | "uz", t: L, d: L): string {
  return lang === "uz" ? `${t.uz} — bu ${d.uz}.` : `${t.ru} — это ${d.ru}.`;
}

/** Текст материала урока на языке интерфейса: вступление, определения, факты. */
export function noteText(note: TopicNote, lang: "ru" | "uz"): string {
  return [note.intro[lang], ...note.terms.map((x) => definitionSentence(lang, x.t, x.d)), ...note.extra.map((x) => x[lang])].join(" ");
}
