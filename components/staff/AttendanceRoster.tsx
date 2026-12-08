"use client";

import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import type { AttendanceStatus } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";
import { cellKey, countStatuses, markAllPresent, setStatus, STATUSES } from "@/lib/journal";
import { markTaken } from "@/lib/staff/attendance";
import { useAttendance, useJournalEdits } from "./store";

// Отметки посещаемости на уроке. Правки — локальные (демо), общие с журналом и листом урока
// (DEMO_KEYS.attendanceEdits): любое сохранение отмечает урок как «посещаемость отмечена».

const LABEL: Record<AttendanceStatus, { full: L; short: L; on: string; dot: string }> = {
  present: { full: { ru: "Присутствует", uz: "Keldi" }, short: { ru: "Был", uz: "Keldi" }, on: "bg-good-soft text-good", dot: "bg-good" },
  absent: { full: { ru: "Отсутствует", uz: "Kelmadi" }, short: { ru: "Нет", uz: "Kelmadi" }, on: "bg-bad-soft text-bad", dot: "bg-bad" },
  excused: { full: { ru: "Уважительная", uz: "Sababli" }, short: { ru: "Уваж.", uz: "Sababli" }, on: "bg-warn-soft text-warn", dot: "bg-warn" },
  late: { full: { ru: "Опоздал", uz: "Kechikdi" }, short: { ru: "Опозд.", uz: "Kechikdi" }, on: "bg-acc-soft text-acc-text", dot: "bg-acc" },
};

const SUMMARY: Record<AttendanceStatus, L> = {
  present: { ru: "присутствуют", uz: "keldi" },
  absent: { ru: "отсутствуют", uz: "kelmadi" },
  excused: { ru: "по уважительной", uz: "sababli" },
  late: { ru: "опоздали", uz: "kechikdi" },
};

export default function AttendanceRoster({
  lessonKey,
  fullKey,
  classId,
  title,
  students,
  base,
  untaken,
  readOnly,
}: {
  /** «дата:урок» — ключ колонки журнала. */
  lessonKey: string;
  /** «дата:урок:класс» — ключ урока. */
  fullKey: string;
  classId: string;
  title: string;
  students: { id: string; name: string }[];
  base: Record<string, AttendanceStatus>;
  /** По данным посещаемость ещё не отмечена. */
  untaken: boolean;
  /** Вне окна правки (7 дней). */
  readOnly: boolean;
}) {
  const t = useT();
  const { edits, update } = useJournalEdits(classId);
  const att = useAttendance();
  const taken = Boolean(att.store.taken[fullKey]) || !untaken;
  const status = (id: string): AttendanceStatus => edits.att[cellKey(lessonKey, id)] ?? base[id] ?? "present";
  const counts = countStatuses(students.map((s) => status(s.id)));
  const edited = (id: string) => {
    const k = cellKey(lessonKey, id);
    return k in edits.att && edits.att[k] !== (base[id] ?? "present");
  };

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-[16px] font-bold">{title}</h2>
          <p className={`mt-0.5 text-[13px] font-semibold ${taken ? "text-good" : "text-bad"}`}>
            {taken ? t({ ru: "Посещаемость отмечена", uz: "Davomat belgilangan" }) : t({ ru: "Посещаемость не отмечена", uz: "Davomat belgilanmagan" })}
          </p>
        </div>
        {!readOnly && (
          <button
            type="button"
            className="btn btn-sec"
            onClick={() => {
              update((e) =>
                markAllPresent(
                  e,
                  lessonKey,
                  students.map((s) => s.id),
                ),
              );
              att.update((s) => markTaken(s, fullKey));
            }}
          >
            <I.CheckCircle size={18} />
            {t({ ru: "Все на месте", uz: "Hammasi joyida" })}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 border-b border-line p-4 sm:grid-cols-4 sm:px-5" aria-live="polite">
        {STATUSES.map((st) => (
          <div key={st} className={`rounded-btn px-3 py-2 ${LABEL[st].on}`}>
            <div className="h-display text-[24px] tabular-nums">{counts[st]}</div>
            <div className="text-[12.5px] font-bold">{t(SUMMARY[st])}</div>
          </div>
        ))}
      </div>

      <ol>
        {students.map((s, i) => {
          const cur = status(s.id);
          return (
            <li key={s.id} className="flex flex-col gap-2 border-b border-line px-4 py-2.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span className="w-5 flex-none text-right text-[12px] tabular-nums text-muted">{i + 1}</span>
                <span className={`h-2 w-2 flex-none rounded-full ${LABEL[cur].dot}`} aria-hidden="true" />
                <span className="truncate text-[15px] font-semibold">{s.name}</span>
                {edited(s.id) && <span className="chip bg-acc-soft text-acc-text">{t({ ru: "изменено", uz: "o'zgartirildi" })}</span>}
              </div>
              <div role="radiogroup" aria-label={s.name} className="grid flex-none grid-cols-4 gap-0.5 rounded-btn border border-line p-0.5">
                {STATUSES.map((st) => {
                  const on = cur === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={readOnly}
                      title={t(LABEL[st].full)}
                      onClick={() => update((e) => setStatus(e, cellKey(lessonKey, s.id), st))}
                      aria-label={t(LABEL[st].full)}
                      className={`min-h-10 rounded-btn px-2 text-[13px] font-bold disabled:cursor-not-allowed sm:min-w-[72px] sm:px-3 ${!on && readOnly ? "opacity-50" : ""} ${on ? LABEL[st].on : "text-muted hover:bg-surface-2 hover:text-ink"}`}
                    >
                      {t(LABEL[st].short)}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>

      <p className="flex items-start gap-2 border-t border-line bg-surface-2 px-4 py-3 text-[13px] text-muted sm:px-5">
        <span className="mt-px flex-none">
          <I.Info size={16} />
        </span>
        {readOnly
          ? t({ ru: "Посещаемость правится 7 дней после урока. Исправить отметку можно через администрацию.", uz: "Davomat darsdan keyin 7 kun ichida o'zgartiriladi. Belgini ma'muriyat orqali tuzatish mumkin." })
          : t({
              ru: "Демо: изменения сохраняются только в этом браузере. Отметки видны в журнале, на странице урока и у классного руководителя.",
              uz: "Demo: o'zgarishlar faqat shu brauzerda saqlanadi. Belgilar jurnalda, dars sahifasida va sinf rahbarida ko'rinadi.",
            })}
      </p>
    </section>
  );
}
