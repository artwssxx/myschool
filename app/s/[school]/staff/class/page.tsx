import type { Metadata } from "next";
import Link from "next/link";
import ClassRoster from "@/components/staff/ClassRoster";
import { MarkBadge, PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { average, fmtAvg, lessonsOn, quarterGrade } from "@/lib/data";
import { plural, tr, type L } from "@/lib/i18n";
import { classStats, defaultHead, parentContact, progressTable, studentPhone, telegramLinked } from "@/lib/staff/classroom";
import { meId } from "@/lib/staff/schedule";

// Мой класс (классный руководитель): ученики с флагами (много пропусков, падение среднего, открытые
// отработки), староста, Telegram; таблица успеваемости ученики × предметы за четверть.
// Вкладка — ?tab=students|progress, четверть — ?q=, карточка ученика — ?student=<id>.

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Мой класс", uz: "Mening sinfim" }) };
}

type Search = Promise<{ tab?: string; q?: string; student?: string }>;

export default async function StaffClass({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const me = meId(data);
  const cls = data.classGroup;
  const summary = data.classes.find((c) => c.id === cls.id);
  const tab = sp.tab === "progress" ? "progress" : "students";
  const started = data.quarters.filter((q) => q.start <= data.today);
  const quarter = started.find((q) => String(q.n) === sp.q) ?? started.find((q) => q.n === data.currentQuarter) ?? started.at(-1) ?? data.quarters[0];
  const current = data.quarters.find((q) => q.n === data.currentQuarter) ?? quarter;

  const stats = classStats(cls.students, data.marks, data.attendance, { today: data.today, quarterStart: current.start, lessonsPerDay: (d) => lessonsOn(data, d).length });
  const tg = telegramLinked(cls.students, summary?.linkedTelegram ?? Math.round(cls.students.length * 0.7), cls.id);
  const subjects = data.subjects.filter((s) => data.timetable.some((l) => l.subjectId === s.id));
  const avgAll = average(data.marks.filter((m) => m.quarter === current.n));
  const href = (o: { tab?: string; q?: number }) => {
    const p = new URLSearchParams();
    const tb = o.tab ?? tab;
    if (tb !== "students") p.set("tab", tb);
    if (o.q && o.q !== current.n) p.set("q", String(o.q));
    const s = p.toString();
    return `${base}/staff/class${s ? `?${s}` : ""}`;
  };

  const tiles: { v: string; l: L; tone?: string }[] = [
    { v: String(cls.students.length), l: { ru: plural(cls.students.length, "ученик", "ученика", "учеников"), uz: "o'quvchi" } },
    { v: fmtAvg(avgAll), l: { ru: "средний балл", uz: "o'rtacha baho" }, tone: "text-pri-text" },
    { v: summary ? `${String(summary.attendance).replace(".", ",")}%` : "—", l: { ru: "посещаемость", uz: "davomat" } },
    { v: `${tg.size}/${cls.students.length}`, l: { ru: "в Telegram", uz: "Telegramda" } },
  ];

  return (
    <>
      <PageTitle>
        {t({ ru: "Мой класс", uz: "Mening sinfim" })} · {tr(lang, cls.name)}
      </PageTitle>

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {tiles.map((x) => (
          <div key={x.l.ru} className="card px-3 py-2.5 sm:px-4 sm:py-3">
            <div className={`h-display text-[22px] tabular-nums sm:text-[26px] ${x.tone ?? "text-ink"}`}>{x.v}</div>
            <div className="text-[12px] font-semibold text-muted sm:text-[12.5px]">{t(x.l)}</div>
          </div>
        ))}
      </div>

      <nav className="tabs-row mb-4" aria-label={t({ ru: "Разделы класса", uz: "Sinf bo'limlari" })}>
        <Link href={href({ tab: "students" })} aria-current={tab === "students" ? "page" : undefined} className="tab" scroll={false}>
          {t({ ru: "Ученики", uz: "O'quvchilar" })}
        </Link>
        <Link href={href({ tab: "progress", q: quarter.n })} aria-current={tab === "progress" ? "page" : undefined} className="tab" scroll={false}>
          {t({ ru: "Успеваемость", uz: "O'zlashtirish" })}
        </Link>
      </nav>

      {tab === "students" ? (
        <ClassRoster
          stats={stats.map((s) => ({ ...s, telegram: tg.has(s.student.id) }))}
          defaultHeadId={defaultHead(stats)}
          workOffsSeed={data.workOffs.filter((w) => cls.students.some((s) => s.id === w.studentId))}
          contacts={Object.fromEntries(cls.students.map((s) => [s.id, { parent: parentContact(data, s), phone: studentPhone(s), parentId: data.parent.childIds.includes(s.id) ? data.parent.id : undefined }]))}
          selected={sp.student ?? null}
          isMine={cls.homeroomTeacherId === me}
        />
      ) : (
        <ProgressTable lang={lang} quarters={started.map((q) => ({ n: q.n, href: href({ tab: "progress", q: q.n }) }))} quarter={quarter.n} base={base} data={data} subjects={subjects} />
      )}
    </>
  );
}

function ProgressTable({
  lang,
  quarters,
  quarter,
  base,
  data,
  subjects,
}: {
  lang: "ru" | "uz";
  quarters: { n: number; href: string }[];
  quarter: number;
  base: string;
  data: Awaited<ReturnType<typeof schoolCtx>>["data"];
  subjects: { id: string; name: L; short: L; color: string }[];
}) {
  const t = (s: L) => tr(lang, s);
  const students = data.classGroup.students;
  const table = progressTable(
    students,
    subjects.map((s) => s.id),
    data.marks,
    quarter,
  );
  const tone = (g: number | null) => (g === 5 ? "text-good" : g === 4 ? "text-pri-text" : g === 3 ? "text-warn" : g === 2 ? "font-extrabold text-bad" : "text-muted");
  const overall = (id: string) => average(data.marks.filter((m) => m.studentId === id && m.quarter === quarter));
  const sorted = [...students].sort((a, b) => a.lastName.localeCompare(b.lastName));
  const twos = sorted.filter((s) => Object.values(table[s.id]).some((c) => c.grade === 2)).length;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="tabs-row" aria-label={t({ ru: "Четверть", uz: "Chorak" })}>
          {quarters.map((q) => (
            <Link key={q.n} href={q.href} aria-current={q.n === quarter ? "page" : undefined} className="tab min-w-[46px] text-center tabular-nums" scroll={false}>
              {q.n}
            </Link>
          ))}
        </nav>
        <p className="text-[13.5px] text-muted">
          {t({ ru: "Средний балл и прогноз четвертной", uz: "O'rtacha baho va chorak bahosi prognozi" })}
          {twos > 0 ? ` · ${t({ ru: `выходят на «2»: ${twos}`, uz: `«2» ga chiqmoqda: ${twos}` })}` : ""}
        </p>
      </div>
      <div className="card overflow-hidden">
        <div className="max-h-[72dvh] overflow-auto">
          <table className="border-separate border-spacing-0 text-[13px]">
            <caption className="sr-only">{t({ ru: "Успеваемость класса", uz: "Sinf o'zlashtirishi" })}</caption>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 top-0 z-30 border-b border-r border-line bg-surface px-3 py-2 text-left text-[12px] font-bold uppercase tracking-wider text-muted">
                  {t({ ru: "Ученик", uz: "O'quvchi" })}
                </th>
                {subjects.map((s) => (
                  <th key={s.id} scope="col" className="sticky top-0 z-20 border-b border-line bg-surface px-1.5 py-2 align-bottom" title={tr(lang, s.name)}>
                    <span className="flex flex-col items-center gap-1">
                      <span className="h-2 w-2 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                      <span className="max-w-[72px] truncate text-[11.5px] font-bold text-ink-2">{tr(lang, s.short)}</span>
                    </span>
                  </th>
                ))}
                <th scope="col" className="sticky top-0 z-20 border-b border-l border-line bg-surface px-3 py-2 text-[11.5px] font-bold uppercase tracking-wide text-muted">
                  {t({ ru: "Итог", uz: "Jami" })}
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((st) => {
                const o = overall(st.id);
                return (
                  <tr key={st.id} className="group">
                    <th scope="row" className="sticky left-0 z-10 border-b border-r border-line bg-surface px-3 py-1.5 text-left font-semibold group-hover:bg-surface-2">
                      <Link href={`${base}/staff/class?student=${encodeURIComponent(st.id)}`} className="block max-w-[140px] truncate hover:underline sm:max-w-[220px]">
                        {st.lastName} {st.firstName}
                      </Link>
                    </th>
                    {subjects.map((s) => {
                      const c = table[st.id][s.id];
                      return (
                        <td key={s.id} className={`border-b border-line px-1.5 py-1.5 text-center tabular-nums group-hover:bg-surface-2 ${tone(c.grade)}`} title={c.n ? `${tr(lang, s.name)}: ${fmtAvg(c.avg)} (${c.n})` : undefined}>
                          {c.n ? fmtAvg(c.avg) : "—"}
                        </td>
                      );
                    })}
                    <td className="border-b border-l border-line px-3 py-1.5 text-center group-hover:bg-surface-2">{o ? <MarkBadge value={quarterGrade(o) ?? 2} size="sm" /> : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
