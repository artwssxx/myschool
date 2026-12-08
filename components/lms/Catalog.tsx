"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { tr, type Lang } from "@/lib/i18n";
import { inviteHash } from "@/lib/lms/hash";
import { courseStats, nextDue, resumeTarget } from "@/lib/lms/progress";
import type { CourseCard } from "@/lib/lms/types";
import { Bar, CourseCover, DueChip } from "./bits";
import { LI } from "./icons";
import { gradesLabel, LEVEL, lessonsLabel } from "./labels";
import { useLms } from "./LmsProvider";

// Каталог курсов ученика: «Учусь», «Рекомендовано классу», «Все курсы школы».

export function CourseTile({ card, href, lang, children, badge }: { card: CourseCard; href: string; lang: Lang; children?: React.ReactNode; badge?: React.ReactNode }) {
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  return (
    <article className="card flex min-w-0 flex-col overflow-hidden">
      <Link href={href} className="block" tabIndex={-1} aria-hidden="true">
        <CourseCover card={card} className="h-24 sm:h-28" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {card.subject && <span className="chip bg-surface-2 text-ink-2">{t(card.subject.name)}</span>}
          {badge}
        </div>
        <h3 className="text-[17px] font-extrabold leading-snug text-ink">
          <Link href={href} className="hover:underline">
            {t(card.title)}
          </Link>
        </h3>
        <p className="line-clamp-2 text-[14px] text-muted">{t(card.summary)}</p>
        <div className="mt-auto flex flex-wrap gap-x-3 gap-y-0.5 pt-1 text-[13px] text-muted">
          <span>{t(LEVEL[card.level])}</span>
          <span>{gradesLabel(lang, card.grades)}</span>
          <span>{lessonsLabel(lang, card.lessons)}</span>
        </div>
        {children}
      </div>
    </article>
  );
}

function EnrolledTile({ card, base }: { card: CourseCard; base: string }) {
  const { lang } = useSchool();
  const t = useT();
  const lms = useLms();
  const outline = lms.seed.outlines[card.id] ?? [];
  const cs = lms.courseState(card.id);
  const reviewOf = lms.reviewOf(card.id);
  const s = courseStats(outline, cs, card.passPct, reviewOf);
  const a = lms.myAssignment(card.id);
  const nd = nextDue(outline, cs, a?.due, lms.seed.today, reviewOf);
  const go = resumeTarget(outline, cs, reviewOf);
  const href = `${base}/app/courses/${card.id}`;
  const play = go ? `${href}/${go.lesson}?step=${go.step}` : href;
  return (
    <CourseTile card={card} href={href} lang={lang} badge={a ? <span className="chip bg-pri-soft text-pri-text">{t({ ru: "Назначен классу", uz: "Sinfga biriktirilgan" })}</span> : null}>
      <div className="mt-2 flex items-center gap-3">
        <Bar pct={s.pct} tone={s.complete ? "good" : "pri"} className="flex-1" label={t({ ru: "Прогресс", uz: "Jarayon" })} />
        <span className="text-[13px] font-bold tabular-nums text-ink-2">{s.pct}%</span>
      </div>
      {nd && (
        <div className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
          <DueChip lang={lang} status={nd.status} due={nd.due} />
          <span className="min-w-0 truncate">{t(nd.lesson.title)}</span>
        </div>
      )}
      <Link href={s.complete ? href : play} className={`btn mt-2 w-full ${s.complete ? "btn-sec" : "btn-pri"}`}>
        {s.complete ? <I.Award size={18} /> : <I.Play size={18} />}
        {s.complete ? t({ ru: "Курс пройден", uz: "Kurs tugallandi" }) : s.stepsDone ? t({ ru: "Продолжить", uz: "Davom etish" }) : t({ ru: "Начать", uz: "Boshlash" })}
      </Link>
    </CourseTile>
  );
}

