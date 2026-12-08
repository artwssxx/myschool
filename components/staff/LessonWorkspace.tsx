"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { demoId } from "@/lib/demo-store";
import type { AttendanceStatus, Excuse, ISODate, LessonChange, MarkKind, Submission, WorkOff } from "@/lib/data/helpers";
import { addDays } from "@/lib/data/helpers";
import { fmtDay, tr, type L } from "@/lib/i18n";
import type { MarkValue } from "@/lib/journal";
import type { StaffExam } from "@/lib/staff/exams";
import { EXAM_KIND_LABEL } from "@/lib/staff/exams";
import { fmtDayWd } from "@/lib/staff/format";
import { homeworkAt, homeworkDueAt, hwCounts, newHomework } from "@/lib/staff/homework";
import type { StaffHomework } from "@/lib/staff/records";
import { applyChanges, isActive, type TeacherLesson } from "@/lib/staff/schedule";
import type { StaffDict } from "@/lib/staff/view";
import { DemoNote, Pill, Segmented, StatePills } from "./bits";
import LessonRoster, { type StudentLite } from "./LessonRoster";
import { useExams, useHomework, useLessonChanges, useLessonInfo, useSubmissions, type Material } from "./store";

type Props = {
  dict: StaffDict;
  now: string;
  lesson: TeacherLesson;
  students: StudentLite[];
  baseStatuses: Record<string, AttendanceStatus>;
  baseMarks: Record<string, { value: MarkValue; kind: MarkKind }>;
  defaultTopic: L | null;
  untaken: boolean;
  nextLesson: { date: ISODate; period: number } | null;
  siblings: { key: string; classId: string; date: ISODate; period: number }[];
  changesSeed: LessonChange[];
  hwSeed: StaffHomework[];
  subsSeed: Submission[];
  workOffsSeed: WorkOff[];
  excusesSeed: Excuse[];
  examsSeed: StaffExam[];
  teacherId: string;
};

export default function LessonWorkspace(p: Props) {
  const { lang } = useSchool();
  const t = useT();
  const { dict } = p;
  const changes = useLessonChanges(p.changesSeed);
  const lesson = applyChanges([p.lesson], changes.items, { date: p.lesson.date, teacherId: dict.me, bells: dict.bells })[0] ?? p.lesson;
  const exams = useExams(p.examsSeed);
  const exam = exams.items.find((e) => e.status === "planned" && e.classId === lesson.classId && e.date === lesson.date && e.subjectId === lesson.subjectId);

  return (
    <div className="grid gap-4">
      {(lesson.state !== "normal" || lesson.roomChanged || exam) && (
        <div className="flex flex-wrap gap-2">
          <StatePills l={lesson} dict={dict} lang={lang} />
          {exam && <Pill tone="acc" icon={I.Target}>{`${t(EXAM_KIND_LABEL[exam.kind])}: ${tr(lang, exam.title)}`}</Pill>}
        </div>
      )}
      {!isActive(lesson) && (
        <p className="rounded-btn bg-warn-soft px-3 py-2 text-[14px] font-semibold text-warn">
          {lesson.state === "cancelled" ? t({ ru: "Урок отменён администрацией.", uz: "Dars ma'muriyat tomonidan bekor qilingan." }) : t({ ru: `Урок ведёт другой учитель: ${dict.teachers[lesson.otherTeacherId ?? ""] ?? ""}.`, uz: `Darsni boshqa o'qituvchi o'tadi: ${dict.teachers[lesson.otherTeacherId ?? ""] ?? ""}.` })}
        </p>
      )}

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <div className="order-2 lg:order-none">
            <LessonRoster
              lesson={lesson}
              today={dict.today}
              now={p.now}
              students={p.students}
              baseStatuses={p.baseStatuses}
              baseMarks={p.baseMarks}
              untaken={p.untaken}
              nextLesson={p.nextLesson}
              workOffsSeed={p.workOffsSeed}
              excusesSeed={p.excusesSeed}
              teacherId={p.teacherId}
            />
          </div>
        </div>
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <div className="order-1 lg:order-none">
            <TopicCard lessonKey={lesson.key} defaultTopic={p.defaultTopic} />
          </div>
          <div className="order-3 lg:order-none">
            <HomeworkCard {...p} lesson={lesson} />
          </div>
          <div className="order-4 lg:order-none">
            <MaterialsCard lessonKey={lesson.key} siblings={p.siblings} dict={dict} />
          </div>
          <div className="order-5 lg:order-none">
            <SubmissionsCard {...p} lesson={lesson} />
          </div>
          <div className="order-6 lg:order-none">
            <DemoNote lang={lang} />
          </div>
        </div>
      </div>
    </div>
  );
}

