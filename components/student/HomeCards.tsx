"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import ConnectTelegram from "@/components/telegram/ConnectTelegram";
import { Empty, SubjectIcon } from "@/components/ui";
import type { Excuse, Homework, Subject, Submission, WorkOff } from "@/lib/data/helpers";
import { useDemoState } from "@/lib/demo-store";
import { plural } from "@/lib/i18n";
import { homeworkBuckets, isDone, isOverdueWorkOff } from "@/lib/student/homework";
import { Chip } from "./bits";
import { useClassHomework, useHomeworkDone, useMyExcuses, useMySubmissions, useMyWorkOffs } from "./demo";
import { daysBetween, fmtDayWd, relDays } from "./format";

// Карточки главной, которые зависят от действий ученика и учителей в демо-хранилище.

interface Common {
  studentId: string;
  classId: string;
  today: string;
  /** Следующий учебный день (для «домашки на завтра»). */
  nextDay: string;
  homework: Homework[];
  workOffs: WorkOff[];
  excuses: Excuse[];
  submissions: Submission[];
  subjects: Subject[];
  links: { homework?: string; workoffs?: string; excuses?: string };
}

type Item = { key: string; tone: "bad" | "warn" | "pri"; icon: (p: { size?: number }) => React.ReactNode; title: string; sub: string; href?: string };

