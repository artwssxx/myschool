import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import { Empty, LinkTabs, PageTitle, SubjectIcon } from "@/components/ui";
import { daysBetween, fmtDayWd, one, type SearchParams } from "@/components/student/format";
import HomeworkToggle from "@/components/student/HomeworkToggle";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { subjectById, type Homework, type SchoolData } from "@/lib/data";
import { plural, tr, type L, type Lang } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Домашние задания", uz: "Uy vazifalari" }) };
}

export default async function HomeworkPage({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const today = data.today;
  const path = `${base}/app/homework`;
  const tab = one(sp.tab) === "past" ? "past" : "current";

  // Ученик видит только уже заданное.
  const order = new Map(data.subjects.map((s, i) => [s.id, i]));
  const given = data.homework.filter((h) => h.assigned <= today);
  const current = given.filter((h) => h.due >= today).sort((a, b) => a.due.localeCompare(b.due) || order.get(a.subjectId)! - order.get(b.subjectId)!);
  const past = given.filter((h) => h.due < today).sort((a, b) => b.due.localeCompare(a.due) || order.get(a.subjectId)! - order.get(b.subjectId)!);
  const overdue = past.filter((h) => !h.done).length;
  const list = tab === "past" ? past : current;

  const groups = new Map<string, Homework[]>();
  for (const h of list) {
    const g = groups.get(h.due);
    if (g) g.push(h);
    else groups.set(h.due, [h]);
  }

  return (
    <>
      <PageTitle>{t({ ru: "Домашние задания", uz: "Uy vazifalari" })}</PageTitle>
      <LinkTabs
        items={[
          { href: path, label: `${t({ ru: "Актуальные", uz: "Joriy" })} · ${current.length}`, on: tab === "current" },
          { href: `${path}?tab=past`, label: `${t({ ru: "Прошедшие", uz: "O'tgan" })} · ${past.length}`, on: tab === "past" },
        ]}
      />

      {tab === "current" && overdue > 0 && (
        <Link href={`${path}?tab=past`} className="mb-5 flex min-h-11 items-center gap-3 rounded-card bg-bad-soft px-4 py-3 text-[14px] font-semibold text-bad">
          <I.Alert size={18} />
          <span className="min-w-0 flex-1">
            {t({ ru: `${overdue} ${plural(overdue, "задание просрочено", "задания просрочены", "заданий просрочено")} — их ещё можно сдать`, uz: `${overdue} ta vazifaning muddati o'tgan — ularni hali topshirsa bo'ladi` })}
          </span>
          <I.ChevronRight size={18} />
        </Link>
      )}

      {groups.size ? (
        <div className="flex flex-col gap-6">
          {[...groups].map(([due, items]) => (
            <section key={due}>
              <h2 className="mb-2 flex flex-wrap items-baseline gap-x-2 px-1">
                <span className="text-[16px] font-bold text-ink">{groupTitle(lang, today, due)}</span>
                {daysBetween(today, due) <= 1 && daysBetween(today, due) >= 0 && <span className="text-[14px] font-semibold text-muted">{fmtDayWd(lang, due)}</span>}
                <span className="ml-auto text-[13px] text-muted">
                  {t({ ru: `${items.length} ${plural(items.length, "задание", "задания", "заданий")}`, uz: `${items.length} ta vazifa` })}
                </span>
              </h2>
              <ul className="card divide-y divide-line">
                {items.map((h) => (
                  <Item key={h.id} h={h} data={data} lang={lang} today={today} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <section className="card card-pad">
          <Empty>
            {tab === "past"
              ? t({ ru: "Прошедших заданий пока нет", uz: "O'tgan vazifalar hozircha yo'q" })
              : t({ ru: "Актуальных заданий нет — можно отдохнуть", uz: "Joriy vazifalar yo'q — dam olsangiz bo'ladi" })}
          </Empty>
        </section>
      )}

      <p className="mt-5 flex items-start gap-2 px-1 text-[13px] text-muted">
        <span className="mt-0.5 flex-none"><I.Info size={15} /></span>
        {t({ ru: "Нажмите на статус, чтобы отметить задание сделанным. Отметка пока сохраняется только на этом устройстве.", uz: "Vazifani bajarildi deb belgilash uchun holatni bosing. Belgi hozircha faqat shu qurilmada saqlanadi." })}
      </p>
    </>
  );
}

function groupTitle(lang: Lang, today: string, due: string): string {
  const n = daysBetween(today, due);
  if (n === 0) return tr(lang, { ru: "Сегодня", uz: "Bugun" });
  if (n === 1) return tr(lang, { ru: "Завтра", uz: "Ertaga" });
  return fmtDayWd(lang, due);
}

function Item({ h, data, lang, today }: { h: Homework; data: SchoolData; lang: Lang; today: string }) {
  const t = (s: L) => tr(lang, s);
  const s = subjectById(data, h.subjectId);
  return (
    <li className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 gap-y-2.5 px-4 py-4 sm:grid-cols-[40px_minmax(0,1fr)_auto] sm:px-5">
      <SubjectIcon subject={s} size={40} />
      <div className="min-w-0">
        <div className="text-[15px] font-bold text-ink">{t(s.name)}</div>
        <p className="mt-0.5 text-[15px] text-ink-2">{t(h.text)}</p>
        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-muted">
          <span>{t({ ru: "Задано", uz: "Berilgan" })}: {fmtDayWd(lang, h.assigned, true)}</span>
          <span>{t({ ru: "Срок", uz: "Muddat" })}: {fmtDayWd(lang, h.due, true)}</span>
        </div>
      </div>
      <div className="col-start-2 sm:col-start-3 sm:row-start-1 sm:self-center">
        <HomeworkToggle id={h.id} done={h.done} overdue={h.due < today} />
      </div>
    </li>
  );
}
