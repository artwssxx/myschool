"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { Stat } from "@/components/ui";
import { fmtDay } from "@/lib/i18n";
import { certCode, courseStats, dueStatus, lessonStats, lessonsOf } from "@/lib/lms/progress";
import { Bar } from "../bits";
import { LI } from "../icons";
import { num } from "../labels";
import { useRoom, type RoomData } from "./room";

// Прогресс класса (ученики × уроки) и аналитика курса для учителя.

export function ClassPicker({ data, current, tab }: { data: RoomData; current: string | null; tab: string }) {
  const t = useT();
  const { base } = useSchool();
  const { assigned, current: cur } = useRoom(data, current);
  if (assigned.length < 2) return null;
  return (
    <nav className="mb-4 flex flex-wrap gap-1.5" aria-label={t({ ru: "Класс", uz: "Sinf" })}>
      {assigned.map(({ cls }) => (
        <Link
          key={cls.id}
          href={`${base}/staff/courses/${data.card.id}?tab=${tab}&class=${cls.id}`}
          aria-current={cur?.cls.id === cls.id ? "page" : undefined}
          className={`chip min-h-10 px-3.5 text-[14px] ${cur?.cls.id === cls.id ? "bg-pri text-pri-ink" : "bg-surface-2 text-ink-2 hover:bg-pri-soft"}`}
        >
          <I.Users size={14} />
          {t(cls.name)}
        </Link>
      ))}
    </nav>
  );
}

export function NotAssigned({ data }: { data: RoomData }) {
  const t = useT();
  const { base } = useSchool();
  return (
    <div className="card card-pad flex flex-col items-start gap-3">
      <p className="text-[15px] text-ink-2">{t({ ru: "Курс пока не назначен ни одному вашему классу. Назначьте его — и здесь появится прогресс учеников.", uz: "Kurs hali sinflaringizdan hech biriga biriktirilmagan. Uni biriktiring — bu yerda o'quvchilar natijasi paydo bo'ladi." })}</p>
      <Link href={`${base}/staff/courses/${data.card.id}?tab=assign`} className="btn btn-pri">
        <I.Calendar size={17} />
        {t({ ru: "Назначить классу", uz: "Sinfga biriktirish" })}
      </Link>
    </div>
  );
}

function useClassStats(data: RoomData, wanted: string | null) {
  const room = useRoom(data, wanted);
  const { current, stateOf, reviewOf, lms } = room;
  const lessons = lessonsOf(data.outline);
  const rows = current
    ? current.cls.students.map((s) => {
        const cs = stateOf(current.cls.id, s.id);
        const rv = reviewOf(s.id);
        const st = courseStats(data.outline, cs, data.card.passPct, rv);
        const per = lessons.map((l) => {
          const ls = lessonStats(l, cs, rv);
          const due = current.a.due[l.id];
          return { ...ls, due, status: due ? dueStatus(ls.complete, due, lms.seed.today) : ("none" as const) };
        });
        return { s, st, per, overdue: per.filter((p) => p.status === "overdue").length };
      })
    : [];
  return { ...room, lessons, rows };
}

