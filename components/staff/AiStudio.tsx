"use client";

import { Fragment, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { AiResult, AiTool } from "@/lib/staff/ai";
import { downloadText } from "@/lib/staff/format";
import { Pill } from "./bits";

// Форма инструмента ИИ для урока и результат: копировать, скачать .txt или .md.
// Запрос — POST /api/teacher-ai (Gemini при ключе, иначе шаблоны на данных предмета).

type Subj = { id: string; name: string; color: string };
type Cls = { id: string; name: string; grade: number; subjectIds: string[] };

export default function AiStudio({
  tool,
  subjects,
  classes,
  topics,
  criteria: defaultCriteria,
  initial,
}: {
  tool: AiTool;
  subjects: Subj[];
  classes: Cls[];
  topics: Record<string, string[]>;
  criteria: string[];
  initial: { subject?: string; classId?: string; topic?: string };
}) {
  const { school, lang } = useSchool();
  const t = useT();
  const [subject, setSubject] = useState(subjects.find((s) => s.id === initial.subject)?.id ?? subjects[0]?.id ?? "");
  const classFor = (sid: string) => classes.filter((c) => c.subjectIds.includes(sid));
  const [classId, setClassId] = useState(classFor(subject).find((c) => c.id === initial.classId)?.id ?? classFor(subject)[0]?.id ?? classes[0]?.id ?? "");
  const [topic, setTopic] = useState((initial.topic ?? topics[subject]?.at(-1) ?? "").slice(0, 200));
  const [count, setCount] = useState(tool === "handout" ? 6 : 5);
  const [minutes, setMinutes] = useState(45);
  const [task, setTask] = useState("");
  const [work, setWork] = useState("");
  const [criteria, setCriteria] = useState<string[]>(defaultCriteria);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<AiResult | null>(null);
  const [copied, setCopied] = useState(false);

  const subj = subjects.find((s) => s.id === subject);
  const cls = classes.find((c) => c.id === classId);
  const label = "grid gap-1 text-[12.5px] font-bold uppercase tracking-wider text-muted";
  const field = "field text-[15px] font-semibold normal-case tracking-normal text-ink";

  const run = async () => {
    if (!topic.trim()) return setErr(t({ ru: "Напишите тему урока.", uz: "Dars mavzusini yozing." }));
    if (tool === "check" && !work.trim()) return setErr(t({ ru: "Вставьте текст работы ученика.", uz: "O'quvchi ishining matnini kiriting." }));
    setErr(null);
    setBusy(true);
    setCopied(false);
    try {
      const body = {
        slug: school.slug,
        lang,
        tool,
        subject: subj?.name ?? "—",
        topic: topic.trim().slice(0, 200),
        grade: Math.min(11, Math.max(1, cls?.grade ?? 9)),
        ...(tool === "questions" || tool === "handout" ? { count } : {}),
        ...(tool === "plan" ? { minutes } : {}),
        ...(tool === "check" ? { task: task.slice(0, 2000), work: work.slice(0, 8000), criteria: criteria.map((c) => c.trim()).filter(Boolean).slice(0, 8) } : {}),
      };
      const r = await fetch("/api/teacher-ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (r.status === 429) throw new Error("rate");
      if (!r.ok) throw new Error("http");
      setRes((await r.json()) as AiResult);
    } catch (e) {
      setErr(e instanceof Error && e.message === "rate" ? t({ ru: "Слишком много запросов. Подождите минуту.", uz: "So'rovlar juda ko'p. Bir daqiqa kuting." }) : t({ ru: "Не удалось получить ответ. Попробуйте ещё раз.", uz: "Javob olib bo'lmadi. Qayta urinib ko'ring." }));
    } finally {
      setBusy(false);
    }
  };

  const fileBase = `${tool}-${(subj?.name ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-")}-${cls?.name ?? ""}`.replace(/-+$/g, "");
  const plain = (md: string) => md.replace(/^#+\s*/gm, "").replace(/\*\*(.+?)\*\*/g, "$1");

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start">
      <form
        className="card card-pad grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>
            {t({ ru: "Предмет", uz: "Fan" })}
            <select
              className={field}
              value={subject}
              onChange={(e) => {
                const v = e.target.value;
                setSubject(v);
                if (!classFor(v).some((c) => c.id === classId)) setClassId(classFor(v)[0]?.id ?? classId);
                setTopic(topics[v]?.at(-1) ?? "");
              }}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            {t({ ru: "Класс", uz: "Sinf" })}
            <select className={field} value={classId} onChange={(e) => setClassId(e.target.value)}>
              {(classFor(subject).length ? classFor(subject) : classes).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className={label}>
          {t({ ru: "Тема", uz: "Mavzu" })}
          <input className={field} value={topic} maxLength={200} onChange={(e) => setTopic(e.target.value)} list="ai-topics" placeholder={t({ ru: "Тема урока", uz: "Dars mavzusi" })} />
          <datalist id="ai-topics">
            {(topics[subject] ?? []).map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        </label>
        {(topics[subject]?.length ?? 0) > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label={t({ ru: "Темы предмета", uz: "Fan mavzulari" })}>
            {(topics[subject] ?? []).slice(-4).map((x) => (
              <button key={x} type="button" onClick={() => setTopic(x)} className={`min-h-9 rounded-full border px-3 text-[12.5px] font-semibold ${topic === x ? "border-pri bg-pri-soft text-pri-text" : "border-line text-ink-2 hover:bg-surface-2"}`}>
                {x}
              </button>
            ))}
          </div>
        )}

        {(tool === "questions" || tool === "handout") && (
          <label className={label}>
            {tool === "questions" ? t({ ru: "Сколько вопросов", uz: "Nechta savol" }) : t({ ru: "Сколько заданий", uz: "Nechta topshiriq" })}
            <select className={field} value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[3, 5, 6, 8, 10, 12, 15].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
        {tool === "plan" && (
          <label className={label}>
            {t({ ru: "Длительность", uz: "Davomiyligi" })}
            <select className={field} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {[40, 45, 80, 90].map((n) => (
                <option key={n} value={n}>
                  {t({ ru: `${n} минут`, uz: `${n} daqiqa` })}
                </option>
              ))}
            </select>
          </label>
        )}
        {tool === "check" && (
          <>
            <label className={label}>
              {t({ ru: "Задание (необязательно)", uz: "Topshiriq (ixtiyoriy)" })}
              <textarea className={`${field} min-h-[60px] font-normal`} value={task} maxLength={2000} onChange={(e) => setTask(e.target.value)} />
            </label>
            <label className={label}>
              {t({ ru: "Работа ученика", uz: "O'quvchi ishi" })}
              <textarea className={`${field} min-h-[140px] font-normal`} value={work} maxLength={8000} onChange={(e) => setWork(e.target.value)} placeholder={t({ ru: "Вставьте текст ответа. Не добавляйте фамилию и другие личные данные.", uz: "Javob matnini qo'ying. Familiya va boshqa shaxsiy ma'lumotlarni qo'shmang." })} />
            </label>
            <fieldset className="grid gap-1.5">
              <legend className="mb-1 text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Критерии (0–3 балла)", uz: "Mezonlar (0–3 ball)" })}</legend>
              {criteria.map((c, i) => (
                <div key={i} className="flex gap-1.5">
                  <input className="field min-h-10 min-w-0 flex-1 py-2 text-[14px]" value={c} maxLength={200} onChange={(e) => setCriteria(criteria.map((x, j) => (j === i ? e.target.value : x)))} aria-label={t({ ru: `Критерий ${i + 1}`, uz: `${i + 1}-mezon` })} />
                  <button type="button" className="btn btn-ghost w-10 flex-none px-0" onClick={() => setCriteria(criteria.filter((_, j) => j !== i))} disabled={criteria.length <= 1} aria-label={t({ ru: "Убрать критерий", uz: "Mezonni olib tashlash" })}>
                    <I.Close size={16} />
                  </button>
                </div>
              ))}
              {criteria.length < 8 && (
                <button type="button" className="btn btn-ghost justify-self-start" onClick={() => setCriteria([...criteria, ""])}>
                  <I.Plus size={16} />
                  {t({ ru: "Критерий", uz: "Mezon" })}
                </button>
              )}
            </fieldset>
          </>
        )}

        {err && (
          <p role="alert" className="text-[13.5px] font-semibold text-bad">
            {err}
          </p>
        )}
        <button type="submit" className="btn btn-pri" disabled={busy}>
          <I.Sparkles size={18} />
          {busy ? t({ ru: "Готовлю…", uz: "Tayyorlanmoqda…" }) : tool === "check" ? t({ ru: "Проверить", uz: "Tekshirish" }) : t({ ru: "Сгенерировать", uz: "Yaratish" })}
        </button>
        <p className="text-[12.5px] text-muted">{t({ ru: "ИИ ошибается: проверьте результат перед уроком. Без ключа ИИ ответ собирается по шаблонам из тем предмета.", uz: "AI xato qilishi mumkin: natijani darsdan oldin tekshiring. AI kalitisiz javob fan mavzulari bo'yicha shablonlardan yig'iladi." })}</p>
      </form>

      <section className="card min-h-[240px] overflow-hidden" aria-live="polite" aria-label={t({ ru: "Результат", uz: "Natija" })}>
        {!res ? (
          <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-2 p-6 text-center text-muted">
            <I.Wand size={26} />
            <p className="max-w-[320px] text-[14px]">{busy ? t({ ru: "Готовлю материал…", uz: "Material tayyorlanmoqda…" }) : t({ ru: "Заполните форму — результат появится здесь. Его можно скопировать или скачать.", uz: "Shaklni to'ldiring — natija shu yerda paydo bo'ladi. Uni nusxalash yoki yuklab olish mumkin." })}</p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
              <Pill tone={res.mode === "ai" ? "pri" : "muted"} icon={res.mode === "ai" ? I.Sparkles : I.FileText}>
                {res.mode === "ai" ? "Gemini" : t({ ru: "Шаблон без ИИ", uz: "AIsiz shablon" })}
              </Pill>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  className="btn btn-sec"
                  onClick={() => {
                    void navigator.clipboard?.writeText(res.text).then(() => setCopied(true));
                  }}
                >
                  {copied ? <I.Check size={16} /> : <I.Copy size={16} />}
                  {copied ? t({ ru: "Скопировано", uz: "Nusxalandi" }) : t({ ru: "Копировать", uz: "Nusxalash" })}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => downloadText(`${fileBase}.txt`, plain(res.text))}>
                  <I.Download size={16} />
                  .txt
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => downloadText(`${fileBase}.md`, res.text, "text/markdown;charset=utf-8")}>
                  <I.Download size={16} />
                  .md
                </button>
              </div>
            </div>
            {res.check && (
              <div className="grid gap-1.5 border-b border-line bg-surface-2 px-4 py-3 text-[13.5px]">
                <div className="font-bold">
                  {res.check.percent}% · {t({ ru: "предлагаемая оценка", uz: "taklif etilgan baho" })}: {res.check.grade}
                </div>
                {res.check.scores.map((x) => (
                  <div key={x.criterion} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate">{x.criterion}</span>
                    <span className="flex gap-0.5" aria-hidden="true">
                      {Array.from({ length: x.max }, (_, i) => (
                        <span key={i} className={`h-2 w-4 rounded-full ${i < x.score ? "bg-pri" : "bg-line-2"}`} />
                      ))}
                    </span>
                    <span className="w-8 text-right tabular-nums text-muted">
                      {x.score}/{x.max}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="max-h-[70dvh] overflow-auto px-4 py-3">
              <Markdown text={res.text} />
            </div>
          </>
        )}
      </section>
    </div>
  );
}

/** Простой показ Markdown без HTML: заголовки, списки, линия, жирный. */
function Markdown({ text }: { text: string }) {
  const lines = text.split("\n");
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
        <b key={i}>{part.slice(2, -2)}</b>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      ),
    );
  return (
    <div className="grid gap-1.5 text-[14.5px] leading-relaxed [overflow-wrap:anywhere]">
      {lines.map((l, i) => {
        const s = l.trimEnd();
        if (!s.trim()) return <div key={i} className="h-1" />;
        if (/^---+$/.test(s.trim())) return <hr key={i} className="my-2 border-line" />;
        const h = /^(#{1,4})\s+(.*)$/.exec(s);
        if (h) return h[1].length === 1 ? <h3 key={i} className="mt-1 text-[18px] font-bold">{inline(h[2])}</h3> : <h4 key={i} className="mt-1 text-[15.5px] font-bold">{inline(h[2])}</h4>;
        const li = /^(\s*)[-*]\s+(.*)$/.exec(s);
        if (li)
          return (
            <div key={i} className="flex gap-2" style={{ paddingLeft: Math.min(3, Math.floor(li[1].length / 2)) * 16 }}>
              <span className="mt-[0.6em] h-1.5 w-1.5 flex-none rounded-full bg-muted" aria-hidden="true" />
              <span>{inline(li[2])}</span>
            </div>
          );
        return <p key={i}>{inline(s)}</p>;
      })}
    </div>
  );
}
