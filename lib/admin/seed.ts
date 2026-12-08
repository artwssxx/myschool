import { addDays, weekdayOf } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";
import type { Excuse, ExcuseType, LessonChange, SchoolData, WorkOff } from "@/lib/data/types";
import type { SchoolConfig } from "@/lib/schools/types";
import { rand01, rng } from "./rng";
import { schoolDaysIn, type AdminData } from "./school";

// Демо-наполнение разделов администрации: база знаний ИИ, расход ИИ, журнал действий, прошлые
// замены, справки и отработки других классов. Всё детерминированно от школы и даты.

const s = (ru: string, uz: string): L => ({ ru, uz });

// ——— База знаний ИИ ———

export type Audience = "guests" | "students" | "parents";

export interface KnowledgeEntry {
  id: string;
  key: string;
  title: L;
  text: L;
  tags: string[];
  audience: Audience[];
  updated: string;
}

export function knowledgeSeed(school: SchoolConfig, data: SchoolData): KnowledgeEntry[] {
  const b = data.bells;
  const first = b[0];
  const last = b[b.length - 1];
  const days = school.weekDays === 6 ? s("понедельник — суббота", "dushanba — shanba") : s("понедельник — пятница", "dushanba — juma");
  const clubs = data.clubs.slice(0, 5);
  const upd = (n: number) => addDays(data.today, -n);
  const all: Audience[] = ["guests", "students", "parents"];
  const inside: Audience[] = ["students", "parents"];
  const primary = school.kind === "primary";
  const lyceum = school.kind === "lyceum";

  const out: KnowledgeEntry[] = [
    {
      id: "kb-contacts",
      key: "contacts",
      title: s("Контакты и адрес школы", "Maktab manzili va aloqa"),
      text: {
        ru: `${school.name.ru}. Адрес: ${school.address.ru}. Телефон приёмной: ${school.phone}, почта: ${school.email}.${school.telegram ? ` Telegram-канал: @${school.telegram}.` : ""} Приёмная работает ${days.ru} с 8:00 до 17:00.`,
        uz: `${school.name.uz}. Manzil: ${school.address.uz}. Qabulxona telefoni: ${school.phone}, pochta: ${school.email}.${school.telegram ? ` Telegram kanal: @${school.telegram}.` : ""} Qabulxona ${days.uz} soat 8:00 dan 17:00 gacha ishlaydi.`,
      },
      tags: ["контакты", "адрес", "aloqa"],
      audience: all,
      updated: upd(40),
    },
    {
      id: "kb-schedule",
      key: "bells",
      title: s("Режим дня и звонки", "Kun tartibi va qo'ng'iroqlar"),
      text: {
        ru: `Учимся ${days.ru}. Первый урок — в ${first.start}, последний заканчивается в ${last.end}. Уроки по ${primary ? 40 : 45} минут, большая перемена — после 3-го урока (20 минут). Опоздание больше чем на 10 минут отмечается в журнале.`,
        uz: `${days.uz} o'qiymiz. Birinchi dars ${first.start} da boshlanadi, oxirgisi ${last.end} da tugaydi. Darslar ${primary ? 40 : 45} daqiqadan, katta tanaffus — 3-darsdan keyin (20 daqiqa). 10 daqiqadan ortiq kechikish jurnalda belgilanadi.`,
      },
      tags: ["расписание", "звонки", "jadval"],
      audience: all,
      updated: upd(70),
    },
    {
      id: "kb-uniform",
      key: "uniform",
      title: s("Школьная форма", "Maktab formasi"),
      text: primary
        ? { ru: "Белая рубашка или блузка, тёмно-синий жилет или сарафан с эмблемой школы. На физкультуру — спортивный костюм и кеды в отдельном мешке. Сменная обувь обязательна.", uz: "Oq ko'ylak yoki bluzka, maktab nishonli to'q ko'k nimcha yoki sarafan. Jismoniy tarbiyaga — sport kostyumi va alohida xaltada keda. Almashtiriladigan poyabzal majburiy." }
        : lyceum
          ? { ru: "Деловой стиль: светлая рубашка, тёмные брюки или юбка. По пятницам можно худи лицея. На физкультуру — спортивная форма. Бейдж с пропуском носить всегда.", uz: "Ish uslubi: och rangli ko'ylak, to'q shim yoki yubka. Jumada litsey hudisi mumkin. Jismoniy tarbiyaga — sport formasi. Ruxsatnoma beydjini doim taqib yuring." }
          : { ru: "Тёмно-синий пиджак с эмблемой, белая рубашка, тёмные брюки или юбка. Галстук — по понедельникам и на мероприятиях. Спортивная форма — на физкультуру.", uz: "Nishonli to'q ko'k pidjak, oq ko'ylak, to'q shim yoki yubka. Galstuk — dushanba kunlari va tadbirlarda. Sport formasi — jismoniy tarbiyaga." },
      tags: ["форма", "forma", "правила"],
      audience: all,
      updated: upd(90),
    },
    {
      id: "kb-canteen",
      key: "canteen",
      title: s("Столовая и питание", "Oshxona va ovqatlanish"),
      text: primary
        ? { ru: "Завтрак в 9:10 и обед после 4-го урока входят в оплату продлёнки. Меню на неделю — в Telegram-канале по понедельникам. Об аллергиях сообщите классному руководителю.", uz: "Nonushta 9:10 da va 4-darsdan keyingi tushlik uzaytirilgan kun to'loviga kiradi. Haftalik menyu — dushanba kunlari Telegram kanalda. Allergiya haqida sinf rahbariga xabar bering." }
        : { ru: "Столовая открыта с 8:00 до 15:00, горячий обед — на большой перемене и после 5-го урока. Оплата картой или через Click/Payme. Меню на неделю — в Telegram-канале школы.", uz: "Oshxona 8:00 dan 15:00 gacha ochiq, issiq tushlik — katta tanaffusda va 5-darsdan keyin. To'lov karta yoki Click/Payme orqali. Haftalik menyu — maktabning Telegram kanalida." },
      tags: ["столовая", "oshxona", "питание"],
      audience: all,
      updated: upd(25),
    },
    {
      id: "kb-clubs",
      key: "clubs",
      title: s("Кружки и секции", "To'garaklar va seksiyalar"),
      text: {
        ru: `После уроков работают: ${clubs.map((c) => `${c.name.ru} (${c.schedule.ru})`).join(", ")}. Записаться можно в кабинете ученика, раздел «Кружки и события», или у руководителя кружка.`,
        uz: `Darsdan keyin ishlaydi: ${clubs.map((c) => `${c.name.uz} (${c.schedule.uz})`).join(", ")}. Ro'yxatdan o'quvchi kabinetidagi «To'garaklar va tadbirlar» bo'limida yoki to'garak rahbarida o'tish mumkin.`,
      },
      tags: ["кружки", "to'garak", "клубы"],
      audience: all,
      updated: upd(12),
    },
    {
      id: "kb-excuses",
      key: "absence",
      title: s("Если ученик болеет или пропускает уроки", "O'quvchi kasal bo'lsa yoki darsga kelmasa"),
      text: {
        ru: "Сообщите классному руководителю в день пропуска. Справку подайте в кабинете (раздел «Справки») в течение 3 дней после выхода: при болезни нужна справка из поликлиники, на олимпиаду — приглашение. Пропуски без справки считаются неуважительными, по ним назначают отработку.",
        uz: "Dars qoldirilgan kuni sinf rahbariga xabar bering. Arizani kabinetda («Arizalar» bo'limi) qaytgandan keyin 3 kun ichida topshiring: kasallikda poliklinika ma'lumotnomasi, olimpiadaga — taklifnoma kerak. Ma'lumotnomasiz qoldirilgan darslar sababsiz hisoblanadi va ular uchun qayta topshirish belgilanadi.",
      },
      tags: ["справки", "пропуски", "ariza"],
      audience: inside,
      updated: upd(30),
    },
    {
      id: "kb-phones",
      key: "phones",
      title: s("Телефоны на уроках", "Darslarda telefonlar"),
      text: primary
        ? { ru: "Телефоны в начальной школе сдаются учителю утром и возвращаются после уроков. Связаться с ребёнком можно через классного руководителя.", uz: "Boshlang'ich maktabda telefonlar ertalab o'qituvchiga topshiriladi va darsdan keyin qaytariladi. Bola bilan sinf rahbari orqali bog'lanish mumkin." }
        : { ru: "На уроках телефоны выключены и лежат в сумке, если учитель не разрешил работу с ними. За повторное нарушение телефон забирают до конца дня и сообщают родителям.", uz: "Darslarda telefonlar o'chirilgan va sumkada turadi, agar o'qituvchi ular bilan ishlashga ruxsat bermagan bo'lsa. Takroriy buzilishda telefon kun oxirigacha olinadi va ota-onalarga xabar beriladi." },
      tags: ["правила", "qoidalar", "телефон"],
      audience: inside,
      updated: upd(120),
    },
    {
      id: "kb-library",
      key: "library",
      title: s("Библиотека", "Kutubxona"),
      text: {
        ru: "Библиотека открыта в учебные дни с 8:30 до 16:00. Книгу можно забронировать в кабинете и забрать в течение 3 дней; срок выдачи — 14 дней, продлить можно один раз онлайн. На каникулах — по вторникам и четвергам с 10:00 до 14:00.",
        uz: "Kutubxona o'quv kunlari 8:30 dan 16:00 gacha ochiq. Kitobni kabinetda band qilib, 3 kun ichida olib ketish mumkin; berish muddati — 14 kun, bir marta onlayn uzaytirish mumkin. Ta'tilda — seshanba va payshanba kunlari 10:00 dan 14:00 gacha.",
      },
      tags: ["библиотека", "kutubxona"],
      audience: inside,
      updated: upd(18),
    },
    {
      id: "kb-enroll",
      key: "enrollment",
      title: s("Как поступить в школу", "Maktabga qanday kirish mumkin"),
      text: primary
        ? { ru: "Приём в 1 класс — с 1 апреля по 31 июля: заявление родителя, свидетельство о рождении, медицинская карта (форма 026). Собеседование с ребёнком — в игровой форме, 20 минут. Свободные места во 2–4 классах уточняйте в приёмной.", uz: "1-sinfga qabul — 1-apreldan 31-iyulgacha: ota-ona arizasi, tug'ilganlik haqida guvohnoma, tibbiy karta (026-shakl). Bola bilan suhbat — o'yin shaklida, 20 daqiqa. 2–4-sinflardagi bo'sh joylarni qabulxonadan aniqlang." }
        : lyceum
          ? { ru: "Набор в 9 и 10 классы — по результатам вступительного теста по математике, логике и английскому (май). Регистрация на тест — на сайте лицея до 30 апреля. Победители олимпиад проходят собеседование без теста.", uz: "9 va 10-sinflarga qabul — matematika, mantiq va ingliz tilidan kirish testi natijalari bo'yicha (may). Testga ro'yxatdan o'tish — litsey saytida 30-aprelgacha. Olimpiada g'oliblari testsiz suhbatdan o'tadi." }
          : { ru: "Приём в 5–10 классы — после собеседования и входной диагностики по математике и английскому. Подать заявку можно в приёмной или на сайте школы; ответ — в течение 5 рабочих дней.", uz: "5–10-sinflarga qabul — suhbat va matematika hamda ingliz tilidan kirish diagnostikasidan keyin. Arizani qabulxonada yoki maktab saytida topshirish mumkin; javob — 5 ish kuni ichida." },
      tags: ["приём", "qabul", "поступление"],
      audience: ["guests", "parents"],
      updated: upd(60),
    },
  ];
  if (school.kind === "private") {
    out.push({
      id: "kb-payment",
      key: "payment",
      title: s("Оплата обучения", "O'qish uchun to'lov"),
      text: { ru: "Оплата — помесячно до 5 числа или за четверть со скидкой 5%. Реквизиты и договор — в приёмной. Для второго ребёнка в семье скидка 10%.", uz: "To'lov — har oy 5-sanagacha yoki chorak uchun 5% chegirma bilan. Rekvizitlar va shartnoma — qabulxonada. Oiladagi ikkinchi farzand uchun 10% chegirma." },
      tags: ["оплата", "to'lov"],
      audience: ["parents"],
      updated: upd(45),
    });
  }
  if (school.admission.enabled) {
    out.push({
      id: "kb-admission",
      key: "university",
      title: s("Поступление в вузы", "Oliygohlarga kirish"),
      text: { ru: "В кабинете ученика есть раздел «Поступление»: подбор вузов и грантов, пробные SAT и IELTS, проверка эссе. Консультации профориентатора — по средам после уроков, запись у классного руководителя.", uz: "O'quvchi kabinetida «Oliygohga kirish» bo'limi bor: oliygoh va grantlarni tanlash, SAT va IELTS sinov testlari, esse tekshiruvi. Kasbga yo'naltiruvchi maslahatlari — chorshanba kunlari darsdan keyin, sinf rahbarida yoziling." },
      tags: ["поступление", "вуз", "oliygoh"],
      audience: inside,
      updated: upd(8),
    });
  }
  return out;
}

