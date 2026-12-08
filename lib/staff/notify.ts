import { addDays } from "@/lib/data/helpers";
import type { Message, Notification, SchoolData } from "@/lib/data/helpers";
import { examsSeed } from "./exams";
import { untakenSeed } from "./records";
import { meId, teacherChangesSeed, teacherLessonsBetween, teacherLessonsOn } from "./schedule";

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

  for (const ch of teacherChangesSeed(data, teacherId)) {
    // Только то, что касается моих уроков (или где я заменяю коллегу).
    if (ch.teacherId !== teacherId && !teacherLessonsOn(data, ch.date, teacherId).some((l) => l.period === ch.period && l.classId === ch.classId)) continue;
    const c = nameOf(ch.classId);
    const mineSub = ch.kind === "substitute" && ch.teacherId === teacherId;
    const replaced = ch.kind === "substitute" && ch.teacherId !== teacherId;
    out.push({
      id: `tn-${ch.id}`,
      to: teacherId,
      date: addDays(ch.date, -1) < data.today ? data.today : addDays(ch.date, -1),
      time: "17:30",
      kind: "lesson_change",
      title:
        ch.kind === "cancel"
          ? { ru: `Урок отменён: ${c.ru}, ${ch.period} урок`, uz: `Dars bekor qilindi: ${c.uz}, ${ch.period}-dars` }
          : mineSub
            ? { ru: `Вы заменяете: ${c.ru}, ${ch.period} урок`, uz: `Siz almashtirasiz: ${c.uz}, ${ch.period}-dars` }
            : replaced
              ? { ru: `Ваш урок ведёт коллега: ${c.ru}, ${ch.period} урок`, uz: `Darsingizni hamkasb o'tadi: ${c.uz}, ${ch.period}-dars` }
              : { ru: `Другой кабинет: ${c.ru}, ${ch.period} урок`, uz: `Boshqa xona: ${c.uz}, ${ch.period}-dars` },
      // Пояснение замены в данных — одной строкой по-русски, поэтому на узбекском — общий текст.
      body: ch.kind === "room" ? { ru: `Урок пройдёт в кабинете ${ch.room}.${ch.note ? ` ${ch.note}.` : ""}`, uz: `Dars ${ch.room}-xonada o'tadi.` } : { ru: ch.note ? `${ch.note}.` : "Изменение в расписании от завуча.", uz: "O'quv ishlari bo'yicha o'rinbosardan jadval o'zgarishi." },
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

/**
 * Демо-почта учителя: письма из данных школы, где он отправитель, получатель или «всем», + два
 * входящих от администрации и коллеги (текст — на языке интерфейса, как пишут люди).
 */
export function teacherMessages(data: SchoolData, lang: "ru" | "uz", teacherId = meId(data)): Message[] {
  const out = data.messages.filter((m) => m.from.id === teacherId || m.to.some((x) => x.id === teacherId || x.id === "all"));
  const me = data.staff.find((s) => s.id === teacherId);
  const deputy = data.staff.find((s) => s.roles.includes("deputy") && s.id !== teacherId) ?? data.staff.find((s) => s.roles.includes("director") && s.id !== teacherId);
  const colleague = data.staff.find((s) => s.id !== teacherId && s.roles.includes("teacher") && s.subjectIds.some((x) => me?.subjectIds.includes(x))) ?? data.staff.find((s) => s.id !== teacherId && s.roles.includes("teacher"));
  const to = [{ id: teacherId, name: me?.name ?? "" }];
  const L = (ru: string, uz: string) => (lang === "uz" ? uz : ru);
  if (deputy)
    out.push({
      id: "msg-staff-journal",
      threadId: "th-staff-journal",
      from: { id: deputy.id, name: deputy.name, role: "admin" },
      to,
      subject: L("Журналы за вторую четверть", "Ikkinchi chorak jurnallari"),
      body: L(
        "Коллеги, до 25 декабря проверьте, что посещаемость отмечена на всех уроках, а оценки за контрольные выставлены. После 26 декабря журнал закрывается.",
        "Hamkasblar, 25-dekabrgacha barcha darslarda davomat belgilanganini va nazorat ishlari baholari qo'yilganini tekshiring. 26-dekabrdan keyin jurnal yopiladi.",
      ),
      date: addDays(data.today, -1),
      time: "16:20",
      read: false,
    });
  if (colleague)
    out.push({
      id: "msg-staff-olymp",
      threadId: "th-staff-olymp",
      from: { id: colleague.id, name: colleague.name, role: "teacher" },
      to,
      subject: L("Отбор на городскую олимпиаду", "Shahar olimpiadasiga saralash"),
      body: L(
        "Добрый день! Пришлите, пожалуйста, до пятницы 2–3 фамилии из ваших классов для школьного отбора. Задания подготовлю сам.",
        "Assalomu alaykum! Juma kunigacha sinflaringizdan maktab saralashi uchun 2–3 nafar o'quvchini yuboring. Topshiriqlarni o'zim tayyorlayman.",
      ),
      date: addDays(data.today, -3),
      time: "11:05",
      read: true,
    });
  return out.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
}
