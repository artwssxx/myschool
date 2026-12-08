"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { MarkBadge } from "@/components/ui";
import { weekdayOf } from "@/lib/data/helpers";
import type { Submission } from "@/lib/data/helpers";
import { tr, type L } from "@/lib/i18n";
import type { AiResult } from "@/lib/staff/ai";
import { fmtDayWd } from "@/lib/staff/format";
import { filterHomework, hwCounts, review, type HwFilter } from "@/lib/staff/homework";
import type { StaffHomework } from "@/lib/staff/records";
import { lessonHref, type StaffDict } from "@/lib/staff/view";
import { DemoNote, EmptyNote, Pill, Segmented, SubjectName, Switch } from "./bits";
import { useHomework, useSubmissions } from "./store";

// Домашние задания учителя: список (фильтры в адресе) и проверка работ выбранного задания.
// Решения по работам — в общем демо-ключе DEMO_KEYS.submissions (ученик видит оценку и комментарий).

type Cls = { id: string; name: L; grade: number; students: string[]; subjectIds: string[] };
type Slot = { weekday: number; period: number; classId: string; subjectId: string };
type Mark = 2 | 3 | 4 | 5;

const TONE: Record<Mark, string> = { 5: "bg-good-soft text-good", 4: "bg-pri-soft text-pri-text", 3: "bg-warn-soft text-warn", 2: "bg-bad-soft text-bad" };

