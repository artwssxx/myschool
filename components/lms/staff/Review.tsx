"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { Empty } from "@/components/ui";
import { fmtDay } from "@/lib/i18n";
import { openStatus, reviewKey } from "@/lib/lms/progress";
import type { Review } from "@/lib/lms/types";
import { useLms } from "../LmsProvider";
import { useRoom, type OpenInfo, type RoomData } from "./room";

// Очередь проверки открытых ответов: баллы и комментарий; «на доработку» — только с комментарием.

interface Item {
  key: string;
  studentId: string;
  student: string;
  classId: string;
  block: OpenInfo;
  text: string;
  at: string;
  review?: Review;
  status: "pending" | "accepted" | "revise";
}

export default function ReviewQueue({ data, filter }: { data: RoomData; filter: "pending" | "done" }) {
  const t = useT();
  const { lang, base } = useSchool();
  const { assigned, stateOf, reviews, lms, courseId } = useRoom(data);
  const [open, setOpen] = useState<string | null>(null);

  const items: Item[] = [];
  for (const { cls } of assigned)
    for (const s of cls.students)
      for (const b of data.open) {
        const st = stateOf(cls.id, s.id)?.steps[b.id];
        if (!st?.text) continue;
        const key = reviewKey(courseId, b.id, s.id);
        const review = reviews[key];
        const os = openStatus(st, review);
        if (os === "none") continue;
        items.push({ key, studentId: s.id, student: s.name, classId: cls.id, block: b, text: st.text, at: st.at, review, status: os });
      }
  const pending = items.filter((i) => i.status === "pending").sort((a, b) => a.at.localeCompare(b.at));
  const done = items.filter((i) => i.status !== "pending").sort((a, b) => (b.review?.at ?? "").localeCompare(a.review?.at ?? ""));
  const list = filter === "pending" ? pending : done;
  const className = (id: string) => t(data.classes.find((c) => c.id === id)?.name ?? { ru: id, uz: id });
  const href = (f: string) => `${base}/staff/courses/${courseId}?tab=review&filter=${f}`;

  return (
    <>
      <nav className="mb-4 flex flex-wrap gap-1.5">
        {([
          ["pending", t({ ru: `Ждут проверки · ${pending.length}`, uz: `Tekshiruv kutmoqda · ${pending.length}` })],
          ["done", t({ ru: `Проверено · ${done.length}`, uz: `Tekshirilgan · ${done.length}` })],
        ] as const).map(([f, label]) => (
          <Link key={f} href={href(f)} aria-current={filter === f ? "page" : undefined} className={`chip min-h-10 px-3.5 text-[14px] ${filter === f ? "bg-pri text-pri-ink" : "bg-surface-2 text-ink-2 hover:bg-pri-soft"}`}>
            {label}
          </Link>
        ))}
      </nav>
      {!assigned.length ? (
        <div className="card card-pad">
          <Empty icon={I.Inbox}>{t({ ru: "Курс не назначен вашим классам — ответов нет.", uz: "Kurs sinflaringizga biriktirilmagan — javoblar yo'q." })}</Empty>
        </div>
      ) : !list.length ? (
        <div className="card card-pad">
          <Empty>{filter === "pending" ? t({ ru: "Все ответы проверены.", uz: "Barcha javoblar tekshirilgan." }) : t({ ru: "Проверенных ответов пока нет.", uz: "Tekshirilgan javoblar hozircha yo'q." })}</Empty>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((it) => (
            <li key={it.key} className={`card card-pad ${it.studentId === lms.seed.studentId ? "ring-2 ring-pri/40" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[15.5px] font-bold text-ink">
                    {it.student} <span className="font-semibold text-muted">· {className(it.classId)}</span>
                  </div>
                  <div className="text-[13px] text-muted">
                    {t(it.block.title)} · {t(it.block.lesson)} · {fmtDay(lang, it.at.slice(0, 10))}
                  </div>
                </div>
                <StatusChip item={it} />
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words rounded-field bg-surface-2 px-3.5 py-3 text-[14.5px] text-ink">{it.text}</p>
              {it.review?.comment && it.status !== "pending" && (
                <p className="mt-2 text-[13.5px] text-ink-2">
                  <b>{t({ ru: "Комментарий: ", uz: "Izoh: " })}</b>
                  {it.review.comment}
                </p>
              )}
              {open === it.key ? (
                <GradeForm item={it} teacher={data.teacherName} onDone={() => setOpen(null)} />
              ) : (
                <button type="button" className={`btn mt-3 ${it.status === "pending" ? "btn-pri" : "btn-sec"}`} onClick={() => setOpen(it.key)}>
                  <I.Pencil size={16} />
                  {it.status === "pending" ? t({ ru: "Оценить", uz: "Baholash" }) : t({ ru: "Изменить оценку", uz: "Bahoni o'zgartirish" })}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function StatusChip({ item }: { item: Item }) {
  const t = useT();
  if (item.status === "pending")
    return (
      <span className="chip bg-warn-soft text-warn">
        <I.Clock size={13} />
        {t({ ru: "Ждёт проверки", uz: "Tekshiruv kutmoqda" })}
      </span>
    );
  if (item.status === "revise")
    return (
      <span className="chip bg-bad-soft text-bad">
        <I.Repeat size={13} />
        {t({ ru: "На доработке", uz: "Qayta ishlashda" })}
      </span>
    );
  return (
    <span className="chip bg-good-soft text-good">
      <I.Check size={13} />
      {t({ ru: `Принято · ${item.review?.score} из ${item.block.maxScore}`, uz: `Qabul qilindi · ${item.block.maxScore} dan ${item.review?.score}` })}
    </span>
  );
}

function GradeForm({ item, teacher, onDone }: { item: Item; teacher: string; onDone: () => void }) {
  const t = useT();
  const { setReview } = useLms();
  const [score, setScore] = useState<number | null>(item.review?.status === "accepted" ? item.review.score : null);
  const [comment, setComment] = useState(item.review?.comment ?? "");
  const [tried, setTried] = useState<"" | "accept" | "revise">("");
  const max = item.block.maxScore;
  const save = (status: "accepted" | "revise") => {
    setTried(status === "accepted" ? "accept" : "revise");
    if (status === "accepted" && score == null) return;
    if (status === "revise" && comment.trim().length < 3) return;
    setReview(item.key, { score: status === "accepted" ? (score ?? 0) : 0, max, status, comment: comment.trim(), at: new Date().toISOString(), by: teacher });
    onDone();
  };
  const id = `grade-${item.key}`;
  return (
    <div className="mt-3 rounded-field border border-line px-3.5 py-3">
      <div className="mb-1.5 text-[13px] font-bold text-ink-2">{t({ ru: "Критерии", uz: "Mezonlar" })}</div>
      <ul className="mb-3 list-disc pl-5 text-[13.5px] text-ink-2 marker:text-muted">
        {item.block.criteria.map((c, i) => (
          <li key={i}>{t(c)}</li>
        ))}
      </ul>
      <div className="mb-1.5 text-[13px] font-bold text-ink-2" id={`${id}-score`}>
        {t({ ru: `Баллы (из ${max})`, uz: `Ballar (${max} dan)` })}
      </div>
      <div role="radiogroup" aria-labelledby={`${id}-score`} className="flex flex-wrap gap-1.5">
        {Array.from({ length: max + 1 }, (_, n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={score === n}
            onClick={() => setScore(n)}
            className={`h-11 min-w-11 rounded-btn border-2 px-2 text-[15px] font-extrabold tabular-nums ${score === n ? "border-pri bg-pri text-pri-ink" : "border-line text-ink hover:bg-surface-2"}`}
          >
            {n}
          </button>
        ))}
      </div>
      {tried === "accept" && score == null && <p className="mt-1.5 text-[13px] font-semibold text-bad">{t({ ru: "Выберите баллы.", uz: "Ballni tanlang." })}</p>}
      <label htmlFor={`${id}-c`} className="mb-1.5 mt-3 block text-[13px] font-bold text-ink-2">
        {t({ ru: "Комментарий ученику", uz: "O'quvchiga izoh" })}
      </label>
      <textarea id={`${id}-c`} className="field min-h-24 text-[14.5px]" value={comment} onChange={(e) => setComment(e.target.value.slice(0, 1000))} placeholder={t({ ru: "Что получилось, что исправить", uz: "Nima chiqdi, nimani tuzatish kerak" })} />
      {tried === "revise" && comment.trim().length < 3 && (
        <p className="mt-1.5 text-[13px] font-semibold text-bad" role="alert">
          {t({ ru: "Чтобы вернуть на доработку, напишите, что исправить.", uz: "Qayta ishlashga qaytarish uchun nimani tuzatish kerakligini yozing." })}
        </p>
      )}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn btn-pri" onClick={() => save("accepted")}>
          <I.Check size={17} />
          {t({ ru: "Принять", uz: "Qabul qilish" })}
        </button>
        <button type="button" className="btn btn-sec" onClick={() => save("revise")}>
          <I.Repeat size={17} />
          {t({ ru: "На доработку", uz: "Qayta ishlashga" })}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onDone}>
          {t({ ru: "Отмена", uz: "Bekor qilish" })}
        </button>
      </div>
    </div>
  );
}
