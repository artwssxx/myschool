import type { Metadata } from "next";
import TodayBoard from "@/components/staff/TodayBoard";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { addDays, dayOffReason, nowTashkentHM } from "@/lib/data";
import { fmtDayLong, tr, type L } from "@/lib/i18n";
import { examsSeed } from "@/lib/staff/exams";
import { mainHomework, otherHomework, teacherSubmissions, teacherWorkOffs, untakenSeed } from "@/lib/staff/records";
import { meId, teacherChangesSeed, nextTeachingDay, taughtClasses, teacherLessonsBetween, teacherLessonsOn } from "@/lib/staff/schedule";
import { staffDict, studentIndex } from "@/lib/staff/view";

// «Сегодня» учителя: текущий/следующий урок с быстрыми действиями, уроки дня со значками,
// «Требует внимания», карточка Telegram. Отметки и замены — из демо-хранилища (в браузере).

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Сегодня", uz: "Bugun" }) };
}

function greeting(now: string): L {
  const h = Number(now.slice(0, 2));
  if (h < 5) return { ru: "Доброй ночи", uz: "Xayrli tun" };
  if (h < 12) return { ru: "Доброе утро", uz: "Xayrli tong" };
  if (h < 18) return { ru: "Добрый день", uz: "Xayrli kun" };
  return { ru: "Добрый вечер", uz: "Xayrli kech" };
}

export default async function StaffToday({ params }: { params: SchoolParams }) {
  const { lang, data } = await schoolCtx(params);
  const t = (s: L) => tr(lang, s);
  const me = meId(data);
  const today = data.today;
  const now = nowTashkentHM();
  const dict = staffDict(data);
  const todayLessons = teacherLessonsOn(data, today);
  const next = nextTeachingDay(data, today);
  const nextLessons = next ? teacherLessonsOn(data, next) : [];
  const classIds = new Set(taughtClasses(data).map((c) => c.id));
  const homeroom = data.classGroup.students.map((s) => s.id);
  const subs = teacherSubmissions(data).filter((s) => s.status === "submitted");
  const firstName = dict.meName.split(" ")[0];
  const off = todayLessons.length ? null : (dayOffReason(today) ?? { ru: "Выходной", uz: "Dam olish kuni" });

  return (
    <>
      <div className="mb-5 sm:mb-6">
        <h1 className="h-display text-[28px] sm:text-[34px]">
          {t(greeting(now))}, {firstName}
        </h1>
        <p className="mt-1.5 text-[15px] text-muted first-letter:uppercase">
          {fmtDayLong(lang, today)} · {t({ ru: `${data.currentQuarter}-я четверть`, uz: `${data.currentQuarter}-chorak` })}
        </p>
      </div>
      <TodayBoard
        dict={dict}
        now={now}
        dayOff={off}
        todayLessons={todayLessons}
        nextDay={next}
        nextLessons={nextLessons}
        recent={teacherLessonsBetween(data, addDays(today, -7), addDays(today, -1))}
        untaken={[...untakenSeed(data)]}
        changesSeed={teacherChangesSeed(data)}
        hwMain={mainHomework(data).filter((h) => h.assigned >= addDays(today, -7))}
        hwOther={otherHomework(data).filter((h) => h.assigned >= addDays(today, -7))}
        excusesSeed={data.excuses.filter((e) => homeroom.includes(e.studentId) && e.status === "pending")}
        subsSeed={subs}
        workOffsSeed={teacherWorkOffs(data).filter((w) => w.status === "open")}
        examsSeed={examsSeed(data).filter((e) => classIds.has(e.classId) && e.date >= today && e.date <= addDays(today, 14) && (e.teacherId === me || e.classId === data.classGroup.id))}
        students={studentIndex(data)}
        homeroomName={data.classGroup.name}
      />
    </>
  );
}
