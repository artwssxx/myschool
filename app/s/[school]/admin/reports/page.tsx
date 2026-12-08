import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import { CsvButton, FilterForm, Select } from "@/components/admin/client";
import { Bars, Columns, EmptyRow, Meter, PairColumns, TableWrap, TD, TDN, TH, Tile } from "@/components/admin/ui";
import { CardHead, LinkTabs, PageTitle } from "@/components/ui";
import { marksDistribution, avgBySubject, quarterDynamics } from "@/lib/admin/academics";
import { attendanceByStudent, attendanceFor, groupAttendance, missingBy, totalRate, type AttRow } from "@/lib/admin/attendance";
import { adminCtx } from "@/lib/admin/ctx";
import { classOrder, dirOf } from "@/lib/admin/dir";
import { fmtDayWd, fmtRange, isISODate, mondayOf, num, one, pct, withQuery, type SearchParams } from "@/lib/admin/format";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { fmtDay, tr, type L } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Отчёты", uz: "Hisobotlar" }) };
}

type Tab = "attendance" | "missing" | "academic";
type By = "class" | "subject" | "teacher" | "student";
const BY_LABEL: Record<By, L> = {
  class: { ru: "По классам", uz: "Sinflar bo'yicha" },
  student: { ru: "По ученикам класса", uz: "Sinf o'quvchilari bo'yicha" },
  subject: { ru: "По предметам", uz: "Fanlar bo'yicha" },
  teacher: { ru: "По учителям", uz: "O'qituvchilar bo'yicha" },
};