export function ProgressGrid({ data, wanted }: { data: RoomData; wanted: string | null }) {
  const t = useT();
  const { lang, school, base } = useSchool();
  const { current, rows, lessons, demoStudent, lms } = useClassStats(data, wanted);
  if (!current) return <NotAssigned data={data} />;
  const completed = rows.filter((r) => r.st.complete).length;
  const avg = rows.length ? Math.round(rows.reduce((s, r) => s + r.st.pct, 0) / rows.length) : 0;
  const late = rows.filter((r) => r.overdue > 0).length;
  return (
    <>
      <div className="card card-pad mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat value={rows.length} label={t({ ru: "учеников", uz: "o'quvchi" })} />
        <Stat value={completed} label={t({ ru: "завершили курс", uz: "kursni tugatgan" })} tone="good" />
        <Stat value={`${avg}%`} label={t({ ru: "средний прогресс", uz: "o'rtacha natija" })} tone="pri" />
        <Stat value={late} label={t({ ru: "есть просрочки", uz: "muddati o'tganlar" })} tone={late ? "bad" : "ink"} />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-max border-collapse text-[13.5px]">
            <thead>
              <tr className="border-b border-line text-left text-[12px] font-bold uppercase tracking-wide text-muted">
                <th scope="col" className="sticky left-0 z-10 bg-surface px-3 py-2.5">{t({ ru: "Ученик", uz: "O'quvchi" })}</th>
                {lessons.map((l, i) => (
                  <th key={l.id} scope="col" className="px-1.5 py-2.5 text-center" title={t(l.title)}>
                    <div>{t({ ru: `У${i + 1}`, uz: `D${i + 1}` })}</div>
                    {current.a.due[l.id] && <div className="font-semibold normal-case tracking-normal">{fmtDay(lang, current.a.due[l.id], true)}</div>}
                  </th>
                ))}
                <th scope="col" className="px-3 py-2.5 text-right">{t({ ru: "Итог", uz: "Jami" })}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ s, st, per }) => {
                const me = s.id === demoStudent;
                return (
                  <tr key={s.id} className={`border-b border-line last:border-0 ${me ? "bg-pri-soft" : ""}`}>
                    <th scope="row" className={`sticky left-0 z-10 max-w-[180px] px-3 py-2 text-left font-semibold text-ink sm:max-w-none ${me ? "bg-pri-soft" : "bg-surface"}`}>
                      <span className="block truncate">{s.name}</span>
                      {me && <span className="block text-[11.5px] font-bold text-pri-text">{t({ ru: "демо-ученик", uz: "demo o'quvchi" })}</span>}
                    </th>
                    {per.map((p, i) => (
                      <td key={lessons[i].id} className="px-1.5 py-2 text-center">
                        <Cell complete={p.complete} done={p.done} total={p.total} overdue={p.status === "overdue"} />
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {st.certificate && (
                          <Link href={`${base}/cert/${certCode(school.slug, { id: data.card.id, code: data.courseCode }, s.id)}`} className="text-good" title={t({ ru: "Сертификат", uz: "Sertifikat" })} aria-label={t({ ru: `Сертификат: ${s.name}`, uz: `Sertifikat: ${s.name}` })}>
                            <LI.Medal size={17} />
                          </Link>
                        )}
                        <span className="font-bold tabular-nums text-ink">{st.pct}%</span>
                      </div>
                      <div className="text-[11.5px] tabular-nums text-muted">
                        {num(st.points)} / {num(st.maxPoints)}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-muted">
        <li className="flex items-center gap-1.5"><Cell complete done={1} total={1} /> {t({ ru: "урок пройден", uz: "dars o'tilgan" })}</li>
        <li className="flex items-center gap-1.5"><Cell complete={false} done={1} total={2} /> {t({ ru: "начат: шагов пройдено", uz: "boshlangan: bajarilgan qadamlar" })}</li>
        <li className="flex items-center gap-1.5"><Cell complete={false} done={0} total={2} overdue /> {t({ ru: "срок прошёл", uz: "muddati o'tgan" })}</li>
        <li className="flex items-center gap-1.5"><Cell complete={false} done={0} total={2} /> {t({ ru: "не начат", uz: "boshlanmagan" })}</li>
      </ul>
      {!lms.ready && <p className="mt-2 text-[12.5px] text-muted">…</p>}
    </>
  );
}

function Cell({ complete, done, total, overdue }: { complete: boolean; done: number; total: number; overdue?: boolean }) {
  if (complete)
    return (
      <span className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-good text-surface">
        <I.Check size={14} />
      </span>
    );
  if (overdue)
    return (
      <span className="mx-auto flex h-7 min-w-7 items-center justify-center rounded-full bg-bad-soft px-1 text-[11px] font-bold tabular-nums text-bad">
        {done ? `${done}/${total}` : <I.Alert size={13} />}
      </span>
    );
  if (done)
    return <span className="mx-auto flex h-7 min-w-7 items-center justify-center rounded-full bg-pri-soft px-1 text-[11px] font-bold tabular-nums text-pri-text">{`${done}/${total}`}</span>;
  return <span className="mx-auto block h-7 w-7 rounded-full border-2 border-line" />;
}

export function Analytics({ data, wanted }: { data: RoomData; wanted: string | null }) {
  const t = useT();
  const { current, rows, lessons } = useClassStats(data, wanted);
  if (!current) return <NotAssigned data={data} />;
  const n = rows.length || 1;
  const completed = rows.filter((r) => r.st.complete).length;
  const graded = rows.filter((r) => r.st.maxPoints > 0 && r.st.stepsDone > 0);
  const avgScore = graded.length ? Math.round(graded.reduce((s, r) => s + r.st.gradedPct, 0) / graded.length) : 0;
  const avgPct = Math.round(rows.reduce((s, r) => s + r.st.pct, 0) / n);
  const pending = rows.reduce((s, r) => s + r.st.pending, 0);
  const hard = [...(data.hits[current.cls.id] ?? [])].filter((h) => h.answered >= 3).sort((a, b) => a.rate - b.rate).slice(0, 6);
  return (
    <div className="flex flex-col gap-4">
      <div className="card card-pad grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat value={`${completed} / ${rows.length}`} label={t({ ru: "завершили курс", uz: "kursni tugatgan" })} tone="good" />
        <Stat value={`${avgScore}%`} label={t({ ru: "средний балл за задания", uz: "topshiriqlar bo'yicha o'rtacha ball" })} tone="pri" />
        <Stat value={`${avgPct}%`} label={t({ ru: "средний прогресс", uz: "o'rtacha natija" })} />
        <Stat value={pending} label={t({ ru: "ответов ждут проверки", uz: "javob tekshiruvni kutmoqda" })} tone={pending ? "warn" : "ink"} />
      </div>

      <section className="card card-pad">
        <h2 className="mb-3 text-[16px] font-extrabold text-ink">{t({ ru: "Прохождение по урокам", uz: "Darslar bo'yicha o'tish" })}</h2>
        <ul className="flex flex-col gap-2.5">
          {lessons.map((l, i) => {
            const done = rows.filter((r) => r.per[i].complete).length;
            const pct = Math.round((done / n) * 100);
            const late = rows.filter((r) => r.per[i].status === "overdue").length;
            return (
              <li key={l.id} className="grid gap-1 sm:grid-cols-[minmax(0,260px)_minmax(0,1fr)_auto] sm:items-center sm:gap-3">
                <span className="truncate text-[14px] text-ink">
                  <span className="text-muted">{i + 1}.</span> {t(l.title)}
                </span>
                <Bar pct={pct} tone={pct >= 70 ? "good" : "pri"} label={t(l.title)} />
                <span className="text-[13px] tabular-nums text-muted">
                  {done} / {rows.length}
                  {late > 0 && <span className="ml-2 font-semibold text-bad">{t({ ru: `просрочили ${late}`, uz: `${late} kechikkan` })}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card card-pad">
        <h2 className="mb-1 text-[16px] font-extrabold text-ink">{t({ ru: "Самые трудные вопросы", uz: "Eng qiyin savollar" })}</h2>
        <p className="mb-3 text-[13px] text-muted">{t({ ru: "Доля верных ответов в последней попытке, по классу.", uz: "Oxirgi urinishdagi to'g'ri javoblar ulushi, sinf bo'yicha." })}</p>
        {hard.length ? (
          <ol className="flex flex-col gap-3">
            {hard.map((h) => (
              <li key={h.id} className="grid gap-1 sm:grid-cols-[minmax(0,1fr)_200px] sm:items-center sm:gap-4">
                <div className="min-w-0">
                  <div className="text-[14.5px] text-ink">{t(h.prompt).replace(/\$/g, "")}</div>
                  <div className="text-[12.5px] text-muted">
                    {t(h.lesson)} · {t({ ru: `ответили ${h.answered}`, uz: `${h.answered} kishi javob bergan` })}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Bar pct={h.rate} tone={h.rate < 50 ? "warn" : "pri"} className="flex-1" label={t(h.prompt)} />
                  <span className={`w-10 text-right text-[13px] font-bold tabular-nums ${h.rate < 50 ? "text-bad" : "text-ink-2"}`}>{h.rate}%</span>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-[14px] text-muted">{t({ ru: "Пока мало ответов, чтобы что-то сказать.", uz: "Xulosa uchun hozircha javoblar kam." })}</p>
        )}
      </section>
    </div>
  );
}
