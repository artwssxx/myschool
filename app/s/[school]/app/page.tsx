import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import { Card, CardHead, Empty, MarkBadge, SubjectIcon } from "@/components/ui";
import { attendanceSummary } from "@/components/student/attendance";
import { Chip, DayOff, LessonRow, MARK_KIND, NEWS_TAG, phaseOf, WEEKEND } from "@/components/student/bits";
import { daysBetween, fmtDayWd, fmtPct, lessonsTitle, minutesBetween, mondayOf, periodLabel, quarterLabel, relDays, roomLabel, withQuery } from "@/components/student/format";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import {
  addDays,
  average,
  dayOffReason,
  fmtAvg,
  lessonsOn,
  marksOf,
  nextSchoolDay,
  nowTashkentHM,
  subjectById,
  teacherName,
  type Lesson,
  type SchoolData,
} from "@/lib/data";
import { fmtDay, fmtDayLong, plural, tr, type L, type Lang } from "@/lib/i18n";
import type { ModuleKey } from "@/lib/schools/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Главная", uz: "Bosh sahifa" }) };
}

function greeting(now: string): L {
  const h = Number(now.slice(0, 2));
  if (h < 5) return { ru: "Доброй ночи", uz: "Xayrli tun" };
  if (h < 12) return { ru: "Доброе утро", uz: "Xayrli tong" };
  if (h < 18) return { ru: "Добрый день", uz: "Xayrli kun" };
  return { ru: "Добрый вечер", uz: "Xayrli kech" };
}

