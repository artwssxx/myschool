import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import { EmptyNote } from "@/components/staff/bits";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { addDays, average, fmtAvg } from "@/lib/data";
import { plural, tr, type L } from "@/lib/i18n";
import { classRecords } from "@/lib/staff/records";
import { meId, taughtClasses } from "@/lib/staff/schedule";

// Ученики моих классов: поиск по имени (?q=) и класс (?class=). Карточка ученика — /staff/students/<id>.

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Ученики", uz: "O'quvchilar" }) };
}

type Search = Promise<{ q?: string; class?: string }>;

/** Без учёта регистра и апострофов узбекской латиницы. */
function norm(s: string): string {
  return s.toLowerCase().replace(/[ʻʼ’‘`']/g, "").replace(/ё/g, "е").trim();
}

export default async function StaffStudents({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const me = meId(data);
  const classes = taughtClasses(data, me);
  const cls = classes.find((c) => c.id === sp.class) ?? null;
  const q = (sp.q ?? "").slice(0, 60);
  const nq = norm(q);
  const quarter = data.quarters.find((x) => x.n === data.currentQuarter) ?? data.quarters[0];
  const since = addDays(data.today, -29);

  const rows = (cls ? [cls] : classes).flatMap((c) => {
    const rec = classRecords(data, c.id, me);
    const mine = new Set(c.subjectIds);
    return c.students
      .filter((s) => !nq || norm(`${s.lastName} ${s.firstName}`).includes(nq) || norm(`${s.firstName} ${s.lastName}`).includes(nq))
      .map((s) => {
        const marks = rec.marks.filter((m) => m.studentId === s.id && mine.has(m.subjectId) && m.date >= quarter.start);
        const abs = rec.attendance.filter((a) => a.studentId === s.id && mine.has(a.subjectId) && a.date >= since && (a.status === "absent" || a.status === "excused")).length;
        return { s, c, avg: average(marks), abs };
      });
  });

  const href = (o: { cls?: string | null }) => {
    const p = new URLSearchParams();
    const c = o.cls === undefined ? cls?.id : o.cls;
    if (c) p.set("class", c);
    if (q) p.set("q", q);
    const s = p.toString();
    return `${base}/staff/students${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageTitle>{t({ ru: "Ученики", uz: "O'quvchilar" })}</PageTitle>

      <form action={`${base}/staff/students`} method="get" className="card card-pad mb-4 grid gap-3" role="search">
        {cls && <input type="hidden" name="class" value={cls.id} />}
        <label className="grid gap-1.5 text-[12.5px] font-bold uppercase tracking-wider text-muted">
          {t({ ru: "Поиск по имени", uz: "Ism bo'yicha qidirish" })}
          <span className="flex gap-2">
            <input type="search" name="q" defaultValue={q} className="field min-w-0 flex-1 text-[15px] font-semibold normal-case tracking-normal text-ink" placeholder={t({ ru: "Фамилия или имя", uz: "Familiya yoki ism" })} autoComplete="off" />
            <button type="submit" className="btn btn-pri flex-none" aria-label={t({ ru: "Найти", uz: "Topish" })}>
              <I.Search size={18} />
              <span className="max-sm:sr-only">{t({ ru: "Найти", uz: "Topish" })}</span>
            </button>
          </span>
        </label>
        <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap" aria-label={t({ ru: "Класс", uz: "Sinf" })}>
          {[null, ...classes].map((c) => {
            const on = (cls?.id ?? null) === (c?.id ?? null);
            return (
              <Link
                key={c?.id ?? "all"}
                href={href({ cls: c?.id ?? null })}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-10 flex-none items-center rounded-full border px-4 text-[14px] font-bold ${on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink-2 hover:bg-surface-2"}`}
              >
                {c ? tr(lang, c.name) : t({ ru: "Все классы", uz: "Barcha sinflar" })}
              </Link>
            );
          })}
        </nav>
      </form>

      <p className="mb-2 text-[13.5px] font-semibold text-muted">
        {t({ ru: `${rows.length} ${plural(rows.length, "ученик", "ученика", "учеников")}`, uz: `${rows.length} ta o'quvchi` })}
        {q ? ` · «${q}»` : ""} · {t({ ru: "средний и пропуски — по моим предметам", uz: "o'rtacha baho va qoldirishlar — mening fanlarim bo'yicha" })}
      </p>

      {rows.length === 0 ? (
        <div className="card card-pad">
          <EmptyNote icon={I.Search} title={t({ ru: "Никого не нашли", uz: "Hech kim topilmadi" })}>
            {t({ ru: "Проверьте написание или выберите другой класс.", uz: "Yozilishini tekshiring yoki boshqa sinfni tanlang." })}
          </EmptyNote>
        </div>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {rows.map(({ s, c, avg, abs }) => (
            <li key={s.id}>
              <Link href={`${base}/staff/students/${encodeURIComponent(s.id)}`} className="flex min-h-14 items-center gap-3 px-4 py-2.5 hover:bg-surface-2 sm:px-5">
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-pri-soft text-[13px] font-extrabold text-pri-text">
                  {s.lastName[0]}
                  {s.firstName[0]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold">
                    {s.lastName} {s.firstName}
                  </span>
                  <span className="block text-[12.5px] text-muted">
                    {tr(lang, c.name)}
                    {c.homeroom ? ` · ${t({ ru: "мой класс", uz: "mening sinfim" })}` : ""}
                  </span>
                </span>
                <span className="flex-none text-right">
                  <span className="block text-[15px] font-extrabold tabular-nums">{fmtAvg(avg)}</span>
                  <span className={`block text-[12px] ${abs >= 4 ? "font-bold text-bad" : "text-muted"}`}>{t({ ru: `пропусков: ${abs}`, uz: `qoldirgan: ${abs}` })}</span>
                </span>
                <span className="flex-none text-muted">
                  <I.ChevronRight size={18} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
