import type { SchoolConfig } from "@/lib/schools/types";
import { FIRST_NAMES_F, FIRST_NAMES_M, LAST_NAMES, TEACHER_NAMES } from "./catalog";
import type { ClassGroup, ClassSummary, Parent, StaffMember, StaffRole, Student, Subject, Teacher } from "./types";

// Справочник всей школы для демо: все классы, весь персонал с ролями, родитель демо-ученика.
// Подробные данные (оценки, посещаемость) есть только у класса демо-ученика; у остальных классов —
// состав и сводные цифры. Генерация детерминированная: тот же slug — те же люди.

type Rng = () => number;

const LETTERS: { ru: string; uz: string }[] = [
  { ru: "А", uz: "A" },
  { ru: "Б", uz: "B" },
  { ru: "В", uz: "V" },
  { ru: "Г", uz: "G" },
  { ru: "Д", uz: "D" },
];

const EXTRA_STAFF_NAMES = [
  "Dilfuza Abdullayeva", "Komil Xolmatov", "Svetlana Li", "Umid Sobirov", "Barno Usmonova", "Ravshan Karimov",
  "Nargiza Tursunova", "Olga Petrova", "Jamshid Rahimov", "Muhabbat Aliyeva", "Farhod Saidov", "Yelena Kim",
  "Akbar Nazarov", "Shahnoza Islomova", "Bahodir Yusupov", "Tatyana Pak", "Sherali Ergashev", "Zilola Qodirova",
  "Mansur Fayzullayev", "Gavhar Rashidova", "Aleksey Ivanov", "Hilola Mirzayeva", "Oybek Abdullayev", "Diana Kim",
];

function pick<T>(r: Rng, arr: T[]): T {
  return arr[Math.floor(r() * arr.length)];
}

function phoneFor(r: Rng): string {
  const n = () => String(Math.floor(r() * 100)).padStart(2, "0");
  return `+998 9${Math.floor(r() * 10)} ${Math.floor(100 + r() * 900)} ${n()} ${n()}`;
}

function makeStudents(r: Rng, size: number, prefix: string): Student[] {
  const out: Student[] = [];
  const used = new Set<string>();
  let guard = 0;
  while (out.length < size && guard++ < size * 20) {
    const female = r() < 0.5;
    const first = pick(r, female ? FIRST_NAMES_F : FIRST_NAMES_M);
    let last = pick(r, LAST_NAMES);
    if (female && /(ov|ev|yev)$/.test(last)) last += "a";
    const key = `${first} ${last}`;
    if (used.has(key)) continue;
    used.add(key);
    out.push({ id: `${prefix}-s${out.length + 1}`, firstName: first, lastName: last });
  }
  return out.sort((a, b) => a.lastName.localeCompare(b.lastName));
}

export interface Directory {
  classes: ClassSummary[];
  staff: StaffMember[];
  parent: Parent;
  /** Персоны для демо-входа по ролям. */
  people: { directorId: string; deputyId: string; librarianId: string };
}

/**
 * Собирает справочник школы вокруг уже сгенерированного класса демо-ученика и его учителей:
 * класс и учителя остаются теми же (id не меняются), остальное достраивается.
 */
