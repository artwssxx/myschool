import Link from "next/link";
import { I } from "@/components/icons";
import { SubjectIcon } from "@/components/ui";
import { subjectById, teacherName, type AttendanceStatus, type Lesson, type MarkKind, type NewsItem, type SchoolData } from "@/lib/data/helpers";
import { tr, type L, type Lang } from "@/lib/i18n";
import { roomLabel } from "./format";

// Общие кусочки страниц кабинета ученика (серверные, без состояния).

export type Tone = "good" | "warn" | "bad" | "acc" | "pri" | "muted";

export const TONE: Record<Tone, string> = {
  good: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  acc: "bg-acc-soft text-acc-text",
  pri: "bg-pri-soft text-pri-text",
  muted: "bg-surface-2 text-ink-2 ring-1 ring-inset ring-line",
};

export function Chip({ tone = "muted", children, className = "" }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={`chip ${TONE[tone]} ${className}`}>{children}</span>;
}

export const ATT_LABEL: Record<AttendanceStatus, L> = {
  present: { ru: "Был на уроке", uz: "Darsda qatnashgan" },
  absent: { ru: "Без причины", uz: "Sababsiz" },
  excused: { ru: "Уважительная", uz: "Sababli" },
  late: { ru: "Опоздание", uz: "Kechikish" },
};
export const ATT_TONE: Record<AttendanceStatus, Tone> = { present: "good", absent: "bad", excused: "muted", late: "warn" };

export function AttChip({ status, lang }: { status: AttendanceStatus; lang: Lang }) {
  return <Chip tone={ATT_TONE[status]}>{tr(lang, ATT_LABEL[status])}</Chip>;
}

export const MARK_KIND: Record<MarkKind, L> = {
  lesson: { ru: "Работа на уроке", uz: "Darsdagi ish" },
  homework: { ru: "Домашняя работа", uz: "Uy vazifasi" },
  test: { ru: "Тест", uz: "Test" },
  control: { ru: "Контрольная", uz: "Nazorat ishi" },
};

export const NEWS_TAG: Record<NewsItem["tag"], L> = {
  event: { ru: "Событие", uz: "Tadbir" },
  announcement: { ru: "Объявление", uz: "E'lon" },
  achievement: { ru: "Достижение", uz: "Yutuq" },
  admission: { ru: "Поступление", uz: "Qabul" },
};

export type Phase = "past" | "now" | "later";

/** Где урок относительно «сейчас». */
export function phaseOf(date: string, l: { start: string; end: string }, today: string, now: string): Phase {
  if (date < today) return "past";
  if (date > today) return "later";
  if (now >= l.end) return "past";
  if (now >= l.start) return "now";
  return "later";
}

/** Строка урока: время, цвет предмета, название, кабинет и учитель. */
export function LessonRow({ lesson, data, lang, phase = "later", href, icon = false, extra }: { lesson: Lesson; data: SchoolData; lang: Lang; phase?: Phase; href?: string; icon?: boolean; extra?: React.ReactNode }) {
  const s = subjectById(data, lesson.subjectId);
  const cls = `flex min-h-[52px] items-center gap-3 rounded-field px-2 py-2 ${phase === "now" ? "bg-pri-soft" : ""} ${href ? "hover:bg-surface-2" : ""}`;
  const body = (
    <>
      <div className={`w-11 flex-none text-right leading-tight tabular-nums ${phase === "past" ? "opacity-60" : ""}`}>
        <div className="text-[14px] font-bold text-ink">{lesson.start}</div>
        <div className="text-[12px] text-muted">{lesson.end}</div>
      </div>
      {icon ? <SubjectIcon subject={s} size={34} /> : <span className="w-1 flex-none self-stretch rounded-full" style={{ background: s.color }} aria-hidden="true" />}
      <div className={`min-w-0 flex-1 ${phase === "past" ? "opacity-60" : ""}`}>
        <div className="truncate text-[15px] font-semibold text-ink">{tr(lang, s.name)}</div>
        <div className="truncate text-[13px] text-muted">
          {tr(lang, roomLabel(lesson.room))} · {teacherName(data, lesson.teacherId)}
        </div>
      </div>
      {extra}
      {phase === "now" && <Chip tone="pri">{tr(lang, { ru: "Идёт", uz: "Hozir" })}</Chip>}
    </>
  );
  return href ? (
    <Link href={href} scroll={false} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Плашка «уроков нет» с причиной. */
export function DayOff({ reason, lang, compact = false }: { reason: L; lang: Lang; compact?: boolean }) {
  return (
    <div className={`flex items-center gap-3 rounded-field bg-surface-2 text-ink-2 ${compact ? "px-3 py-2.5" : "px-4 py-4"}`}>
      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-chip bg-acc-soft text-acc-text">
        <I.Calendar size={18} />
      </span>
      <div className="min-w-0">
        <div className="text-[15px] font-semibold text-ink">{tr(lang, reason)}</div>
        <div className="text-[13px] text-muted">{tr(lang, { ru: "Уроков нет", uz: "Darslar yo'q" })}</div>
      </div>
    </div>
  );
}

/** Причина выходного для любого дня без уроков (праздник, каникулы, выходной). */
export const WEEKEND: L = { ru: "Выходной", uz: "Dam olish kuni" };
