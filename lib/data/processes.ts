import type { L } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";
import { addDays } from "./calendar";
import type {
  AttendanceRecord,
  Club,
  Excuse,
  Feedback,
  Homework,
  Lesson,
  LessonChange,
  Mark,
  Message,
  Notification,
  SchoolEvent,
  StaffMember,
  Student,
  Subject,
  Submission,
  UpcomingControl,
  WorkOff,
} from "./types";

// Демо-данные процессов, общих для ролей: отработки, справки, сданные работы, уведомления,
// письма, кружки, мероприятия, обратная связь. Детерминированно (rng от slug).

type Rng = () => number;

const s = (ru: string, uz: string): L => ({ ru, uz });

const WORKOFF_TASKS: L[] = [
  s("Разобрать тему пропущенного урока по учебнику и решить 5 задач из параграфа", "Qoldirilgan dars mavzusini darslikdan o'rganib, paragrafdan 5 ta masala yechish"),
  s("Сделать конспект темы и ответить на вопросы в конце параграфа", "Mavzu bo'yicha konspekt yozish va paragraf oxiridagi savollarga javob berish"),
  s("Переписать контрольную работу в четверг после 6-го урока", "Nazorat ishini payshanba kuni 6-darsdan keyin qayta yozish"),
  s("Выполнить вариант самостоятельной работы, выданный учителем", "O'qituvchi bergan mustaqil ish variantini bajarish"),
];

export interface ProcessInput {
  school: SchoolConfig;
  today: string;
  me: Student;
  students: Student[];
  subjects: Subject[];
  staff: StaffMember[];
  homeroomTeacherId: string;
  classId: string;
  timetable: Lesson[];
  marks: Mark[];
  homework: Homework[];
  attendance: AttendanceRecord[];
  controls: UpcomingControl[];
  lessonsOn: (date: string) => Lesson[];
  parentId: string;
  parentName: string;
  directorId: string;
  deputyId: string;
}

export interface Processes {
  workOffs: WorkOff[];
  excuses: Excuse[];
  submissions: Submission[];
  notifications: Notification[];
  messages: Message[];
  clubs: Club[];
  events: SchoolEvent[];
  feedback: Feedback[];
  lessonChanges: LessonChange[];
}