function CardTitle({ icon: Icon, children, extra }: { icon: (p: { size?: number }) => React.ReactNode; children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-[15px] font-bold">
        <span className="text-muted">
          <Icon size={18} />
        </span>
        {children}
      </h2>
      {extra}
    </div>
  );
}

// ——— Тема урока ———

function TopicCard({ lessonKey, defaultTopic }: { lessonKey: string; defaultTopic: L | null }) {
  const { lang } = useSchool();
  const t = useT();
  const info = useLessonInfo();
  const saved = info.map[lessonKey]?.topic;
  const current = saved ?? (defaultTopic ? tr(lang, defaultTopic) : "");
  const [draft, setDraft] = useState<string | null>(null);
  const editing = draft !== null;
  return (
    <section className="card card-pad">
      <CardTitle
        icon={I.BookOpen}
        extra={
          !editing && (
            <button type="button" className="btn btn-ghost min-h-10 px-3 text-[13px]" onClick={() => setDraft(current)}>
              <I.Pencil size={16} />
              {t({ ru: "Изменить", uz: "O'zgartirish" })}
            </button>
          )
        }
      >
        {t({ ru: "Тема урока", uz: "Dars mavzusi" })}
      </CardTitle>
      {editing ? (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            info.patch(lessonKey, { topic: draft.trim() || undefined });
            setDraft(null);
          }}
        >
          <input className="field" value={draft} maxLength={200} autoFocus onChange={(e) => setDraft(e.target.value)} aria-label={t({ ru: "Тема урока", uz: "Dars mavzusi" })} />
          <div className="flex gap-2">
            <button className="btn btn-pri">{t({ ru: "Сохранить", uz: "Saqlash" })}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
          </div>
        </form>
      ) : current ? (
        <p className="text-[16px] font-semibold">{current}</p>
      ) : (
        <p className="text-[14px] text-muted">{t({ ru: "Тема не указана", uz: "Mavzu ko'rsatilmagan" })}</p>
      )}
      <p className="mt-2 text-[12.5px] text-muted">{t({ ru: "Тема видна в журнале и у учеников в расписании.", uz: "Mavzu jurnalda va o'quvchilar jadvalida ko'rinadi." })}</p>
    </section>
  );
}

// ——— Домашнее задание ———

