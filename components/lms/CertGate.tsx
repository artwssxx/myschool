"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { courseStats } from "@/lib/lms/progress";
import type { CourseState, Outline } from "@/lib/lms/types";
import { Bar } from "./bits";
import { LI } from "./icons";
import { docDate } from "./labels";
import { useLms } from "./LmsProvider";

// Сертификат демо-ученика: прогресс хранится в браузере, поэтому выдан ли сертификат
// и когда — решает клиент. Сам лист (с QR) рисует сервер и передаёт как children.

export function PrintButton() {
  const t = useT();
  return (
    <button type="button" className="btn btn-pri" onClick={() => window.print()}>
      <LI.Print size={18} />
      {t({ ru: "Распечатать или сохранить PDF", uz: "Chop etish yoki PDF saqlash" })}
    </button>
  );
}

/** Когда курс завершён: явная дата или время последнего пройденного шага. */
export function completedAt(cs: CourseState | undefined): string | null {
  if (!cs) return null;
  if (cs.completedAt) return cs.completedAt.slice(0, 10);
  const times = Object.values(cs.steps).filter((s) => s.done).map((s) => s.at);
  return times.length ? times.sort().at(-1)!.slice(0, 10) : null;
}

export function CertDate({ courseId }: { courseId: string }) {
  const { lang } = useSchool();
  const lms = useLms();
  const d = completedAt(lms.courseState(courseId)) ?? lms.seed.today;
  return <>{docDate(lang, d)}</>;
}

export default function CertGate({ courseId, outline, passPct, courseHref, children }: { courseId: string; outline: Outline; passPct: number; courseHref: string; children: React.ReactNode }) {
  const t = useT();
  const lms = useLms();
  const stats = courseStats(outline, lms.courseState(courseId), passPct, lms.reviewOf(courseId));
  if (!lms.ready)
    return (
      <div className="card card-pad flex min-h-60 items-center justify-center text-muted" aria-busy="true">
        <I.Clock size={20} />
      </div>
    );
  if (stats.certificate) return <>{children}</>;
  return (
    <section className="card card-pad mx-auto flex max-w-xl flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-surface-2 text-muted">
          <LI.Medal size={24} />
        </span>
        <div>
          <h1 className="text-[19px] font-extrabold text-ink">{t({ ru: "Сертификат ещё не выдан", uz: "Sertifikat hali berilmagan" })}</h1>
          <p className="mt-1 text-[14.5px] text-ink-2">
            {stats.steps === stats.stepsDone
              ? t({ ru: `Все шаги пройдены, но баллов пока ${stats.gradedPct}% — нужно ${passPct}%. Улучшите результаты тестов или дождитесь проверки открытых ответов.`, uz: `Barcha qadamlar bajarilgan, lekin ballar hozircha ${stats.gradedPct}% — ${passPct}% kerak. Test natijalarini yaxshilang yoki ochiq javoblar tekshiruvini kuting.` })
              : t({ ru: "Сертификат появится, когда курс будет пройден до конца.", uz: "Sertifikat kurs oxirigacha o'tilganda paydo bo'ladi." })}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Bar pct={stats.pct} className="flex-1" label={t({ ru: "Прогресс курса", uz: "Kurs bo'yicha natija" })} />
        <span className="text-[14px] font-bold tabular-nums text-ink-2">{stats.pct}%</span>
      </div>
      <Link href={courseHref} className="btn btn-pri self-start">
        {t({ ru: "Продолжить курс", uz: "Kursni davom ettirish" })}
        <I.ChevronRight size={18} />
      </Link>
      <p className="text-[12.5px] text-muted">{t({ ru: "В демо прогресс ученика хранится в этом браузере.", uz: "Demoda o'quvchi natijalari shu brauzerda saqlanadi." })}</p>
    </section>
  );
}