// ——— ИИ: расход по дням и ролям ———

export type AiRole = "student" | "parent" | "teacher" | "admin" | "guest";
export const AI_ROLES: AiRole[] = ["student", "parent", "teacher", "admin", "guest"];

export interface AiDay {
  date: string;
  byRole: Record<AiRole, number>;
}

export const AI_SECTIONS: { key: string; label: L; share: number }[] = [
  { key: "homework", label: s("Помощь с домашним заданием", "Uy vazifasiga yordam"), share: 0.31 },
  { key: "explain", label: s("Объяснение темы", "Mavzuni tushuntirish"), share: 0.22 },
  { key: "exam", label: s("Подготовка к контрольной", "Nazorat ishiga tayyorgarlik"), share: 0.14 },
  { key: "school", label: s("Вопросы о школе (бот)", "Maktab haqida savollar (bot)"), share: 0.12 },
  { key: "teacher", label: s("ИИ для урока (учителя)", "Dars uchun AI (o'qituvchilar)"), share: 0.11 },
  { key: "admission", label: s("Поступление и эссе", "Oliygohga kirish va esse"), share: 0.06 },
  { key: "other", label: s("Другое", "Boshqa"), share: 0.04 },
];

export function aiUsage(slug: string, today: string, weekDays: number, students: number, days = 30): AiDay[] {
  const out: AiDay[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const r = rng(`${slug}:ai:${date}`);
    const wd = weekdayOf(date);
    const study = schoolDaysIn(date, date, weekDays).length > 0;
    const k = study ? 1 : wd === 6 ? 0.55 : 0.7;
    const base = students * 0.42 * k;
    out.push({
      date,
      byRole: {
        student: Math.round(base * (0.85 + r() * 0.3)),
        parent: Math.round(students * 0.05 * (0.8 + r() * 0.4) * (study ? 1 : 1.2)),
        teacher: Math.round(students * 0.06 * (0.7 + r() * 0.5) * (study ? 1 : 0.3)),
        admin: Math.round(4 + r() * 8 * (study ? 1 : 0.2)),
        guest: Math.round(students * 0.02 * (0.6 + r() * 0.8)),
      },
    });
  }
  return out;
}