export default async function Home({ params }: { params: SchoolParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const t = (s: L) => tr(lang, s);
  const has = (m: ModuleKey) => school.modules.includes(m);
  const today = data.today;
  const now = nowTashkentHM();
  const app = `${base}/app`;

  // День, о котором рассказываем: сегодня, пока уроки не кончились, иначе ближайший учебный.
  const todayLessons = lessonsOn(data, today);
  const left = todayLessons.filter((l) => l.end > now);
  const focusDay = left.length ? today : nextSchoolDay(data, today);
  const focusLessons = focusDay === today ? todayLessons : lessonsOn(data, focusDay);

  return (
    <>
      <div className="mb-5 sm:mb-6">
        <h1 className="h-display text-[28px] sm:text-[34px]">
          {t(greeting(now))}, {data.me.firstName}
        </h1>
        <p className="mt-1.5 text-[15px] text-muted">
          {fmtDayLong(lang, today)} · {quarterLabel(lang, data.currentQuarter)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-2">
          <Hero data={data} lang={lang} app={app} now={now} todayLessons={todayLessons} left={left} focusDay={focusDay} focusLessons={focusLessons} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <LessonsCard data={data} lang={lang} app={app} now={now} day={focusDay} lessons={focusLessons} />
            {has("homework") && <HomeworkCard data={data} lang={lang} app={app} />}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {has("marks") && <MarksCard data={data} lang={lang} app={app} />}
            <ControlsCard data={data} lang={lang} app={app} />
          </div>
        </div>
        <div className="grid min-w-0 grid-cols-1 content-start gap-4 md:grid-cols-2 xl:grid-cols-1">
          {has("attendance") && <AttendanceCard data={data} lang={lang} app={app} now={now} />}
          {has("assistant") && <AssistantCard data={data} lang={lang} app={app} />}
          {has("news") && <NewsCard data={data} lang={lang} app={app} />}
          {has("admission") && <AdmissionCard lang={lang} app={app} />}
        </div>
      </div>
    </>
  );
}

type W = { data: SchoolData; lang: Lang; app: string };

/** Главный блок: текущий/следующий урок или «сегодня уроков нет». */
function Hero({ data, lang, app, now, todayLessons, left, focusDay, focusLessons }: W & { now: string; todayLessons: Lesson[]; left: Lesson[]; focusDay: string; focusLessons: Lesson[] }) {
  const t = (s: L) => tr(lang, s);
  const today = data.today;
  const current = left.find((l) => l.start <= now);
  const upcoming = left.find((l) => l.start > now);

  let badge: string;
  let title: string;
  let note: string | null = null;
  let lesson: Lesson | undefined;
  let icon = <I.Clock size={15} />;

  if (current) {
    lesson = current;
    badge = t({ ru: `Сейчас идёт · до ${current.end}`, uz: `Hozir davom etmoqda · ${current.end} gacha` });
    title = t(subjectById(data, current.subjectId).name);
    if (upcoming) note = t({ ru: `Дальше: ${tr("ru", subjectById(data, upcoming.subjectId).name)} в ${upcoming.start}`, uz: `Keyingisi: ${tr("uz", subjectById(data, upcoming.subjectId).name)}, soat ${upcoming.start} da` });
  } else if (upcoming) {
    lesson = upcoming;
    const min = minutesBetween(now, upcoming.start);
    const when = min <= 90 ? t({ ru: `через ${min} мин`, uz: `${min} daqiqadan keyin` }) : t({ ru: `в ${upcoming.start}`, uz: `soat ${upcoming.start} da` });
    badge = `${t({ ru: "Следующий урок", uz: "Keyingi dars" })} · ${when}`;
    title = t(subjectById(data, upcoming.subjectId).name);
    const n = left.length;
    note = t({ ru: `Сегодня ещё ${n} ${plural(n, "урок", "урока", "уроков")}, до ${left[n - 1].end}`, uz: `Bugun yana ${n} ta dars, ${left[n - 1].end} gacha` });
  } else {
    lesson = focusLessons[0];
    icon = <I.Calendar size={15} />;
    if (todayLessons.length) {
      badge = t({ ru: "Уроки на сегодня закончились", uz: "Bugungi darslar tugadi" });
      title = t({ ru: "Отдыхайте", uz: "Dam oling" });
    } else {
      badge = t({ ru: "Сегодня уроков нет", uz: "Bugun darslar yo'q" });
      title = t(dayOffReason(today) ?? WEEKEND);
    }
    const n = daysBetween(today, focusDay);
    note = lesson
      ? t({ ru: "Следующий учебный день — ", uz: "Keyingi o'quv kuni — " }) + (n === 1 ? `${relDays(lang, 1).toLowerCase()}, ${fmtDayLong(lang, focusDay).toLowerCase()}` : fmtDayLong(lang, focusDay).toLowerCase())
      : null;
  }

  const s = lesson ? subjectById(data, lesson.subjectId) : null;
  const showSubject = !!(current || upcoming);

  return (
    <section className="card relative overflow-hidden bg-pri p-5 text-pri-ink sm:p-6">
      <span className="pointer-events-none absolute -bottom-12 -right-8 text-pri-ink/10" aria-hidden="true">
        {s && showSubject ? (() => { const Ic = I[s.icon]; return <Ic size={190} />; })() : <I.Calendar size={190} />}
      </span>
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <span className="chip bg-pri-ink/15 text-pri-ink">
          {icon}
          {badge}
        </span>
        <Link href={`${app}/timetable`} className="inline-flex min-h-10 items-center gap-1 text-[13px] font-bold text-pri-ink/80 hover:text-pri-ink">
          {t({ ru: "Расписание", uz: "Dars jadvali" })}
          <I.ChevronRight size={15} />
        </Link>
      </div>

      {showSubject && s && lesson ? (
        <div className="relative mt-3">
          <div className="flex items-center gap-3">
            <span className="flex-none rounded-field bg-surface p-1">
              <SubjectIcon subject={s} size={44} />
            </span>
            <h2 className="h-display min-w-0 text-[26px] [overflow-wrap:anywhere] sm:text-[32px]">{title}</h2>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[14px] font-semibold text-pri-ink/85">
            <span className="inline-flex items-center gap-1.5"><I.Clock size={16} />{lesson.start}–{lesson.end}</span>
            <span className="inline-flex items-center gap-1.5"><I.Pin size={16} />{t(roomLabel(lesson.room))}</span>
            <span className="inline-flex items-center gap-1.5"><I.User size={16} />{teacherName(data, lesson.teacherId)}</span>
          </div>
          {note && <p className="mt-3 text-[14px] text-pri-ink/75">{note}</p>}
        </div>
      ) : (
        <div className="relative mt-3">
          <h2 className="h-display text-[26px] sm:text-[32px]">{title}</h2>
          {note && <p className="mt-1.5 text-[15px] text-pri-ink/80">{note}</p>}
          {lesson && s && (
            <div className="mt-4 flex items-center gap-3 rounded-field bg-surface p-3 text-ink sm:max-w-[460px]">
              <SubjectIcon subject={s} size={40} />
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-bold uppercase tracking-wide text-muted">
                  {t({ ru: "Первый урок", uz: "Birinchi dars" })} · {lesson.start}–{lesson.end}
                </div>
                <div className="truncate text-[16px] font-bold">{t(s.name)}</div>
                <div className="truncate text-[13px] text-muted">
                  {t(roomLabel(lesson.room))} · {teacherName(data, lesson.teacherId)}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function LessonsCard({ data, lang, app, now, day, lessons }: W & { now: string; day: string; lessons: Lesson[] }) {
  const t = (s: L) => tr(lang, s);
  const n = lessons.length;
  return (
    <Card className="flex flex-col">
      <CardHead icon={I.Calendar} title={lessonsTitle(lang, data.today, day)} href={`${app}/timetable`} more={t({ ru: "Все", uz: "Barchasi" })} />
      {n ? (
        <>
          <div className="-mx-2 flex flex-col">
            {lessons.map((l) => (
              <LessonRow key={l.period} lesson={l} data={data} lang={lang} phase={phaseOf(day, l, data.today, now)} href={`${app}/timetable?lesson=${day}:${l.period}`} />
            ))}
          </div>
          <div className="mt-auto pt-3 text-[13px] text-muted">
            {day !== data.today && `${fmtDayWd(lang, day)} · `}
            {t({ ru: `${n} ${plural(n, "урок", "урока", "уроков")}, ${lessons[0].start}–${lessons[n - 1].end}`, uz: `${n} ta dars, ${lessons[0].start}–${lessons[n - 1].end}` })}
          </div>
        </>
      ) : (
        <DayOff reason={dayOffReason(day) ?? WEEKEND} lang={lang} />
      )}
    </Card>
  );
}

function HomeworkCard({ data, lang, app }: W) {
  const t = (s: L) => tr(lang, s);
  const today = data.today;
  const given = data.homework.filter((h) => h.assigned <= today);
  const todo = given.filter((h) => !h.done && h.due >= today).sort((a, b) => a.due.localeCompare(b.due));
  const overdue = given.filter((h) => !h.done && h.due < today).length;
  const n = todo.length;
  return (
    <Card className="flex flex-col">
      <CardHead icon={I.Pencil} title={t({ ru: "Домашние задания", uz: "Uy vazifalari" })} href={`${app}/homework`} more={t({ ru: "Все", uz: "Barchasi" })} />
      {n ? (
        <>
          <div className="mb-2 flex items-baseline gap-2">
            <span className="h-display text-[30px] tabular-nums">{n}</span>
            <span className="text-[14px] font-semibold text-muted">{t({ ru: plural(n, "задание не сдано", "задания не сданы", "заданий не сдано"), uz: "ta vazifa topshirilmagan" })}</span>
          </div>
          <ul className="flex flex-col divide-y divide-line">
            {todo.slice(0, 4).map((h) => {
              const s = subjectById(data, h.subjectId);
              const d = daysBetween(today, h.due);
              return (
                <li key={h.id} className="flex items-center gap-3 py-2.5">
                  <SubjectIcon subject={s} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold text-ink">{t(s.name)}</div>
                    <div className="truncate text-[13px] text-muted">{t(h.text)}</div>
                  </div>
                  <Chip tone={d <= 1 ? "warn" : "muted"}>{d <= 1 ? relDays(lang, d) : fmtDayWd(lang, h.due, true)}</Chip>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <Empty>{t({ ru: "Все задания сданы", uz: "Barcha vazifalar topshirilgan" })}</Empty>
      )}
      {overdue > 0 && (
        <Link href={`${app}/homework?tab=past`} className="mt-auto flex min-h-10 items-center gap-2 pt-3 text-[13px] font-bold text-bad">
          <I.Alert size={16} />
          {t({ ru: `${overdue} ${plural(overdue, "задание просрочено", "задания просрочены", "заданий просрочено")}`, uz: `${overdue} ta vazifaning muddati o'tgan` })}
        </Link>
      )}
    </Card>
  );
}

function MarksCard({ data, lang, app }: W) {
  const t = (s: L) => tr(lang, s);
  const mine = marksOf(data).filter((m) => m.date <= data.today);
  const byNewest = [...mine].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const week = byNewest.filter((m) => m.date > addDays(data.today, -7));
  const list = (week.length ? week : byNewest).slice(0, 5);
  const avg = average(mine.filter((m) => m.quarter === data.currentQuarter));
  return (
    <Card className="flex flex-col">
      <CardHead icon={I.Chart} title={week.length ? t({ ru: "Новые оценки", uz: "Yangi baholar" }) : t({ ru: "Последние оценки", uz: "So'nggi baholar" })} href={`${app}/marks`} more={t({ ru: "Все", uz: "Barchasi" })} />
      {list.length ? (
        <ul className="flex flex-col divide-y divide-line">
          {list.map((m) => {
            const s = subjectById(data, m.subjectId);
            return (
              <li key={m.id} className="flex items-center gap-3 py-2.5">
                <MarkBadge value={m.value} control={m.kind === "control"} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold text-ink">{t(s.name)}</div>
                  <div className="truncate text-[13px] text-muted">{t(MARK_KIND[m.kind])}{m.topic ? ` · ${t(m.topic)}` : ""}</div>
                </div>
                <span className="flex-none text-[13px] text-muted">{daysBetween(m.date, data.today) <= 1 ? relDays(lang, -daysBetween(m.date, data.today)) : fmtDay(lang, m.date, true)}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty icon={I.Chart}>{t({ ru: "Оценок пока нет", uz: "Hozircha baholar yo'q" })}</Empty>
      )}
      {avg != null && (
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 text-[13px]">
          <span className="text-muted">{t({ ru: "Средний балл за четверть", uz: "Chorak bo'yicha o'rtacha baho" })}</span>
          <span className="text-[15px] font-extrabold tabular-nums text-ink">{fmtAvg(avg)}</span>
        </div>
      )}
    </Card>
  );
}

function ControlsCard({ data, lang, app }: W) {
  const t = (s: L) => tr(lang, s);
  const list = data.controls.filter((c) => c.date >= data.today).slice(0, 4);
  return (
    <Card className="flex flex-col">
      <CardHead icon={I.Alert} title={t({ ru: "Скоро контрольные", uz: "Yaqin nazorat ishlari" })} href={`${app}/timetable`} more={t({ ru: "Все", uz: "Barchasi" })} />
      {list.length ? (
        <ul className="flex flex-col divide-y divide-line">
          {list.map((c) => {
            const s = subjectById(data, c.subjectId);
            const d = daysBetween(data.today, c.date);
            const l = lessonsOn(data, c.date).find((x) => x.subjectId === c.subjectId);
            return (
              <li key={`${c.subjectId}-${c.date}`}>
                <Link href={withQuery(`${app}/timetable`, { week: mondayOf(c.date), lesson: l && `${c.date}:${l.period}` })} className="flex items-center gap-3 py-2.5">
                  <div className="flex w-11 flex-none flex-col items-center rounded-field bg-surface-2 py-1 leading-tight">
                    <span className="text-[17px] font-extrabold tabular-nums text-ink">{Number(c.date.slice(8))}</span>
                    <span className="text-[11px] font-semibold text-muted">{fmtDay(lang, c.date, true).replace(/^\d+[-\s]/, "")}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold text-ink">{t(s.name)}</div>
                    <div className="truncate text-[13px] text-muted">
                      <span className={d <= 2 ? "font-bold text-warn" : ""}>{relDays(lang, d)}</span>
                      {l ? ` · ${periodLabel(lang, l.period)}, ${l.start}` : ""}
                    </div>
                  </div>
                  <span className="flex-none text-muted"><I.ChevronRight size={16} /></span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>{t({ ru: "В ближайшие две недели контрольных нет", uz: "Yaqin ikki haftada nazorat ishlari yo'q" })}</Empty>
      )}
    </Card>
  );
}

function AttendanceCard({ data, lang, app, now }: W & { now: string }) {
  const t = (s: L) => tr(lang, s);
  const q = data.quarters.find((x) => x.n === data.currentQuarter);
  const sum = q && q.start <= data.today ? attendanceSummary(data, q.start, q.end < data.today ? q.end : data.today, now) : null;
  const rate = sum?.rate ?? null;
  const tone = rate == null ? "text-ink" : rate >= 0.95 ? "text-good" : rate >= 0.85 ? "text-warn" : "text-bad";
  const bar = rate == null ? "bg-line" : rate >= 0.95 ? "bg-good" : rate >= 0.85 ? "bg-warn" : "bg-bad";
  return (
    <Card>
      <CardHead icon={I.CheckCircle} title={t({ ru: "Посещаемость", uz: "Davomat" })} href={`${app}/attendance`} more={t({ ru: "Все", uz: "Barchasi" })} />
      {sum && rate != null ? (
        <>
          <div className="flex items-baseline justify-between gap-2">
            <span className={`h-display text-[34px] tabular-nums ${tone}`}>{fmtPct(rate)}</span>
            <span className="text-right text-[13px] leading-tight text-muted">
              {quarterLabel(lang, data.currentQuarter)}
              <br />
              {t({ ru: `${sum.held} ${plural(sum.held, "урок", "урока", "уроков")}`, uz: `${sum.held} ta dars` })}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2" role="presentation">
            <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.round(rate * 100)}%` }} />
          </div>
          <dl className="mt-4 flex flex-col gap-1.5 text-[14px]">
            {[
              { v: sum.absent, l: { ru: "Пропуски без причины", uz: "Sababsiz qoldirilgan" }, dot: "bg-bad", c: sum.absent ? "text-bad" : "text-ink" },
              { v: sum.excused, l: { ru: "По уважительной причине", uz: "Sababli qoldirilgan" }, dot: "bg-muted", c: "text-ink" },
              { v: sum.late, l: { ru: "Опоздания", uz: "Kechikishlar" }, dot: "bg-warn", c: sum.late ? "text-warn" : "text-ink" },
            ].map((x) => (
              <div key={x.l.ru} className="flex items-center gap-2.5">
                <span className={`h-2 w-2 flex-none rounded-full ${x.dot}`} aria-hidden="true" />
                <dt className="min-w-0 flex-1 text-ink-2">{t(x.l)}</dt>
                <dd className={`font-extrabold tabular-nums ${x.c}`}>{x.v}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <Empty icon={I.Calendar}>{t({ ru: "Четверть ещё не началась", uz: "Chorak hali boshlanmagan" })}</Empty>
      )}
    </Card>
  );
}

function AssistantCard({ data, lang, app }: W) {
  const t = (s: L) => tr(lang, s);
  const prompts: L[] = [{ ru: "Что задали на завтра?", uz: "Ertaga nima vazifa berilgan?" }];
  const control = data.controls.find((c) => c.date >= data.today);
  if (control) {
    const s = subjectById(data, control.subjectId);
    prompts.push({ ru: `Составь план подготовки к контрольной: ${s.name.ru}`, uz: `Nazorat ishiga tayyorgarlik rejasini tuz: ${s.name.uz}` });
  }
  const topic = marksOf(data)
    .filter((m) => m.topic && m.date <= data.today)
    .sort((a, b) => b.date.localeCompare(a.date))[0]?.topic;
  if (topic) prompts.push({ ru: `Объясни тему «${topic.ru}»`, uz: `«${topic.uz}» mavzusini tushuntirib ber` });
  return (
    <Card>
      <CardHead icon={I.Sparkles} title={t({ ru: "ИИ-помощник", uz: "AI yordamchi" })} href={`${app}/assistant`} more={t({ ru: "Открыть", uz: "Ochish" })} />
      <p className="text-[14px] text-ink-2">{t({ ru: "Объяснит тему, проверит решение и поможет подготовиться к контрольной.", uz: "Mavzuni tushuntiradi, yechimni tekshiradi va nazorat ishiga tayyorlanishga yordam beradi." })}</p>
      <div className="mt-3 flex flex-col gap-2">
        {prompts.map((p) => (
          <Link key={p.ru} href={`${app}/assistant?q=${encodeURIComponent(t(p))}`} className="flex min-h-10 items-center gap-2 rounded-field border border-line-2 px-3 py-2 text-[14px] font-semibold text-ink hover:bg-surface-2">
            <span className="flex-none text-pri-text"><I.Sparkles size={16} /></span>
            <span className="min-w-0 flex-1">{t(p)}</span>
            <span className="flex-none text-muted"><I.ArrowRight size={16} /></span>
          </Link>
        ))}
      </div>
    </Card>
  );
}

function NewsCard({ data, lang, app }: W) {
  const t = (s: L) => tr(lang, s);
  const list = data.news.filter((n) => n.date <= data.today).slice(0, 3);
  return (
    <Card>
      <CardHead icon={I.Megaphone} title={t({ ru: "Объявления", uz: "E'lonlar" })} href={`${app}/news`} more={t({ ru: "Все", uz: "Barchasi" })} />
      {list.length ? (
        <ul className="flex flex-col divide-y divide-line">
          {list.map((n) => (
            <li key={n.id}>
              <Link href={`${app}/news`} className="block py-2.5 hover:opacity-80">
                <div className="flex items-center gap-2 text-[12px] font-semibold text-muted">
                  {n.pinned && (
                    <span className="inline-flex items-center gap-1 text-pri-text">
                      <I.Pin size={13} />
                      {t({ ru: "Закреплено", uz: "Mahkamlangan" })}
                    </span>
                  )}
                  <span>{t(NEWS_TAG[n.tag])}</span>
                  <span aria-hidden="true">·</span>
                  <span>{fmtDay(lang, n.date)}</span>
                </div>
                <div className="mt-0.5 line-clamp-2 text-[14px] font-semibold text-ink">{t(n.title)}</div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty icon={I.News}>{t({ ru: "Объявлений пока нет", uz: "Hozircha e'lonlar yo'q" })}</Empty>
      )}
    </Card>
  );
}

function AdmissionCard({ lang, app }: { lang: Lang; app: string }) {
  const t = (s: L) => tr(lang, s);
  return (
    <section className="card card-pad relative overflow-hidden">
      <span className="pointer-events-none absolute -bottom-8 -right-6 text-acc-text opacity-15" aria-hidden="true">
        <I.Cap size={150} />
      </span>
      <div className="relative">
        <span className="flex h-11 w-11 items-center justify-center rounded-chip bg-acc-soft text-acc-text">
          <I.Cap size={22} />
        </span>
        <h2 className="h-display mt-3 text-[20px]">{t({ ru: "Поступление в вуз", uz: "Oliygohga kirish" })}</h2>
        <p className="mt-1.5 text-[14px] text-ink-2">
          {t({ ru: "Подбор вузов и грантов, пробные SAT и IELTS, проверка эссе и план по шагам.", uz: "Oliygoh va grantlarni tanlash, SAT va IELTS sinov testlari, esse tekshiruvi va bosqichma-bosqich reja." })}
        </p>
        <Link href={`${app}/admission`} className="btn btn-sec mt-4">
          {t({ ru: "Открыть", uz: "Ochish" })}
          <I.ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}