export function buildProcesses(inp: ProcessInput, r: Rng): Processes {
  const { today, me, students, subjects, staff, attendance, homework, marks } = inp;
  const subjectOf = (id: string) => subjects.find((x) => x.id === id)!;
  const teacherOf = (subjectId: string) => subjectOf(subjectId).teacherId;
  const nameOf = (id: string) => staff.find((x) => x.id === id)?.name ?? "";
  const studentName = (st: Student) => `${st.firstName} ${st.lastName}`;
  const withTasks = subjects.filter((x) => x.id !== "pe" && x.id !== "tarbiya" && x.icon !== "music" && x.icon !== "ball");

  // ── Отработки: за пропуски без уважительной причины и за двойки по контрольным, последние 5 недель.
  const workOffs: WorkOff[] = [];
  const since = addDays(today, -35);
  for (const a of attendance) {
    if (a.status !== "absent" || a.date < since) continue;
    if (!withTasks.some((x) => x.id === a.subjectId) || r() < 0.45) continue;
    const due = addDays(a.date, 7);
    const done = due < today ? r() < 0.75 : r() < 0.2;
    workOffs.push({
      id: `wo-${a.studentId}-${a.date}-${a.period}`,
      studentId: a.studentId,
      subjectId: a.subjectId,
      teacherId: teacherOf(a.subjectId),
      date: a.date,
      period: a.period,
      reason: "absent",
      task: WORKOFF_TASKS[Math.floor(r() * 2)],
      due,
      status: done ? "done" : "open",
      doneAt: done ? addDays(a.date, 3 + Math.floor(r() * 3)) : undefined,
    });
  }
  for (const m of marks) {
    if (m.kind !== "control" || m.value !== 2 || m.date < since) continue;
    const due = addDays(m.date, 10);
    const done = due < today && r() < 0.6;
    workOffs.push({
      id: `wo-${m.studentId}-${m.date}-c-${m.subjectId}`,
      studentId: m.studentId,
      subjectId: m.subjectId,
      teacherId: teacherOf(m.subjectId),
      date: m.date,
      period: inp.timetable.find((l) => l.subjectId === m.subjectId)?.period ?? 1,
      reason: "low_mark",
      task: WORKOFF_TASKS[2],
      due,
      status: done ? "done" : "open",
      doneAt: done ? addDays(m.date, 6) : undefined,
    });
  }
  // У демо-ученика — две открытые отработки (и пропуски, к которым они относятся).
  const myOpen = workOffs.filter((w) => w.studentId === me.id && w.status === "open").length;
  if (myOpen < 2) {
    let added = 0;
    for (let i = 3; i < 30 && added < 2 - myOpen; i++) {
      const date = addDays(today, -i);
      const ls = inp.lessonsOn(date).filter((l) => withTasks.some((x) => x.id === l.subjectId));
      if (!ls.length) continue;
      const l = ls[(i + added) % ls.length];
      if (workOffs.some((w) => w.studentId === me.id && w.subjectId === l.subjectId)) continue;
      attendance.push({ studentId: me.id, date, period: l.period, subjectId: l.subjectId, status: "absent" });
      workOffs.push({
        id: `wo-${me.id}-${date}-${l.period}`,
        studentId: me.id,
        subjectId: l.subjectId,
        teacherId: l.teacherId,
        date,
        period: l.period,
        reason: "absent",
        task: WORKOFF_TASKS[added % 2],
        due: addDays(today, 2 + added * 3),
        status: "open",
      });
      added++;
    }
  }
  workOffs.sort((a, b) => a.due.localeCompare(b.due));

  // ── Справки: по дням болезни (уважительные пропуски) — одобренные; плюс несколько на рассмотрении.
  const excuses: Excuse[] = [];
  const sickDays = new Map<string, Set<string>>();
  for (const a of attendance) {
    if (a.status !== "excused") continue;
    if (!sickDays.has(a.studentId)) sickDays.set(a.studentId, new Set());
    sickDays.get(a.studentId)!.add(a.date);
  }
  for (const [studentId, days] of sickDays) {
    const sorted = [...days].sort();
    // Склеиваем подряд идущие дни в одну справку.
    let start = sorted[0];
    let prev = sorted[0];
    const flush = (from: string, to: string) =>
      excuses.push({
        id: `ex-${studentId}-${from}`,
        studentId,
        type: "illness",
        from,
        to,
        details: "ОРВИ, справка из поликлиники",
        document: "spravka-095u.pdf",
        status: "approved",
        createdAt: from,
        by: r() < 0.5 ? "parent" : "student",
        decisionComment: "Принято, выздоравливайте",
        thread: [],
      });
    for (const d of sorted.slice(1)) {
      if (d > addDays(prev, 4)) {
        flush(start, prev);
        start = d;
      }
      prev = d;
    }
    if (start) flush(start, prev);
  }
  const other = students.filter((x) => x.id !== me.id);
  excuses.push(
    {
      id: "ex-me-family",
      studentId: me.id,
      type: "family",
      from: addDays(today, 3),
      to: addDays(today, 3),
      details: "Семейное мероприятие (свадьба брата), прошу отпустить с 4-го урока.",
      periods: [4, 5, 6],
      status: "pending",
      createdAt: addDays(today, -1),
      by: "parent",
      thread: [{ from: "parent", text: "Задания за пропущенные уроки выполним заранее.", at: addDays(today, -1) }],
    },
    {
      id: "ex-olymp",
      studentId: other[2]?.id ?? me.id,
      type: "olympiad",
      from: addDays(today, 5),
      to: addDays(today, 6),
      details: "Городской этап олимпиады по математике, приглашение прилагаю.",
      document: "priglashenie-olimpiada.pdf",
      status: "pending",
      createdAt: today,
      by: "student",
      thread: [],
    },
    {
      id: "ex-sport",
      studentId: other[7]?.id ?? me.id,
      type: "sport",
      from: addDays(today, 1),
      to: addDays(today, 1),
      details: "Соревнования по плаванию, сборная района.",
      status: "pending",
      createdAt: addDays(today, -2),
      by: "parent",
      thread: [],
    },
    {
      id: "ex-rejected",
      studentId: other[11]?.id ?? me.id,
      type: "other",
      from: addDays(today, -9),
      to: addDays(today, -9),
      details: "Проспал.",
      status: "rejected",
      createdAt: addDays(today, -9),
      by: "student",
      decisionComment: "Это не уважительная причина. Пропуск остаётся, нужна отработка.",
      thread: [],
    },
  );
  excuses.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // ── Сданные домашние работы: за последние две недели.
  const submissions: Submission[] = [];
  const ANSWERS = [
    "Решил все номера, в 216 не уверен — проверьте, пожалуйста.",
    "Задание выполнено, фото тетради прикрепил.",
    "Сделала конспект и ответила на вопросы.",
    "Ответы во вложении.",
  ];
  for (const h of homework) {
    if (h.due > today || h.due < addDays(today, -14)) continue;
    for (const st of students) {
      const isMe = st.id === me.id;
      if (isMe ? !h.done : r() < 0.25) continue;
      const late = r() < 0.08;
      const graded = h.due < addDays(today, -2) ? r() < 0.7 : r() < 0.2;
      const returned = !graded && r() < 0.06;
      submissions.push({
        id: `sub-${h.id}-${st.id}`,
        homeworkId: h.id,
        studentId: st.id,
        text: ANSWERS[Math.floor(r() * ANSWERS.length)],
        files: r() < 0.6 ? [`${h.subjectId}-${st.lastName.toLowerCase()}.jpg`] : [],
        submittedAt: late ? addDays(h.due, 1) : addDays(h.due, -1),
        late,
        status: graded ? "graded" : returned ? "returned" : "submitted",
        grade: graded ? ((3 + Math.floor(r() * 3)) as 3 | 4 | 5) : undefined,
        comment: graded ? (r() < 0.5 ? "Хорошо, без ошибок в оформлении." : undefined) : returned ? "Не хватает решения №218, доделай, пожалуйста." : undefined,
      });
    }
  }

  // ── Уведомления.
  const notifications: Notification[] = [];
  let ni = 0;
  const note = (n: Omit<Notification, "id">) => notifications.push({ ...n, id: `nt${ni++}` });
  const myMarks = marks.filter((m) => m.studentId === me.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  myMarks.forEach((m, i) => {
    const subj = subjectOf(m.subjectId);
    note({
      to: me.id,
      date: m.date,
      time: "14:3" + i,
      kind: "mark",
      title: { ru: `Новая оценка: ${m.value} — ${subj.name.ru}`, uz: `Yangi baho: ${m.value} — ${subj.name.uz}` },
      body: m.topic ? { ru: `Тема: ${m.topic.ru}`, uz: `Mavzu: ${m.topic.uz}` } : { ru: "Оценка за урок", uz: "Dars uchun baho" },
      href: "/app/marks",
      read: i > 1,
    });
    note({
      to: inp.parentId,
      date: m.date,
      time: "14:3" + i,
      kind: "mark",
      title: { ru: `${me.firstName}: ${m.value} — ${subj.name.ru}`, uz: `${me.firstName}: ${m.value} — ${subj.name.uz}` },
      body: m.topic ? { ru: `Тема: ${m.topic.ru}`, uz: `Mavzu: ${m.topic.uz}` } : { ru: "Оценка за урок", uz: "Dars uchun baho" },
      href: "/parent/marks",
      read: i > 0,
    });
  });
  for (const w of workOffs.filter((x) => x.studentId === me.id && x.status === "open")) {
    const subj = subjectOf(w.subjectId);
    note({ to: me.id, date: w.date, time: "15:10", kind: "workoff", title: { ru: `Отработка по предмету «${subj.name.ru}»`, uz: `«${subj.name.uz}» fanidan qayta topshirish` }, body: w.task, href: "/app/workoffs", read: false });
  }
  for (const c of inp.controls.slice(0, 2)) {
    const subj = subjectOf(c.subjectId);
    note({ to: me.id, date: addDays(c.date, -3) <= today ? today : addDays(c.date, -3), time: "08:00", kind: "control", title: { ru: `Скоро контрольная: ${subj.name.ru}`, uz: `Tez orada nazorat ishi: ${subj.name.uz}` }, body: c.title, href: "/app/exams", read: false });
  }
  const recentHw = homework.filter((h) => h.assigned <= today).slice(-2);
  for (const h of recentHw) {
    const subj = subjectOf(h.subjectId);
    note({ to: me.id, date: h.assigned, time: "13:45", kind: "homework", title: { ru: `Домашнее задание: ${subj.name.ru}`, uz: `Uy vazifasi: ${subj.name.uz}` }, body: h.text, href: "/app/homework", read: true });
  }
  note({ to: me.id, date: addDays(today, -2), time: "10:00", kind: "library", title: s("Скоро вернуть книгу «Маленький принц»", "«Kichkina shahzoda» kitobini tez orada qaytarish kerak"), body: s("Срок возврата — через 2 дня. Продлить можно в разделе «Библиотека».", "Qaytarish muddati — 2 kundan keyin. «Kutubxona» bo'limida uzaytirish mumkin."), href: "/app/library", read: false });
  note({ to: me.id, date: addDays(today, -1), time: "18:20", kind: "announcement", title: s("Зимние каникулы: 28 декабря — 10 января", "Qishki ta'til: 28-dekabr — 10-yanvar"), body: s("Итоговые оценки появятся до 27 декабря.", "Yakuniy baholar 27-dekabrgacha chiqadi."), href: "/app/news", read: true });
  note({ to: inp.parentId, date: addDays(today, -1), time: "18:20", kind: "announcement", title: s("Родительское собрание 19 декабря в 18:00", "Ota-onalar yig'ilishi 19-dekabr soat 18:00 da"), body: s("Итоги четверти и планы на второе полугодие.", "Chorak yakunlari va ikkinchi yarim yillik rejalari."), href: "/parent", read: false });
  const myAbs = attendance.filter((a) => a.studentId === me.id && a.status === "absent").sort((a, b) => b.date.localeCompare(a.date))[0];
  if (myAbs) {
    const subj = subjectOf(myAbs.subjectId);
    note({ to: inp.parentId, date: myAbs.date, time: "12:00", kind: "absence", title: { ru: `${me.firstName} отсутствовал(а) на уроке`, uz: `${me.firstName} darsda qatnashmadi` }, body: { ru: `${subj.name.ru}, ${myAbs.period}-й урок`, uz: `${subj.name.uz}, ${myAbs.period}-dars` }, href: "/parent/attendance", read: false });
  }
  // Учителю (классному руководителю).
  const hr = inp.homeroomTeacherId;
  note({ to: hr, date: today, time: "08:05", kind: "excuse", title: s("Новая справка на рассмотрении", "Ko'rib chiqish uchun yangi ariza"), body: s("Родитель просит отпустить ученика с уроков. Решите в разделе «Мой класс».", "Ota-ona o'quvchini darsdan ozod qilishni so'ramoqda. «Mening sinfim» bo'limida hal qiling."), href: "/staff/class/excuses", read: false });
  note({ to: hr, date: addDays(today, -1), time: "15:00", kind: "homework", title: s("Сданы домашние работы", "Uy vazifalari topshirildi"), body: s("Есть работы на проверку.", "Tekshirish uchun ishlar bor."), href: "/staff/homework", read: false });
  note({ to: hr, date: addDays(today, -1), time: "16:00", kind: "absence", title: s("Сводка пропусков класса за день", "Sinfning kunlik davomat xulosasi"), body: s("Двое отсутствовали без уважительной причины.", "Ikki kishi sababsiz qatnashmadi."), href: "/staff/class/attendance", read: true });
  notifications.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

  // ── Почта.
  const english = subjects.find((x) => /english/.test(x.id)) ?? subjects[0];
  const englishT = english.teacherId;
  const messages: Message[] = [
    {
      id: "msg1", threadId: "th-meeting", from: { id: hr, name: nameOf(hr), role: "curator" }, to: [{ id: me.id, name: studentName(me) }, { id: inp.parentId, name: inp.parentName }],
      subject: "Родительское собрание 19 декабря", body: "Уважаемые родители и ребята! 19 декабря в 18:00 в актовом зале — собрание по итогам четверти. Прошу подтвердить участие ответом на это письмо.",
      date: addDays(today, -3), time: "17:40", read: true,
    },
    {
      id: "msg2", threadId: "th-olymp", from: { id: teacherOf(subjects[0].id), name: nameOf(teacherOf(subjects[0].id)), role: "teacher" }, to: [{ id: me.id, name: studentName(me) }],
      subject: "Подготовка к олимпиаде", body: `${me.firstName}, приглашаю на дополнительные занятия к городской олимпиаде: вторник и четверг после 6-го урока, кабинет 104.`,
      date: addDays(today, -2), time: "12:15", read: false,
    },
    {
      id: "msg3", threadId: "th-essay", from: { id: me.id, name: studentName(me), role: "student" }, to: [{ id: englishT, name: nameOf(englishT) }],
      subject: "Вопрос по эссе", body: "Здравствуйте! Эссе нужно 250 слов или можно больше? И можно ли сдать в пятницу?",
      date: addDays(today, -1), time: "19:02", read: true,
    },
    {
      id: "msg4", threadId: "th-essay", from: { id: englishT, name: nameOf(englishT), role: "teacher" }, to: [{ id: me.id, name: studentName(me) }],
      subject: "Re: Вопрос по эссе", body: "Здравствуй! От 250 до 300 слов. Сдать можно до пятницы включительно.",
      date: today, time: "08:12", read: false,
    },
    {
      id: "msg5", threadId: "th-holidays", from: { id: inp.directorId, name: nameOf(inp.directorId), role: "admin" }, to: [{ id: "all", name: "" }],
      subject: "График на зимние каникулы", body: "Вторая четверть заканчивается 26 декабря. Библиотека работает на каникулах по вторникам и четвергам с 10:00 до 14:00.",
      date: addDays(today, -4), time: "09:00", read: true,
    },
  ];

  // ── Кружки и мероприятия.
  const t = (i: number) => staff.filter((x) => x.roles.includes("teacher"))[i % Math.max(1, staff.filter((x) => x.roles.includes("teacher")).length)].id;
  const base: Omit<Club, "joined" | "members">[] =
    inp.school.kind === "primary"
      ? [
          { id: "cl-chess", name: s("Шахматы", "Shaxmat"), about: s("Учимся думать на несколько ходов вперёд. Турнир в конце четверти.", "Bir necha yurish oldinga o'ylashni o'rganamiz. Chorak oxirida turnir."), category: "science", leaderId: t(1), schedule: s("Вт, Чт — 13:00", "Se, Pa — 13:00"), room: "105", capacity: 16, joinMode: "open" },
          { id: "cl-art", name: s("Художественная студия", "Rassomlik studiyasi"), about: s("Акварель, лепка, поделки к праздникам.", "Akvarel, loydan yasash, bayramlar uchun hunarmandchilik."), category: "art", leaderId: t(2), schedule: s("Пн, Ср — 13:00", "Du, Ch — 13:00"), room: "201", capacity: 14, joinMode: "open" },
          { id: "cl-choir", name: s("Хор «Quyoshcha»", "«Quyoshcha» xori"), about: s("Песни на узбекском, русском и английском. Выступаем на праздниках.", "O'zbek, rus va ingliz tillarida qo'shiqlar. Bayramlarda chiqish qilamiz."), category: "art", leaderId: t(3), schedule: s("Пт — 12:30", "Ju — 12:30"), room: "Актовый зал", capacity: 30, joinMode: "open" },
          { id: "cl-english", name: s("Английский через игры", "O'yinlar orqali ingliz tili"), about: s("Слова, песни и сценки на английском.", "Ingliz tilida so'zlar, qo'shiqlar va sahna ko'rinishlari."), category: "language", leaderId: t(4), schedule: s("Ср — 13:30", "Ch — 13:30"), room: "203", capacity: 12, joinMode: "request" },
          { id: "cl-football", name: s("Футбол", "Futbol"), about: s("Тренировки на школьном поле.", "Maktab maydonida mashg'ulotlar."), category: "sport", leaderId: t(5), schedule: s("Вт, Пт — 14:00", "Se, Ju — 14:00"), room: "Sport", capacity: 20, joinMode: "open" },
        ]
      : [
          { id: "cl-robotics", name: s("Робототехника", "Robototexnika"), about: s("Arduino, датчики и соревнования роботов. Готовим команду к WRO.", "Arduino, datchiklar va robotlar musobaqasi. WRO uchun jamoa tayyorlaymiz."), category: "it", leaderId: t(1), schedule: s("Вт, Чт — 15:00", "Se, Pa — 15:00"), room: "IT-1", capacity: 16, joinMode: "request" },
          { id: "cl-math", name: s("Олимпиадная математика", "Olimpiada matematikasi"), about: s("Задачи городского и республиканского этапа, разбор прошлых лет.", "Shahar va respublika bosqichi masalalari, o'tgan yillar tahlili."), category: "science", leaderId: t(0), schedule: s("Пн, Ср — 14:45", "Du, Ch — 14:45"), room: "104", capacity: 20, joinMode: "open" },
          { id: "cl-debate", name: s("Дебат-клуб", "Debat klubi"), about: s("Дебаты на английском в формате British Parliamentary. Турниры между школами.", "British Parliamentary formatida ingliz tilida debatlar. Maktablararo turnirlar."), category: "language", leaderId: t(4), schedule: s("Пт — 15:00", "Ju — 15:00"), room: "203", capacity: 24, joinMode: "open" },
          { id: "cl-python", name: s("Python-клуб", "Python klubi"), about: s("Пишем игры и ботов, готовимся к олимпиадам по программированию.", "O'yinlar va botlar yozamiz, dasturlash olimpiadalariga tayyorlanamiz."), category: "it", leaderId: t(6), schedule: s("Ср — 15:00", "Ch — 15:00"), room: "IT-1", capacity: 18, joinMode: "open" },
          { id: "cl-volunteer", name: s("Волонтёры", "Ko'ngillilar"), about: s("Помогаем приюту и благотворительным ярмаркам, организуем школьные акции.", "Boshpanaga va xayriya yarmarkalariga yordam beramiz, maktab aksiyalarini tashkil qilamiz."), category: "social", leaderId: t(3), schedule: s("Сб — по плану", "Sh — reja bo'yicha"), room: "Актовый зал", capacity: 40, joinMode: "open" },
          { id: "cl-basket", name: s("Баскетбол", "Basketbol"), about: s("Сборная школы, тренировки и районные игры.", "Maktab terma jamoasi, mashg'ulotlar va tuman o'yinlari."), category: "sport", leaderId: t(5), schedule: s("Пн, Чт — 16:00", "Du, Pa — 16:00"), room: "Sport", capacity: 15, joinMode: "request" },
        ];
  const clubs: Club[] = base.map((c, i) => {
    const members = Math.min(c.capacity, Math.floor(c.capacity * (0.45 + r() * 0.5)));
    return { ...c, members, joined: i === 1 || i === 3 };
  });
  const events: SchoolEvent[] = [
    { id: "ev-meeting", title: s("Родительское собрание", "Ota-onalar yig'ilishi"), about: s("Итоги второй четверти и планы на полугодие.", "Ikkinchi chorak yakunlari va yarim yillik rejalari."), date: addDays(today, 11), time: "18:00", place: s("Актовый зал", "Majlislar zali"), capacity: 300, registered: 164, audience: s("Родители", "Ota-onalar"), going: false },
    { id: "ev-science", title: s("Ярмарка научных проектов", "Ilmiy loyihalar yarmarkasi"), about: s("Ученики показывают свои проекты, жюри из преподавателей вузов.", "O'quvchilar loyihalarini namoyish etadi, hakamlar — oliygoh o'qituvchilari."), date: addDays(today, 9), time: "14:00", place: s("Спортзал", "Sport zali"), capacity: 60, registered: 41, clubId: clubs[0]?.id, audience: s("5–11 классы", "5–11-sinflar"), going: true },
    { id: "ev-newyear", title: s("Новогодний концерт", "Yangi yil konserti"), about: s("Выступления классов и хора, вход свободный.", "Sinflar va xor chiqishlari, kirish bepul."), date: addDays(today, 16), time: "11:00", place: s("Актовый зал", "Majlislar zali"), capacity: 400, registered: 230, audience: s("Все", "Hamma"), going: false },
    { id: "ev-sport", title: s("Зимний спортивный день", "Qishki sport kuni"), about: s("Эстафеты, мини-футбол, награждение лучших классов.", "Estafetalar, mini-futbol, eng yaxshi sinflarni taqdirlash."), date: addDays(today, 4), time: "10:00", place: s("Школьный стадион", "Maktab stadioni"), capacity: 200, registered: 120, clubId: clubs[clubs.length - 1]?.id, audience: s("Все классы", "Barcha sinflar"), going: false },
  ];

  // ── Обратная связь (для администрации).
  const feedback: Feedback[] = [
    { id: "fb1", from: studentName(other[0] ?? me), role: "student", kind: "idea", title: "Тёмная тема для расписания на телефоне", text: "Вечером смотреть расписание на завтра слишком ярко.", date: addDays(today, -12), status: "done", reply: "Сделали: переключатель темы в шапке." },
    { id: "fb2", from: nameOf(teacherOf(subjects[1]?.id ?? subjects[0].id)), role: "teacher", kind: "problem", title: "Не открывается журнал на старом планшете", text: "Планшет Samsung 2017 года, браузер по умолчанию.", date: addDays(today, -5), status: "in_progress" },
    { id: "fb3", from: "Родитель ученика 8-А", role: "parent", kind: "idea", title: "Уведомления о пропусках сразу после урока", text: "Хотелось бы узнавать о пропуске в тот же час, а не вечером.", date: addDays(today, -3), status: "new" },
    { id: "fb4", from: studentName(other[4] ?? me), role: "student", kind: "other", title: "Больше книг на английском", text: "В библиотеке мало современной литературы на английском.", date: addDays(today, -2), status: "new" },
    { id: "fb5", from: studentName(other[9] ?? me), role: "student", kind: "problem", title: "Неправильный кабинет в расписании", text: "В среду физика в лаборатории 2, а не в 301.", date: addDays(today, -1), status: "new" },
    { id: "fb-me", from: studentName(me), role: "student", kind: "idea", title: "Напоминание о домашке вечером", text: "Было бы удобно получать в Telegram список заданий на завтра около 19:00.", date: addDays(today, -8), status: "done", reply: "Спасибо! Вечерняя сводка уже работает в боте школы: включите её в настройках уведомлений." },
  ];

  // ── Замены на ближайшие учебные дни у класса демо-ученика.
  const lessonChanges: LessonChange[] = [];
  const upcoming: string[] = [];
  for (let i = 1; i < 21 && upcoming.length < 2; i++) {
    const d = addDays(today, i);
    if (inp.lessonsOn(d).length) upcoming.push(d);
  }
  const teachers = staff.filter((x) => x.roles.includes("teacher"));
  if (upcoming[0]) {
    const ls = inp.lessonsOn(upcoming[0]);
    const l = ls[Math.min(1, ls.length - 1)];
    const sub = teachers.find((x) => x.id !== l.teacherId && x.subjectIds.includes(l.subjectId)) ?? teachers.find((x) => x.id !== l.teacherId);
    if (sub) lessonChanges.push({ id: `lc-${upcoming[0]}-${l.period}`, date: upcoming[0], period: l.period, classId: inp.classId, kind: "substitute", teacherId: sub.id, note: "Учитель на курсах повышения квалификации" });
  }
  if (upcoming[1]) {
    const ls = inp.lessonsOn(upcoming[1]);
    const l = ls[Math.min(3, ls.length - 1)];
    lessonChanges.push({ id: `lc-${upcoming[1]}-${l.period}`, date: upcoming[1], period: l.period, classId: inp.classId, kind: "room", room: l.room === "205" ? "301" : "205", note: "В кабинете ремонт проектора" });
  }

  return { workOffs, excuses, submissions, notifications, messages, clubs, events, feedback, lessonChanges };
}