/** «Требует внимания»: открытые отработки, домашка на завтра, справка на рассмотрении, работа на доработке. */
export function AttentionCard(p: Common) {
  const t = useT();
  const { lang } = useSchool();
  const hw = useClassHomework(p.classId, p.homework);
  const wo = useMyWorkOffs(p.studentId, p.workOffs);
  const ex = useMyExcuses(p.studentId, p.excuses);
  const subs = useMySubmissions(p.studentId, p.submissions);
  const [done] = useHomeworkDone();
  const subj = (id: string) => p.subjects.find((s) => s.id === id);

  const items: Item[] = [];
  const open = wo.items.filter((w) => w.status === "open");
  if (open.length && p.links.workoffs) {
    const late = open.filter((w) => isOverdueWorkOff(w, p.today)).length;
    const first = [...open].sort((a, b) => a.due.localeCompare(b.due))[0];
    items.push({
      key: "wo",
      tone: late ? "bad" : "warn",
      icon: I.Repeat,
      title: t({ ru: `${open.length} ${plural(open.length, "открытая отработка", "открытые отработки", "открытых отработок")}`, uz: `${open.length} ta ochiq qayta topshirish` }),
      sub: late
        ? t({ ru: `${late} просрочено — сдайте как можно скорее`, uz: `${late} tasining muddati o'tgan — imkon qadar tezroq topshiring` })
        : `${subj(first.subjectId) ? t(subj(first.subjectId)!.name) : ""} · ${t({ ru: "срок", uz: "muddat" })} ${relDays(lang, daysBetween(p.today, first.due)).toLowerCase()}`,
      href: p.links.workoffs,
    });
  }
  if (p.links.homework) {
    const forNext = hw.items.filter((h) => h.assigned <= p.today && h.due === p.nextDay && !isDone(h, done));
    if (forNext.length) {
      const n = daysBetween(p.today, p.nextDay);
      items.push({
        key: "hw",
        tone: "warn",
        icon: I.Pencil,
        title: t({ ru: `${n === 1 ? "На завтра" : `На ${fmtDayWd("ru", p.nextDay, true)}`}: ${forNext.length} ${plural(forNext.length, "задание", "задания", "заданий")}`, uz: `${n === 1 ? "Ertaga" : fmtDayWd("uz", p.nextDay, true)}: ${forNext.length} ta vazifa` }),
        sub: forNext.map((h) => (subj(h.subjectId) ? t(subj(h.subjectId)!.short) : "")).filter(Boolean).join(", "),
        href: `${p.links.homework}?tab=dates&day=${p.nextDay}`,
      });
    }
    const overdue = homeworkBuckets({ homework: hw.items, workOffs: [], today: p.today, done }).overdue.length;
    if (overdue)
      items.push({
        key: "late",
        tone: "bad",
        icon: I.Alert,
        title: t({ ru: `${overdue} ${plural(overdue, "задание просрочено", "задания просрочены", "заданий просрочено")}`, uz: `${overdue} ta vazifaning muddati o'tgan` }),
        sub: t({ ru: "Их ещё можно сдать", uz: "Ularni hali topshirsa bo'ladi" }),
        href: p.links.homework,
      });
    const returned = subs.items.filter((s) => s.status === "returned");
    if (returned.length) {
      const h = hw.items.find((x) => x.id === returned[0].homeworkId);
      items.push({
        key: "ret",
        tone: "warn",
        icon: I.Repeat,
        title: t({ ru: `Вернули на доработку: ${returned.length}`, uz: `Qayta ishlashga qaytarildi: ${returned.length}` }),
        sub: returned[0].comment ?? (h && subj(h.subjectId) ? t(subj(h.subjectId)!.name) : ""),
        href: p.links.homework,
      });
    }
  }
  const pending = ex.items.filter((e) => e.status === "pending");
  if (pending.length && p.links.excuses)
    items.push({
      key: "ex",
      tone: "pri",
      icon: I.FileText,
      title: t({ ru: `Справка на рассмотрении${pending.length > 1 ? `: ${pending.length}` : ""}`, uz: `Ariza ko'rib chiqilmoqda${pending.length > 1 ? `: ${pending.length}` : ""}` }),
      sub: t({ ru: "Решение примет классный руководитель", uz: "Qarorni sinf rahbari qabul qiladi" }),
      href: p.links.excuses,
    });
  const rejected = ex.items.filter((e) => e.status === "rejected" && e.from >= p.today);
  if (rejected.length && p.links.excuses)
    items.push({ key: "exr", tone: "bad", icon: I.FileText, title: t({ ru: "Справку отклонили", uz: "Ariza rad etildi" }), sub: rejected[0].decisionComment ?? "", href: p.links.excuses });

  const toneCls = { bad: "bg-bad-soft text-bad", warn: "bg-warn-soft text-warn", pri: "bg-pri-soft text-pri-text" };
  return (
    <section className="card card-pad">
      <div className="mb-2 flex items-center gap-2 text-[14px] font-bold text-ink-2">
        <span className="text-muted"><I.Alert size={17} /></span>
        {t({ ru: "Требует внимания", uz: "E'tibor talab qiladi" })}
        {items.length > 0 && <Chip tone="warn">{items.length}</Chip>}
      </div>
      {items.length ? (
        <ul className="flex flex-col divide-y divide-line">
          {items.map((it) => {
            const body = (
              <>
                <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-chip ${toneCls[it.tone]}`}>
                  <it.icon size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-bold text-ink">{it.title}</span>
                  {it.sub && <span className="block truncate text-[13px] text-muted">{it.sub}</span>}
                </span>
                {it.href && <span className="flex-none text-muted"><I.ChevronRight size={16} /></span>}
              </>
            );
            return (
              <li key={it.key}>
                {it.href ? (
                  <Link href={it.href} className="flex min-h-12 items-center gap-3 py-2.5 hover:opacity-85">{body}</Link>
                ) : (
                  <div className="flex min-h-12 items-center gap-3 py-2.5">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>{t({ ru: "Всё в порядке: долгов и срочных дел нет", uz: "Hammasi joyida: qarzlar va shoshilinch ishlar yo'q" })}</Empty>
      )}
    </section>
  );
}

/** Домашние задания на главной: несделанные по сроку, с учётом отметок ученика и новых заданий учителей. */
export function HomeworkMini({ classId, today, homework, subjects, href }: { classId: string; today: string; homework: Homework[]; subjects: Subject[]; href: string }) {
  const t = useT();
  const { lang } = useSchool();
  const hw = useClassHomework(classId, homework);
  const [done] = useHomeworkDone();
  const b = homeworkBuckets({ homework: hw.items, workOffs: [], today, done, subjectOrder: subjects.map((s) => s.id) });
  const todo = [...b.upcoming, ...b.later];
  const n = todo.length;
  return (
    <section className="card card-pad flex flex-col">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[14px] font-bold text-ink-2">
          <span className="text-muted"><I.Pencil size={17} /></span>
          {t({ ru: "Домашние задания", uz: "Uy vazifalari" })}
        </div>
        <Link href={href} className="flex items-center gap-0.5 text-[13px] font-semibold text-muted hover:text-ink">
          {t({ ru: "Все", uz: "Barchasi" })}
          <I.ChevronRight size={15} />
        </Link>
      </div>
      {n ? (
        <>
          <div className="mb-2 flex items-baseline gap-2">
            <span className="h-display text-[30px] tabular-nums">{n}</span>
            <span className="text-[14px] font-semibold text-muted">{t({ ru: plural(n, "задание не сделано", "задания не сделаны", "заданий не сделано"), uz: "ta vazifa bajarilmagan" })}</span>
          </div>
          <ul className="flex flex-col divide-y divide-line">
            {todo.slice(0, 4).map((h) => {
              const s = subjects.find((x) => x.id === h.subjectId);
              const d = daysBetween(today, h.due);
              return (
                <li key={h.id} className="flex items-center gap-3 py-2.5">
                  {s && <SubjectIcon subject={s} size={32} />}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold text-ink">{s ? t(s.name) : h.subjectId}</div>
                    <div className="truncate text-[13px] text-muted">{t(h.text)}</div>
                  </div>
                  <Chip tone={d <= 1 ? "warn" : "muted"}>{d <= 1 ? relDays(lang, d) : fmtDayWd(lang, h.due, true)}</Chip>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <Empty>{t({ ru: "Все задания сделаны", uz: "Barcha vazifalar bajarilgan" })}</Empty>
      )}
      {b.overdue.length > 0 && (
        <Link href={href} className="mt-auto flex min-h-10 items-center gap-2 pt-3 text-[13px] font-bold text-bad">
          <I.Alert size={16} />
          {t({ ru: `${b.overdue.length} ${plural(b.overdue.length, "задание просрочено", "задания просрочены", "заданий просрочено")}`, uz: `${b.overdue.length} ta vazifaning muddati o'tgan` })}
        </Link>
      )}
    </section>
  );
}

const START_KEY = "student.start.hidden";

/** «Начать»: подключить Telegram и выбрать уведомления. Можно скрыть. */
export function StartCard({ settingsHref }: { settingsHref: string }) {
  const t = useT();
  const [hidden, setHidden, ready] = useDemoState<boolean>(START_KEY, false);
  if (ready && hidden) return null;
  return (
    <section className="card card-pad">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[14px] font-bold text-ink-2">
          <span className="text-muted"><I.Star size={17} /></span>
          {t({ ru: "Начать", uz: "Boshlash" })}
        </div>
        <button type="button" onClick={() => setHidden(true)} className="flex h-9 w-9 items-center justify-center rounded-btn text-muted hover:bg-surface-2 hover:text-ink" aria-label={t({ ru: "Скрыть", uz: "Yashirish" })} title={t({ ru: "Скрыть", uz: "Yashirish" })}>
          <I.Close size={16} />
        </button>
      </div>
      <ol className="flex flex-col gap-3">
        <li>
          <div className="mb-1.5 flex items-center gap-2 text-[14px] font-semibold text-ink">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-pri text-[12px] font-extrabold text-pri-ink">1</span>
            {t({ ru: "Подключите Telegram", uz: "Telegramni ulang" })}
          </div>
          <ConnectTelegram role="student" compact />
        </li>
        <li>
          <Link href={settingsHref} className="flex min-h-12 items-center gap-3 rounded-field border border-line-2 px-3 py-2.5 hover:bg-surface-2">
            <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-pri text-[12px] font-extrabold text-pri-ink">2</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold text-ink">{t({ ru: "Настройте уведомления", uz: "Bildirishnomalarni sozlang" })}</span>
              <span className="block text-[13px] text-muted">{t({ ru: "Какие оценки присылать, пропуски, напоминания об уроках", uz: "Qaysi baholarni yuborish, qoldirilgan darslar, dars eslatmalari" })}</span>
            </span>
            <span className="flex-none text-muted"><I.ChevronRight size={16} /></span>
          </Link>
        </li>
      </ol>
    </section>
  );
}