export const AI_LIMIT_DEFAULTS: Record<AiRole, number> = { student: 40, parent: 15, teacher: 120, admin: 0, guest: 5 };

// ——— Журнал действий ———

export interface AuditEntry {
  id: string;
  at: string; // YYYY-MM-DDTHH:MM
  actor: string;
  role: "director" | "deputy" | "teacher" | "system";
  area: "timetable" | "changes" | "people" | "roles" | "news" | "excuses" | "settings" | "import" | "exams" | "ai" | "knowledge" | "feedback" | "classes" | "terms" | "subjects";
  text: L;
}

export function auditSeed(data: SchoolData, ad: AdminData, slug: string): AuditEntry[] {
  const dir = data.staff.find((x) => x.id === data.people.directorId)!;
  const dep = data.staff.find((x) => x.id === data.people.deputyId)!;
  const hr = data.staff.find((x) => x.id === data.classGroup.homeroomTeacherId)!;
  const cls = ad.classes;
  const c = (i: number) => cls[i % cls.length].name;
  const t = (i: number) => data.staff.filter((x) => x.roles.includes("teacher"))[i]?.name ?? hr.name;
  const r = rng(`${slug}:audit`);
  const at = (days: number, hh: number) => `${addDays(data.today, -days)}T${String(hh).padStart(2, "0")}:${String(Math.floor(r() * 60)).padStart(2, "0")}`;
  const e = (id: string, days: number, hh: number, who: typeof dep, role: AuditEntry["role"], area: AuditEntry["area"], text: L): AuditEntry => ({ id, at: at(days, hh), actor: who.name, role, area, text });
  const sys = { name: "my.school" } as typeof dep;
  return [
    e("au1", 1, 17, dep, "deputy", "changes", { ru: `Замена: ${c(3).ru}, 3-й урок — учитель ${t(4)}`, uz: `Almashtirish: ${c(3).uz}, 3-dars — o'qituvchi ${t(4)}` }),
    e("au2", 1, 9, dir, "director", "news", { ru: "Опубликована новость «Зимние каникулы: 28 декабря — 10 января»", uz: "«Qishki ta'til: 28-dekabr — 10-yanvar» yangiligi e'lon qilindi" }),
    e("au3", 2, 15, hr, "teacher", "excuses", { ru: "Одобрена справка (болезнь, 2 дня)", uz: "Ariza tasdiqlandi (kasallik, 2 kun)" }),
    e("au4", 2, 11, dep, "deputy", "timetable", { ru: `Расписание ${c(5).ru}: среда, 4-й урок — сменён кабинет`, uz: `${c(5).uz} jadvali: chorshanba, 4-dars — xona o'zgartirildi` }),
    e("au5", 3, 10, dep, "deputy", "import", { ru: "Импорт учеников из CSV: добавлено 3, изменено 2", uz: "CSV dan o'quvchilar importi: 3 ta qo'shildi, 2 ta o'zgartirildi" }),
    e("au6", 3, 8, sys, "system", "people", { ru: "Ночная проверка: 4 урока без отметки посещаемости — напоминания учителям", uz: "Tungi tekshiruv: davomati belgilanmagan 4 ta dars — o'qituvchilarga eslatma" }),
    e("au7", 4, 16, dir, "director", "roles", { ru: `Роль «Автор курсов» выдана: ${t(2)}`, uz: `«Kurslar muallifi» roli berildi: ${t(2)}` }),
    e("au8", 5, 12, dep, "deputy", "exams", { ru: `Контрольная перенесена: ${c(7).ru}, алгебра`, uz: `Nazorat ishi ko'chirildi: ${c(7).uz}, algebra` }),
    e("au9", 6, 14, dep, "deputy", "classes", { ru: `Классный руководитель ${c(2).ru}: ${t(6)}`, uz: `${c(2).uz} sinf rahbari: ${t(6)}` }),
    e("au10", 7, 10, dir, "director", "settings", { ru: "Включён раздел «Карточки» для учеников", uz: "O'quvchilar uchun «Kartochkalar» bo'limi yoqildi" }),
    e("au11", 8, 9, dep, "deputy", "terms", { ru: "Сохранено расписание звонков второй четверти", uz: "Ikkinchi chorak qo'ng'iroqlar jadvali saqlandi" }),
    e("au12", 9, 13, dir, "director", "ai", { ru: "Лимит ИИ для учеников: 40 запросов в день", uz: "O'quvchilar uchun AI limiti: kuniga 40 ta so'rov" }),
    e("au13", 10, 15, dep, "deputy", "feedback", { ru: "Ответ на обращение «Тёмная тема для расписания»", uz: "«Jadval uchun qorong'i mavzu» murojaatiga javob" }),
    e("au14", 11, 11, dep, "deputy", "people", { ru: `Добавлен сотрудник: ${t(8)}`, uz: `Xodim qo'shildi: ${t(8)}` }),
    e("au15", 12, 10, dir, "director", "knowledge", { ru: "База знаний: обновлена запись «Столовая и питание»", uz: "Bilimlar bazasi: «Oshxona va ovqatlanish» yozuvi yangilandi" }),
  ];
}

