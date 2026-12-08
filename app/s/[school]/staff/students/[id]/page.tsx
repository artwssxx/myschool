import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import { BackLink, Pill } from "@/components/staff/bits";
import StudentActivity from "@/components/staff/StudentActivity";
import { CardHead, MarkBadge, SubjectDot } from "@/components/ui";
import { getLang, schoolCtx } from "@/lib/ctx";
import { addDays, average, fmtAvg, quarterGrade } from "@/lib/data";
import { fmtDay, tr, type L } from "@/lib/i18n";
import { parentContact } from "@/lib/staff/classroom";
import { fullName } from "@/lib/staff/format";
import { classOfStudent, classRecords, mainHomework, otherHomework, teacherSubmissions, teacherWorkOffs } from "@/lib/staff/records";
import { meId, taughtClasses } from "@/lib/staff/schedule";
import { staffDict } from "@/lib/staff/view";

// Карточка ученика для учителя: оценки по моим предметам (средний и прогноз четвертной),
// посещаемость за 30 дней, отработки и сданные работы. Классному руководителю — контакты родителя.

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Ученик", uz: "O'quvchi" }) };
}

type Params = Promise<{ school: string; id: string }>;

export default async function StaffStudent({ params }: { params: Params }) {
  const { id } = await params;
  const { lang, base, data } = await schoolCtx(params);
  const t = (s: L) => tr(lang, s);
  const me = meId(data);
  const sid = decodeURIComponent(id);
  const classId = classOfStudent(data, sid);
  const cls = taughtClasses(data, me).find((c) => c.id === classId);
  const student = cls?.students.find((s) => s.id === sid);
  if (!cls || !student) notFound();

  const rec = classRecords(data, cls.id, me);
  const quarter = data.quarters.find((q) => q.n === data.currentQuarter) ?? data.quarters[0];
  const since = addDays(data.today, -29);
  const subjects = cls.subjectIds.map((s) => data.subjects.find((x) => x.id === s)!).filter(Boolean);
  const marks = rec.marks.filter((m) => m.studentId === sid && m.quarter === quarter.n);
  const att = rec.attendance.filter((a) => a.studentId === sid && a.date >= since && a.date <= data.today && a.status !== "present");
  const myAtt = att.filter((a) => cls.subjectIds.includes(a.subjectId));
  const contact = cls.homeroom ? parentContact(data, student) : null;
  // Классный руководитель видит средние по всем предметам своего класса.
  const allSubjects = cls.homeroom ? data.subjects.filter((s) => data.timetable.some((l) => l.subjectId === s.id) && !cls.subjectIds.includes(s.id)) : [];
  const myHw = [...mainHomework(data, me), ...otherHomework(data, me)].filter((h) => h.classId === cls.id);

  return (
    <>
      <BackLink href={`${base}/staff/students?class=${encodeURIComponent(cls.id)}`}>{t({ ru: "Ученики", uz: "O'quvchilar" })}</BackLink>
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-pri-soft text-[18px] font-extrabold text-pri-text">
          {student.lastName[0]}
          {student.firstName[0]}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="h-display text-[26px] [overflow-wrap:anywhere] sm:text-[32px]">{fullName(student)}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[14px] text-muted">
            {tr(lang, cls.name)}
            {cls.homeroom && <Pill tone="pri">{t({ ru: "мой класс", uz: "mening sinfim" })}</Pill>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`${base}/staff/journal?class=${encodeURIComponent(cls.id)}&subject=${cls.subjectIds[0] ?? ""}`} className="btn btn-sec">
            <I.Table size={17} />
            {t({ ru: "Журнал", uz: "Jurnal" })}
          </Link>
          {cls.homeroom && (
            <Link href={`${base}/staff/class?student=${encodeURIComponent(sid)}`} className="btn btn-sec">
              <I.Users size={17} />
              {t({ ru: "В моём классе", uz: "Sinfimda" })}
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
          <section className="card card-pad">
            <CardHead icon={I.Chart} title={t({ ru: `Оценки по моим предметам · ${quarter.n} четверть`, uz: `Mening fanlarim bo'yicha baholar · ${quarter.n}-chorak` })} />
            <ul className="grid gap-3">
              {subjects.map((s) => {
                const ms = marks.filter((m) => m.subjectId === s.id).sort((a, b) => a.date.localeCompare(b.date));
                const avg = average(ms);
                const g = quarterGrade(avg);
                return (
                  <li key={s.id} className="rounded-btn border border-line p-3">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="text-[15px] font-bold">
                        <SubjectDot subject={s} label={tr(lang, s.name)} />
                      </span>
                      <span className="flex items-center gap-2 text-[13px] text-muted">
                        {t({ ru: "средний", uz: "o'rtacha" })} <b className="text-[15px] tabular-nums text-ink">{fmtAvg(avg)}</b>
                        {g && (
                          <span className="flex items-center gap-1">
                            · {t({ ru: "прогноз", uz: "prognoz" })} <MarkBadge value={g} size="sm" />
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {ms.length ? (
                        ms.map((m, i) => (
                          <span key={i} title={`${fmtDay(lang, m.date)}${m.topic ? ` · ${tr(lang, m.topic)}` : ""}`}>
                            <MarkBadge value={m.value} size="sm" control={m.kind === "control"} />
                          </span>
                        ))
                      ) : (
                        <span className="text-[13px] text-muted">{t({ ru: "Оценок в этой четверти нет", uz: "Bu chorakda baholar yo'q" })}</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            {allSubjects.length > 0 && (
              <>
                <h3 className="mb-2 mt-4 text-[13px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Другие предметы класса", uz: "Sinfning boshqa fanlari" })}</h3>
                <ul className="grid gap-x-4 sm:grid-cols-2">
                  {allSubjects.map((s) => {
                    const avg = average(marks.filter((m) => m.subjectId === s.id));
                    return (
                      <li key={s.id} className="flex min-h-10 items-center justify-between gap-2 border-b border-line text-[14px]">
                        <SubjectDot subject={s} label={tr(lang, s.name)} />
                        <span className="font-bold tabular-nums">{fmtAvg(avg)}</span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>

          <StudentActivity studentId={sid} dict={staffDict(data)} workOffsSeed={teacherWorkOffs(data, me)} subsSeed={teacherSubmissions(data, me).filter((s) => s.studentId === sid)} homework={myHw} />
        </div>

        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
          <section className="card card-pad">
            <CardHead icon={I.CheckCircle} title={t({ ru: "Посещаемость за 30 дней", uz: "30 kunlik davomat" })} />
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  [myAtt.filter((a) => a.status === "absent").length, { ru: "без причины", uz: "sababsiz" }, "text-bad"],
                  [myAtt.filter((a) => a.status === "excused").length, { ru: "уважительных", uz: "sababli" }, "text-warn"],
                  [myAtt.filter((a) => a.status === "late").length, { ru: "опозданий", uz: "kechikish" }, "text-ink"],
                ] as [number, L, string][]
              ).map(([n, l, c]) => (
                <div key={l.ru} className="rounded-btn bg-surface-2 px-2 py-2 text-center">
                  <div className={`h-display text-[22px] tabular-nums ${c}`}>{n}</div>
                  <div className="text-[11.5px] font-semibold text-muted">{t(l)}</div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[12.5px] text-muted">{t({ ru: "На моих уроках", uz: "Mening darslarimda" })}</p>
            {myAtt.length > 0 && (
              <ul className="mt-2 grid gap-1 text-[13.5px]">
                {myAtt
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .slice(0, 8)
                  .map((a) => (
                    <li key={`${a.date}:${a.period}`} className="flex items-center justify-between gap-2">
                      <span>
                        {fmtDay(lang, a.date)}, {t({ ru: `${a.period} урок`, uz: `${a.period}-dars` })}
                      </span>
                      <span className={a.status === "absent" ? "font-bold text-bad" : a.status === "excused" ? "font-bold text-warn" : "text-muted"}>
                        {a.status === "absent" ? t({ ru: "не был", uz: "kelmadi" }) : a.status === "excused" ? t({ ru: "уважительная", uz: "sababli" }) : t({ ru: "опоздал", uz: "kechikdi" })}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
            {cls.homeroom && att.length > myAtt.length && (
              <p className="mt-2 text-[13px] text-muted">
                {t({ ru: `На всех уроках класса: ${att.filter((a) => a.status !== "late").length} пропусков.`, uz: `Sinfning barcha darslarida: ${att.filter((a) => a.status !== "late").length} ta qoldirilgan.` })}{" "}
                <Link href={`${base}/staff/class/attendance`} className="font-bold text-pri-text hover:underline">
                  {t({ ru: "Отчёт", uz: "Hisobot" })}
                </Link>
              </p>
            )}
          </section>

          {contact && (
            <section className="card card-pad">
              <CardHead icon={I.Phone} title={t({ ru: "Родитель", uz: "Ota-ona" })} />
              <div className="text-[15px] font-bold">{contact.name}</div>
              <div className="text-[13px] text-muted">{t(contact.relation)}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="btn btn-sec">
                  <I.Phone size={17} />
                  {contact.phone}
                </a>
                <Link href={`${base}/staff/messages?compose=1&to=${encodeURIComponent(data.parent.childIds.includes(sid) ? data.parent.id : sid)}`} className="btn btn-ghost">
                  <I.Mail size={17} />
                  {t({ ru: "Написать", uz: "Yozish" })}
                </Link>
              </div>
              <p className="mt-2 text-[12.5px] text-muted">{contact.telegram ? t({ ru: "Telegram подключён — уведомления приходят в бот.", uz: "Telegram ulangan — bildirishnomalar botga keladi." }) : t({ ru: "Telegram не подключён.", uz: "Telegram ulanmagan." })}</p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
