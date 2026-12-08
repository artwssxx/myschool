import type { ClassSummary, SchoolData, StaffMember, Student, Subject } from "@/lib/data/types";
import type { L, Lang } from "@/lib/i18n";
import { fnv1a, inviteHash, seeded } from "./hash";
import { certCode, makeDueDates, reviewKey, stepPoints } from "./progress";
import type { Assignment, Broadcast, Course, CourseCard, CourseState, ISODate, Lesson, ProgressMap, Review, StepState } from "./types";

// Демо-данные курсов поверх данных школы: авторы, назначения классу, прогресс демо-ученика
// и детерминированный прогресс одноклассников (для кабинета учителя), поиск сертификата по коду.
// Чистые функции: тот же slug и та же дата — те же цифры.

function addDays(iso: ISODate, n: number): ISODate {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const at = (date: ISODate, hh = 16) => `${date}T${String(hh).padStart(2, "0")}:00:00.000Z`;

export function courseSubject(course: Course, data: SchoolData): Subject | null {
  for (const id of course.subjectIds) {
    const s = data.subjects.find((x) => x.id === id);
    if (s) return s;
  }
  return null;
}

/** Авторы курса из персонала школы (по правилам курса), без повторов. */
export function courseAuthors(course: Course, data: SchoolData): StaffMember[] {
  const out: StaffMember[] = [];
  const push = (m: StaffMember | undefined) => {
    if (m && !out.some((x) => x.id === m.id)) out.push(m);
  };
  for (const rule of course.authors) {
    if ("subject" in rule) {
      const subj = rule.subject.map((id) => data.subjects.find((s) => s.id === id)).find(Boolean);
      push(subj ? data.staff.find((m) => m.id === subj.teacherId) : undefined);
    } else if ("role" in rule) {
      push(data.staff.find((m) => m.roles.includes("course_author")));
    } else {
      push(data.staff.find((m) => m.id === data.classGroup.homeroomTeacherId));
    }
  }
  return out.slice(0, 3);
}

export function courseVersion(course: Course): number {
  return Math.max(1, ...course.changelog.map((c) => c.version));
}

export function courseCard(course: Course, data: SchoolData): CourseCard {
  const s = courseSubject(course, data);
  const lessons = course.modules.flatMap((m) => m.lessons);
  return {
    id: course.id,
    title: course.title,
    summary: course.summary,
    level: course.level,
    grades: course.grades,
    hoursPerWeek: course.hoursPerWeek,
    weeks: course.weeks,
    visibility: course.visibility,
    inviteHash: inviteHash(course.inviteCode),
    subject: s ? { name: course.topic ?? s.name, color: s.color, icon: course.icon ?? s.icon } : null,
    authors: courseAuthors(course, data).map((m) => ({ id: m.id, name: m.name })),
    lessons: lessons.length,
    steps: lessons.reduce((n, l) => n + l.blocks.length, 0),
    points: Math.round(lessons.flatMap((l) => l.blocks).reduce((s2, b) => s2 + stepPoints(b), 0) * 10) / 10,
    version: courseVersion(course),
    passPct: course.passPct,
  };
}

// ── Назначения классу и сообщения учителя ────────────────────────────────────────────────

/** Что назначил классный руководитель демо-класса: курс, начало (дней от сегодня), шаг сроков. */
const PLAN: Record<"secondary" | "primary", { course: string; start: number; every: number }[]> = {
  secondary: [
    { course: "quadratic", start: -18, every: 5 },
    { course: "money-basics", start: 3, every: 7 },
  ],
  primary: [
    { course: "times-tables", start: -15, every: 4 },
    { course: "read-english", start: 2, every: 7 },
  ],
};

const lessonIds = (c: Course) => c.modules.flatMap((m) => m.lessons.map((l) => l.id));

export function seedAssignments(courses: Course[], data: SchoolData): Assignment[] {
  const kind = courses[0]?.audienceKind ?? "secondary";
  const me = data.classGroup.homeroomTeacherId;
  const out: Assignment[] = [];
  for (const p of PLAN[kind]) {
    const c = courses.find((x) => x.id === p.course);
    if (!c) continue;
    const start = addDays(data.today, p.start);
    out.push({ id: `as-${c.id}-${data.classGroup.id}`, courseId: c.id, classId: data.classGroup.id, start, due: makeDueDates(lessonIds(c), start, p.every), by: me, at: at(addDays(start, -1), 9) });
  }
  // Первый курс учитель назначил и ещё одному своему классу.
  const first = courses.find((x) => x.id === PLAN[kind][0].course);
  const teacher = data.staff.find((m) => m.id === me);
  const mine = data.classGroup.grade;
  const others = (teacher?.classIds ?? []).filter((id) => id !== data.classGroup.id).flatMap((id) => data.classes.filter((c) => c.id === id));
  // Класс подходящего возраста: из параллелей курса, иначе ближайший к классу демо-ученика.
  const other = (first && others.find((c) => first.grades.includes(c.grade)))?.id ?? [...others].sort((a, b) => Math.abs(a.grade - mine) - Math.abs(b.grade - mine))[0]?.id;
  if (first && other) {
    const start = addDays(data.today, -10);
    out.push({ id: `as-${first.id}-${other}`, courseId: first.id, classId: other, start, due: makeDueDates(lessonIds(first), start, 5), by: me, at: at(addDays(start, -1), 9) });
  }
  return out;
}

const NOTES: Record<string, { days: number; title: L; body: L }[]> = {
  quadratic: [
    {
      days: 4,
      title: { ru: "Разбор ошибок в тесте «Считаем дискриминант»", uz: "«Diskriminantni hisoblaymiz» testidagi xatolar tahlili" },
      body: {
        ru: "Многие забывают, что −b при b = −6 равно +6. Пересмотрите пример в уроке «Формула корней» перед следующим тестом. Вопросы — в почте или после урока.",
        uz: "Ko'pchilik b = −6 bo'lganda −b ning +6 ga tengligini unutadi. Keyingi testdan oldin «Ildizlar formulasi» darsidagi misolni qayta ko'rib chiqing. Savollar — pochtada yoki darsdan keyin.",
      },
    },
    {
      days: 16,
      title: { ru: "Курс назначен классу", uz: "Kurs sinfga biriktirildi" },
      body: {
        ru: "Повторяем квадратные уравнения перед контрольной. Сроки по урокам — в программе курса, проходите по одному уроку в несколько дней.",
        uz: "Nazorat ishidan oldin kvadrat tenglamalarni takrorlaymiz. Darslar bo'yicha muddatlar — kurs dasturida, har bir necha kunda bitta darsdan o'ting.",
      },
    },
  ],
  "money-basics": [
    {
      days: 1,
      title: { ru: "Начинаем на следующей неделе", uz: "Keyingi haftada boshlaymiz" },
      body: {
        ru: "Курс будем проходить на классных часах. Первый урок — «Доходы и расходы»: попросите родителей рассказать, как они планируют бюджет семьи.",
        uz: "Kursni sinf soatlarida o'tamiz. Birinchi dars — «Daromad va xarajatlar»: ota-onangizdan oila byudjetini qanday rejalashtirishlarini so'rang.",
      },
    },
  ],
  "python-start": [
    {
      days: 12,
      title: { ru: "Новый урок о логических операциях", uz: "Mantiqiy amallar haqida yangi dars" },
      body: { ru: "В модуль «Условия» добавлен урок про and, or и not. Пройдите его до олимпиады.", uz: "«Shartlar» moduliga and, or va not haqida dars qo'shildi. Uni olimpiadagacha o'ting." },
    },
  ],
  "ielts-reading": [
    {
      days: 5,
      title: { ru: "Пробный Reading в субботу", uz: "Shanba kuni sinov Reading" },
      body: { ru: "В субботу в 10:00 в кабинете 203 — пробный Reading на время. Пройдите до этого урок True / False / Not Given.", uz: "Shanba kuni soat 10:00 da 203-xonada — vaqtga sinov Reading. Undan oldin True / False / Not Given darsini o'ting." },
    },
  ],
  "times-tables": [
    {
      days: 3,
      title: { ru: "Учим девятки!", uz: "To'qqizlarni o'rganamiz!" },
      body: { ru: "Попробуйте дома с родителями фокус с пальцами из урока «Девятки на пальцах».", uz: "Uyda ota-onangiz bilan «Barmoqdagi to'qqizlar» darsidagi barmoqlar fokusini sinab ko'ring." },
    },
  ],
  "read-english": [
    {
      days: 2,
      title: { ru: "Песенка про звуки", uz: "Tovushlar haqida qo'shiq" },
      body: { ru: "Послушайте песню из первого урока дома 2–3 раза — так звуки запомнятся быстрее.", uz: "Birinchi darsdagi qo'shiqni uyda 2–3 marta tinglang — shunda tovushlar tezroq esda qoladi." },
    },
  ],
};

export function seedBroadcasts(courses: Course[], data: SchoolData): Broadcast[] {
  const out: Broadcast[] = [];
  for (const c of courses) {
    const by = courseAuthors(c, data)[0]?.name ?? "";
    for (const [i, n] of (NOTES[c.id] ?? []).entries()) {
      out.push({ id: `bc-${c.id}-${i}`, courseId: c.id, title: n.title, body: n.body, at: at(addDays(data.today, -n.days), 11), by });
    }
  }
  return out;
}

// ── Прогресс демо-ученика ────────────────────────────────────────────────────────────────

/** Демо-ученик прошёл примерно 40% первого назначенного курса, следующий урок начат. */
export function seedProgress(courses: Course[], assignments: Assignment[], data: SchoolData): ProgressMap {
  const kind = courses[0]?.audienceKind ?? "secondary";
  const c = courses.find((x) => x.id === PLAN[kind][0].course);
  if (!c) return {};
  const a = assignments.find((x) => x.courseId === c.id && x.classId === data.classGroup.id);
  const lessons = c.modules.flatMap((m) => m.lessons);
  const doneCount = Math.max(1, Math.round(lessons.length * 0.4));
  const steps: Record<string, StepState> = {};
  const r = seeded(`${data.me.id}:${c.id}:me`);
  let last = { lesson: lessons[0].id, step: 0 };
  lessons.forEach((lesson, li) => {
    if (li > doneCount) return;
    const due = a?.due[lesson.id] ?? addDays(data.today, -li);
    const when = at(addDays(due < data.today ? due : data.today, -1 - (li % 2)), 15 + (li % 4));
    lesson.blocks.forEach((b, bi) => {
      const partial = li === doneCount;
      if (partial && bi > 0 && b.kind !== "quiz") return;
      if (partial && bi > 1) return;
      if (b.kind === "quiz") {
        const max = stepPoints(b);
        if (partial) {
          // Первая попытка нового теста не удалась — попытки ещё есть.
          const score = Math.max(0, Math.round(max * 0.25));
          steps[b.id] = { done: false, at: when, score, max, passed: false, attempts: 1 };
        } else {
          const score = Math.max(0, Math.round((max - (r() < 0.5 ? 1 : 0)) * 100) / 100);
          steps[b.id] = { done: true, at: when, score, max, passed: true, attempts: score < max ? 2 : 1 };
        }
      } else if (b.kind === "open") {
        steps[b.id] = { done: true, at: when, text: b.samples?.[0] ?? "" };
      } else if (b.kind === "code") {
        steps[b.id] = { done: true, at: when, score: b.points, max: b.points, passed: true, attempts: 1 };
      } else if (b.kind === "cards") {
        steps[b.id] = { done: true, at: when, known: b.cards.map((x) => x.id) };
      } else {
        steps[b.id] = { done: true, at: when };
      }
      last = { lesson: lesson.id, step: bi };
    });
  });
  return { [c.id]: { steps, last, startedAt: a?.start ?? data.today } };
}

// ── Одноклассники: детерминированный прогресс ────────────────────────────────────────────

export interface Simulated {
  state: CourseState;
  /** Верно ли ответил на вопрос (последняя попытка). */
  correct: Record<string, boolean>;
  reviews: Record<string, Review>;
}

/** Сложность вопроса 0,45–0,95: доля учеников, которые отвечают верно с первого раза. */
function easiness(qid: string): number {
  return 0.45 + (fnv1a(`ease:${qid}`) % 51) / 100;
}

const REVIEW_COMMENTS: { good: L; ok: L; revise: L } = {
  good: { ru: "Отлично: все шаги на месте, проверка сделана.", uz: "A'lo: barcha bosqichlar bor, tekshirish qilingan." },
  ok: { ru: "Верно, но не хватает проверки или пояснений.", uz: "To'g'ri, lekin tekshirish yoki izoh yetishmaydi." },
  revise: { ru: "Есть ошибка в вычислениях. Пересмотрите урок и отправьте заново.", uz: "Hisoblashda xato bor. Darsni qayta ko'rib, qaytadan yuboring." },
};

/**
 * Прогресс одноклассника по курсу: сколько уроков пройдено к сегодняшнему дню (одни отстают,
 * другие впереди), баллы тестов по «лёгкости» вопросов, открытые ответы из примеров курса.
 */
export function simulateStudent(slug: string, course: Course, studentId: string, a: Assignment | undefined, today: ISODate, lang: Lang, reviewer = ""): Simulated {
  const r = seeded(`${slug}:${course.id}:${studentId}`);
  const lessons: Lesson[] = course.modules.flatMap((m) => m.lessons);
  const due = a?.due ?? {};
  const dueCount = lessons.filter((l) => due[l.id] && due[l.id] <= today).length;
  const started = !a || a.start <= today;
  const skill = 0.55 + r() * 0.45;
  let target = dueCount + Math.floor(r() * 4) - 1;
  if (r() < 0.15 && dueCount > 0) target = lessons.length;
  target = started ? Math.max(0, Math.min(lessons.length, target)) : 0;
  const partialSteps = Math.floor(r() * 3);

  const steps: Record<string, StepState> = {};
  const correct: Record<string, boolean> = {};
  const reviews: Record<string, Review> = {};
  let lastDate = "";
  lessons.forEach((lesson, li) => {
    if (li > target) return;
    const partial = li === target;
    const base = due[lesson.id] ?? addDays(a?.start ?? today, li * 3 + 1);
    let date = addDays(base, -Math.floor(r() * 3));
    if (date > today) date = addDays(today, -Math.floor(r() * 4));
    if (a && date < a.start) date = a.start;
    lesson.blocks.forEach((b, bi) => {
      if (partial && bi >= partialSteps) return;
      const when = at(date, 14 + Math.floor(r() * 6));
      lastDate = date;
      if (b.kind === "quiz") {
        const max = stepPoints(b);
        let best = 0;
        let attempts = 0;
        let passed = false;
        const limit = b.settings.attempts || 3;
        while (attempts < limit && !passed) {
          attempts++;
          let score = 0;
          for (const q of b.questions) {
            const p = Math.min(0.98, easiness(q.id) * (0.65 + skill * 0.45) + (attempts - 1) * 0.15);
            const ok = r() < p;
            correct[q.id] = ok;
            score += ok ? q.points : 0;
          }
          best = Math.max(best, Math.round(score * 100) / 100);
          passed = max ? (best / max) * 100 >= b.settings.passPct : true;
          if (r() < 0.25) break; // не все пересдают
        }
        steps[b.id] = { done: passed || attempts >= limit, at: when, score: best, max, passed, attempts };
      } else if (b.kind === "open") {
        const samples = b.samples?.length ? b.samples : [""];
        const k = Math.floor(r() * samples.length);
        steps[b.id] = { done: true, at: when, text: samples[k] };
        const daysAgo = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / 86_400_000);
        if (daysAgo >= 1 && r() < 0.55) {
          const quality = k === 0 ? 1 : k === samples.length - 1 && samples.length > 2 ? 0.3 : 0.75;
          const score = Math.max(1, Math.round(b.maxScore * quality));
          const status = quality < 0.5 ? "revise" : "accepted";
          const comment = status === "revise" ? REVIEW_COMMENTS.revise : quality >= 1 ? REVIEW_COMMENTS.good : REVIEW_COMMENTS.ok;
          reviews[b.id] = { score: status === "revise" ? 0 : score, max: b.maxScore, status, comment: comment[lang], at: at(addDays(date, 1), 18), by: reviewer };
        }
      } else if (b.kind === "code") {
        const ok = r() < 0.5 + skill * 0.5;
        steps[b.id] = { done: ok, at: when, score: ok ? b.points : Math.round(b.points * 0.5 * 10) / 10, max: b.points, passed: ok, attempts: 1 + Math.floor(r() * 3) };
      } else if (b.kind === "cards") {
        steps[b.id] = { done: true, at: when, known: b.cards.map((x) => x.id) };
      } else {
        steps[b.id] = { done: true, at: when };
      }
    });
  });
  const allDone = lessons.every((l) => l.blocks.every((b) => steps[b.id]?.done && (b.kind !== "open" || reviews[b.id]?.status !== "revise")));
  const state: CourseState = { steps, startedAt: a?.start };
  if (allDone && lastDate) state.completedAt = lastDate;
  return { state, correct, reviews };
}

