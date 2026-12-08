"use client";

import Link from "next/link";
import { useMemo } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import ConnectTelegram from "@/components/telegram/ConnectTelegram";
import { SubjectIcon } from "@/components/ui";
import type { Excuse, ISODate, LessonChange, Submission, WorkOff } from "@/lib/data/helpers";
import { fmtDay, plural, tr, type L } from "@/lib/i18n";
import type { StaffExam } from "@/lib/staff/exams";
import { daysBetween, fmtDayFull, fmtDayWd, minutesBetween, relDay, roomLabel } from "@/lib/staff/format";
import { homeworkAt } from "@/lib/staff/homework";
import { isTaken, type StaffHomework } from "@/lib/staff/records";
import { applyChanges, isActive, type TeacherLesson } from "@/lib/staff/schedule";
import { lessonHref, type StaffDict } from "@/lib/staff/view";
import { PeriodDot, Pill, StatePills, SubjectName } from "./bits";
import { useAttendance, useExams, useExcuses, useHomework, useLessonChanges, useSubmissions, useWorkOffs } from "./store";

type Props = {
  dict: StaffDict;
  now: string;
  dayOff: L | null;
  todayLessons: TeacherLesson[];
  nextDay: ISODate | null;
  nextLessons: TeacherLesson[];
  recent: TeacherLesson[];
  untaken: string[];
  changesSeed: LessonChange[];
  hwMain: StaffHomework[];
  hwOther: StaffHomework[];
  excusesSeed: Excuse[];
  subsSeed: Submission[];
  workOffsSeed: WorkOff[];
  examsSeed: StaffExam[];
  students: Record<string, { name: string; classId: string }>;
  homeroomName: L;
};

