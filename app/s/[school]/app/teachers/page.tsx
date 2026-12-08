import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import CopyButton from "@/components/student/CopyButton";
import { daysBetween, fmtDayWd, relDays, roomLabel } from "@/components/student/format";
import { PageTitle, SubjectIcon } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { addDays, nowTashkentHM, subjectById } from "@/lib/data";
import { plural, tr, type L } from "@/lib/i18n";
import { hoursPerWeek, lessonsBetween } from "@/lib/student/schedule";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Учителя", uz: "O'qituvchilar" }) };
}

export default async function TeachersPage({ params }: { params: SchoolParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("teachers")) notFound();
  const t = (x: L) => tr(lang, x);
  const app = `${base}/app`;
  const now = nowTashkentHM();
  const ahead = lessonsBetween(data, data.today, addDays(data.today, 21)).filter((l) => l.date > data.today || l.start > now);

  // Учителя класса: по предметам расписания, классный руководитель — первым.
  const ids = [...new Set(data.subjects.map((s) => s.teacherId))];
  const homeroom = data.classGroup.homeroomTeacherId;
  if (!ids.includes(homeroom)) ids.unshift(homeroom);
  const teachers = ids
    .map((id) => {
      const staff = data.staff.find((x) => x.id === id);
      const name = staff?.name ?? data.teachers.find((x) => x.id === id)?.name ?? id;
      const subjects = data.subjects.filter((s) => s.teacherId === id);
      const next = ahead.filter((l) => l.teacherId === id).slice(0, 3);
      const hours = subjects.reduce((s, x) => s + hoursPerWeek(data, x.id), 0);
      return { id, name, staff, subjects, next, hours };
    })
    .sort((a, b) => (a.id === homeroom ? -1 : b.id === homeroom ? 1 : a.name.localeCompare(b.name)));

  return (
    <>
      <PageTitle>{t({ ru: "Учителя", uz: "O'qituvchilar" })}</PageTitle>
      <p className="-mt-2 mb-5 text-[14px] text-muted">
        {t({ ru: `${teachers.length} ${plural(teachers.length, "учитель", "учителя", "учителей")} класса ${t(data.classGroup.name)}`, uz: `${t(data.classGroup.name)} sinfining ${teachers.length} nafar o'qituvchisi` })}
      </p>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {teachers.map((x) => (
          <li key={x.id} className="card card-pad flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-pri-soft text-[16px] font-extrabold text-pri-text" aria-hidden="true">
                {x.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-bold leading-snug text-ink [overflow-wrap:anywhere]">{x.name}</div>
                {x.id === homeroom && <span className="chip mt-1 bg-acc-soft text-acc-text">{t({ ru: "классный руководитель", uz: "sinf rahbari" })}</span>}
              </div>
            </div>

            {x.subjects.length > 0 && (
              <ul className="flex flex-col gap-1.5">
                {x.subjects.map((s) => (
                  <li key={s.id}>
                    <Link href={school.modules.includes("subjects") ? `${app}/subjects/${s.id}?tab=teacher` : `${app}/timetable`} className="flex min-h-10 items-center gap-2.5 rounded-field bg-surface-2 px-2.5 py-1.5 hover:bg-line/40">
                      <SubjectIcon subject={s} size={28} />
                      <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-ink">{t(s.name)}</span>
                      <span className="flex-none text-[12.5px] text-muted">
                        {t({ ru: `${hoursPerWeek(data, s.id)} ч/нед`, uz: `haftasiga ${hoursPerWeek(data, s.id)} soat` })}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {x.next.length > 0 && (
              <div>
                <div className="mb-1 text-[12.5px] font-bold uppercase tracking-wide text-muted">{t({ ru: "Ближайшие уроки", uz: "Yaqin darslar" })}</div>
                <ul className="flex flex-col gap-0.5 text-[13.5px]">
                  {x.next.map((l) => {
                    const n = daysBetween(data.today, l.date);
                    return (
                      <li key={`${l.date}-${l.period}`} className="flex flex-wrap gap-x-1.5 text-ink-2">
                        <span className="font-semibold text-ink">{n <= 1 ? relDays(lang, n) : fmtDayWd(lang, l.date, true)}, {l.start}</span>
                        <span>· {t(subjectById(data, l.subjectId).name)} · {t(roomLabel(l.room))}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-3">
              {x.staff?.phone && (
                <a href={`tel:${x.staff.phone.replace(/\s/g, "")}`} className="btn btn-sec min-h-10 px-3" aria-label={`${t({ ru: "Позвонить", uz: "Qo'ng'iroq qilish" })}: ${x.staff.phone}`}>
                  <I.Phone size={16} />
                  <span className="tabular-nums">{x.staff.phone}</span>
                </a>
              )}
              {x.staff?.phone && <CopyButton value={x.staff.phone} label={{ ru: "Копировать", uz: "Nusxalash" }} />}
              {school.modules.includes("messages") && (
                <Link href={`${app}/messages?compose=1&to=${x.id}`} className="btn btn-ghost min-h-10 px-3">
                  <I.Mail size={16} />
                  {t({ ru: "Написать", uz: "Yozish" })}
                </Link>
              )}
            </div>
            {x.staff && (
              <div className="-mt-1 flex items-center gap-1.5 text-[12.5px] text-muted">
                <I.Telegram size={14} />
                {x.staff.telegram ? t({ ru: "Telegram подключён", uz: "Telegram ulangan" }) : t({ ru: "Telegram не подключён", uz: "Telegram ulanmagan" })}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