/** Ввод кода приглашения: код сравнивается по хешу, курс открывается сразу. */
export function JoinCode({ cards, base, compact = false }: { cards: CourseCard[]; base: string; compact?: boolean }) {
  const t = useT();
  const lms = useLms();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const h = inviteHash(code);
    const c = cards.find((x) => x.inviteHash === h);
    if (!c) {
      setError(true);
      return;
    }
    lms.enroll(c.id);
    router.push(`${base}/app/courses/${c.id}?tab=syllabus&joined=1`);
  };
  return (
    <form onSubmit={submit} className={compact ? "" : "card card-pad"}>
      {!compact && (
        <label htmlFor="invite-code" className="mb-2 flex items-center gap-2 text-[14px] font-bold text-ink-2">
          <LI.Key size={17} />
          {t({ ru: "Код приглашения от учителя", uz: "O'qituvchidan taklif kodi" })}
        </label>
      )}
      <div className="flex gap-2">
        <input
          id="invite-code"
          className="field min-w-0 flex-1 font-mono uppercase tracking-wider"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError(false);
          }}
          placeholder="JS-XXXXX"
          autoComplete="off"
          autoCapitalize="characters"
          aria-label={t({ ru: "Код приглашения", uz: "Taklif kodi" })}
          aria-invalid={error || undefined}
          aria-describedby={error ? "invite-error" : undefined}
        />
        <button className="btn btn-pri flex-none" disabled={!code.trim()}>
          {t({ ru: "Войти", uz: "Kirish" })}
        </button>
      </div>
      {error && (
        <p id="invite-error" className="mt-2 text-[13.5px] font-semibold text-bad" role="alert">
          {t({ ru: "Код не подошёл. Проверьте его или попросите у учителя новый.", uz: "Kod mos kelmadi. Uni tekshiring yoki o'qituvchidan yangisini so'rang." })}
        </p>
      )}
    </form>
  );
}

export default function Catalog({ cards, allCards, base, q }: { cards: CourseCard[]; allCards: CourseCard[]; base: string; q: string }) {
  const { lang } = useSchool();
  const t = useT();
  const lms = useLms();
  const grade = lms.seed.grade;
  const mine = cards.filter((c) => lms.isEnrolled(c.id));
  const rest = cards.filter((c) => !lms.isEnrolled(c.id));
  const recommended = rest.filter((c) => c.visibility === "school" && c.grades.includes(grade));
  const others = rest.filter((c) => !recommended.includes(c));
  const href = (c: CourseCard) => `${base}/app/courses/${c.id}`;
  const gradeTitle = lang === "uz" ? `${grade}-sinf uchun tavsiya` : `Рекомендовано для ${grade} класса`;

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="sec-mine">
        <h2 id="sec-mine" className="mb-3 flex items-center gap-2 text-[18px] font-extrabold text-ink">
          <I.BookOpen size={20} />
          {t({ ru: "Учусь", uz: "O'qiyapman" })}
          <span className="text-[15px] font-bold text-muted">{mine.length}</span>
        </h2>
        {mine.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {mine.map((c) => (
              <EnrolledTile key={c.id} card={c} base={base} />
            ))}
          </div>
        ) : (
          <div className="card card-pad text-[15px] text-muted">
            {q
              ? t({ ru: "Среди ваших курсов ничего не нашлось.", uz: "Kurslaringiz orasida hech narsa topilmadi." })
              : t({ ru: "Вы пока не учитесь ни на одном курсе. Выберите курс ниже или введите код приглашения.", uz: "Siz hali hech bir kursda o'qimayapsiz. Quyidan kurs tanlang yoki taklif kodini kiriting." })}
          </div>
        )}
      </section>

      {recommended.length > 0 && (
        <section aria-labelledby="sec-rec">
          <h2 id="sec-rec" className="mb-3 flex items-center gap-2 text-[18px] font-extrabold text-ink">
            <I.Star size={20} />
            {gradeTitle}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {recommended.map((c) => (
              <CourseTile key={c.id} card={c} href={href(c)} lang={lang} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="sec-all">
        <h2 id="sec-all" className="mb-3 flex items-center gap-2 text-[18px] font-extrabold text-ink">
          <I.Grid size={20} />
          {t({ ru: "Все курсы школы", uz: "Maktabning barcha kurslari" })}
        </h2>
        {others.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {others.map((c) => (
              <CourseTile
                key={c.id}
                card={c}
                href={href(c)}
                lang={lang}
                badge={
                  c.visibility === "invite" ? (
                    <span className="chip bg-acc-soft text-acc-text">
                      <I.Lock size={12} />
                      {t({ ru: "По коду приглашения", uz: "Taklif kodi bilan" })}
                    </span>
                  ) : null
                }
              />
            ))}
          </div>
        ) : (
          <div className="card card-pad text-[15px] text-muted">
            {q ? t({ ru: "По запросу больше ничего не нашлось.", uz: "So'rov bo'yicha boshqa hech narsa topilmadi." }) : t({ ru: "Вы записаны на все курсы школы.", uz: "Siz maktabning barcha kurslariga yozilgansiz." })}
          </div>
        )}
      </section>

      <div className="max-w-xl">
        <JoinCode cards={allCards} base={base} />
      </div>
    </div>
  );
}