// ——— Прошлые замены (история) ———

export function changesSeed(data: SchoolData, ad: AdminData, weekDays: number): LessonChange[] {
  const days = schoolDaysIn(addDays(data.today, -10), addDays(data.today, -1), weekDays);
  const out: LessonChange[] = [];
  const teachers = data.staff.filter((x) => x.roles.includes("teacher"));
  const pick = (i: number) => {
    const d = days[days.length - 1 - i];
    if (!d) return null;
    const ls = ad.tt.lessons.filter((l) => l.weekday === weekdayOf(d) && l.classId !== data.classGroup.id);
    return ls.length ? { d, l: ls[(i * 37) % ls.length] } : null;
  };
  const a = pick(0);
  if (a) {
    const busy = new Set(ad.tt.lessons.filter((l) => l.weekday === a.l.weekday && l.period === a.l.period).map((l) => l.teacherId));
    const sub = teachers.find((x) => !busy.has(x.id) && x.subjectIds.includes(a.l.subjectId)) ?? teachers.find((x) => !busy.has(x.id));
    if (sub) out.push({ id: "ch-seed-1", date: a.d, period: a.l.period, classId: a.l.classId, kind: "substitute", subjectId: a.l.subjectId, teacherId: sub.id, note: "Учитель на курсах повышения квалификации" });
  }
  const b = pick(1);
  if (b) out.push({ id: "ch-seed-2", date: b.d, period: b.l.period, classId: b.l.classId, kind: "room", room: "Lab-3", note: "Ремонт проектора" });
  const c = pick(3);
  if (c) out.push({ id: "ch-seed-3", date: c.d, period: c.l.period, classId: c.l.classId, kind: "cancel", note: "Экскурсия в музей" });
  return out;
}

