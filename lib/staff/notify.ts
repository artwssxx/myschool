import { addDays } from "@/lib/data/helpers";
import type { Notification, SchoolData } from "@/lib/data/helpers";
import { examsSeed } from "./exams";
import { untakenSeed } from "./records";
import { demoLessonChanges, meId, teacherLessonsBetween } from "./schedule";

// Уведомления учителя: из данных школы (to === учитель) + демо по его урокам: не отмечена
// посещаемость, замены и отмены, скорая контрольная в другом классе. Ссылки — пути кабинета без префикса школы.

export function teacherNotifications(data: SchoolData, teacherId = meId(data)): Notification[] {
  const out: Notification[] = data.notifications.filter((n) => n.to === teacherId);
  const nameOf = (classId: string) => data.classes.find((c) => c.id === classId)?.name ?? data.classGroup.name;
  const subj = (id: string) => data.subjects.find((s) => s.id === id)?.name ?? { ru: id, uz: id };

  const untaken = untakenSeed(data, teacherId);
  for (const l of teacherLessonsBetween(data, addDays(data.today, -7), addDays(data.today, -1), teacherId)) {
    if (!untaken.has(l.key)) continue;
    const c = nameOf(l.classId);
    const s = subj(l.subjectId);
    out.push({
      id: `tn-att-${l.key}`,
      to: teacherId,
      date: l.date,
      time: l.end,
      kind: "absence",
      title: { ru: `Отметьте посещаемость: ${c.ru}, ${s.ru}`, uz: `Davomatni belgilang: ${c.uz}, ${s.uz}` },
      body: { ru: `${l.period} урок — посещаемость ещё не отмечена. Править можно 7 дней.`, uz: `${l.period}-dars — davomat hali belgilanmagan. 7 kun ichida o'zgartirish mumkin.` },
      href: `/staff/lesson?date=${l.date}&period=${l.period}&class=${encodeURIComponent(l.classId)}`,
      read: false,
    });
  }

  for (const ch of demoLessonChanges(data, teacherId)) {
    const c = nameOf(ch.classId);
    out.push({
      id: `tn-${ch.id}`,
      to: teacherId,
      date: addDays(ch.date, -1) < data.today ? data.today : addDays(ch.date, -1),
      time: "17:30",
      kind: "lesson_change",
      title: ch.kind === "cancel" ? { ru: `Урок отменён: ${c.ru}, ${ch.period} урок`, uz: `Dars bekor qilindi: ${c.uz}, ${ch.period}-dars` } : { ru: `Другой кабинет: ${c.ru}, ${ch.period} урок`, uz: `Boshqa xona: ${c.uz}, ${ch.period}-dars` },
      body: ch.kind === "cancel" ? { ru: "Изменение в расписании от завуча.", uz: "O'quv ishlari bo'yicha o'rinbosardan jadval o'zgarishi." } : { ru: `Урок пройдёт в кабинете ${ch.room}.`, uz: `Dars ${ch.room}-xonada o'tadi.` },
      href: "/staff/timetable",
      read: false,
    });
  }

  for (const e of examsSeed(data, teacherId)) {
    if (e.teacherId !== teacherId || e.status !== "planned" || e.date <= data.today || e.date > addDays(data.today, 3)) continue;
    const c = nameOf(e.classId);
    out.push({
      id: `tn-exam-${e.id}`,
      to: teacherId,
      date: data.today,
      time: "07:45",
      kind: "control",
      title: { ru: `Скоро контрольная: ${c.ru}`, uz: `Tez orada nazorat ishi: ${c.uz}` },
      body: e.title,
      href: "/staff/exams",
      read: true,
    });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
}