export interface ClassRow {
  student: Student;
  sim: Simulated;
}

/** Прогресс одноклассников (кроме демо-ученика) по назначенному классу курсу. */
export function classRows(slug: string, course: Course, cls: ClassSummary, a: Assignment | undefined, data: SchoolData, lang: Lang, reviewer: string): ClassRow[] {
  return cls.students.filter((s) => s.id !== data.me.id).map((s) => ({ student: s, sim: simulateStudent(slug, course, s.id, a, data.today, lang, reviewer) }));
}

/** Открытые ответы одноклассников с оценками (ключ — reviewKey). */
export function seedReviews(course: Course, rows: ClassRow[]): Record<string, Review> {
  const out: Record<string, Review> = {};
  for (const r of rows) for (const [blockId, rev] of Object.entries(r.sim.reviews)) out[reviewKey(course.id, blockId, r.student.id)] = rev;
  return out;
}

// ── Сертификаты ──────────────────────────────────────────────────────────────────────────

export interface CertLookup {
  course: Course;
  student: Student;
  classId: string;
  /** Демо-ученик: выдан ли сертификат, знает только браузер (прогресс — в демо-хранилище). */
  self: boolean;
  /** Для одноклассников: дата прохождения или null — курс ещё не пройден. */
  completedAt: ISODate | null;
}