function HomeworkCard(p: Props & { lesson: TeacherLesson }) {
  const { lang } = useSchool();
  const t = useT();
  const { lesson, dict } = p;
  const hw = useHomework(
    p.hwSeed.filter((h) => h.classId === dict.mainClass),
    p.hwSeed.filter((h) => h.classId !== dict.mainClass),
    dict.mainClass,
  );
  const cur = homeworkAt(hw.items, lesson);
  const defDue = p.nextLesson?.date ?? addDays(lesson.date, 7);
  const [text, setText] = useState("");
  const [due, setDue] = useState(defDue);
  const [accept, setAccept] = useState(true);
  const [edit, setEdit] = useState(false);
  const [err, setErr] = useState(false);

  const submit = () => {
    const h = newHomework({ id: cur?.id ?? demoId("hw"), classId: lesson.classId, subjectId: lesson.subjectId, date: lesson.date, due, text, acceptWork: accept, teacherId: dict.me });
    if (!h) return setErr(true);
    setErr(false);
    if (cur) hw.update(cur, { text: h.text, due: h.due, acceptWork: h.acceptWork });
    else hw.add(h);
    setEdit(false);
    setText("");
  };
  const startEdit = () => {
    if (!cur) return;
    setText(tr(lang, cur.text));
    setDue(cur.due);
    setAccept(cur.acceptWork !== false);
    setEdit(true);
  };
  const showForm = !cur || edit;

  return (
    <section id="homework" className="card card-pad scroll-mt-20">
      <CardTitle icon={I.Pencil}>{t({ ru: "Домашнее задание", uz: "Uy vazifasi" })}</CardTitle>
      {cur && !edit && (
        <div>
          <p className="whitespace-pre-line text-[15px]">{tr(lang, cur.text)}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Pill tone="pri" icon={I.Calendar}>
              {t({ ru: "Срок", uz: "Muddat" })}: {fmtDayWd(lang, cur.due, true)}
            </Pill>
            {cur.acceptWork !== false ? <Pill tone="good" icon={I.Upload}>{t({ ru: "Принимаю работы", uz: "Ishlarni qabul qilaman" })}</Pill> : <Pill tone="muted">{t({ ru: "Без сдачи онлайн", uz: "Onlayn topshirishsiz" })}</Pill>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-sec min-h-10 px-3 text-[13px]" onClick={startEdit}>
              <I.Pencil size={16} />
              {t({ ru: "Изменить", uz: "O'zgartirish" })}
            </button>
            <button type="button" className="btn btn-ghost min-h-10 px-3 text-[13px]" onClick={() => hw.update(cur, { acceptWork: cur.acceptWork === false })}>
              {cur.acceptWork === false ? t({ ru: "Принимать работы", uz: "Ishlarni qabul qilish" }) : t({ ru: "Не принимать работы", uz: "Ishlarni qabul qilmaslik" })}
            </button>
            <button type="button" className="btn btn-ghost min-h-10 px-3 text-[13px] text-bad" onClick={() => hw.remove(cur)}>
              <I.Trash size={16} />
              {t({ ru: "Удалить", uz: "O'chirish" })}
            </button>
          </div>
        </div>
      )}
      {showForm && (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <textarea
            className="field min-h-[96px] text-[15px]"
            value={text}
            maxLength={2000}
            onChange={(e) => setText(e.target.value)}
            placeholder={t({ ru: "Например: № 214–218, повторить параграф 12", uz: "Masalan: № 214–218, 12-paragrafni takrorlash" })}
            aria-label={t({ ru: "Текст задания", uz: "Topshiriq matni" })}
            aria-invalid={err || undefined}
          />
          {err && <p className="text-[13px] font-semibold text-bad">{t({ ru: "Напишите задание; срок — не раньше урока.", uz: "Topshiriqni yozing; muddat — darsdan oldin bo'lmasin." })}</p>}
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-[12px] font-bold text-muted">
              {t({ ru: "Срок сдачи", uz: "Topshirish muddati" })}
              <input type="date" className="field text-[14px] font-semibold text-ink" value={due} min={lesson.date} onChange={(e) => setDue(e.target.value || defDue)} />
            </label>
            <label className="flex min-h-11 items-center gap-2 text-[14px] font-semibold">
              <input type="checkbox" className="h-5 w-5 accent-[var(--pri)]" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
              {t({ ru: "Принимать работы", uz: "Ishlarni qabul qilish" })}
            </label>
          </div>
          {due === p.nextLesson?.date && <p className="text-[12.5px] text-muted">{t({ ru: "Срок по умолчанию — следующий урок предмета.", uz: "Standart muddat — fanning keyingi darsi." })}</p>}
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-pri">
              <I.Send size={17} />
              {cur ? t({ ru: "Сохранить", uz: "Saqlash" }) : t({ ru: "Задать", uz: "Berish" })}
            </button>
            {edit && (
              <button type="button" className="btn btn-ghost" onClick={() => setEdit(false)}>
                {t({ ru: "Отмена", uz: "Bekor qilish" })}
              </button>
            )}
          </div>
          <p className="text-[12.5px] text-muted">{t({ ru: "Ученики увидят задание в кабинете и в Telegram.", uz: "O'quvchilar vazifani kabinetda va Telegramda ko'radi." })}</p>
        </form>
      )}
    </section>
  );
}

// ——— Материалы ———

function MaterialsCard({ lessonKey, siblings, dict }: { lessonKey: string; siblings: Props["siblings"]; dict: StaffDict }) {
  const { lang } = useSchool();
  const t = useT();
  const info = useLessonInfo();
  const list = info.map[lessonKey]?.materials ?? [];
  const [kind, setKind] = useState<"link" | "file">("link");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const okUrl = /^https?:\/\/\S+\.\S+/.test(url.trim());

  const add = (m: Material) => {
    info.patch(lessonKey, { materials: [...list, m] });
    setTitle("");
    setUrl("");
  };
  const copy = () => {
    for (const s of siblings) {
      const cur = info.map[s.key]?.materials ?? [];
      const missing = list.filter((m) => !cur.some((x) => x.title === m.title && x.url === m.url));
      if (missing.length) info.patch(s.key, { materials: [...cur, ...missing.map((m) => ({ ...m, id: demoId("mat") }))] });
    }
    setCopied(true);
  };

  return (
    <section id="materials" className="card card-pad scroll-mt-20">
      <CardTitle icon={I.Folder}>{t({ ru: "Материалы", uz: "Materiallar" })}</CardTitle>
      {list.length ? (
        <ul className="mb-3 flex flex-col gap-1.5">
          {list.map((m) => (
            <li key={m.id} className="flex items-center gap-2 rounded-btn bg-surface-2 px-3 py-2">
              <span className="flex-none text-muted">{m.kind === "link" ? <I.Link size={17} /> : <I.FileText size={17} />}</span>
              {m.kind === "link" && m.url ? (
                <a href={m.url} target="_blank" rel="noopener noreferrer nofollow" className="min-w-0 flex-1 truncate text-[14px] font-semibold text-pri-text hover:underline">
                  {m.title || m.url}
                </a>
              ) : (
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{m.title}</span>
              )}
              <button type="button" className="flex h-10 w-10 flex-none items-center justify-center rounded-btn text-muted hover:bg-surface hover:text-bad" aria-label={t({ ru: "Удалить материал", uz: "Materialni o'chirish" })} onClick={() => info.patch(lessonKey, { materials: list.filter((x) => x.id !== m.id) })}>
                <I.Trash size={16} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 text-[14px] text-muted">{t({ ru: "Добавьте презентацию, ссылку на видео или файл с заданиями.", uz: "Taqdimot, video havolasi yoki topshiriqlar faylini qo'shing." })}</p>
      )}
      <Segmented
        label={t({ ru: "Тип материала", uz: "Material turi" })}
        value={kind}
        onChange={setKind}
        options={[
          { value: "link", label: t({ ru: "Ссылка", uz: "Havola" }) },
          { value: "file", label: t({ ru: "Файл", uz: "Fayl" }) },
        ]}
      />
      {kind === "link" ? (
        <form
          className="mt-2 grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (okUrl) add({ id: demoId("mat"), kind: "link", title: title.trim() || url.trim(), url: url.trim() });
          }}
        >
          <input className="field text-[14px]" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" inputMode="url" aria-label={t({ ru: "Адрес ссылки", uz: "Havola manzili" })} />
          <input className="field text-[14px]" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder={t({ ru: "Название (необязательно)", uz: "Nomi (ixtiyoriy)" })} aria-label={t({ ru: "Название", uz: "Nomi" })} />
          <button className="btn btn-sec" disabled={!okUrl}>
            <I.Plus size={17} />
            {t({ ru: "Добавить ссылку", uz: "Havola qo'shish" })}
          </button>
        </form>
      ) : (
        <div className="mt-2 grid gap-2">
          <input
            ref={fileRef}
            type="file"
            className="sr-only"
            id={`file-${lessonKey}`}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) add({ id: demoId("mat"), kind: "file", title: f.name.slice(0, 120) });
              e.target.value = "";
            }}
          />
          <label htmlFor={`file-${lessonKey}`} className="btn btn-sec cursor-pointer">
            <I.Upload size={17} />
            {t({ ru: "Выбрать файл", uz: "Faylni tanlash" })}
          </label>
          <p className="text-[12.5px] text-muted">{t({ ru: "Демо: сохраняется только имя файла.", uz: "Demo: faqat fayl nomi saqlanadi." })}</p>
        </div>
      )}
      {siblings.length > 0 && list.length > 0 && (
        <div className="mt-3 border-t border-line pt-3">
          <button type="button" className="btn btn-ghost min-h-10 px-3 text-[13px]" onClick={copy}>
            <I.Copy size={16} />
            {t({ ru: "Скопировать в другие классы этой недели", uz: "Shu haftaning boshqa sinflariga nusxalash" })}
          </button>
          <p className="mt-1 text-[12.5px] text-muted">
            {copied ? t({ ru: "Скопировано: ", uz: "Nusxalandi: " }) : ""}
            {siblings.map((s) => `${tr(lang, dict.classes[s.classId] ?? { ru: s.classId, uz: s.classId })} (${fmtDay(lang, s.date, true)})`).join(", ")}
          </p>
        </div>
      )}
    </section>
  );
}