// ——— Справки и отработки других классов (для отчётов школы) ———

const EX_TYPES: ExcuseType[] = ["illness", "illness", "illness", "family", "olympiad", "sport", "other"];
const EX_TEXT: Record<ExcuseType, string> = {
  illness: "ОРВИ, справка из поликлиники",
  family: "Семейные обстоятельства, заявление родителя",
  olympiad: "Районный этап олимпиады",
  sport: "Соревнования, сборная района",
  other: "Личные причины",
};

export function schoolExcuses(slug: string, data: SchoolData, ad: AdminData): Excuse[] {
  const out: Excuse[] = [];
  for (const c of data.classes) {
    if (c.id === data.classGroup.id) continue;
    const r = rng(`${slug}:excuses:${c.id}`);
    const n = 1 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const st = c.students[Math.floor(r() * c.students.length)];
      const type = EX_TYPES[Math.floor(r() * EX_TYPES.length)];
      const back = Math.floor(r() * 25) - 4;
      const from = addDays(data.today, -back);
      const to = addDays(from, type === "illness" ? 1 + Math.floor(r() * 3) : 0);
      const status: Excuse["status"] = back < 0 ? (r() < 0.6 ? "pending" : "approved") : back < 3 && r() < 0.4 ? "pending" : r() < 0.85 ? "approved" : "rejected";
      out.push({
        id: `ex-${c.id}-${i}`,
        studentId: st.id,
        type,
        from,
        to,
        details: EX_TEXT[type],
        document: type === "illness" || type === "olympiad" ? (type === "illness" ? "spravka-095u.pdf" : "priglashenie.pdf") : undefined,
        status,
        createdAt: back < 0 ? addDays(data.today, -1 - Math.floor(r() * 2)) : addDays(from, 1),
        by: r() < 0.55 ? "parent" : "student",
        decisionComment: status === "approved" ? "Принято" : status === "rejected" ? "Нет подтверждающего документа" : undefined,
        thread: [],
      });
    }
  }
  return out;
}