/** Найти сертификат по коду: перебор учеников классов, которым назначен курс. */
export function findCertificate(slug: string, courses: Course[], assignments: Assignment[], data: SchoolData, code: string, lang: Lang): CertLookup | null {
  const prefix = code.split("-")[0];
  for (const course of courses.filter((c) => c.code === prefix)) {
    if (certCode(slug, course, data.me.id) === code) return { course, student: data.me, classId: data.classGroup.id, self: true, completedAt: null };
    for (const a of assignments.filter((x) => x.courseId === course.id)) {
      const cls = data.classes.find((c) => c.id === a.classId);
      const st = cls?.students.find((s) => s.id !== data.me.id && certCode(slug, course, s.id) === code);
      if (cls && st) {
        const sim = simulateStudent(slug, course, st.id, a, data.today, lang);
        return { course, student: st, classId: cls.id, self: false, completedAt: sim.state.completedAt ?? null };
      }
    }
  }
  return null;
}

/** Доля верных ответов одноклассников на каждый вопрос (для «самых трудных вопросов»). */
export function questionHitRate(course: Course, rows: ClassRow[]): { id: string; prompt: L; lesson: L; rate: number; answered: number }[] {
  const out: { id: string; prompt: L; lesson: L; rate: number; answered: number }[] = [];
  for (const lesson of course.modules.flatMap((m) => m.lessons)) {
    for (const b of lesson.blocks) {
      if (b.kind !== "quiz") continue;
      for (const q of b.questions) {
        const answered = rows.filter((r) => q.id in r.sim.correct);
        if (!answered.length) continue;
        const hits = answered.filter((r) => r.sim.correct[q.id]).length;
        out.push({ id: q.id, prompt: q.prompt, lesson: lesson.title, rate: Math.round((hits / answered.length) * 100), answered: answered.length });
      }
    }
  }
  return out;
}