// ——— Сданные работы ———

function SubmissionsCard(p: Props & { lesson: TeacherLesson }) {
  const { base, lang } = useSchool();
  const t = useT();
  const { lesson, dict } = p;
  const hw = useHomework(
    p.hwSeed.filter((h) => h.classId === dict.mainClass),
    p.hwSeed.filter((h) => h.classId !== dict.mainClass),
    dict.mainClass,
  );
  const subs = useSubmissions(p.subsSeed);
  const due = homeworkDueAt(hw.items, lesson);
  const list = due ? subs.items.filter((s) => s.homeworkId === due.id) : [];
  const c = hwCounts(list, p.students.length);
  const names = Object.fromEntries(p.students.map((s) => [s.id, s.short]));
  return (
    <section className="card card-pad">
      <CardTitle icon={I.Inbox}>{t({ ru: "Работы к этому уроку", uz: "Shu darsga ishlar" })}</CardTitle>
      {!due ? (
        <p className="text-[14px] text-muted">{t({ ru: "К этому уроку задание не задавали.", uz: "Bu darsga vazifa berilmagan." })}</p>
      ) : (
        <>
          <p className="text-[14px] text-ink-2">
            <span className="font-semibold">{tr(lang, due.text)}</span>
            <span className="text-muted"> · {t({ ru: `задано ${fmtDay("ru", due.assigned, true)}`, uz: `${fmtDay("uz", due.assigned, true)} berilgan` })}</span>
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <Mini n={c.submitted} label={t({ ru: "сдано", uz: "topshirildi" })} />
            <Mini n={c.toReview} label={t({ ru: "на проверке", uz: "tekshiruvda" })} tone={c.toReview ? "text-pri-text" : undefined} />
            <Mini n={c.missing} label={t({ ru: "не сдали", uz: "topshirmadi" })} tone={c.missing ? "text-warn" : undefined} />
          </div>
          {list.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {list.slice(0, 12).map((s) => (
                <li key={s.id}>
                  <Pill tone={s.status === "graded" ? "good" : s.status === "returned" ? "warn" : "pri"} title={s.late ? t({ ru: "Сдано с опозданием", uz: "Kechikib topshirilgan" }) : undefined}>
                    {names[s.studentId] ?? ""}
                    {s.grade ? ` · ${s.grade}` : ""}
                    {s.late ? ` · ${t({ ru: "позже", uz: "kech" })}` : ""}
                  </Pill>
                </li>
              ))}
              {list.length > 12 && <li className="text-[13px] text-muted">+{list.length - 12}</li>}
            </ul>
          )}
          <Link href={`${base}/staff/homework?hw=${encodeURIComponent(due.id)}`} className="btn btn-sec mt-3">
            {t({ ru: "Проверить работы", uz: "Ishlarni tekshirish" })}
            <I.ChevronRight size={17} />
          </Link>
        </>
      )}
    </section>
  );
}

function Mini({ n, label, tone }: { n: number; label: string; tone?: string }) {
  return (
    <div className="rounded-btn bg-surface-2 px-2 py-2">
      <div className={`h-display text-[20px] tabular-nums ${tone ?? ""}`}>{n}</div>
      <div className="text-[12px] font-semibold text-muted">{label}</div>
    </div>
  );
}
