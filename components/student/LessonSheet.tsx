import Link from "next/link";
import { I } from "@/components/icons";
import { MarkBadge, SubjectIcon } from "@/components/ui";
import { marksOf, subjectById, teacherName, type Homework, type Lesson, type SchoolData } from "@/lib/data/helpers";
import { fmtDayLong, tr, type L, type Lang } from "@/lib/i18n";
import { AttChip, Chip, MARK_KIND } from "./bits";
import { fmtDayWd, periodLabel, roomLabel } from "./format";
import SheetKeys from "./SheetKeys";

// Подробности урока: боковая панель на компьютере и шторка снизу на телефоне. Открывается
// параметром адреса (?lesson=<дата>:<урок>), рисуется на сервере.

export default function LessonSheet({ data, lang, lesson, date, now, closeHref, links }: { data: SchoolData; lang: Lang; lesson: Lesson; date: string; now: string; closeHref: string; links: { homework?: string; marks?: string } }) {
  const t = (s: L) => tr(lang, s);
  const today = data.today;
  const s = subjectById(data, lesson.subjectId);
  const started = date < today || (date === today && lesson.start <= now);
  const marks = started ? marksOf(data).filter((m) => m.date === date && m.subjectId === s.id) : [];
  const topic = started ? data.marks.find((m) => m.date === date && m.subjectId === s.id && m.topic)?.topic : undefined;
  const given = date <= today ? data.homework.filter((h) => h.subjectId === s.id && h.assigned === date) : [];
  const dueHere = data.homework.filter((h) => h.subjectId === s.id && h.due === date && h.assigned <= today);
  const att = data.attendance.find((a) => a.studentId === data.me.id && a.date === date && a.period === lesson.period);
  const control = data.controls.find((c) => c.date === date && c.subjectId === s.id);

  const hwItem = (h: Homework, kind: "given" | "due") => {
    const overdue = !h.done && h.due < today;
    return (
      <li key={`${kind}-${h.id}`} className="rounded-field bg-surface-2 px-3.5 py-3">
        <p className="text-[15px] text-ink">{t(h.text)}</p>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
          <span>
            {kind === "given"
              ? t({ ru: `Сдать: ${fmtDayWd("ru", h.due)}`, uz: `Topshirish: ${fmtDayWd("uz", h.due)}` })
              : t({ ru: `Задано: ${fmtDayWd("ru", h.assigned)}`, uz: `Berilgan: ${fmtDayWd("uz", h.assigned)}` })}
          </span>
          <Chip tone={h.done ? "good" : overdue ? "bad" : "muted"}>
            {h.done ? t({ ru: "Сдано", uz: "Topshirildi" }) : overdue ? t({ ru: "Просрочено", uz: "Muddati o'tgan" }) : t({ ru: "Не сдано", uz: "Topshirilmagan" })}
          </Chip>
        </div>
      </li>
    );
  };

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="lesson-sheet-title">
      <SheetKeys closeHref={closeHref} />
      <Link href={closeHref} scroll={false} className="absolute inset-0 bg-bg/70 backdrop-blur-[2px]" aria-label={t({ ru: "Закрыть", uz: "Yopish" })} tabIndex={-1} />
      <aside className="card absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col overflow-hidden rounded-b-none sm:inset-y-3 sm:left-auto sm:right-3 sm:max-h-none sm:w-[440px] sm:rounded-card">
        <div className="flex items-start gap-3 border-b border-line p-5">
          <SubjectIcon subject={s} size={46} />
          <div className="min-w-0 flex-1">
            <h2 id="lesson-sheet-title" className="h-display text-[22px] [overflow-wrap:anywhere]">
              {t(s.name)}
            </h2>
            <div className="mt-1 text-[14px] text-muted">
              {fmtDayLong(lang, date)} · {periodLabel(lang, lesson.period)}
            </div>
          </div>
          <Link href={closeHref} scroll={false} className="flex h-10 w-10 flex-none items-center justify-center rounded-btn border border-line-2 text-ink-2 hover:bg-surface-2" aria-label={t({ ru: "Закрыть", uz: "Yopish" })}>
            <I.Close size={18} />
          </Link>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <ul className="grid grid-cols-1 gap-2 text-[14px] text-ink-2">
            <li className="flex items-center gap-2.5"><span className="text-muted"><I.Clock size={17} /></span>{lesson.start}–{lesson.end}</li>
            <li className="flex items-center gap-2.5"><span className="text-muted"><I.Pin size={17} /></span>{t(roomLabel(lesson.room))}</li>
            <li className="flex items-center gap-2.5"><span className="text-muted"><I.User size={17} /></span>{teacherName(data, lesson.teacherId)}</li>
          </ul>

          {control && (
            <div className="flex items-start gap-3 rounded-field bg-warn-soft px-3.5 py-3 text-warn">
              <span className="mt-0.5 flex-none"><I.Alert size={18} /></span>
              <div>
                <div className="text-[14px] font-bold">{t({ ru: "Контрольная работа", uz: "Nazorat ishi" })}</div>
                <div className="text-[13px]">{t(control.title)}</div>
              </div>
            </div>
          )}

          {topic && (
            <Section title={t({ ru: "Тема урока", uz: "Dars mavzusi" })}>
              <p className="text-[15px] text-ink">{t(topic)}</p>
            </Section>
          )}

          {started && (
            <Section title={t({ ru: "Посещаемость", uz: "Davomat" })}>
              <AttChip status={att?.status ?? "present"} lang={lang} />
            </Section>
          )}

          {started && (
            <Section title={t({ ru: "Оценки за урок", uz: "Darsdagi baholar" })}>
              {marks.length ? (
                <ul className="flex flex-col gap-2">
                  {marks.map((m) => (
                    <li key={m.id} className="flex items-center gap-3">
                      <MarkBadge value={m.value} control={m.kind === "control"} />
                      <span className="text-[14px] text-ink-2">{t(MARK_KIND[m.kind])}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] text-muted">{t({ ru: "Оценок за этот урок нет", uz: "Bu dars uchun baho qo'yilmagan" })}</p>
              )}
            </Section>
          )}

          <Section title={t({ ru: "Домашнее задание", uz: "Uy vazifasi" })}>
            {given.length || dueHere.length ? (
              <div className="flex flex-col gap-3">
                {dueHere.length > 0 && (
                  <div>
                    <div className="mb-1.5 text-[13px] font-semibold text-muted">{t({ ru: "К этому уроку", uz: "Shu darsga" })}</div>
                    <ul className="flex flex-col gap-2">{dueHere.map((h) => hwItem(h, "due"))}</ul>
                  </div>
                )}
                {given.length > 0 && (
                  <div>
                    <div className="mb-1.5 text-[13px] font-semibold text-muted">{t({ ru: "Задано на уроке", uz: "Darsda berilgan" })}</div>
                    <ul className="flex flex-col gap-2">{given.map((h) => hwItem(h, "given"))}</ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[14px] text-muted">
                {date > today ? t({ ru: "К этому уроку ничего не задано", uz: "Bu darsga vazifa berilmagan" }) : t({ ru: "Домашнего задания нет", uz: "Uy vazifasi yo'q" })}
              </p>
            )}
          </Section>

          {(links.homework || links.marks) && (
            <div className="flex flex-wrap gap-2">
              {links.homework && (
                <Link href={links.homework} className="btn btn-sec">
                  <I.Pencil size={16} />
                  {t({ ru: "Все задания", uz: "Barcha vazifalar" })}
                </Link>
              )}
              {links.marks && (
                <Link href={links.marks} className="btn btn-ghost">
                  <I.Chart size={16} />
                  {t({ ru: "Оценки", uz: "Baholar" })}
                </Link>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-[12px] font-bold uppercase tracking-wider text-muted">{title}</h3>
      {children}
    </section>
  );
}
