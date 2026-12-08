import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import { ExcusesMini, HomeworkStatus, WorkOffsMini } from "@/components/parent/live";
import AbsenceExcuse from "@/components/student/AbsenceExcuse";
import { AttChip, Chip, DayOff, LessonRow, MARK_KIND, phaseOf } from "@/components/student/bits";
import { dayHeading, fmtDayWd, quarterLabel } from "@/components/student/format";
import { ChangesProvider, ChangeWrap } from "@/components/student/LessonChanges";
import { Card, CardHead, Empty, MarkBadge } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { fmtAvg, nowTashkentHM, subjectById, teacherName, type AttendanceRecord, type SchoolData } from "@/lib/data";
import { fmtDay, fmtDayLong, plural, tr, type L, type Lang } from "@/lib/i18n";
import type { ModuleKey } from "@/lib/schools/types";
import { attention, daysWithoutExcuse, parentSummary, type DayPlan, type ParentSummary } from "@/lib/parent/summary";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Обзор", uz: "Umumiy" }) };
}

// Обзор родителя: уроки сегодня и в ближайший учебный день, новые оценки, пропуски, домашка,
// отработки, справки, ближайшие контрольные и события, письма классного руководителя.
export default async function ParentHome({ params }: { params: SchoolParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const t = (s: L) => tr(lang, s);
  const has = (m: ModuleKey) => school.modules.includes(m);
  const p = `${base}/parent`;
  const now = nowTashkentHM();
  const s = parentSummary(data);
  const childId = data.me.id;
  const hr = data.classGroup.homeroomTeacherId;
  const hrName = teacherName(data, hr) || data.staff.find((x) => x.id === hr)?.name || "";
  const writeHref = has("messages") ? `${p}/messages?compose=1&to=${encodeURIComponent(hr)}` : null;
  const childExcuses = data.excuses.filter((e) => e.studentId === childId);
  const noExcuse = daysWithoutExcuse(s.absences, childExcuses);
  const items = attention(s, noExcuse.length);
  const child = `${data.me.firstName} ${data.me.lastName}`;

  const attLabel: Record<string, { text: string; href: string; tone: "bad" | "warn" }> = {
    low: { text: t({ ru: `${s.lowMarks.length} ${plural(s.lowMarks.length, "двойка", "двойки", "двоек")} за две недели`, uz: `Ikki haftada ${s.lowMarks.length} ta «2»` }), href: `${p}/marks?tab=days`, tone: "bad" },
    unexcused: { text: t({ ru: `Пропуски без справки: ${noExcuse.length} ${plural(noExcuse.length, "день", "дня", "дней")}`, uz: `Arizasiz qoldirilgan: ${noExcuse.length} kun` }), href: `${p}/attendance`, tone: "bad" },
    workoff: { text: t({ ru: `Просрочены отработки: ${s.overdueWorkOffs}`, uz: `Muddati o'tgan qayta topshirishlar: ${s.overdueWorkOffs}` }), href: `${p}/homework`, tone: "warn" },
    homework: { text: t({ ru: `Домашка к ${fmtDay("ru", s.next.date)} не отмечена: ${items.find((x) => x.kind === "homework")?.count ?? 0}`, uz: `${fmtDay("uz", s.next.date)} uchun uy vazifasi belgilanmagan: ${items.find((x) => x.kind === "homework")?.count ?? 0}` }), href: `${p}/homework`, tone: "warn" },
  };

  return (
    <ChangesProvider classId={data.classGroup.id} seed={data.lessonChanges} teachers={Object.fromEntries(data.staff.map((x) => [x.id, x.name]))} subjects={Object.fromEntries(data.subjects.map((x) => [x.id, x.name]))}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-muted">
            {fmtDayLong(lang, data.today)} · {quarterLabel(lang, data.currentQuarter)}
          </p>
          <h1 className="h-display mt-1 text-[28px] sm:text-[34px]">{child}</h1>
          <p className="mt-1 text-[14.5px] text-ink-2">
            {t(data.classGroup.name)} · {t({ ru: "классный руководитель", uz: "sinf rahbari" })} {hrName}
          </p>
        </div>
        {writeHref && (
          <Link href={writeHref} className="btn btn-pri">
            <I.Mail size={17} />
            {t({ ru: "Написать классному руководителю", uz: "Sinf rahbariga yozish" })}
          </Link>
        )}
      </div>

      {items.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2" aria-label={t({ ru: "Требует внимания", uz: "E'tibor talab qiladi" })}>
          {items.map((x) => {
            const a = attLabel[x.kind];
            return (
              <Link key={x.kind} href={a.href} className={`inline-flex min-h-10 items-center gap-2 rounded-btn px-3.5 text-[13.5px] font-bold ${a.tone === "bad" ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn"}`}>
                <I.Alert size={16} />
                {a.text}
              </Link>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-2">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start">
            <DayCard data={data} lang={lang} plan={s.today} title={t({ ru: "Сегодня", uz: "Bugun" })} now={now} href={`${p}/timetable`} />
            <DayCard data={data} lang={lang} plan={s.next} title={dayHeading(lang, data.today, s.next.date)} now={now} href={`${p}/timetable`} note={s.tomorrowOff ? t({ ru: `Завтра — ${s.tomorrowOff.ru.toLowerCase()}`, uz: `Ertaga — ${s.tomorrowOff.uz.toLowerCase()}` }) : undefined} />
          </div>

          {has("homework") && (
            <Card>
              <CardHead icon={I.Pencil} title={t({ ru: `Домашка на ${dayHeading("ru", data.today, s.next.date).toLowerCase()}`, uz: `${dayHeading("uz", data.today, s.next.date)} uchun uy vazifasi` })} href={`${p}/homework`} more={t({ ru: "Все задания", uz: "Barcha vazifalar" })} />
              {s.homeworkNext.length ? (
                <ul className="flex flex-col gap-2">
                  {s.homeworkNext.map((h) => {
                    const subj = subjectById(data, h.subjectId);
                    return (
                      <li key={h.id} className="flex flex-wrap items-start gap-x-3 gap-y-1.5 rounded-field bg-surface-2 px-3 py-2.5">
                        <span className="mt-1.5 h-2.5 w-2.5 flex-none rounded-full" style={{ background: subj.color }} aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[14px] font-bold text-ink">{t(subj.name)}</div>
                          <div className="text-[14px] text-ink-2">{t(h.text)}</div>
                        </div>
                        <HomeworkStatus hw={h} studentId={childId} submissions={data.submissions.filter((x) => x.studentId === childId)} today={data.today} />
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <Empty>{t({ ru: "На этот день ничего не задано.", uz: "Bu kunga hech narsa berilmagan." })}</Empty>
              )}
            </Card>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start">
            {has("marks") && <MarksCard data={data} lang={lang} s={s} href={`${p}/marks`} />}
            {has("attendance") && (
              <AbsencesCard data={data} lang={lang} list={s.absences} unexcused={s.unexcusedQuarter} href={`${p}/attendance`} excusesHref={has("excuses") ? `${p}/excuses` : null} />
            )}
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-1 content-start gap-4 md:grid-cols-2 xl:grid-cols-1">
          {has("messages") && (
            <Card>
              <CardHead icon={I.Mail} title={t({ ru: "От классного руководителя", uz: "Sinf rahbaridan" })} href={`${p}/messages`} more={t({ ru: "Почта", uz: "Pochta" })} />
              {s.curatorMessages.length ? (
                <ul className="flex flex-col gap-2">
                  {s.curatorMessages.slice(0, 2).map((m) => (
                    <li key={m.id}>
                      <Link href={`${p}/messages?thread=${encodeURIComponent(m.threadId)}`} className="block rounded-field bg-surface-2 px-3 py-2.5 hover:bg-pri-soft">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="min-w-0 truncate text-[14px] font-bold text-ink">{m.subject}</span>
                          <span className="flex-none text-[12px] text-muted">{fmtDay(lang, m.date, true)}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[13.5px] text-ink-2">{m.body}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty icon={I.Mail}>{t({ ru: "Писем пока нет.", uz: "Hozircha xatlar yo'q." })}</Empty>
              )}
              {writeHref && (
                <Link href={writeHref} className="btn btn-sec mt-3 w-full">
                  <I.Send size={16} />
                  {t({ ru: "Написать", uz: "Yozish" })} {hrName.split(" ")[0]}
                </Link>
              )}
            </Card>
          )}

          <Card>
            <CardHead icon={I.Calendar} title={t({ ru: "Ближайшие две недели", uz: "Yaqin ikki hafta" })} />
            {s.upcoming.length ? (
              <ul className="flex flex-col gap-2.5">
                {s.upcoming.map((u) => {
                  const subj = u.subjectId ? subjectById(data, u.subjectId) : null;
                  return (
                    <li key={u.id} className="flex items-start gap-3">
                      <span className="w-[58px] flex-none pt-0.5 text-[12.5px] font-bold uppercase leading-tight text-muted">{fmtDayWd(lang, u.date, true)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-1.5 text-[14px] font-semibold leading-snug text-ink">
                          {subj && <span className="mt-[7px] h-2 w-2 flex-none rounded-full" style={{ background: subj.color }} aria-hidden="true" />}
                          <span>{t(u.title)}</span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted">
                          {u.kind === "control" ? (
                            <Chip tone="warn">{t({ ru: "Контрольная", uz: "Nazorat ishi" })}</Chip>
                          ) : u.kind === "meeting" ? (
                            <Chip tone="acc">{t({ ru: "Для родителей", uz: "Ota-onalar uchun" })}</Chip>
                          ) : (
                            <Chip tone="pri">{t({ ru: "Событие", uz: "Tadbir" })}</Chip>
                          )}
                          {u.time && <span>{u.time}</span>}
                          {u.place && <span>· {t(u.place)}</span>}
                          {u.going && <span className="font-semibold text-good">· {t({ ru: "ребёнок записан", uz: "farzandingiz yozilgan" })}</span>}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty icon={I.Calendar}>{t({ ru: "Контрольных и событий не запланировано.", uz: "Nazorat ishlari va tadbirlar rejalashtirilmagan." })}</Empty>
            )}
          </Card>

          {has("excuses") && (
            <Card>
              <CardHead icon={I.FileText} title={t({ ru: "Справки", uz: "Arizalar" })} href={`${p}/excuses`} more={t({ ru: "Все", uz: "Barchasi" })} />
              <ExcusesMini studentId={childId} seed={childExcuses} today={data.today} href={`${p}/excuses`} />
              <Link href={`${p}/excuses?new=${data.today}`} className="btn btn-sec mt-3 w-full">
                <I.Plus size={16} />
                {t({ ru: "Подать справку", uz: "Ariza berish" })}
              </Link>
            </Card>
          )}

          {has("workoffs") && (
            <Card>
              <CardHead icon={I.Repeat} title={t({ ru: "Отработки", uz: "Qayta topshirishlar" })} />
              <WorkOffsMini studentId={childId} seed={data.workOffs.filter((w) => w.studentId === childId)} subjects={data.subjects} today={data.today} />
            </Card>
          )}
        </div>
      </div>
    </ChangesProvider>
  );
}

function DayCard({ data, lang, plan, title, now, href, note }: { data: SchoolData; lang: Lang; plan: DayPlan; title: string; now: string; href: string; note?: string }) {
  const t = (s: L) => tr(lang, s);
  const control = (subjectId: string) => data.controls.some((c) => c.date === plan.date && c.subjectId === subjectId);
  return (
    <Card>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-[16px] font-bold text-ink">{title}</h2>
        <span className="text-[13px] font-semibold text-muted">{fmtDayWd(lang, plan.date)}</span>
      </div>
      {note && <p className="mb-2 text-[13px] text-muted">{note}</p>}
      {plan.off ? (
        <DayOff reason={plan.off} lang={lang} />
      ) : (
        <>
          <ul className="-mx-2 flex flex-col">
            {plan.lessons.map((l) => {
              const phase = phaseOf(plan.date, l, data.today, now);
              const att = phase !== "later" ? data.attendance.find((a) => a.studentId === data.me.id && a.date === plan.date && a.period === l.period) : undefined;
              const mark = phase !== "later" ? data.marks.find((m) => m.studentId === data.me.id && m.date === plan.date && m.subjectId === l.subjectId) : undefined;
              return (
                <li key={l.period}>
                  <ChangeWrap date={plan.date} period={l.period}>
                    <LessonRow
                      lesson={l}
                      data={data}
                      lang={lang}
                      phase={phase}
                      extra={
                        <span className="flex flex-none items-center gap-1.5">
                          {control(l.subjectId) && (
                            <span className="text-warn" title={t({ ru: "Контрольная", uz: "Nazorat ishi" })} aria-label={t({ ru: "Контрольная", uz: "Nazorat ishi" })}>
                              <I.Target size={16} />
                            </span>
                          )}
                          {att && att.status !== "present" && <AttChip status={att.status} lang={lang} />}
                          {mark && <MarkBadge value={mark.value} size="sm" control={mark.kind === "control"} />}
                        </span>
                      }
                    />
                  </ChangeWrap>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <Link href={href} className="mt-2 inline-flex min-h-10 items-center gap-1 text-[13.5px] font-bold text-pri-text hover:underline">
        {t({ ru: "Расписание на неделю", uz: "Haftalik jadval" })}
        <I.ChevronRight size={15} />
      </Link>
    </Card>
  );
}

function MarksCard({ data, lang, s, href }: { data: SchoolData; lang: Lang; s: ParentSummary; href: string }) {
  const t = (x: L) => tr(lang, x);
  return (
    <Card>
      <CardHead icon={I.Chart} title={t({ ru: "Новые оценки за неделю", uz: "Haftalik yangi baholar" })} href={href} more={t({ ru: "Все оценки", uz: "Barcha baholar" })} />
      <div className="mb-3 flex gap-6">
        <div>
          <div className="h-display text-[28px] tabular-nums">{fmtAvg(s.weekAvg)}</div>
          <div className="text-[12.5px] font-semibold text-muted">{t({ ru: "средний за неделю", uz: "haftalik o'rtacha" })}</div>
        </div>
        <div>
          <div className="h-display text-[28px] tabular-nums text-ink-2">{fmtAvg(s.quarterAvg)}</div>
          <div className="text-[12.5px] font-semibold text-muted">{t({ ru: "за четверть", uz: "chorak bo'yicha" })}</div>
        </div>
      </div>
      {s.newMarks.length ? (
        <ul className="divide-y divide-line">
          {s.newMarks.slice(0, 7).map((m) => {
            const subj = subjectById(data, m.subjectId);
            return (
              <li key={m.id} className="flex items-center gap-3 py-2">
                <MarkBadge value={m.value} size="sm" control={m.kind === "control"} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold text-ink">{t(subj.name)}</div>
                  <div className="truncate text-[12.5px] text-muted">
                    {t(MARK_KIND[m.kind])}
                    {m.topic && ` · ${t(m.topic)}`}
                  </div>
                </div>
                <span className="flex-none text-[12.5px] text-muted">{fmtDay(lang, m.date, true)}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty icon={I.Chart}>{t({ ru: "За неделю новых оценок нет.", uz: "Bir hafta ichida yangi baholar yo'q." })}</Empty>
      )}
      {s.newMarks.length > 7 && <p className="mt-1 text-[13px] text-muted">{t({ ru: `и ещё ${s.newMarks.length - 7}`, uz: `va yana ${s.newMarks.length - 7} ta` })}</p>}
    </Card>
  );
}

function AbsencesCard({ data, lang, list, unexcused, href, excusesHref }: { data: SchoolData; lang: Lang; list: AttendanceRecord[]; unexcused: number; href: string; excusesHref: string | null }) {
  const t = (x: L) => tr(lang, x);
  const byDay = new Map<string, AttendanceRecord[]>();
  for (const r of list) byDay.set(r.date, [...(byDay.get(r.date) ?? []), r]);
  const seed = data.excuses.filter((e) => e.studentId === data.me.id);
  return (
    <Card>
      <CardHead icon={I.CheckCircle} title={t({ ru: "Пропуски за две недели", uz: "Ikki haftadagi qoldirilgan darslar" })} href={href} more={t({ ru: "Календарь", uz: "Kalendar" })} />
      <p className="mb-3 text-[13px] text-muted">
        {t({ ru: `Без уважительной причины в четверти: ${unexcused}`, uz: `Chorakda sababsiz: ${unexcused}` })}
      </p>
      {byDay.size ? (
        <ol className="flex flex-col gap-3">
          {[...byDay].slice(0, 4).map(([date, recs]) => {
            const absent = recs.filter((r) => r.status === "absent");
            return (
              <li key={date}>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-bold text-ink">{fmtDayWd(lang, date)}</span>
                  {excusesHref && absent.length > 0 && (
                    <span className="ml-auto">
                      <AbsenceExcuse studentId={data.me.id} seed={seed} date={date} periods={absent.map((r) => r.period)} href={excusesHref} />
                    </span>
                  )}
                </div>
                <ul className="flex flex-col divide-y divide-line rounded-field bg-surface-2 px-3">
                  {recs.map((r) => {
                    const subj = subjectById(data, r.subjectId);
                    return (
                      <li key={r.period} className="flex items-center gap-2 py-1.5 text-[13.5px]">
                        <span className="w-5 flex-none text-right font-bold tabular-nums text-muted">{r.period}</span>
                        <span className="min-w-0 flex-1 truncate text-ink">{t(subj.name)}</span>
                        <AttChip status={r.status} lang={lang} />
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ol>
      ) : (
        <Empty>{t({ ru: "Ни одного пропуска и опоздания за две недели.", uz: "Ikki hafta ichida birorta ham qoldirilgan dars va kechikish yo'q." })}</Empty>
      )}
    </Card>
  );
}
