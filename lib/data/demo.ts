import type { L } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";
import { FIRST_NAMES_F, FIRST_NAMES_M, LAST_NAMES, SUBJECT_SETS, TEACHER_NAMES, type SubjectSeed } from "./catalog";
import { addDays, inQuarter, isHoliday, QUARTERS, schoolDaysBetween } from "./calendar";
import { buildDirectory } from "./directory";
import { buildProcesses } from "./processes";
import type {
  AttendanceRecord,
  Bell,
  Book,
  ClassGroup,
  Homework,
  Lesson,
  Mark,
  NewsItem,
  SchoolData,
  Student,
  Subject,
  Teacher,
  UpcomingControl,
} from "./types";

// Демо-генератор: одна и та же школа и дата всегда дают одни и те же данные (сид — slug).

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Детерминированный генератор (mulberry32). */
export function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(r: () => number, arr: T[]): T {
  return arr[Math.floor(r() * arr.length)];
}

function shuffle<T>(r: () => number, arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const BELLS_SCHOOL: Bell[] = [
  { period: 1, start: "08:00", end: "08:45" },
  { period: 2, start: "08:55", end: "09:40" },
  { period: 3, start: "09:50", end: "10:35" },
  { period: 4, start: "10:55", end: "11:40" },
  { period: 5, start: "11:50", end: "12:35" },
  { period: 6, start: "12:45", end: "13:30" },
  { period: 7, start: "13:40", end: "14:25" },
];
const BELLS_PRIMARY: Bell[] = [
  { period: 1, start: "08:30", end: "09:10" },
  { period: 2, start: "09:20", end: "10:00" },
  { period: 3, start: "10:20", end: "11:00" },
  { period: 4, start: "11:10", end: "11:50" },
  { period: 5, start: "12:00", end: "12:40" },
];

const LETTERS: { ru: string; uz: string }[] = [
  { ru: "А", uz: "A" },
  { ru: "Б", uz: "B" },
  { ru: "В", uz: "V" },
];

function subjectSet(school: SchoolConfig): SubjectSeed[] {
  if (school.kind === "primary") return SUBJECT_SETS.primary;
  if (school.kind === "lyceum") return SUBJECT_SETS.lyceum;
  return SUBJECT_SETS.school;
}

function buildTimetable(r: () => number, subjects: Subject[], seeds: SubjectSeed[], bells: Bell[], weekDays: number): Lesson[] {
  // Пул часов: каждый предмет столько раз, сколько у него уроков в неделю.
  const pool: string[] = [];
  for (const sd of seeds) for (let i = 0; i < sd.hours; i++) pool.push(sd.id);
  const days: string[][] = Array.from({ length: weekDays }, () => []);
  const maxPerDay = bells.length;
  for (const id of shuffle(r, pool)) {
    // Кладём в самый свободный день, где этого предмета меньше двух раз.
    const order = days
      .map((d, i) => ({ i, len: d.length, same: d.filter((x) => x === id).length }))
      .filter((d) => d.len < maxPerDay && d.same < 2)
      .sort((a, b) => a.same - b.same || a.len - b.len || r() - 0.5);
    if (order.length) days[order[0].i].push(id);
  }
  const rooms = ["101", "104", "201", "203", "205", "301", "302", "Lab-1", "Lab-2", "IT-1", "Sport"];
  const roomOf = new Map(subjects.map((s) => [s.id, s.icon === "ball" ? "Sport" : s.icon === "code" || s.icon === "cpu" ? "IT-1" : s.icon === "flask" ? "Lab-1" : s.icon === "atom" ? "Lab-2" : pick(r, rooms.slice(0, 7))]));
  const lessons: Lesson[] = [];
  days.forEach((ids, weekday) => {
    ids.forEach((id, idx) => {
      const b = bells[idx];
      const subj = subjects.find((s) => s.id === id)!;
      lessons.push({ weekday, period: b.period, start: b.start, end: b.end, subjectId: id, teacherId: subj.teacherId, room: roomOf.get(id) ?? "101" });
    });
  });
  return lessons;
}

function newsFor(school: SchoolConfig, today: string): NewsItem[] {
  const n = school.shortName;
  const items: NewsItem[] = [
    {
      id: "n-holidays",
      date: addDays(today, -1),
      tag: "announcement",
      pinned: true,
      title: { ru: "Зимние каникулы: 28 декабря — 10 января", uz: "Qishki ta'til: 28-dekabr — 10-yanvar" },
      body: {
        ru: "Вторая четверть заканчивается 26 декабря. Итоговые оценки появятся в кабинете до 27 декабря. Занятия возобновятся 11 января.",
        uz: "Ikkinchi chorak 26-dekabrda yakunlanadi. Yakuniy baholar 27-dekabrgacha kabinetda paydo bo'ladi. Darslar 11-yanvardan davom etadi.",
      },
    },
    {
      id: "n-parents",
      date: addDays(today, -3),
      tag: "event",
      title: { ru: "Родительское собрание 19 декабря в 18:00", uz: "Ota-onalar yig'ilishi 19-dekabr soat 18:00 da" },
      body: {
        ru: "Обсудим итоги четверти и планы на второе полугодие. Ссылка на онлайн-трансляцию придёт в Telegram-канал школы.",
        uz: "Chorak yakunlari va ikkinchi yarim yillik rejalarini muhokama qilamiz. Onlayn translyatsiya havolasi maktabning Telegram kanaliga yuboriladi.",
      },
    },
    {
      id: "n-olymp",
      date: addDays(today, -6),
      tag: "achievement",
      title: { ru: `Ученики ${n} — призёры городской олимпиады`, uz: `${n} o'quvchilari — shahar olimpiadasi sovrindorlari` },
      body: {
        ru: "Три диплома по математике и английскому языку. Поздравляем ребят и учителей! Подготовка к региональному этапу начнётся в январе.",
        uz: "Matematika va ingliz tilidan uchta diplom. O'quvchilar va ustozlarni tabriklaymiz! Viloyat bosqichiga tayyorgarlik yanvarda boshlanadi.",
      },
    },
    {
      id: "n-library",
      date: addDays(today, -10),
      tag: "announcement",
      title: { ru: "В библиотеку пришли 120 новых книг", uz: "Kutubxonaga 120 ta yangi kitob keldi" },
      body: {
        ru: "Классика, книги для подготовки к IELTS и SAT, научно-популярные издания. Бронируйте прямо в кабинете — раздел «Библиотека».",
        uz: "Klassika, IELTS va SATga tayyorlanish uchun kitoblar, ilmiy-ommabop nashrlar. To'g'ridan-to'g'ri kabinetda band qiling — «Kutubxona» bo'limi.",
      },
    },
  ];
  if (school.kind === "lyceum") {
    items.push({
      id: "n-hack",
      date: addDays(today, -4),
      tag: "event",
      title: { ru: "Хакатон «Smart Tashkent» 20–21 декабря", uz: "«Smart Tashkent» hakatoni 20–21-dekabr" },
      body: {
        ru: "Команды по 3–4 человека, 24 часа, задачи от городских сервисов. Регистрация у куратора до 15 декабря.",
        uz: "3–4 kishilik jamoalar, 24 soat, shahar xizmatlaridan topshiriqlar. Kuratorda 15-dekabrgacha ro'yxatdan o'ting.",
      },
    });
  }
  if (school.kind === "primary") {
    items.push({
      id: "n-newyear",
      date: addDays(today, -2),
      tag: "event",
      title: { ru: "Новогодний утренник 24 декабря", uz: "Yangi yil ertaligi 24-dekabr" },
      body: {
        ru: "1–2 классы — в 10:00, 3–4 классы — в 12:00. Костюмы по желанию, родители приглашаются.",
        uz: "1–2-sinflar — soat 10:00 da, 3–4-sinflar — soat 12:00 da. Kostyumlar ixtiyoriy, ota-onalar taklif etiladi.",
      },
    });
  }
  if (school.admission.enabled) {
    items.push({
      id: "n-admission",
      date: addDays(today, -7),
      tag: "admission",
      title: { ru: "Поступление в вузы — теперь в кабинете", uz: "Oliygohga kirish — endi kabinetda" },
      body: {
        ru: "В разделе «Поступление» — подбор вузов и грантов, моки SAT и IELTS, проверка эссе и план по шагам. Работает на платформе UniHelper.",
        uz: "«Oliygohga kirish» bo'limida — oliygoh va grantlarni tanlash, SAT va IELTS moklari, esse tekshiruvi va bosqichma-bosqich reja. UniHelper platformasida ishlaydi.",
      },
    });
  }
  return items.sort((a, b) => (a.pinned === b.pinned ? b.date.localeCompare(a.date) : a.pinned ? -1 : 1));
}

const BOOKS: Omit<Book, "id" | "total" | "available" | "cover" | "loanDue">[] = [
  { title: "O'tkan kunlar", author: "Abdulla Qodiriy", year: 1926, lang: "uz", subjectId: "literature" },
  { title: "Kecha va kunduz", author: "Cho'lpon", year: 1936, lang: "uz", subjectId: "literature" },
  { title: "Shum bola", author: "G'afur G'ulom", year: 1936, lang: "uz", subjectId: "literature" },
  { title: "Капитанская дочка", author: "А. С. Пушкин", year: 1836, lang: "ru", subjectId: "literature" },
  { title: "Маленький принц", author: "А. де Сент-Экзюпери", year: 1943, lang: "ru" },
  { title: "Animal Farm", author: "George Orwell", year: 1945, lang: "en", subjectId: "english" },
  { title: "To Kill a Mockingbird", author: "Harper Lee", year: 1960, lang: "en", subjectId: "english" },
  { title: "Matilda", author: "Roald Dahl", year: 1988, lang: "en", subjectId: "p_english" },
  { title: "Алгебра. 9 класс", author: "Учебник", year: 2024, lang: "ru", subjectId: "algebra" },
  { title: "Fizika. 9-sinf", author: "Darslik", year: 2024, lang: "uz", subjectId: "physics" },
  { title: "Python для школьников", author: "Учебное пособие", year: 2023, lang: "ru", subjectId: "informatics" },
  { title: "Introduction to Algorithms", author: "Cormen et al.", year: 2009, lang: "en", subjectId: "programming" },
  { title: "IELTS Practice Tests", author: "Сборник", year: 2025, lang: "en", subjectId: "english" },
  { title: "O'zbek xalq ertaklari", author: "To'plam", year: 2019, lang: "uz", subjectId: "p_reading" },
];
const COVERS = ["#1f3a6d", "#7c2d12", "#14532d", "#4c1d95", "#831843", "#0c4a6e", "#713f12", "#134e4a", "#3f3f46"];

function controlTitle(subj: Subject, idx: number): L {
  return { ru: `Контрольная работа №${idx} — ${subj.name.ru}`, uz: `${idx}-nazorat ishi — ${subj.name.uz}` };
}

export function buildDemoData(school: SchoolConfig, today: string): SchoolData {
  const seed = school.slug;
  const r = rng(seed);
  const seeds = subjectSet(school);
  const bells = school.kind === "primary" ? BELLS_PRIMARY : BELLS_SCHOOL;

  // Учителя: по одному на 1–2 предмета; в начальной школе классный руководитель ведёт основные.
  const teacherNames = shuffle(r, TEACHER_NAMES);
  const teachers: Teacher[] = [];
  const subjects: Subject[] = seeds.map((sd, i) => {
    const tIndex = school.kind === "primary" ? (["p_math", "p_reading", "p_native", "p_nature"].includes(sd.id) ? 0 : i) : Math.floor(i * 0.8);
    let t = teachers[tIndex];
    if (!t) {
      t = { id: `t${tIndex}`, name: teacherNames[tIndex % teacherNames.length], subjectIds: [] };
      teachers[tIndex] = t;
    }
    t.subjectIds.push(sd.id);
    const { hours: _h, topics: _tp, tasks: _ts, ...rest } = sd;
    return { ...rest, teacherId: t.id };
  });
  const teacherList = teachers.filter(Boolean);

  // Класс демо-ученика.
  const grade = school.grades[Math.min(school.grades.length - 1, Math.max(0, school.grades.length - 2))];
  const letter = LETTERS[Math.floor(r() * LETTERS.length)];
  const students: Student[] = [];
  const used = new Set<string>();
  const size = school.kind === "primary" ? 18 : 24;
  while (students.length < size) {
    const female = r() < 0.5;
    const first = pick(r, female ? FIRST_NAMES_F : FIRST_NAMES_M);
    let last = pick(r, LAST_NAMES);
    if (female && /(ov|ev|yev)$/.test(last)) last += "a";
    const key = `${first} ${last}`;
    if (used.has(key)) continue;
    used.add(key);
    students.push({ id: `s${students.length + 1}`, firstName: first, lastName: last });
  }
  students.sort((a, b) => a.lastName.localeCompare(b.lastName));
  const me = students[Math.floor(students.length / 3)];
  const classGroup: ClassGroup = {
    id: `${grade}${letter.uz}`,
    name: { ru: `${grade}-${letter.ru}`, uz: `${grade}-${letter.uz}` },
    grade,
    homeroomTeacherId: teacherList[0].id,
    students,
  };

  const timetable = buildTimetable(r, subjects, seeds, bells, school.weekDays);
  const lessonsOn = (date: string) => {
    if (isHoliday(date) || !inQuarter(date)) return [];
    const [y, m, d] = date.split("-").map(Number);
    const wd = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
    return timetable.filter((l) => l.weekday === wd);
  };

  // Способности учеников: средний уровень и разброс по предметам.
  const ability = new Map<string, number>();
  for (const st of students) ability.set(st.id, st.id === me.id ? 4.25 : 3.3 + rng(seed + st.id)() * 1.5);

  const yearStart = QUARTERS[0].start;
  const days = schoolDaysBetween(yearStart, today, school.weekDays).filter((d) => d <= today);
  const marks: Mark[] = [];
  const attendance: AttendanceRecord[] = [];
  const topicCounter = new Map<string, number>();
  const controlCount = new Map<string, number>();
  const controlWeeks = new Set<string>();
  const quarterOf = (date: string) => QUARTERS.find((q) => date >= q.start && date <= q.end)?.n ?? 0;

  for (const date of days) {
    const lessons = lessonsOn(date);
    if (!lessons.length) continue;
    const dr = rng(`${seed}:${date}`);
    // Кто болеет весь день.
    const sick = new Set(students.filter(() => dr() < 0.025).map((s) => s.id));
    const weekIndex = Math.floor(days.indexOf(date) / school.weekDays);
    for (const l of lessons) {
      const sd = seeds.find((x) => x.id === l.subjectId)!;
      const tc = (topicCounter.get(sd.id) ?? 0) + 1;
      topicCounter.set(sd.id, tc);
      const topic = sd.topics ? sd.topics[Math.floor(tc / 3) % sd.topics.length] : undefined;
      // Контрольная раз в ~4 недели по предмету, в первый урок недели.
      // Не больше одной контрольной по предмету за неделю.
      const weekKey = `${sd.id}:${weekIndex}`;
      const isControl = !!sd.topics && !controlWeeks.has(weekKey) && weekIndex % 4 === seeds.indexOf(sd) % 4 && lessons.find((x) => x.subjectId === sd.id) === l && dr() < 0.55;
      if (isControl) {
        controlWeeks.add(weekKey);
        controlCount.set(sd.id, (controlCount.get(sd.id) ?? 0) + 1);
      }
      for (const st of students) {
        if (sick.has(st.id)) {
          // Весь день — одна причина (справка на день); dr() вызываем, чтобы не сдвигать остальные данные.
          dr();
          const excused = rng(`${seed}:sick:${date}:${st.id}`)() < 0.6;
          attendance.push({ studentId: st.id, date, period: l.period, subjectId: l.subjectId, status: excused ? "excused" : "absent" });
          continue;
        }
        if (dr() < 0.008) attendance.push({ studentId: st.id, date, period: l.period, subjectId: l.subjectId, status: "late" });
        const p = isControl ? 1 : sd.id === "pe" || sd.id === "tarbiya" ? 0.08 : 0.17;
        if (dr() >= p) continue;
        const base = ability.get(st.id)! + (rng(`${seed}:${st.id}:${sd.id}`)() - 0.5) * 0.9 - (isControl ? 0.25 : 0);
        const v = Math.round(base + (dr() - 0.5) * 1.6);
        const value = Math.max(2, Math.min(5, v)) as 2 | 3 | 4 | 5;
        marks.push({
          id: `m${marks.length}`,
          studentId: st.id,
          subjectId: sd.id,
          date,
          value,
          kind: isControl ? "control" : dr() < 0.25 ? "homework" : dr() < 0.15 ? "test" : "lesson",
          quarter: quarterOf(date),
          topic,
        });
      }
    }
  }

  // Домашние задания класса: от двух недель назад до недели вперёд.
  const homework: Homework[] = [];
  const hwDays = schoolDaysBetween(addDays(today, -16), addDays(today, 10), school.weekDays);
  for (const date of hwDays) {
    const hr = rng(`${seed}:hw:${date}`);
    for (const l of lessonsOn(date)) {
      const sd = seeds.find((x) => x.id === l.subjectId)!;
      if (!sd.tasks || hr() < 0.35) continue;
      // Срок — следующий урок этого предмета.
      let due = date;
      for (let i = 1; i < 14; i++) {
        const nd = addDays(date, i);
        if (lessonsOn(nd).some((x) => x.subjectId === sd.id)) {
          due = nd;
          break;
        }
      }
      if (due === date || homework.some((h) => h.subjectId === sd.id && h.assigned === date)) continue;
      if (date > addDays(today, 3)) continue;
      homework.push({
        id: `h-${sd.id}-${date}`,
        subjectId: sd.id,
        assigned: date,
        due,
        text: pick(hr, sd.tasks),
        done: due < today ? hr() < 0.88 : due === today ? hr() < 0.5 : false,
      });
    }
  }
  homework.sort((a, b) => a.due.localeCompare(b.due));

  // Ближайшие контрольные: по одной на основные предметы в ближайшие две недели.
  const controls: UpcomingControl[] = [];
  const ahead = schoolDaysBetween(addDays(today, 1), addDays(today, 18), school.weekDays);
  for (const sd of seeds.filter((x) => x.topics)) {
    const cr = rng(`${seed}:ctl:${sd.id}:${today.slice(0, 7)}`);
    if (cr() < 0.55) continue;
    const dates = ahead.filter((d) => lessonsOn(d).some((l) => l.subjectId === sd.id));
    if (!dates.length) continue;
    const date = dates[Math.floor(cr() * dates.length)];
    const subj = subjects.find((x) => x.id === sd.id)!;
    controls.push({ subjectId: sd.id, date, title: controlTitle(subj, (controlCount.get(sd.id) ?? 0) + 1) });
  }
  controls.sort((a, b) => a.date.localeCompare(b.date));

  const br = rng(`${seed}:books`);
  const allowed = new Set(subjects.map((x) => x.id));
  const books: Book[] = BOOKS.filter((b) => !b.subjectId || allowed.has(b.subjectId) || (school.kind !== "primary" && b.subjectId === "literature"))
    .filter((b) => (school.kind === "primary" ? b.lang !== "en" || b.subjectId === "p_english" : b.subjectId !== "p_reading" && b.subjectId !== "p_english"))
    .map((b, i) => {
      const total = 2 + Math.floor(br() * 9);
      return { ...b, id: `b${i}`, total, available: Math.floor(br() * (total + 1)), cover: COVERS[i % COVERS.length] };
    });
  if (books[1]) books[1].loanDue = addDays(today, 9);
  if (books[4]) books[4].loanDue = addDays(today, 2);

  // Вся школа и общие процессы — отдельными потоками случайных чисел, чтобы не менять данные выше.
  const dir = buildDirectory(school, rng(`${seed}:dir`), { classGroup, teachers: teacherList, subjects, me });
  const processes = buildProcesses(
    {
      school,
      today,
      me,
      students,
      subjects,
      staff: dir.staff,
      homeroomTeacherId: classGroup.homeroomTeacherId,
      classId: classGroup.id,
      timetable,
      marks,
      homework,
      attendance,
      controls,
      lessonsOn,
      parentId: dir.parent.id,
      parentName: dir.parent.name,
      directorId: dir.people.directorId,
      deputyId: dir.people.deputyId,
    },
    rng(`${seed}:proc`),
  );

  return {
    ...processes,
    classes: dir.classes,
    staff: dir.staff,
    parent: dir.parent,
    people: dir.people,
    today,
    quarters: QUARTERS,
    currentQuarter: quarterOf(today) || QUARTERS.find((q) => q.start > today)?.n || 4,
    bells,
    subjects,
    teachers: teacherList,
    classGroup,
    me,
    timetable,
    marks,
    homework,
    attendance,
    news: newsFor(school, today),
    books,
    controls,
  };
}
