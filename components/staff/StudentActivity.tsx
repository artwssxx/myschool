"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { CardHead, MarkBadge } from "@/components/ui";
import type { Submission, WorkOff } from "@/lib/data/helpers";
import { tr } from "@/lib/i18n";
import { fmtDayWd } from "@/lib/staff/format";
import type { StaffHomework } from "@/lib/staff/records";
import type { StaffDict } from "@/lib/staff/view";
import { splitWorkOffs } from "@/lib/staff/workoffs";
import { Pill, SubjectName } from "./bits";
import { useSubmissions, useWorkOffs } from "./store";

// Отработки и сданные работы ученика по моим предметам (с учётом демо-правок в браузере).

export default function StudentActivity({ studentId, dict, workOffsSeed, subsSeed, homework }: { studentId: string; dict: StaffDict; workOffsSeed: WorkOff[]; subsSeed: Submission[]; homework: StaffHomework[] }) {
  const { base, lang } = useSchool();
  const t = useT();
  const wo = useWorkOffs(workOffsSeed);
  const subs = useSubmissions(subsSeed);
  const hwById = new Map(homework.map((h) => [h.id, h]));
  const mineWo = wo.items.filter((w) => w.studentId === studentId && w.teacherId === dict.me);
  const { open, done } = splitWorkOffs(mineWo, dict.today);
  const mySubs = subs.items.filter((s) => s.studentId === studentId && hwById.has(s.homeworkId)).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const handed = new Set(mySubs.map((s) => s.homeworkId));
  const missed = homework.filter((h) => (h.acceptWork ?? true) && h.due < dict.today && !handed.has(h.id)).length;

  return (
    <>
      <section className="card card-pad">
        <CardHead icon={I.Repeat} title={t({ ru: "Отработки", uz: "Qayta topshirish" })} href={`${base}/staff/workoffs`} more={t({ ru: "Все", uz: "Barchasi" })} />
        {open.length + done.length === 0 ? (
          <p className="text-[14px] text-muted">{t({ ru: "Отработок по моим предметам нет.", uz: "Mening fanlarim bo'yicha qayta topshirishlar yo'q." })}</p>
        ) : (
          <ul className="grid gap-2">
            {[...open, ...done.slice(0, 3)].map((w) => (
              <li key={w.id} className="flex flex-wrap items-start justify-between gap-2 rounded-btn border border-line p-3">
                <div className="min-w-0">
                  <div className="text-[13px] text-muted">
                    <SubjectName s={dict.subjects[w.subjectId]} lang={lang} /> · {fmtDayWd(lang, w.date, true)}
                  </div>
                  <p className="mt-0.5 text-[14px] [overflow-wrap:anywhere]">{tr(lang, w.task)}</p>
                </div>
                {w.status === "open" ? (
                  <Pill tone={w.due < dict.today ? "bad" : "muted"} icon={I.Calendar}>
                    {t({ ru: "до", uz: "muddat" })} {fmtDayWd(lang, w.due, true)}
                  </Pill>
                ) : (
                  <Pill tone="good" icon={I.CheckCircle}>
                    {t({ ru: "выполнено", uz: "bajarildi" })}
                  </Pill>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card card-pad">
        <CardHead icon={I.Inbox} title={t({ ru: "Сданные работы", uz: "Topshirilgan ishlar" })} />
        {missed > 0 && (
          <p className="mb-2 text-[13.5px] font-semibold text-warn">{t({ ru: `Не сдано заданий с прошедшим сроком: ${missed}`, uz: `Muddati o'tgan topshirilmagan vazifalar: ${missed}` })}</p>
        )}
        {mySubs.length === 0 ? (
          <p className="text-[14px] text-muted">{t({ ru: "Работ пока нет.", uz: "Hali ishlar yo'q." })}</p>
        ) : (
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
            {mySubs.slice(0, 10).map((s) => {
              const h = hwById.get(s.homeworkId)!;
              return (
                <li key={s.id}>
                  <Link href={`${base}/staff/homework?hw=${encodeURIComponent(h.id)}`} className="flex min-h-12 items-center gap-3 rounded-btn px-2 hover:bg-surface-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold">{tr(lang, h.text)}</span>
                      <span className="block text-[12.5px] text-muted">
                        {dict.subjects[h.subjectId] ? tr(lang, dict.subjects[h.subjectId].name) : ""} · {fmtDayWd(lang, s.submittedAt, true)}
                        {s.late ? ` · ${t({ ru: "с опозданием", uz: "kechikib" })}` : ""}
                      </span>
                    </span>
                    {s.status === "graded" && s.grade ? (
                      <MarkBadge value={s.grade} size="sm" />
                    ) : s.status === "returned" ? (
                      <Pill tone="acc">{t({ ru: "на доработке", uz: "qayta ishlashda" })}</Pill>
                    ) : (
                      <Pill tone="warn">{t({ ru: "проверить", uz: "tekshirish" })}</Pill>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
