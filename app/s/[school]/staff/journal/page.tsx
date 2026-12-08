import type { Metadata } from "next";
import Link from "next/link";
import JournalBoard, { type JournalView } from "@/components/staff/JournalBoard";
import SelectNav from "@/components/staff/SelectNav";
import { PageTitle, SubjectDot } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { teacherName } from "@/lib/data";
import { fmtDay, tr } from "@/lib/i18n";
import { buildJournal } from "@/lib/journal";
import { isMainClass } from "@/lib/staff/records";
import { meId, taughtClasses } from "@/lib/staff/schedule";

// Журнал учителя: класс (?class=), предмет (?subject=), четверть (?q=) и вид (?view=grid|cards) — в адресе.
// В своём классе классный руководитель видит все предметы (чужие — только просмотр), в других — свои.

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Журнал", uz: "Jurnal" }) };
}

type Search = Promise<{ class?: string; subject?: string; q?: string; view?: string }>;

export default async function StaffJournal({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  const me = meId(data);

  const classes = taughtClasses(data, me);
  const cls = classes.find((c) => c.id === sp.class) ?? classes[0];
  const main = isMainClass(data, cls.id);

  // Предметы: в классе демо-ученика — все предметы расписания (мои первыми), в других — мои.
  const classSubjects = main ? data.subjects.filter((s) => data.timetable.some((l) => l.subjectId === s.id)) : data.subjects.filter((s) => cls.subjectIds.includes(s.id));
  const mine = classSubjects.filter((s) => cls.subjectIds.includes(s.id));
  const others = classSubjects.filter((s) => !cls.subjectIds.includes(s.id));
  const subjects = [...mine, ...others];
  const subject = subjects.find((s) => s.id === sp.subject) ?? subjects[0];
  const isMine = cls.subjectIds.includes(subject.id);

  const started = data.quarters.filter((q) => q.start <= data.today);
  const quarter = started.find((q) => String(q.n) === sp.q)?.n ?? started.find((q) => q.n === data.currentQuarter)?.n ?? started.at(-1)?.n ?? data.currentQuarter;
  const qInfo = data.quarters.find((q) => q.n === quarter)!;
  const view: JournalView = sp.view === "grid" || sp.view === "cards" ? sp.view : "auto";

  const journal = buildJournal(data, subject.id, quarter, cls.id);
  const href = (o: { classId?: string; subjectId?: string; q?: number; view?: JournalView }) => {
    const p = new URLSearchParams({ class: o.classId ?? cls.id, subject: o.subjectId ?? subject.id, q: String(o.q ?? quarter) });
    const v = o.view ?? view;
    if (v !== "auto") p.set("view", v);
    return `${base}/staff/journal?${p}`;
  };
  // При смене класса предмет выбирается заново (первый мой предмет в классе).
  const classHref = (id: string) => {
    const c = classes.find((x) => x.id === id)!;
    const keep = c.subjectIds.includes(subject.id) || (isMainClass(data, id) && data.timetable.some((l) => l.subjectId === subject.id));
    return href({ classId: id, subjectId: keep ? subject.id : (c.subjectIds[0] ?? subject.id) });
  };
  const option = (s: (typeof subjects)[number]) => ({ value: href({ subjectId: s.id }), label: tr(lang, s.name) });
  const className = tr(lang, cls.name);

  return (
    <>
      <PageTitle>{t({ ru: "Журнал", uz: "Jurnal" })}</PageTitle>

      <div className="card card-pad mb-4 grid grid-cols-2 items-end gap-x-3 gap-y-3 lg:grid-cols-[minmax(150px,200px)_minmax(200px,300px)_auto_1fr] lg:gap-x-5">
        <SelectNav
          label={t({ ru: "Класс", uz: "Sinf" })}
          value={classHref(cls.id)}
          groups={[{ options: classes.map((c) => ({ value: classHref(c.id), label: c.homeroom ? `${tr(lang, c.name)} ${t({ ru: "(мой)", uz: "(sinfim)" })}` : tr(lang, c.name) })) }]}
        />
        <SelectNav
          label={t({ ru: "Предмет", uz: "Fan" })}
          value={href({})}
          groups={
            mine.length && others.length
              ? [
                  { label: t({ ru: "Мои предметы", uz: "Mening fanlarim" }), options: mine.map(option) },
                  { label: t({ ru: "Другие предметы класса", uz: "Sinfning boshqa fanlari" }), options: others.map(option) },
                ]
              : [{ options: subjects.map(option) }]
          }
        />
        <div className="col-span-2 grid gap-1.5 lg:col-span-1">
          <span className="text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Четверть", uz: "Chorak" })}</span>
          <nav className="tabs-row" aria-label={t({ ru: "Четверть", uz: "Chorak" })}>
            {started.map((q) => (
              <Link key={q.n} href={href({ q: q.n })} aria-current={q.n === quarter ? "page" : undefined} className="tab min-h-[42px] min-w-[46px] text-center tabular-nums" scroll={false}>
                {q.n}
              </Link>
            ))}
          </nav>
        </div>
        <div className="col-span-2 min-w-0 text-[14px] lg:col-span-1 lg:text-right">
          <div className="flex items-center gap-2 font-bold lg:justify-end">
            <SubjectDot subject={subject} label={`${tr(lang, subject.name)} · ${className}`} />
          </div>
          <div className="mt-0.5 truncate text-muted">
            {teacherName(data, isMine ? me : subject.teacherId)} · {fmtDay(lang, qInfo.start)} — {fmtDay(lang, qInfo.end)}
          </div>
          {!isMine && <div className="mt-0.5 text-[12.5px] font-semibold text-muted">{t({ ru: "Предмет коллеги — только просмотр", uz: "Hamkasb fani — faqat ko'rish" })}</div>}
        </div>
      </div>

      <JournalBoard
        journal={journal}
        subjectName={tr(lang, subject.name)}
        className={className}
        fileName={`journal-${cls.id}-${subject.id}-q${quarter}.csv`}
        excusesSeed={main ? data.excuses : []}
        today={data.today}
        mine={isMine}
        view={view}
        viewHrefs={{ grid: href({ view: "grid" }), cards: href({ view: "cards" }) }}
      />
    </>
  );
}