export default function HomeworkBoard(p: {
  dict: StaffDict;
  classes: Cls[];
  slots: Slot[];
  hwMain: StaffHomework[];
  hwOther: StaffHomework[];
  subsSeed: Submission[];
  names: Record<string, string>;
  filter: HwFilter;
  classFilter: string | null;
  selected: string | null;
}) {
  const { base, lang } = useSchool();
  const t = useT();
  const today = p.dict.today;
  const hw = useHomework(p.hwMain, p.hwOther, p.dict.mainClass);
  const subs = useSubmissions(p.subsSeed);
  const clsById = useMemo(() => new Map(p.classes.map((c) => [c.id, c])), [p.classes]);

  const mine = useMemo(() => hw.items.filter((h) => clsById.get(h.classId)?.subjectIds.includes(h.subjectId)), [hw.items, clsById]);
  const subsBy = useMemo(() => {
    const m = new Map<string, Submission[]>();
    for (const s of subs.items) m.set(s.homeworkId, [...(m.get(s.homeworkId) ?? []), s]);
    return m;
  }, [subs.items]);
  const scoped = p.classFilter ? mine.filter((h) => h.classId === p.classFilter) : mine;
  const scopedSubs = useMemo(() => scoped.flatMap((h) => subsBy.get(h.id) ?? []), [scoped, subsBy]);
  const toReview = scopedSubs.filter((s) => s.status === "submitted").length;
  const shown = filterHomework(scoped, scopedSubs, p.filter, today);
  const sel = p.selected ? mine.find((h) => h.id === p.selected) : undefined;

  const href = (o: { cls?: string | null; filter?: HwFilter; hw?: string | null }) => {
    const q = new URLSearchParams();
    const c = o.cls === undefined ? p.classFilter : o.cls;
    const f = o.filter ?? p.filter;
    const h = o.hw === undefined ? p.selected : o.hw;
    if (c) q.set("class", c);
    if (f !== "all") q.set("filter", f);
    if (h) q.set("hw", h);
    const s = q.toString();
    return `${base}/staff/homework${s ? `?${s}` : ""}`;
  };
  const className = (id: string) => tr(lang, p.dict.classes[id] ?? { ru: id, uz: id });

  return (
    <div className="grid gap-4">
      <div className={`grid gap-3 ${sel ? "max-lg:hidden" : ""}`}>
        <nav className="tabs-row" aria-label={t({ ru: "Фильтр заданий", uz: "Vazifalar filtri" })}>
          <Link href={href({ filter: "all", hw: null })} aria-current={p.filter === "all" ? "page" : undefined} className="tab" scroll={false}>
            {t({ ru: "Все задания", uz: "Barcha vazifalar" })}
          </Link>
          <Link href={href({ filter: "review", hw: null })} aria-current={p.filter === "review" ? "page" : undefined} className="tab" scroll={false}>
            {t({ ru: "На проверку", uz: "Tekshirishga" })}
            {toReview > 0 && <span className="ml-1.5 rounded-full bg-warn-soft px-1.5 text-[12px] font-extrabold tabular-nums text-warn">{toReview}</span>}
          </Link>
        </nav>
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" aria-label={t({ ru: "Класс", uz: "Sinf" })}>
          {[null, ...p.classes.map((c) => c.id)].map((id) => {
            const on = (p.classFilter ?? null) === id;
            return (
              <Link
                key={id ?? "all"}
                href={href({ cls: id, hw: null })}
                scroll={false}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-10 flex-none items-center rounded-full border px-4 text-[14px] font-bold ${on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink-2 hover:bg-surface-2"}`}
              >
                {id ? className(id) : t({ ru: "Все классы", uz: "Barcha sinflar" })}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(380px,460px)] lg:items-start">
        <section className={sel ? "max-lg:hidden" : ""} aria-label={t({ ru: "Задания", uz: "Vazifalar" })}>
          {!hw.ready ? (
            <div className="card card-pad text-muted">{t({ ru: "Загрузка…", uz: "Yuklanmoqda…" })}</div>
          ) : shown.length === 0 ? (
            <div className="card card-pad">
              <EmptyNote title={p.filter === "review" ? t({ ru: "Все работы проверены", uz: "Barcha ishlar tekshirilgan" }) : t({ ru: "Заданий пока нет", uz: "Hali vazifalar yo'q" })}>
                {t({ ru: "Задание выдаётся на странице урока — откройте урок из расписания.", uz: "Vazifa dars sahifasida beriladi — darsni jadvaldan oching." })}
              </EmptyNote>
            </div>
          ) : (
            <ul className="grid gap-2">
              {shown.map((h) => {
                const list = subsBy.get(h.id) ?? [];
                const size = clsById.get(h.classId)?.students.length ?? 0;
                const c = hwCounts(list, size);
                const on = sel?.id === h.id;
                const accept = h.acceptWork ?? true;
                return (
                  <li key={h.id}>
                    <Link href={href({ hw: h.id })} scroll={false} aria-current={on ? "true" : undefined} className={`card flex flex-col gap-2 p-3.5 hover:bg-surface-2 sm:p-4 ${on ? "border-pri ring-1 ring-pri" : ""}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-1.5 text-[14.5px] font-bold">
                          <SubjectName s={p.dict.subjects[h.subjectId]} lang={lang} />
                          <span className="flex-none text-muted">· {className(h.classId)}</span>
                        </div>
                        <span className={`flex-none text-[12.5px] font-semibold ${h.due < today ? "text-muted" : h.due === today ? "text-warn" : "text-ink-2"}`}>
                          {t({ ru: "срок", uz: "muddat" })} {fmtDayWd(lang, h.due, true)}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-[14px] text-ink-2">{tr(lang, h.text)}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {c.toReview > 0 && <Pill tone="warn" icon={I.Inbox}>{t({ ru: `на проверку: ${c.toReview}`, uz: `tekshirishga: ${c.toReview}` })}</Pill>}
                        {accept ? (
                          <Pill tone="muted">{t({ ru: `сдали ${size - c.missing} из ${size}`, uz: `${size} dan ${size - c.missing} topshirdi` })}</Pill>
                        ) : (
                          <Pill tone="muted">{t({ ru: "без сдачи работ", uz: "ish topshirilmaydi" })}</Pill>
                        )}
                        {c.graded > 0 && <Pill tone="good">{t({ ru: `оценено: ${c.graded}`, uz: `baholangan: ${c.graded}` })}</Pill>}
                        {c.returned > 0 && <Pill tone="acc">{t({ ru: `на доработке: ${c.returned}`, uz: `qayta ishlashda: ${c.returned}` })}</Pill>}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {sel ? (
          <HomeworkDetail
            key={sel.id}
            h={sel}
            cls={clsById.get(sel.classId)}
            subs={subsBy.get(sel.id) ?? []}
            names={p.names}
            dict={p.dict}
            period={p.slots.find((s) => s.classId === sel.classId && s.subjectId === sel.subjectId && s.weekday === weekdayOf(sel.assigned))?.period ?? null}
            backHref={href({ hw: null })}
            onAccept={(v) => hw.update(sel, { acceptWork: v })}
            onReview={(id, patch) => subs.update(id, patch)}
          />
        ) : !p.selected ? (
          <div className="card card-pad hidden lg:block">
            <EmptyNote icon={I.Inbox} title={t({ ru: "Выберите задание", uz: "Vazifani tanlang" })}>
              {toReview
                ? t({ ru: `Ждут проверки: ${toReview}. Откройте задание из списка, чтобы оценить работы или вернуть их на доработку.`, uz: `Tekshirishni kutmoqda: ${toReview}. Ishlarni baholash yoki qaytarish uchun ro'yxatdan vazifani oching.` })
                : t({ ru: "Откройте задание из списка, чтобы посмотреть сданные работы.", uz: "Topshirilgan ishlarni ko'rish uchun ro'yxatdan vazifani oching." })}
            </EmptyNote>
          </div>
        ) : (
          hw.ready && (
            <div className="card card-pad">
              <EmptyNote icon={I.Alert} title={t({ ru: "Задание не найдено", uz: "Vazifa topilmadi" })}>
                {t({ ru: "Возможно, оно удалено. Выберите задание из списка.", uz: "Ehtimol, u o'chirilgan. Ro'yxatdan vazifani tanlang." })}
              </EmptyNote>
            </div>
          )
        )}
      </div>
    </div>
  );
}

type Tab = "review" | "done" | "missing";

function HomeworkDetail({
  h,
  cls,
  subs,
  names,
  dict,
  period,
  backHref,
  onAccept,
  onReview,
}: {
  h: StaffHomework;
  cls: Cls | undefined;
  subs: Submission[];
  names: Record<string, string>;
  dict: StaffDict;
  period: number | null;
  backHref: string;
  onAccept: (v: boolean) => void;
  onReview: (id: string, patch: Partial<Submission>) => void;
}) {
  const { base, lang } = useSchool();
  const t = useT();
  const accept = h.acceptWork ?? true;
  const c = hwCounts(subs, cls?.students.length ?? 0);
  const pending = subs.filter((s) => s.status === "submitted").sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  const done = subs.filter((s) => s.status !== "submitted").sort((a, b) => (names[a.studentId] ?? "").localeCompare(names[b.studentId] ?? ""));
  const handed = new Set(subs.map((s) => s.studentId));
  const missing = (cls?.students ?? []).filter((id) => !handed.has(id)).sort((a, b) => (names[a] ?? "").localeCompare(names[b] ?? ""));
  const [tab, setTab] = useState<Tab>(pending.length ? "review" : done.length ? "done" : "missing");
  const subject = dict.subjects[h.subjectId];

  return (
    <section className="card overflow-hidden" aria-label={t({ ru: "Проверка работ", uz: "Ishlarni tekshirish" })}>
      <div className="grid gap-3 border-b border-line p-4 sm:p-5">
        <Link href={backHref} scroll={false} className="-mt-1 inline-flex min-h-10 items-center gap-1 justify-self-start text-[14px] font-bold text-muted hover:text-ink lg:hidden">
          <I.ChevronLeft size={17} />
          {t({ ru: "К списку заданий", uz: "Vazifalar ro'yxatiga" })}
        </Link>
        <div>
          <div className="flex items-center gap-1.5 text-[16px] font-bold">
            <SubjectName s={subject} lang={lang} />
            <span className="flex-none text-muted">· {tr(lang, dict.classes[h.classId] ?? { ru: h.classId, uz: h.classId })}</span>
          </div>
          <p className="mt-1.5 whitespace-pre-line text-[14.5px] [overflow-wrap:anywhere]">{tr(lang, h.text)}</p>
          <p className="mt-1.5 text-[13px] text-muted">
            {t({ ru: "Задано", uz: "Berilgan" })} {fmtDayWd(lang, h.assigned, true)} · {t({ ru: "срок", uz: "muddat" })} {fmtDayWd(lang, h.due, true)}
          </p>
        </div>
        {period && (
          <Link href={lessonHref(base, { date: h.assigned, period, classId: h.classId })} className="btn btn-sec justify-self-start">
            <I.Notebook size={17} />
            {t({ ru: "Урок, на котором задано", uz: "Vazifa berilgan dars" })}
          </Link>
        )}
        <div className="rounded-btn border border-line px-3">
          <Switch
            on={accept}
            onChange={onAccept}
            label={t({ ru: "Принимать работы", uz: "Ishlarni qabul qilish" })}
            hint={accept ? t({ ru: "Ученики сдают работу в кабинете и в Telegram", uz: "O'quvchilar ishni kabinetda va Telegramda topshiradi" }) : t({ ru: "Сдача выключена — задание только для сведения", uz: "Topshirish o'chirilgan — vazifa faqat ma'lumot uchun" })}
          />
        </div>
        <div className="grid grid-cols-4 gap-2">
          {(
            [
              [c.submitted, { ru: "сдано", uz: "topshirildi" }, "text-ink"],
              [c.toReview, { ru: "на проверку", uz: "tekshirishga" }, c.toReview ? "text-warn" : "text-ink"],
              [c.graded, { ru: "оценено", uz: "baholandi" }, "text-good"],
              [c.missing, { ru: "не сдали", uz: "topshirmadi" }, c.missing ? "text-bad" : "text-ink"],
            ] as [number, L, string][]
          ).map(([n, label, tone]) => (
            <div key={label.ru} className="rounded-btn bg-surface-2 px-2 py-2 text-center">
              <div className={`h-display text-[20px] tabular-nums ${tone}`}>{n}</div>
              <div className="text-[11.5px] font-semibold leading-tight text-muted">{t(label)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-b border-line px-4 py-3 sm:px-5">
        <Segmented
          value={tab}
          onChange={setTab}
          label={t({ ru: "Работы", uz: "Ishlar" })}
          options={[
            { value: "review", label: `${t({ ru: "Проверить", uz: "Tekshirish" })} · ${pending.length}` },
            { value: "done", label: `${t({ ru: "Готово", uz: "Tayyor" })} · ${done.length}` },
            { value: "missing", label: `${t({ ru: "Не сдали", uz: "Topshirmadi" })} · ${missing.length}` },
          ]}
        />
      </div>

      <div className="grid gap-3 p-4 sm:p-5">
        {tab === "review" &&
          (pending.length ? (
            pending.map((s) => <SubmissionItem key={s.id} s={s} name={names[s.studentId] ?? s.studentId} h={h} grade={cls?.grade ?? 9} subjectName={subject ? tr(lang, subject.name) : ""} onReview={onReview} />)
          ) : (
            <EmptyNote title={t({ ru: "Новых работ нет", uz: "Yangi ishlar yo'q" })}>{t({ ru: "Когда ученик сдаст работу, она появится здесь.", uz: "O'quvchi ishni topshirganda, u shu yerda paydo bo'ladi." })}</EmptyNote>
          ))}
        {tab === "done" &&
          (done.length ? (
            done.map((s) => <SubmissionItem key={s.id} s={s} name={names[s.studentId] ?? s.studentId} h={h} grade={cls?.grade ?? 9} subjectName={subject ? tr(lang, subject.name) : ""} onReview={onReview} />)
          ) : (
            <EmptyNote icon={I.Inbox} title={t({ ru: "Проверенных работ пока нет", uz: "Hali tekshirilgan ishlar yo'q" })} />
          ))}
        {tab === "missing" &&
          (missing.length ? (
            <ul className="flex flex-wrap gap-1.5">
              {missing.map((id) => (
                <li key={id} className="chip bg-surface-2 text-ink-2">
                  {names[id] ?? id}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyNote title={t({ ru: "Сдали все", uz: "Hammasi topshirdi" })} />
          ))}
        <DemoNote lang={lang}>{t({ ru: "Демо: оценки и комментарии сохраняются в этом браузере; ученик видит их в своём кабинете.", uz: "Demo: baholar va izohlar shu brauzerda saqlanadi; o'quvchi ularni o'z kabinetida ko'radi." })}</DemoNote>
      </div>
    </section>
  );
}

function SubmissionItem({ s, name, h, grade, subjectName, onReview }: { s: Submission; name: string; h: StaffHomework; grade: number; subjectName: string; onReview: (id: string, patch: Partial<Submission>) => void }) {
  const { school, lang } = useSchool();
  const t = useT();
  const [editing, setEditing] = useState(s.status === "submitted");
  const [mark, setMark] = useState<Mark | null>(s.grade ?? null);
  const [comment, setComment] = useState(s.comment ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [ai, setAi] = useState<{ busy: boolean; res: AiResult | null; error: boolean }>({ busy: false, res: null, error: false });

  const save = (kind: "grade" | "return") => {
    const patch = kind === "grade" ? (mark ? review({ kind, grade: mark, comment }) : null) : review({ kind, comment });
    if (!patch) {
      setErr(kind === "grade" ? t({ ru: "Выберите оценку", uz: "Bahoni tanlang" }) : t({ ru: "Напишите, что нужно исправить", uz: "Nimani tuzatish kerakligini yozing" }));
      return;
    }
    setErr(null);
    onReview(s.id, patch);
    setEditing(false);
  };

  const runAi = async () => {
    setAi({ busy: true, res: null, error: false });
    try {
      const text = tr(lang, h.text);
      const res = await fetch("/api/teacher-ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug: school.slug, lang, tool: "check", subject: subjectName || "—", topic: text.slice(0, 200), grade: Math.min(11, Math.max(1, grade)), task: text.slice(0, 2000), work: (s.text || s.files.join(", ") || "—").slice(0, 8000) }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setAi({ busy: false, res: (await res.json()) as AiResult, error: false });
    } catch {
      setAi({ busy: false, res: null, error: true });
    }
  };

  return (
    <article className="rounded-card border border-line">
      <div className="flex flex-wrap items-start justify-between gap-2 p-3">
        <div className="min-w-0">
          <div className="text-[15px] font-bold">{name}</div>
          <div className="text-[12.5px] text-muted">
            {t({ ru: "Сдано", uz: "Topshirildi" })} {fmtDayWd(lang, s.submittedAt, true)}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {s.late && <Pill tone="warn" icon={I.Clock}>{t({ ru: "с опозданием", uz: "kechikib" })}</Pill>}
          {s.status === "graded" && s.grade && <MarkBadge value={s.grade} size="sm" />}
          {s.status === "returned" && <Pill tone="acc" icon={I.Repeat}>{t({ ru: "на доработке", uz: "qayta ishlashda" })}</Pill>}
        </div>
      </div>
      {(s.text || s.files.length > 0 || s.studentComment) && (
        <div className="grid gap-2 px-3 pb-3">
          {s.text && <p className="whitespace-pre-line rounded-btn bg-surface-2 px-3 py-2 text-[14px] [overflow-wrap:anywhere]">{s.text}</p>}
          {s.studentComment && (
            <p className="text-[13.5px] text-ink-2 [overflow-wrap:anywhere]">
              <span className="font-semibold text-muted">{t({ ru: "Комментарий ученика", uz: "O'quvchi izohi" })}:</span> {s.studentComment}
            </p>
          )}
          {s.files.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {s.files.map((f) => (
                <span key={f} className="chip bg-surface-2 text-ink-2" title={t({ ru: "Файл (демо — без загрузки)", uz: "Fayl (demo — yuklab olinmaydi)" })}>
                  <I.FileText size={13} />
                  <span className="truncate">{f}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {!editing ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2">
          <p className="min-w-0 text-[13.5px] text-ink-2 [overflow-wrap:anywhere]">{s.comment ? `«${s.comment}»` : <span className="text-muted">{t({ ru: "Без комментария", uz: "Izohsiz" })}</span>}</p>
          <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
            <I.Pencil size={16} />
            {t({ ru: "Изменить", uz: "O'zgartirish" })}
          </button>
        </div>
      ) : (
        <div className="grid gap-2 border-t border-line p-3">
          <div role="radiogroup" aria-label={t({ ru: "Оценка", uz: "Baho" })} className="grid grid-cols-4 gap-1.5">
            {([5, 4, 3, 2] as Mark[]).map((v) => (
              <button key={v} type="button" role="radio" aria-checked={mark === v} onClick={() => setMark(mark === v ? null : v)} className={`h-10 rounded-chip text-[17px] font-extrabold tabular-nums ${TONE[v]} ${mark === v ? "ring-2 ring-current" : "opacity-80"}`}>
                {v}
              </button>
            ))}
          </div>
          <input
            className="field min-h-10 py-2 text-[14px]"
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            aria-label={t({ ru: "Комментарий ученику", uz: "O'quvchiga izoh" })}
            placeholder={t({ ru: "Комментарий ученику: что получилось, что исправить", uz: "O'quvchiga izoh: nima chiqdi, nimani tuzatish kerak" })}
          />
          {err && (
            <p className="text-[13px] font-semibold text-bad" role="alert">
              {err}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-pri" onClick={() => save("grade")}>
              <I.Check size={17} />
              {t({ ru: "Оценить", uz: "Baholash" })}
            </button>
            <button type="button" className="btn btn-sec" onClick={() => save("return")}>
              <I.Repeat size={17} />
              {t({ ru: "На доработку", uz: "Qayta ishlashga" })}
            </button>
            <button type="button" className="btn btn-ghost px-3" onClick={runAi} disabled={ai.busy}>
              <I.Sparkles size={17} />
              {ai.busy ? t({ ru: "Проверяю…", uz: "Tekshirilmoqda…" }) : t({ ru: "ИИ-проверка", uz: "AI tekshiruvi" })}
            </button>
          </div>
          {ai.error && <p className="text-[13px] font-semibold text-bad">{t({ ru: "Не удалось проверить. Попробуйте ещё раз через минуту.", uz: "Tekshirib bo'lmadi. Bir daqiqadan so'ng qayta urinib ko'ring." })}</p>}
          {ai.res && (
            <div className="grid gap-2 rounded-btn bg-surface-2 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-bold">{ai.res.mode === "ai" ? t({ ru: "Подсказка ИИ", uz: "AI maslahati" }) : t({ ru: "Проверка по правилам (без ИИ)", uz: "Qoidalar bo'yicha tekshiruv (AIsiz)" })}</span>
                {ai.res.check && (
                  <span className="text-[13px] text-muted">
                    {ai.res.check.percent}% · {t({ ru: "предлагает", uz: "taklif" })} <b className="text-ink">{ai.res.check.grade}</b>
                  </span>
                )}
              </div>
              {ai.res.check && (
                <ul className="grid gap-1 text-[13px]">
                  {ai.res.check.scores.map((x) => (
                    <li key={x.criterion} className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate">{x.criterion}</span>
                      <span className="flex gap-0.5" aria-hidden="true">
                        {Array.from({ length: x.max }, (_, i) => (
                          <span key={i} className={`h-2 w-4 rounded-full ${i < x.score ? "bg-pri" : "bg-line-2"}`} />
                        ))}
                      </span>
                      <span className="w-8 text-right tabular-nums text-muted">
                        {x.score}/{x.max}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {ai.res.mode === "ai" && <p className="max-h-48 overflow-auto whitespace-pre-line text-[13px] text-ink-2">{ai.res.text}</p>}
              {ai.res.check && (
                <button type="button" className="btn btn-sec justify-self-start" onClick={() => setMark(ai.res!.check!.grade)}>
                  {t({ ru: `Поставить ${ai.res.check.grade}`, uz: `${ai.res.check.grade} qo'yish` })}
                </button>
              )}
              <p className="text-[12px] text-muted">{t({ ru: "Это подсказка, а не оценка: решение — за учителем.", uz: "Bu maslahat, baho emas: qaror o'qituvchida." })}</p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
