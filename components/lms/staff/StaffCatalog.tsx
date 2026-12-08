"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { L } from "@/lib/i18n";
import type { CourseCard } from "@/lib/lms/types";
import { CourseTile } from "../Catalog";
import { LI } from "../icons";
import { useLms } from "../LmsProvider";
import { studentsLabel } from "../labels";

// Список курсов учителя: «Веду» (автор или назначал классам) и все курсы школы.

export interface StaffCourseItem {
  card: CourseCard;
  mine: boolean;
  author: boolean;
  inviteCode?: string;
  students: number;
  completed: number;
  avgPct: number;
}

function Tile({ item, classNames }: { item: StaffCourseItem; classNames: Record<string, L> }) {
  const { lang, base } = useSchool();
  const t = useT();
  const lms = useLms();
  const href = `${base}/staff/courses/${item.card.id}`;
  const assigned = lms.assignments.filter((a) => a.courseId === item.card.id);
  return (
    <CourseTile
      card={item.card}
      href={href}
      lang={lang}
      badge={
        <>
          {item.author && <span className="chip bg-pri-soft text-pri-text">{t({ ru: "Я автор", uz: "Men muallifman" })}</span>}
          <span className="chip bg-surface-2 text-ink-2">{t({ ru: `Версия ${item.card.version}`, uz: `${item.card.version}-versiya` })}</span>
        </>
      }
    >
      <div className="mt-1 flex flex-wrap gap-1.5">
        {assigned.length ? (
          assigned.map((a) => (
            <span key={a.id} className="chip bg-acc-soft text-acc-text">
              <I.Users size={12} />
              {classNames[a.classId] ? t(classNames[a.classId]) : a.classId}
            </span>
          ))
        ) : (
          <span className="text-[13px] text-muted">{t({ ru: "Пока не назначен классам", uz: "Hali sinflarga biriktirilmagan" })}</span>
        )}
        {item.inviteCode && (
          <span className="chip bg-surface-2 font-mono text-ink-2" title={t({ ru: "Код приглашения", uz: "Taklif kodi" })}>
            <LI.Key size={12} />
            {item.inviteCode}
          </span>
        )}
      </div>
      {item.students > 0 && (
        <p className="text-[13px] text-muted">
          {studentsLabel(lang, item.students)} · {t({ ru: `завершили ${item.completed}`, uz: `${item.completed} nafari tugatgan` })} · {t({ ru: `средний прогресс ${item.avgPct}%`, uz: `o'rtacha natija ${item.avgPct}%` })}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <Link href={href} className="btn btn-pri flex-1">
          <I.Chart size={17} />
          {t({ ru: "Кабинет курса", uz: "Kurs kabineti" })}
        </Link>
        <Link href={`${href}/edit`} className="btn btn-sec" aria-label={t({ ru: "Редактировать курс", uz: "Kursni tahrirlash" })}>
          <I.Pencil size={17} />
        </Link>
      </div>
    </CourseTile>
  );
}

export default function StaffCatalog({ items, classNames }: { items: StaffCourseItem[]; classNames: Record<string, L> }) {
  const t = useT();
  const lms = useLms();
  const mine = items.filter((i) => i.mine || lms.assignments.some((a) => a.courseId === i.card.id && a.by === lms.seed.teacherId));
  const rest = items.filter((i) => !mine.includes(i));
  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="mb-3 text-[18px] font-extrabold text-ink">{t({ ru: "Веду", uz: "Men olib boraman" })}</h2>
        {mine.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {mine.map((i) => (
              <Tile key={i.card.id} item={i} classNames={classNames} />
            ))}
          </div>
        ) : (
          <p className="card card-pad text-[15px] text-muted">{t({ ru: "Вы пока не ведёте курсы. Назначьте курс школы своему классу.", uz: "Siz hali kurs olib bormayapsiz. Maktab kursini sinfingizga biriktiring." })}</p>
        )}
      </section>
      {rest.length > 0 && (
        <section>
          <h2 className="mb-3 text-[18px] font-extrabold text-ink">{t({ ru: "Все курсы школы", uz: "Maktabning barcha kurslari" })}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {rest.map((i) => (
              <Tile key={i.card.id} item={i} classNames={classNames} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