export function schoolWorkOffs(slug: string, data: SchoolData, ad: AdminData): WorkOff[] {
  const out: WorkOff[] = [];
  const tasks = [
    s("Разобрать тему пропущенного урока и решить 5 задач", "Qoldirilgan dars mavzusini o'rganib, 5 ta masala yechish"),
    s("Конспект темы и ответы на вопросы параграфа", "Mavzu konspekti va paragraf savollariga javoblar"),
    s("Переписать контрольную работу", "Nazorat ishini qayta yozish"),
  ];
  const ls = new Map<string, typeof ad.tt.lessons>();
  for (const l of ad.tt.lessons) ls.set(l.classId, [...(ls.get(l.classId) ?? []), l]);
  for (const c of data.classes) {
    if (c.id === data.classGroup.id) continue;
    const r = rng(`${slug}:wo:${c.id}`);
    const n = Math.round((100 - (ad.classes.find((x) => x.id === c.id)?.attendance ?? 96)) * 0.9 + r() * 3);
    const cl = (ls.get(c.id) ?? []).filter((l) => !["pe", "tarbiya", "p_art", "p_music"].includes(l.subjectId) && l.teacherId);
    if (!cl.length) continue;
    for (let i = 0; i < n; i++) {
      const l = cl[Math.floor(r() * cl.length)];
      const st = c.students[Math.floor(r() * c.students.length)];
      const back = 2 + Math.floor(r() * 30);
      const date = addDays(data.today, -back);
      const due = addDays(date, 7);
      const low = r() < 0.2;
      const done = due < data.today ? r() < 0.7 : r() < 0.15;
      out.push({
        id: `wo-${c.id}-${i}`,
        studentId: st.id,
        subjectId: l.subjectId,
        teacherId: l.teacherId,
        date,
        period: l.period,
        reason: low ? "low_mark" : "absent",
        task: low ? tasks[2] : tasks[Math.floor(r() * 2)],
        due,
        status: done ? "done" : "open",
        doneAt: done ? addDays(date, 2 + Math.floor(r() * 5)) : undefined,
      });
    }
  }
  return out;
}

/** Небольшой детерминированный «шум» для подписей и чисел. */
export function jitter(seed: string, spread: number): number {
  return (rand01(seed) - 0.5) * spread;
}