export default function TodayBoard(p: Props) {
  const { base, lang } = useSchool();
  const t = useT();
  const { dict, now } = p;
  const today = dict.today;
  const { store } = useAttendance();
  const changes = useLessonChanges(p.changesSeed);
  const hw = useHomework(p.hwMain, p.hwOther, dict.mainClass);
  const excuses = useExcuses(p.excusesSeed);
  const subs = useSubmissions(p.subsSeed);
  const wos = useWorkOffs(p.workOffsSeed);
  const exams = useExams(p.examsSeed);
  const untaken = useMemo(() => new Set(p.untaken), [p.untaken]);

  const apply = (ls: TeacherLesson[], date: ISODate) => applyChanges(ls, changes.items, { date, teacherId: dict.me, bells: dict.bells });
  const todayL = apply(p.todayLessons, today);
  const nextL = p.nextDay ? apply(p.nextLessons, p.nextDay) : [];
  const taken = (l: TeacherLesson) => isTaken(l, store.taken, untaken, today);

  const activeToday = todayL.filter(isActive);
  const current = activeToday.find((l) => l.start <= now && now < l.end);
  const upcoming = activeToday.find((l) => l.start > now);
  const showToday = todayL.length > 0;
  const listDay = showToday ? today : p.nextDay;
  const listLessons = showToday ? todayL : nextL;

  // Требует внимания: уроки 7 дней и сегодняшние начавшиеся — без посещаемости.
  const byDate = new Map<string, TeacherLesson[]>();
  for (const l of p.recent) byDate.set(l.date, [...(byDate.get(l.date) ?? []), l]);
  const missing = [...[...byDate].flatMap(([d, ls]) => apply(ls, d)), ...todayL.filter((l) => l.start <= now)].filter((l) => isActive(l) && !taken(l)).sort((a, b) => b.date.localeCompare(a.date) || a.period - b.period);
  const pendingExcuses = excuses.items.filter((e) => e.status === "pending");
  const toReview = subs.items.filter((s) => s.status === "submitted");
  const overdue = wos.items.filter((w) => w.status === "open" && w.due < today);
  const upcomingExams = exams.items.filter((e) => e.status === "planned" && e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-4 xl:col-span-2">
        <Hero
          dict={dict}
          now={now}
          dayOff={p.dayOff}
          current={current}
          upcoming={upcoming}
          endedToday={activeToday.length > 0 && !current && !upcoming}
          left={activeToday.filter((l) => l.end > now)}
          nextDay={p.nextDay}
          nextFirst={nextL.find(isActive)}
        />

        <section className="card card-pad">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[14px] font-bold text-ink-2">
              <span className="text-muted">
                <I.Calendar size={17} />
              </span>
              {listDay ? (showToday ? t({ ru: "Уроки сегодня", uz: "Bugungi darslar" }) : `${t({ ru: "Уроки", uz: "Darslar" })}: ${fmtDayFull(lang, listDay).toLowerCase()}`) : t({ ru: "Уроки", uz: "Darslar" })}
            </h2>
            <Link href={`${base}/staff/timetable`} className="flex min-h-10 items-center gap-0.5 text-[13px] font-semibold text-muted hover:text-ink">
              {t({ ru: "Расписание", uz: "Dars jadvali" })}
              <I.ChevronRight size={15} />
            </Link>
          </div>
          {listLessons.length ? (
            <ul className="-mx-2 flex flex-col">
              {listLessons.map((l) => {
                const h = homeworkAt(hw.items, l);
                const started = l.date === today && l.start <= now;
                const on = current?.key === l.key;
                return (
                  <li key={l.key}>
                    <Link href={lessonHref(base, l)} className={`flex items-start gap-3 rounded-btn px-2 py-2.5 hover:bg-surface-2 ${on ? "bg-pri-soft" : ""}`}>
                      <PeriodDot n={l.period} on={on} off={!isActive(l)} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <SubjectName s={dict.subjects[l.subjectId]} lang={lang} className="text-[15px] font-bold" />
                          <span className="chip bg-surface-2 text-ink-2">{tr(lang, dict.classes[l.classId] ?? { ru: l.classId, uz: l.classId })}</span>
                        </div>
                        <div className="mt-0.5 text-[13px] text-muted">
                          {l.start}–{l.end} · {t(roomLabel(l.room))}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <StatePills l={l} dict={dict} lang={lang} />
                          {isActive(l) && started && (taken(l) ? <Pill tone="good" icon={I.Check}>{t({ ru: "Посещаемость отмечена", uz: "Davomat belgilandi" })}</Pill> : <Pill tone="bad" icon={I.Alert}>{t({ ru: "Не отмечена посещаемость", uz: "Davomat belgilanmagan" })}</Pill>)}
                          {isActive(l) &&
                            (h ? (
                              <Pill tone="pri" icon={I.Pencil}>
                                {t({ ru: `Д/з до ${fmtDay("ru", h.due, true)}`, uz: `Vazifa ${fmtDay("uz", h.due, true)} gacha` })}
                              </Pill>
                            ) : (
                              <Pill tone="muted" icon={I.Pencil}>{t({ ru: "Нет домашки", uz: "Uy vazifasi yo'q" })}</Pill>
                            ))}
                        </div>
                      </div>
                      <span className="mt-2 flex-none text-muted">
                        <I.ChevronRight size={17} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[14px] text-muted">{t({ ru: "В ближайшие дни уроков нет.", uz: "Yaqin kunlarda darslar yo'q." })}</p>
          )}
        </section>
      </div>

      <div className="grid min-w-0 grid-cols-1 content-start gap-4 md:grid-cols-2 xl:grid-cols-1">
        <section className="card card-pad">
          <h2 className="mb-3 flex items-center gap-2 text-[14px] font-bold text-ink-2">
            <span className="text-muted">
              <I.Alert size={17} />
            </span>
            {t({ ru: "Требует внимания", uz: "E'tibor talab qiladi" })}
          </h2>
          <ul className="flex flex-col gap-1">
            {missing.slice(0, 5).map((l) => (
              <li key={l.key}>
                <Link href={lessonHref(base, l, "attendance")} className="-mx-2 flex items-center gap-3 rounded-btn px-2 py-2 hover:bg-surface-2">
                  <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-bad-soft text-bad">
                    <I.CheckCircle size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-bold">{t({ ru: "Отметьте посещаемость", uz: "Davomatni belgilang" })}</span>
                    <span className="block truncate text-[13px] text-muted">
                      {relDay(lang, today, l.date)} · {l.period} · {tr(lang, dict.subjects[l.subjectId]?.name ?? { ru: "", uz: "" })} · {tr(lang, dict.classes[l.classId] ?? { ru: l.classId, uz: l.classId })}
                    </span>
                  </span>
                  <I.ChevronRight size={16} />
                </Link>
              </li>
            ))}
            {missing.length > 5 && <li className="px-1 text-[13px] text-muted">{t({ ru: `И ещё ${missing.length - 5}`, uz: `Yana ${missing.length - 5} ta` })}</li>}
            <AttentionLink
              show={pendingExcuses.length > 0}
              href={`${base}/staff/class/excuses`}
              icon={I.FileText}
              tone="warn"
              title={t({ ru: `${pendingExcuses.length} ${plural(pendingExcuses.length, "справка ждёт", "справки ждут", "справок ждут")} решения`, uz: `${pendingExcuses.length} ta ariza qaror kutmoqda` })}
              sub={`${t({ ru: "Мой класс", uz: "Mening sinfim" })} ${tr(lang, p.homeroomName)} · ${pendingExcuses
                .slice(0, 2)
                .map((e) => p.students[e.studentId]?.name.split(" ")[0] ?? "")
                .join(", ")}`}
            />
            <AttentionLink
              show={toReview.length > 0}
              href={`${base}/staff/homework?filter=review`}
              icon={I.Inbox}
              tone="pri"
              title={t({ ru: `${toReview.length} ${plural(toReview.length, "работа", "работы", "работ")} на проверку`, uz: `Tekshirish uchun ${toReview.length} ta ish` })}
              sub={t({ ru: "Сданные домашние задания", uz: "Topshirilgan uy vazifalari" })}
            />
            <AttentionLink
              show={overdue.length > 0}
              href={`${base}/staff/workoffs`}
              icon={I.Repeat}
              tone="warn"
              title={t({ ru: `${overdue.length} ${plural(overdue.length, "отработка просрочена", "отработки просрочены", "отработок просрочено")}`, uz: `${overdue.length} ta qayta topshirish muddati o'tgan` })}
              sub={t({ ru: "Отметьте выполненные или продлите срок", uz: "Bajarilganlarini belgilang yoki muddatni uzaytiring" })}
            />
            {!missing.length && !pendingExcuses.length && !toReview.length && !overdue.length && (
              <li className="flex items-center gap-3 py-1 text-[14px] text-muted">
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-good-soft text-good">
                  <I.Check size={18} />
                </span>
                {t({ ru: "Всё в порядке: посещаемость отмечена, работ на проверку нет", uz: "Hammasi joyida: davomat belgilangan, tekshiriladigan ishlar yo'q" })}
              </li>
            )}
          </ul>
        </section>

        <section className="card card-pad">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[14px] font-bold text-ink-2">
              <span className="text-muted">
                <I.Target size={17} />
              </span>
              {t({ ru: "Ближайшие контрольные", uz: "Yaqin nazorat ishlari" })}
            </h2>
            <Link href={`${base}/staff/exams`} className="flex min-h-10 items-center gap-0.5 text-[13px] font-semibold text-muted hover:text-ink">
              {t({ ru: "Все", uz: "Barchasi" })}
              <I.ChevronRight size={15} />
            </Link>
          </div>
          {upcomingExams.length ? (
            <ul className="flex flex-col gap-2.5">
              {upcomingExams.map((e) => (
                <li key={e.id} className="flex items-center gap-3">
                  <span className="w-[72px] flex-none text-[13px] font-bold text-ink-2">{fmtDayWd(lang, e.date, true)}</span>
                  <span className="min-w-0 flex-1">
                    <SubjectName s={dict.subjects[e.subjectId]} lang={lang} className="text-[14px] font-semibold" />
                    <span className="block truncate text-[12.5px] text-muted">
                      {tr(lang, dict.classes[e.classId] ?? { ru: e.classId, uz: e.classId })} · {tr(lang, e.title)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-muted">{t({ ru: "В ближайшие две недели контрольных нет.", uz: "Yaqin ikki haftada nazorat ishlari yo'q." })}</p>
          )}
        </section>

        <ConnectTelegram role="teacher" />
      </div>
    </div>
  );
}

function AttentionLink({ show, href, icon: Icon, tone, title, sub }: { show: boolean; href: string; icon: (p: { size?: number }) => React.ReactNode; tone: "warn" | "pri"; title: string; sub: string }) {
  if (!show) return null;
  return (
    <li>
      <Link href={href} className="-mx-2 flex items-center gap-3 rounded-btn px-2 py-2 hover:bg-surface-2">
        <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-full ${tone === "warn" ? "bg-warn-soft text-warn" : "bg-pri-soft text-pri-text"}`}>
          <Icon size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-bold">{title}</span>
          <span className="block truncate text-[13px] text-muted">{sub}</span>
        </span>
        <I.ChevronRight size={16} />
      </Link>
    </li>
  );
}

function Hero({
  dict,
  now,
  dayOff,
  current,
  upcoming,
  endedToday,
  left,
  nextDay,
  nextFirst,
}: {
  dict: StaffDict;
  now: string;
  dayOff: L | null;
  current?: TeacherLesson;
  upcoming?: TeacherLesson;
  endedToday: boolean;
  left: TeacherLesson[];
  nextDay: ISODate | null;
  nextFirst?: TeacherLesson;
}) {
  const { base, lang } = useSchool();
  const t = useT();
  const lesson = current ?? upcoming ?? nextFirst;
  let badge: string;
  let title: string | null = null;
  let note: string | null = null;
  if (current) {
    badge = t({ ru: `Сейчас идёт · до ${current.end}`, uz: `Hozir davom etmoqda · ${current.end} gacha` });
    if (upcoming) note = t({ ru: `Дальше: ${tr("ru", dict.subjects[upcoming.subjectId].name)} в ${upcoming.start}`, uz: `Keyingisi: ${tr("uz", dict.subjects[upcoming.subjectId].name)}, soat ${upcoming.start} da` });
  } else if (upcoming) {
    const min = minutesBetween(now, upcoming.start);
    badge = `${t({ ru: "Следующий урок", uz: "Keyingi dars" })} · ${min <= 90 ? t({ ru: `через ${min} мин`, uz: `${min} daqiqadan keyin` }) : t({ ru: `в ${upcoming.start}`, uz: `soat ${upcoming.start} da` })}`;
    note = t({ ru: `Сегодня ещё ${left.length} ${plural(left.length, "урок", "урока", "уроков")}, до ${left[left.length - 1].end}`, uz: `Bugun yana ${left.length} ta dars, ${left[left.length - 1].end} gacha` });
  } else {
    badge = endedToday ? t({ ru: "Уроки на сегодня закончились", uz: "Bugungi darslar tugadi" }) : t({ ru: "Сегодня уроков нет", uz: "Bugun darslar yo'q" });
    title = endedToday ? t({ ru: "Хорошего вечера", uz: "Xayrli kech" }) : t(dayOff ?? { ru: "Выходной", uz: "Dam olish kuni" });
    if (nextDay) note = `${t({ ru: "Ближайший учебный день", uz: "Eng yaqin o'quv kuni" })} — ${daysBetween(dict.today, nextDay) === 1 ? `${relDay(lang, dict.today, nextDay).toLowerCase()}, ` : ""}${fmtDayFull(lang, nextDay).toLowerCase()}`;
  }
  const s = lesson ? dict.subjects[lesson.subjectId] : undefined;
  const live = !!(current || upcoming);

  return (
    <section className="card relative overflow-hidden bg-pri p-5 text-pri-ink sm:p-6">
      <span className="pointer-events-none absolute -bottom-12 -right-8 text-pri-ink/10" aria-hidden="true">
        {live && s ? (() => { const Ic = I[s.icon]; return <Ic size={190} />; })() : <I.Calendar size={190} />}
      </span>
      <div className="relative flex flex-wrap items-center gap-2">
        <span className="chip bg-pri-ink/15 text-pri-ink">
          {live ? <I.Clock size={15} /> : <I.Calendar size={15} />}
          {badge}
        </span>
      </div>
      {title && <h2 className="h-display relative mt-3 text-[26px] sm:text-[32px]">{title}</h2>}
      {note && <p className={`relative ${title ? "mt-1.5" : "mt-3"} text-[15px] text-pri-ink/80 first-letter:uppercase`}>{note}</p>}
      {lesson && s && (
        <div className="relative mt-4 rounded-field bg-surface p-3 text-ink sm:p-4">
          <div className="flex items-center gap-3">
            <SubjectIcon subject={s} size={44} />
            <div className="min-w-0 flex-1">
              {!live && <div className="text-[12px] font-bold uppercase tracking-wide text-muted">{t({ ru: "Первый урок", uz: "Birinchi dars" })}</div>}
              <div className="truncate text-[18px] font-bold">{tr(lang, s.name)}</div>
              <div className="truncate text-[13.5px] text-muted">
                {tr(lang, dict.classes[lesson.classId] ?? { ru: lesson.classId, uz: lesson.classId })} · {lesson.start}–{lesson.end} · {t(roomLabel(lesson.room))}
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <QuickAction href={lessonHref(base, lesson, "attendance")} icon={I.CheckCircle} label={t({ ru: "Посещаемость", uz: "Davomat" })} />
            <QuickAction href={lessonHref(base, lesson, "homework")} icon={I.Pencil} label={t({ ru: "Домашнее задание", uz: "Uy vazifasi" })} short={t({ ru: "Домашка", uz: "Vazifa" })} />
            <QuickAction href={lessonHref(base, lesson, "materials")} icon={I.Folder} label={t({ ru: "Материал", uz: "Material" })} />
          </div>
        </div>
      )}
    </section>
  );
}

function QuickAction({ href, icon: Icon, label, short }: { href: string; icon: (p: { size?: number }) => React.ReactNode; label: string; short?: string }) {
  return (
    <Link href={href} className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-btn border border-line bg-surface-2 px-1 text-center text-[12.5px] font-bold text-ink hover:bg-pri-soft sm:flex-row sm:gap-2 sm:text-[13.5px]">
      <Icon size={18} />
      <span className="sm:hidden">{short ?? label}</span>
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}