export default async function AdminReports({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data, sch, ad, root } = await adminCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const dir = dirOf(data, ad);
  const tab: Tab = one(sp.tab) === "missing" ? "missing" : one(sp.tab) === "academic" ? "academic" : "attendance";
  const qFrom = one(sp.from);
  const qTo = one(sp.to);
  const from = isISODate(qFrom) ? qFrom : ad.quarter.start;
  const to = isISODate(qTo) && qTo >= from ? qTo : data.today < ad.quarter.end ? data.today : ad.quarter.end;
  const by: By = (["class", "subject", "teacher", "student"] as By[]).includes(one(sp.by) as By) ? (one(sp.by) as By) : "class";
  const classes = [...ad.classes].sort(classOrder);
  const qClass = one(sp.class) ?? "";
  const classId = dir.classes[qClass] ? qClass : "";
  const cname = (id: string) => t(dir.classes[id]?.name ?? { ru: id, uz: id });
  const self = `${root}/reports`;
  const href = (tb: Tab) => withQuery(self, { tab: tb === "attendance" ? "" : tb, from: qFrom, to: qTo, class: classId });

  const periodFields = (
    <>
      <label className="grid gap-1.5">
        <span className="text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "С", uz: "Dan" })}</span>
        <input type="date" name="from" className="field w-[11.5rem]" defaultValue={from} />
      </label>
      <label className="grid gap-1.5">
        <span className="text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "По", uz: "Gacha" })}</span>
        <input type="date" name="to" className="field w-[11.5rem]" defaultValue={to} />
      </label>
    </>
  );
  const quick = (
    <div className="flex w-full flex-wrap gap-2 text-[13px]">
      {[
        { label: { ru: "Четверть", uz: "Chorak" }, from: ad.quarter.start, to },
        { label: { ru: "Этот месяц", uz: "Shu oy" }, from: `${data.today.slice(0, 8)}01`, to },
        { label: { ru: "Эта неделя", uz: "Shu hafta" }, from: mondayOf(data.today), to },
      ].map((x) => (
        <Link key={x.label.ru} href={withQuery(self, { tab: tab === "attendance" ? "" : tab, from: x.from, to: x.to, by: tab === "attendance" && by !== "class" ? by : "", class: classId })} className={`chip ${x.from === from && x.to === to ? "bg-pri-soft text-pri-text" : "bg-surface-2 text-ink-2"} hover:text-ink`}>
          {t(x.label)}
        </Link>
      ))}
    </div>
  );

  return (
    <>
      <PageTitle>{t({ ru: "Отчёты", uz: "Hisobotlar" })}</PageTitle>
      <LinkTabs
        items={[
          { href: href("attendance"), label: t({ ru: "Посещаемость", uz: "Davomat" }), on: tab === "attendance" },
          { href: href("missing"), label: t({ ru: "Не отмечена", uz: "Belgilanmagan" }), on: tab === "missing" },
          { href: href("academic"), label: t({ ru: "Успеваемость", uz: "O'zlashtirish" }), on: tab === "academic" },
        ]}
      />
      {tab === "attendance" && <Attendance />}
      {tab === "missing" && <Missing />}
      {tab === "academic" && <Academic />}
    </>
  );

  function Attendance() {
    const sel = by === "student" ? classId || data.classGroup.id : classId;
    const p = attendanceFor(data, sch, ad, from, to, { classId: sel || undefined });
    const total = totalRate(p);
    let rows: AttRow[] = by === "student" ? attendanceByStudent(p, sel, ad.students.filter((s) => s.classId === sel).map((s) => s.id)) : groupAttendance(p, by);
    const name = (k: string) => {
      if (by === "class") return cname(k);
      if (by === "subject") return dir.subjects[k] ? t(dir.subjects[k].name) : k;
      if (by === "teacher") return k ? (dir.staff[k] ?? k) : t({ ru: "Без учителя", uz: "O'qituvchisiz" });
      const s = ad.students.find((x) => x.id === k);
      return s ? `${s.lastName} ${s.firstName}` : k;
    };
    rows = rows.sort((a, b) => a.rate - b.rate || name(a.key).localeCompare(name(b.key)));
    // Пропуски по неделям, % ученико-уроков.
    const weeks = new Map<string, AttRow>();
    for (const r of groupAttendance(p, "date")) {
      const w = mondayOf(r.key);
      const x = weeks.get(w) ?? { key: w, lessons: 0, absent: 0, excused: 0, late: 0, rate: 0 };
      x.lessons += r.lessons;
      x.absent += r.absent;
      x.excused += r.excused;
      x.late += r.late;
      weeks.set(w, x);
    }
    const weekCols = [...weeks.values()].sort((a, b) => a.key.localeCompare(b.key)).slice(-10);
    const csv = [
      [t(BY_LABEL[by]), t({ ru: "Ученико-уроков", uz: "O'quvchi-darslar" }), t({ ru: "Без причины", uz: "Sababsiz" }), t({ ru: "Уважительная", uz: "Sababli" }), t({ ru: "Опоздания", uz: "Kechikishlar" }), t({ ru: "Посещаемость, %", uz: "Davomat, %" })],
      ...rows.map((r) => [name(r.key), r.lessons, r.absent, r.excused, r.late, num(r.rate, 1)]),
    ];
    return (
      <>
        <FilterForm className="card card-pad mb-4 flex flex-wrap items-end gap-3" keep={[]}>
          {periodFields}
          <label className="grid min-w-[12rem] flex-1 gap-1.5 sm:max-w-[16rem]">
            <span className="text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Разрез", uz: "Kesim" })}</span>
            <Select name="by" value={by} ariaLabel={t({ ru: "Разрез", uz: "Kesim" })}>
              {(Object.keys(BY_LABEL) as By[]).map((k) => (
                <option key={k} value={k}>
                  {t(BY_LABEL[k])}
                </option>
              ))}
            </Select>
          </label>
          <label className="grid min-w-[9rem] flex-1 gap-1.5 sm:max-w-[12rem]">
            <span className="text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Класс", uz: "Sinf" })}</span>
            <Select name="class" value={by === "student" ? sel : classId} ariaLabel={t({ ru: "Класс", uz: "Sinf" })}>
              {by !== "student" && <option value="">{t({ ru: "Все классы", uz: "Barcha sinflar" })}</option>}
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(c.name)}
                </option>
              ))}
            </Select>
          </label>
          {quick}
        </FilterForm>

        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile icon={I.Chart} tone="pri" value={pct(total.rate)} label={t({ ru: "Посещаемость", uz: "Davomat" })} hint={fmtRange(lang, from, to)} />
          <Tile icon={I.Alert} tone={total.absent ? "warn" : "good"} value={total.absent} label={t({ ru: "Пропусков без причины", uz: "Sababsiz qoldirilgan" })} hint={t({ ru: "ученико-уроков", uz: "o'quvchi-dars" })} />
          <Tile icon={I.FileText} value={total.excused} label={t({ ru: "По уважительной", uz: "Sababli" })} hint={t({ ru: "справки, олимпиады", uz: "arizalar, olimpiadalar" })} />
          <Tile icon={I.Clock} value={total.late} label={t({ ru: "Опозданий", uz: "Kechikishlar" })} hint={t({ ru: `уроков отмечено: ${p.lessons.length}`, uz: `belgilangan darslar: ${p.lessons.length}` })} />
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <section className="card card-pad min-w-0">
            <CardHead icon={I.Chart} title={t({ ru: "Пропущено уроков по неделям, %", uz: "Haftalar bo'yicha qoldirilgan darslar, %" })} />
            {weekCols.length ? (
              <Columns
                label={t({ ru: "Пропуски по неделям", uz: "Haftalar bo'yicha qoldirishlar" })}
                items={weekCols.map((w) => ({ key: w.key, label: fmtDay(lang, w.key, true), value: w.lessons ? Math.round(((w.absent + w.excused) / w.lessons) * 1000) / 10 : 0 }))}
                format={(v) => num(v, 1)}
              />
            ) : (
              <EmptyRow icon={I.Calendar}>{t({ ru: "За период учебных дней нет.", uz: "Davrda o'quv kunlari yo'q." })}</EmptyRow>
            )}
            <p className="mb-0 mt-3 text-[12.5px] text-muted">{t({ ru: "Подпись — понедельник недели. Учтены пропуски без причины и по уважительной.", uz: "Imzo — haftaning dushanbasi. Sababsiz va sababli qoldirishlar hisobga olingan." })}</p>
          </section>
          <section className="card min-w-0 overflow-hidden">
            <div className="card-pad flex flex-wrap items-center justify-between gap-2 pb-3">
              <h2 className="m-0 text-[15px] font-bold text-ink-2">
                {t(BY_LABEL[by])}
                {by === "student" ? ` · ${cname(sel)}` : classId ? ` · ${cname(classId)}` : ""}
              </h2>
              <CsvButton filename={`attendance-${by}-${from}-${to}.csv`} rows={csv} />
            </div>
            {rows.length ? (
              <TableWrap className="max-h-[560px] overflow-y-auto">
                  <thead className="sticky top-0 bg-surface">
                    <tr>
                      <th className={TH}>{t(by === "student" ? { ru: "Ученик", uz: "O'quvchi" } : by === "class" ? { ru: "Класс", uz: "Sinf" } : by === "subject" ? { ru: "Предмет", uz: "Fan" } : { ru: "Учитель", uz: "O'qituvchi" })}</th>
                      <th className={`${TH} text-right`}>{t({ ru: "Без причины", uz: "Sababsiz" })}</th>
                      <th className={`${TH} text-right`}>{t({ ru: "Уваж.", uz: "Sababli" })}</th>
                      <th className={`${TH} text-right`}>{t({ ru: "Опозд.", uz: "Kech." })}</th>
                      <th className={`${TH} w-[34%] min-w-[10rem]`}>{t({ ru: "Посещаемость", uz: "Davomat" })}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.key}>
                        <td className={`${TD} font-semibold`}>
                          {by === "student" ? (
                            <Link href={`${root}/students/${r.key}?tab=attendance`} className="hover:underline">
                              {name(r.key)}
                            </Link>
                          ) : by === "class" ? (
                            <Link href={withQuery(self, { from: qFrom, to: qTo, by: "student", class: r.key })} className="hover:underline">
                              {name(r.key)}
                            </Link>
                          ) : (
                            name(r.key)
                          )}
                        </td>
                        <td className={TDN}>{r.absent}</td>
                        <td className={TDN}>{r.excused}</td>
                        <td className={TDN}>{r.late}</td>
                        <td className={TD}>
                          <span className="flex items-center gap-2.5">
                            <span className="min-w-0 flex-1">
                              <Meter value={Math.max(0, (r.rate - 80) * 5)} tone={r.rate < 90 ? "bad" : r.rate < 94 ? "warn" : "pri"} label={pct(r.rate)} />
                            </span>
                            <span className="w-[3.4rem] text-right font-bold tabular-nums">{pct(r.rate)}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
              </TableWrap>
            ) : (
              <div className="card-pad pt-0">
                <EmptyRow icon={I.Table}>{t({ ru: "Нет данных за период.", uz: "Davr uchun ma'lumot yo'q." })}</EmptyRow>
              </div>
            )}
            <p className="card-pad m-0 pt-3 text-[12.5px] text-muted">{t({ ru: "Полоса — шкала от 80 до 100%. Опоздание считается присутствием.", uz: "Chiziq — 80 dan 100% gacha shkala. Kechikish qatnashish hisoblanadi." })}</p>
          </section>
        </div>
      </>
    );
  }

  function Missing() {
    const p = attendanceFor(data, sch, ad, from, to, { classId: classId || undefined });
    const byTeacher = missingBy(p, "teacher");
    const byClass = missingBy(p, "class");
    const list = [...p.missing].sort((a, b) => b.date.localeCompare(a.date) || a.period - b.period);
    const csv = [
      [t({ ru: "Дата", uz: "Sana" }), t({ ru: "Урок", uz: "Dars" }), t({ ru: "Класс", uz: "Sinf" }), t({ ru: "Предмет", uz: "Fan" }), t({ ru: "Учитель", uz: "O'qituvchi" })],
      ...list.map((l) => [l.date, l.period, cname(l.classId), dir.subjects[l.subjectId] ? t(dir.subjects[l.subjectId].name) : l.subjectId, dir.staff[l.teacherId] ?? ""]),
    ];
    return (
      <>
        <FilterForm className="card card-pad mb-4 flex flex-wrap items-end gap-3" keep={[["tab", "missing"]]}>
          {periodFields}
          <label className="grid min-w-[9rem] flex-1 gap-1.5 sm:max-w-[12rem]">
            <span className="text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Класс", uz: "Sinf" })}</span>
            <Select name="class" value={classId} ariaLabel={t({ ru: "Класс", uz: "Sinf" })}>
              <option value="">{t({ ru: "Все классы", uz: "Barcha sinflar" })}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(c.name)}
                </option>
              ))}
            </Select>
          </label>
          {quick}
        </FilterForm>
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile icon={I.Alert} tone={p.missing.length ? "warn" : "good"} value={p.missing.length} label={t({ ru: "Уроков без отметки", uz: "Belgilanmagan darslar" })} hint={fmtRange(lang, from, to)} />
          <Tile icon={I.Users} value={byTeacher.length} label={t({ ru: "Учителей", uz: "O'qituvchilar" })} hint={t({ ru: "с неотмеченными уроками", uz: "belgilanmagan darslari bor" })} />
          <Tile icon={I.Layers} value={byClass.length} label={t({ ru: "Классов", uz: "Sinflar" })} />
          <Tile icon={I.CheckCircle} tone="good" value={pct(p.lessons.length + p.missing.length ? (p.lessons.length / (p.lessons.length + p.missing.length)) * 100 : 100)} label={t({ ru: "Отмечено вовремя", uz: "O'z vaqtida belgilangan" })} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card card-pad min-w-0">
            <CardHead icon={I.User} title={t({ ru: "По учителям", uz: "O'qituvchilar bo'yicha" })} />
            {byTeacher.length ? <Bars label={t({ ru: "Неотмеченные уроки по учителям", uz: "O'qituvchilar bo'yicha belgilanmagan darslar" })} items={byTeacher.slice(0, 12).map((x) => ({ key: x.key || "none", label: x.key ? (dir.staff[x.key] ?? x.key) : t({ ru: "Без учителя", uz: "O'qituvchisiz" }), value: x.count, tone: "warn" as const }))} /> : <EmptyRow>{t({ ru: "Все уроки отмечены.", uz: "Barcha darslar belgilangan." })}</EmptyRow>}
          </section>
          <section className="card card-pad min-w-0">
            <CardHead icon={I.Layers} title={t({ ru: "По классам", uz: "Sinflar bo'yicha" })} />
            {byClass.length ? <Bars label={t({ ru: "Неотмеченные уроки по классам", uz: "Sinflar bo'yicha belgilanmagan darslar" })} items={byClass.slice(0, 12).map((x) => ({ key: x.key, label: cname(x.key), value: x.count, tone: "warn" as const }))} /> : <EmptyRow>{t({ ru: "Все уроки отмечены.", uz: "Barcha darslar belgilangan." })}</EmptyRow>}
          </section>
        </div>
        <section className="card mt-4 overflow-hidden">
          <div className="card-pad flex flex-wrap items-center justify-between gap-2 pb-3">
            <h2 className="m-0 text-[15px] font-bold text-ink-2">{t({ ru: "Уроки без отметки", uz: "Belgilanmagan darslar" })}</h2>
            <CsvButton filename={`not-marked-${from}-${to}.csv`} rows={csv} />
          </div>
          {list.length ? (
            <TableWrap className="max-h-[480px] overflow-y-auto">
                <thead className="sticky top-0 bg-surface">
                  <tr>
                    <th className={TH}>{t({ ru: "Дата", uz: "Sana" })}</th>
                    <th className={`${TH} text-right`}>{t({ ru: "Урок", uz: "Dars" })}</th>
                    <th className={TH}>{t({ ru: "Класс", uz: "Sinf" })}</th>
                    <th className={TH}>{t({ ru: "Предмет", uz: "Fan" })}</th>
                    <th className={TH}>{t({ ru: "Учитель", uz: "O'qituvchi" })}</th>
                  </tr>
                </thead>
                <tbody>
                  {list.slice(0, 150).map((l) => (
                    <tr key={`${l.date}:${l.classId}:${l.period}`}>
                      <td className={`${TD} whitespace-nowrap`}>{fmtDayWd(lang, l.date, true)}</td>
                      <td className={TDN}>{l.period}</td>
                      <td className={`${TD} font-semibold`}>{cname(l.classId)}</td>
                      <td className={TD}>{dir.subjects[l.subjectId] ? t(dir.subjects[l.subjectId].name) : l.subjectId}</td>
                      <td className={TD}>{l.teacherId ? <Link href={`${root}/staff/${l.teacherId}`} className="hover:underline">{dir.staff[l.teacherId]}</Link> : "—"}</td>
                    </tr>
                  ))}
                </tbody>
            </TableWrap>
          ) : (
            <div className="card-pad pt-0">
              <EmptyRow>{t({ ru: "За период все уроки отмечены.", uz: "Davr mobaynida barcha darslar belgilangan." })}</EmptyRow>
            </div>
          )}
        </section>
      </>
    );
  }

  function Academic() {
    const dist = marksDistribution(data, ad, classId || undefined);
    const n = dist[2] + dist[3] + dist[4] + dist[5];
    const share = (v: number) => (n ? (v / n) * 100 : 0);
    const rows = classId ? ad.classes.filter((c) => c.id === classId) : classes;
    const studs = ad.students.filter((s) => !classId || s.classId === classId);
    const avgAll = studs.filter((s) => s.avg != null).reduce((a, s) => a + (s.avg ?? 0), 0) / Math.max(1, studs.filter((s) => s.avg != null).length);
    const dyn = quarterDynamics(data, sch, ad);
    const cur = ad.quarter.n;
    const subj = avgBySubject(data, sch, ad).filter((x) => x.avg != null).sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0));
    const csv = [
      [t({ ru: "Класс", uz: "Sinf" }), t({ ru: "Учеников", uz: "O'quvchilar" }), t({ ru: "Средний балл", uz: "O'rtacha baho" }), t({ ru: "Посещаемость, %", uz: "Davomat, %" }), t({ ru: "В зоне риска", uz: "Xavf zonasida" })],
      ...rows.map((c) => [t(c.name), c.size, num(c.avg), num(c.attendance, 1), c.atRisk]),
    ];
    return (
      <>
        <FilterForm className="card card-pad mb-4 flex flex-wrap items-end gap-3" keep={[["tab", "academic"]]}>
          <label className="grid min-w-[9rem] flex-1 gap-1.5 sm:max-w-[14rem]">
            <span className="text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Класс", uz: "Sinf" })}</span>
            <Select name="class" value={classId} ariaLabel={t({ ru: "Класс", uz: "Sinf" })}>
              <option value="">{t({ ru: "Вся школа", uz: "Butun maktab" })}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(c.name)}
                </option>
              ))}
            </Select>
          </label>
          <p className="m-0 flex-1 text-[13px] text-muted">{t({ ru: `${cur}-я четверть: ${fmtRange("ru", ad.quarter.start, ad.quarter.end)}. Контрольные весят вдвое.`, uz: `${cur}-chorak: ${fmtRange("uz", ad.quarter.start, ad.quarter.end)}. Nazorat ishlari ikki baravar og'ir.` })}</p>
          <CsvButton filename={`academic-${data.today}.csv`} rows={csv} />
        </FilterForm>
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile icon={I.Award} tone="pri" value={num(avgAll)} label={t({ ru: "Средний балл", uz: "O'rtacha baho" })} hint={classId ? cname(classId) : t({ ru: "по школе", uz: "maktab bo'yicha" })} />
          <Tile icon={I.Trophy} value={pct(share(dist[4] + dist[5]), 0)} label={t({ ru: "Качество знаний", uz: "Bilim sifati" })} hint={t({ ru: "доля четвёрок и пятёрок", uz: "4 va 5 baholar ulushi" })} />
          <Tile icon={I.Alert} tone={share(dist[2]) > 5 ? "warn" : "muted"} value={pct(share(dist[2]))} label={t({ ru: "Доля двоек", uz: "2 baholar ulushi" })} />
          <Tile icon={I.Users} tone={studs.filter((s) => s.risk.length).length ? "warn" : "good"} value={studs.filter((s) => s.risk.length).length} label={t({ ru: "В зоне риска", uz: "Xavf zonasida" })} href={withQuery(`${root}/students`, { risk: "1", class: classId })} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card card-pad min-w-0">
            <CardHead icon={I.Chart} title={t({ ru: "Распределение оценок", uz: "Baholar taqsimoti" })} />
            <Columns
              label={t({ ru: "Распределение оценок", uz: "Baholar taqsimoti" })}
              height={170}
              items={([5, 4, 3, 2] as const).map((v) => ({ key: String(v), label: t({ ru: `оценка ${v}`, uz: `${v} baho` }), value: dist[v], sub: pct(share(dist[v]), 0) }))}
              format={(v) => v.toLocaleString("ru-RU")}
            />
            <p className="mb-0 mt-3 text-[12.5px] text-muted">{t({ ru: `Всего оценок за четверть: ${n.toLocaleString("ru-RU")}`, uz: `Chorakdagi jami baholar: ${n.toLocaleString("ru-RU")}` })}</p>
          </section>
          <section className="card card-pad min-w-0">
            <CardHead icon={I.Activity} title={t({ ru: "Динамика по четвертям", uz: "Choraklar dinamikasi" })} />
            <PairColumns
              label={t({ ru: "Средний балл параллелей по четвертям", uz: "Parallellarning choraklar bo'yicha o'rtacha bahosi" })}
              min={2}
              max={5}
              groups={dyn.map((g) => ({ key: String(g.grade), label: t({ ru: `${g.grade} кл.`, uz: `${g.grade}-sinf` }), a: cur > 1 ? g.values[cur - 2] : null, b: g.values[cur - 1] }))}
              names={[t({ ru: `${cur - 1}-я четверть`, uz: `${cur - 1}-chorak` }), t({ ru: `${cur}-я четверть`, uz: `${cur}-chorak` })]}
              format={(v) => num(v, 1)}
            />
            <p className="mb-0 mt-2 text-[12.5px] text-muted">{t({ ru: "Шкала от 2 до 5. Текущая четверть ещё идёт.", uz: "Shkala 2 dan 5 gacha. Joriy chorak davom etmoqda." })}</p>
          </section>
          <section className="card card-pad min-w-0">
            <CardHead icon={I.Layers} title={t({ ru: "Средний балл по классам", uz: "Sinflar bo'yicha o'rtacha baho" })} />
            <Bars label={t({ ru: "Средний балл по классам", uz: "Sinflar bo'yicha o'rtacha baho" })} max={5} items={rows.map((c) => ({ key: c.id, label: <Link href={withQuery(self, { tab: "academic", class: c.id })} className="hover:underline">{t(c.name)}</Link>, value: c.avg, tone: c.avg != null && c.avg < 3.5 ? ("warn" as const) : ("pri" as const) }))} format={(v) => num(v)} />
          </section>
          <section className="card card-pad min-w-0">
            <CardHead icon={I.Book} title={t({ ru: "Средний балл по предметам", uz: "Fanlar bo'yicha o'rtacha baho" })} />
            <Bars label={t({ ru: "Средний балл по предметам", uz: "Fanlar bo'yicha o'rtacha baho" })} max={5} items={subj.map((x) => ({ key: x.subjectId, label: t(dir.subjects[x.subjectId].name), value: x.avg }))} format={(v) => num(v)} />
            <p className="mb-0 mt-3 text-[12.5px] text-muted">{t({ ru: "По всей школе, взвешено по числу учеников.", uz: "Butun maktab bo'yicha, o'quvchilar soniga ko'ra." })}</p>
          </section>
        </div>
      </>
    );
  }
}