export function buildDirectory(
  school: SchoolConfig,
  r: Rng,
  main: { classGroup: ClassGroup; teachers: Teacher[]; subjects: Subject[]; me: Student },
): Directory {
  const perGradeTarget = school.stats.students / school.grades.length;
  const letters = Math.max(1, Math.min(LETTERS.length, Math.round(perGradeTarget / 28)));
  const size = Math.max(16, Math.min(32, Math.round(perGradeTarget / letters)));

  // Учителя: те, что ведут у демо-класса, плюс ещё люди, чтобы закрыть остальные классы.
  const usedNames = new Set(main.teachers.map((t) => t.name));
  const extraNames = [...TEACHER_NAMES, ...EXTRA_STAFF_NAMES].filter((n) => !usedNames.has(n));
  const subjectIds = main.subjects.map((s) => s.id);
  const teacherTarget = Math.max(main.teachers.length + 4, Math.min(extraNames.length + main.teachers.length - 3, Math.round(school.stats.teachers * 0.6)));

  const staff: StaffMember[] = main.teachers.map((t) => ({
    id: t.id,
    name: t.name,
    roles: ["teacher"] as StaffRole[],
    subjectIds: [...t.subjectIds],
    classIds: [main.classGroup.id],
    phone: phoneFor(r),
    telegram: r() < 0.85,
  }));
  let ni = 0;
  while (staff.length < teacherTarget && ni < extraNames.length) {
    const subj = subjectIds[staff.length % subjectIds.length];
    staff.push({ id: `t${100 + ni}`, name: extraNames[ni], roles: ["teacher"], subjectIds: [subj], classIds: [], phone: phoneFor(r), telegram: r() < 0.75 });
    ni++;
  }

  // Классы школы. Класс демо-ученика встаёт на своё место с тем же id и составом.
  const classes: ClassSummary[] = [];
  const homerooms = staff.filter((s) => s.id !== main.classGroup.homeroomTeacherId);
  let hi = 0;
  for (const grade of school.grades) {
    for (let li = 0; li < letters; li++) {
      const letter = LETTERS[li];
      const id = `${grade}${letter.uz}`;
      const isMain = id === main.classGroup.id;
      const cr = () => r();
      const students = isMain ? main.classGroup.students : makeStudents(cr, size - 3 + Math.floor(r() * 7), id);
      const homeroomTeacherId = isMain ? main.classGroup.homeroomTeacherId : homerooms[hi++ % homerooms.length].id;
      classes.push({
        id,
        name: isMain ? main.classGroup.name : { ru: `${grade}-${letter.ru}`, uz: `${grade}-${letter.uz}` },
        grade,
        homeroomTeacherId,
        students,
        avg: Math.round((3.55 + r() * 0.85) * 100) / 100,
        attendance: Math.round((92 + r() * 6) * 10) / 10,
        atRisk: Math.floor(r() * 4),
        linkedTelegram: Math.round(students.length * (0.55 + r() * 0.4)),
      });
    }
  }
  // Если класс демо-ученика не попал в сетку (другая буква) — добавляем его.
  if (!classes.some((c) => c.id === main.classGroup.id)) {
    classes.push({
      ...main.classGroup,
      avg: 4.02,
      attendance: 96.4,
      atRisk: 1,
      linkedTelegram: Math.round(main.classGroup.students.length * 0.8),
    });
    classes.sort((a, b) => a.grade - b.grade || a.id.localeCompare(b.id));
  }

  // Кто какие классы ведёт: учитель предмета — в нескольких классах.
  for (const c of classes) {
    if (c.id === main.classGroup.id) continue;
    for (const sid of subjectIds) {
      const cands = staff.filter((s) => s.subjectIds.includes(sid));
      const t = cands[(c.grade + c.id.length + sid.length) % cands.length];
      if (t && !t.classIds.includes(c.id)) t.classIds.push(c.id);
    }
  }
  for (const c of classes) {
    const hr = staff.find((s) => s.id === c.homeroomTeacherId);
    if (hr && !hr.roles.includes("curator")) hr.roles.push("curator");
    if (hr && !hr.classIds.includes(c.id)) hr.classIds.push(c.id);
  }

  // Администрация и службы.
  const adminNames = EXTRA_STAFF_NAMES.slice(-6).filter((n) => !staff.some((s) => s.name === n));
  const admin = (id: string, name: string, roles: StaffRole[]): StaffMember => ({ id, name, roles, subjectIds: [], classIds: [], phone: phoneFor(r), telegram: true });
  const director = admin("a-director", adminNames[0] ?? "Ozoda Karimova", ["director", "admin"]);
  const deputy = admin("a-deputy", adminNames[1] ?? "Nodir Aliyev", ["deputy", "admin"]);
  const librarian = admin("a-librarian", adminNames[2] ?? "Saodat Yusupova", ["librarian"]);
  const psychologist = admin("a-psych", adminNames[3] ?? "Kamola Saidova", ["psychologist"]);
  staff.unshift(director, deputy);
  staff.push(librarian, psychologist);
  // Один из учителей — автор курсов.
  const creator = staff.find((s) => s.roles.includes("teacher") && s.subjectIds.some((x) => /english|informatics|programming|p_english/.test(x))) ?? staff.find((s) => s.roles.includes("teacher"));
  if (creator) creator.roles.push("course_author");

  // Родитель демо-ученика.
  const me = main.me;
  const mother = pick(r, FIRST_NAMES_F.filter((n) => !["Anna", "Mariya"].includes(n)));
  const motherLast = /(ov|ev|yev)$/.test(me.lastName) ? `${me.lastName}a` : me.lastName;
  const parent: Parent = { id: "p-me", name: `${mother} ${motherLast}`, phone: phoneFor(r), childIds: [me.id] };

  return { classes, staff, parent, people: { directorId: director.id, deputyId: deputy.id, librarianId: librarian.id } };
}

/** Подпись роли сотрудника. */
export const STAFF_ROLE_LABEL: Record<StaffRole, { ru: string; uz: string }> = {
  teacher: { ru: "Учитель", uz: "O'qituvchi" },
  curator: { ru: "Классный руководитель", uz: "Sinf rahbari" },
  director: { ru: "Директор", uz: "Direktor" },
  deputy: { ru: "Завуч", uz: "O'quv ishlari bo'yicha direktor o'rinbosari" },
  admin: { ru: "Администратор", uz: "Administrator" },
  librarian: { ru: "Библиотекарь", uz: "Kutubxonachi" },
  psychologist: { ru: "Психолог", uz: "Psixolog" },
  course_author: { ru: "Автор курсов", uz: "Kurslar muallifi" },
};
