"use client";

import { useId } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import type { L } from "@/lib/i18n";
import type { Block, Question, QuizBlock, ShowAnswers, TextBlock, VideoBlock } from "@/lib/lms/types";
import { plainText } from "@/lib/lms/markdown";
import { youtubeId } from "@/lib/lms/youtube";
import { QTYPE, SHOW_ANSWERS } from "../labels";
import { LangArea, LangInput, MoveButtons, move, newId } from "./EditorFields";

// Редакторы шагов: текст, видео, тест (вопросы с одним и несколькими ответами, ввод текста, число).
// Остальные типы (открытый ответ, карточки, код, порядок, сопоставление, пропуски) — только просмотр.

const E: L = { ru: "", uz: "" };
type Tr = (s: L) => string;

export function blockTitle(b: Block, t: Tr): string {
  const title = "title" in b && b.title ? t(b.title) : "";
  if (title) return title;
  const first = b.kind === "text" ? plainText(t(b.body)).trim().split("\n")[0].slice(0, 80) : "";
  return first || t({ ru: "Без названия", uz: "Nomsiz" });
}

/** Что не так с шагом перед публикацией. */
export function blockProblems(b: Block, t: Tr): string[] {
  const out: string[] = [];
  if (b.kind === "text" && !b.body.ru.trim()) out.push(t({ ru: "пустой текст", uz: "matn bo'sh" }));
  if (b.kind === "video" && !youtubeId(b.url)) out.push(t({ ru: "нет ссылки на YouTube", uz: "YouTube havolasi yo'q" }));
  if (b.kind === "quiz") {
    if (!b.questions.length) out.push(t({ ru: "в тесте нет вопросов", uz: "testda savollar yo'q" }));
    b.questions.forEach((q, i) => {
      const n = i + 1;
      if (!q.prompt.ru.trim()) out.push(t({ ru: `вопрос ${n}: нет текста`, uz: `${n}-savol: matn yo'q` }));
      if ((q.type === "single" || q.type === "multiple") && q.options.length < 2) out.push(t({ ru: `вопрос ${n}: нужно хотя бы два варианта`, uz: `${n}-savol: kamida ikkita variant kerak` }));
      if (q.type === "single" && !q.options.some((o) => o.id === q.answer)) out.push(t({ ru: `вопрос ${n}: не отмечен верный вариант`, uz: `${n}-savol: to'g'ri variant belgilanmagan` }));
      if (q.type === "multiple" && !q.answer.length) out.push(t({ ru: `вопрос ${n}: не отмечены верные варианты`, uz: `${n}-savol: to'g'ri variantlar belgilanmagan` }));
      if (q.type === "text" && !q.accept.length && !q.pattern) out.push(t({ ru: `вопрос ${n}: нет верного ответа`, uz: `${n}-savol: to'g'ri javob yo'q` }));
      if (q.type === "number" && !Number.isFinite(q.answer)) out.push(t({ ru: `вопрос ${n}: ответ — не число`, uz: `${n}-savol: javob son emas` }));
    });
  }
  return out;
}

export function newBlock(kind: "text" | "video" | "quiz"): Block {
  if (kind === "text") return { kind, id: newId("txt"), title: { ru: "Новый раздел", uz: "Yangi bo'lim" }, body: { ru: "", uz: "" } };
  if (kind === "video") return { kind, id: newId("vid"), title: { ru: "Видео", uz: "Video" }, url: "", minutes: 5 };
  return { kind, id: newId("quiz"), title: { ru: "Проверьте себя", uz: "O'zingizni tekshiring" }, settings: { attempts: 3, passPct: 60, shuffle: true, showAnswers: "end" }, questions: [newQuestion("single")] };
}

function newQuestion(type: "single" | "multiple" | "text" | "number"): Question {
  const base = { id: newId("q"), prompt: { ...E }, points: 1 };
  if (type === "single") return { ...base, type, options: [{ id: "a", text: { ...E } }, { id: "b", text: { ...E } }], answer: "a" };
  if (type === "multiple") return { ...base, type, options: [{ id: "a", text: { ...E } }, { id: "b", text: { ...E } }], answer: ["a"] };
  if (type === "text") return { ...base, type, accept: [] };
  return { ...base, type, answer: 0, tolerance: 0 };
}

export function BlockEditor({ block, onChange }: { block: Block; onChange: (b: Block) => void }) {
  const t = useT();
  switch (block.kind) {
    case "text":
      return <TextEdit block={block} onChange={onChange} />;
    case "video":
      return <VideoEdit block={block} onChange={onChange} />;
    case "quiz":
      return <QuizEdit block={block} onChange={onChange} />;
    default:
      return (
        <div className="flex flex-col gap-3">
          <LangInput label={t({ ru: "Название", uz: "Nomi" })} value={block.title} onChange={(title) => onChange({ ...block, title } as Block)} />
          <p className="flex items-start gap-2 rounded-field bg-surface-2 px-3 py-2.5 text-[13.5px] text-ink-2">
            <span className="mt-0.5 flex-none text-muted"><I.Info size={15} /></span>
            {block.kind === "open"
              ? t({ ru: `Открытый ответ: ${block.criteria.length} критериев, до ${block.maxScore} баллов. Содержимое этого шага в демо не редактируется.`, uz: `Ochiq javob: ${block.criteria.length} ta mezon, ${block.maxScore} ballgacha. Bu qadam mazmuni demoda tahrirlanmaydi.` })
              : block.kind === "cards"
                ? t({ ru: `Карточки: ${block.cards.length}. Содержимое этого шага в демо не редактируется.`, uz: `Kartochkalar: ${block.cards.length}. Bu qadam mazmuni demoda tahrirlanmaydi.` })
                : t({ ru: `Задача на JavaScript: функция ${block.fn}, тестов ${block.tests.length}. Содержимое этого шага в демо не редактируется.`, uz: `JavaScript masalasi: ${block.fn} funksiyasi, ${block.tests.length} ta test. Bu qadam mazmuni demoda tahrirlanmaydi.` })}
          </p>
        </div>
      );
  }
}

function TextEdit({ block, onChange }: { block: TextBlock; onChange: (b: Block) => void }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-3">
      <LangInput label={t({ ru: "Заголовок (необязательно)", uz: "Sarlavha (ixtiyoriy)" })} value={block.title} onChange={(title) => onChange({ ...block, title })} />
      <LangArea label={t({ ru: "Текст", uz: "Matn" })} value={block.body} onChange={(body) => onChange({ ...block, body })} rows={12} />
    </div>
  );
}

function VideoEdit({ block, onChange }: { block: VideoBlock; onChange: (b: Block) => void }) {
  const t = useT();
  const id = useId();
  const ok = !!youtubeId(block.url);
  return (
    <div className="flex flex-col gap-3">
      <LangInput label={t({ ru: "Название", uz: "Nomi" })} value={block.title} onChange={(title) => onChange({ ...block, title })} required />
      <div>
        <label htmlFor={`${id}-url`} className="mb-1 block text-[13px] font-bold text-ink-2">
          {t({ ru: "Ссылка на YouTube", uz: "YouTube havolasi" })}
        </label>
        <input id={`${id}-url`} className="field text-[14.5px]" value={block.url} onChange={(e) => onChange({ ...block, url: e.target.value.trim().slice(0, 300) })} placeholder="https://www.youtube.com/watch?v=…" inputMode="url" aria-invalid={(!!block.url && !ok) || undefined} />
        <p className={`mt-1 text-[12.5px] ${block.url && !ok ? "font-semibold text-bad" : "text-muted"}`}>
          {block.url && !ok ? t({ ru: "Это не похоже на ссылку на видео YouTube.", uz: "Bu YouTube video havolasiga o'xshamaydi." }) : t({ ru: "Видео показывается через youtube-nocookie.com, без рекламы и отслеживания до нажатия.", uz: "Video youtube-nocookie.com orqali ko'rsatiladi, bosilmaguncha reklama va kuzatuvsiz." })}
        </p>
      </div>
      <div className="w-36">
        <label htmlFor={`${id}-min`} className="mb-1 block text-[13px] font-bold text-ink-2">
          {t({ ru: "Длительность, мин", uz: "Davomiyligi, daq" })}
        </label>
        <input id={`${id}-min`} type="number" min={1} max={300} className="field text-[14.5px]" value={block.minutes ?? ""} onChange={(e) => onChange({ ...block, minutes: Math.max(1, Math.min(300, Number(e.target.value) || 1)) })} />
      </div>
      <LangInput label={t({ ru: "Подпись под видео", uz: "Video ostidagi izoh" })} value={block.note} onChange={(note) => onChange({ ...block, note })} max={400} />
    </div>
  );
}

function QuizEdit({ block, onChange }: { block: QuizBlock; onChange: (b: Block) => void }) {
  const t = useT();
  const id = useId();
  const s = block.settings;
  const set = (p: Partial<QuizBlock["settings"]>) => onChange({ ...block, settings: { ...s, ...p } });
  const setQ = (i: number, q: Question) => onChange({ ...block, questions: block.questions.map((x, j) => (j === i ? q : x)) });
  return (
    <div className="flex flex-col gap-4">
      <LangInput label={t({ ru: "Название теста", uz: "Test nomi" })} value={block.title} onChange={(title) => onChange({ ...block, title })} required />
      <fieldset className="grid grid-cols-2 gap-3 rounded-field border border-line px-3.5 py-3 xl:grid-cols-4">
        <legend className="px-1 text-[13px] font-bold text-ink-2">{t({ ru: "Настройки", uz: "Sozlamalar" })}</legend>
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-ink-2">
          {t({ ru: "Попыток", uz: "Urinishlar" })}
          <select className="field text-[14px]" value={s.attempts} onChange={(e) => set({ attempts: Number(e.target.value) })}>
            {[1, 2, 3, 5, 0].map((n) => (
              <option key={n} value={n}>
                {n || t({ ru: "без ограничений", uz: "cheklanmagan" })}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-ink-2">
          {t({ ru: "Проходной, %", uz: "O'tish bali, %" })}
          <input type="number" min={0} max={100} step={5} className="field text-[14px]" value={s.passPct} onChange={(e) => set({ passPct: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })} />
        </label>
        <label className="col-span-2 flex flex-col gap-1 text-[12.5px] font-bold text-ink-2 xl:col-span-1">
          {t({ ru: "Показывать ответы", uz: "Javoblarni ko'rsatish" })}
          <select className="field text-[14px]" value={s.showAnswers} onChange={(e) => set({ showAnswers: e.target.value as ShowAnswers })}>
            {(Object.keys(SHOW_ANSWERS) as ShowAnswers[]).map((k) => (
              <option key={k} value={k}>
                {t(SHOW_ANSWERS[k])}
              </option>
            ))}
          </select>
        </label>
        <label className="col-span-2 flex min-h-10 items-center gap-2 self-end text-[14px] font-semibold text-ink xl:col-span-1">
          <input type="checkbox" className="h-5 w-5 accent-[var(--color-pri)]" checked={s.shuffle} onChange={(e) => set({ shuffle: e.target.checked })} />
          {t({ ru: "Перемешивать варианты", uz: "Variantlarni aralashtirish" })}
        </label>
      </fieldset>

      <ol className="flex flex-col gap-3">
        {block.questions.map((q, i) => (
          <li key={q.id} className="rounded-field border border-line px-3.5 py-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[13px] font-extrabold uppercase tracking-wide text-muted">
                {t({ ru: `Вопрос ${i + 1}`, uz: `${i + 1}-savol` })} · {t(QTYPE[q.type])}
              </span>
              <MoveButtons index={i} count={block.questions.length} label={t({ ru: `вопрос ${i + 1}`, uz: `${i + 1}-savol` })} onMove={(d) => onChange({ ...block, questions: move(block.questions, i, d) })} onDelete={() => onChange({ ...block, questions: block.questions.filter((_, j) => j !== i) })} />
            </div>
            <QuestionEdit q={q} onChange={(nq) => setQ(i, nq)} idBase={`${id}-${i}`} />
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        {(["single", "multiple", "text", "number"] as const).map((k) => (
          <button key={k} type="button" className="btn btn-sec min-h-10" onClick={() => onChange({ ...block, questions: [...block.questions, newQuestion(k)] })}>
            <I.Plus size={16} />
            {t(QTYPE[k])}
          </button>
        ))}
      </div>
    </div>
  );
}

function QuestionEdit({ q, onChange, idBase }: { q: Question; onChange: (q: Question) => void; idBase: string }) {
  const t = useT();
  const common = (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_110px] sm:items-end">
      <LangInput label={t({ ru: "Вопрос", uz: "Savol" })} value={q.prompt} onChange={(prompt) => onChange({ ...q, prompt })} max={600} required />
      <label className="flex flex-col gap-1 text-[13px] font-bold text-ink-2">
        {t({ ru: "Баллы", uz: "Ballar" })}
        <input type="number" min={1} max={20} className="field text-[14px]" value={q.points} onChange={(e) => onChange({ ...q, points: Math.max(1, Math.min(20, Math.round(Number(e.target.value) || 1))) })} />
      </label>
    </div>
  );
  if (q.type === "single" || q.type === "multiple") {
    const multi = q.type === "multiple";
    const isRight = (oid: string) => (multi ? q.answer.includes(oid) : q.answer === oid);
    const toggle = (oid: string) => {
      if (q.type === "single") onChange({ ...q, answer: oid });
      else onChange({ ...q, answer: q.answer.includes(oid) ? q.answer.filter((x) => x !== oid) : [...q.answer, oid] });
    };
    const nextId = () => "abcdefghijklmnopqrstuvwxyz".split("").find((c) => !q.options.some((o) => o.id === c)) ?? newId("o");
    return (
      <div className="flex flex-col gap-3">
        {common}
        <div className="text-[13px] font-bold text-ink-2">{multi ? t({ ru: "Варианты (отметьте все верные)", uz: "Variantlar (barcha to'g'rilarini belgilang)" }) : t({ ru: "Варианты (отметьте верный)", uz: "Variantlar (to'g'risini belgilang)" })}</div>
        <ul className="flex flex-col gap-2">
          {q.options.map((o, i) => (
            <li key={o.id} className="flex items-start gap-2">
              <input
                type={multi ? "checkbox" : "radio"}
                name={`${idBase}-right`}
                className="mt-3 h-5 w-5 flex-none accent-[var(--color-good)]"
                checked={isRight(o.id)}
                onChange={() => toggle(o.id)}
                aria-label={t({ ru: `Вариант ${i + 1} верный`, uz: `${i + 1}-variant to'g'ri` })}
              />
              <div className="min-w-0 flex-1">
                <LangInput label={t({ ru: `Вариант ${i + 1}`, uz: `${i + 1}-variant` })} value={o.text} onChange={(text) => onChange({ ...q, options: q.options.map((x) => (x.id === o.id ? { ...x, text } : x)) } as Question)} max={300} />
              </div>
              <button
                type="button"
                className="mt-6 flex h-10 w-10 flex-none items-center justify-center rounded-btn text-ink-2 hover:bg-surface-2 hover:text-bad disabled:opacity-30"
                disabled={q.options.length <= 2}
                onClick={() => {
                  const options = q.options.filter((x) => x.id !== o.id);
                  if (q.type === "single") onChange({ ...q, options, answer: q.answer === o.id ? options[0].id : q.answer });
                  else onChange({ ...q, options, answer: q.answer.filter((x) => x !== o.id) });
                }}
                aria-label={t({ ru: `Удалить вариант ${i + 1}`, uz: `${i + 1}-variantni o'chirish` })}
              >
                <I.Close size={16} />
              </button>
            </li>
          ))}
        </ul>
        {q.options.length < 8 && (
          <button type="button" className="btn btn-ghost min-h-10 self-start" onClick={() => onChange({ ...q, options: [...q.options, { id: nextId(), text: { ...E } }] } as Question)}>
            <I.Plus size={16} />
            {t({ ru: "Вариант", uz: "Variant" })}
          </button>
        )}
      </div>
    );
  }
  if (q.type === "text")
    return (
      <div className="flex flex-col gap-3">
        {common}
        <label className="flex flex-col gap-1 text-[13px] font-bold text-ink-2">
          {t({ ru: "Верные ответы — через точку с запятой", uz: "To'g'ri javoblar — nuqtali vergul bilan" })}
          <input className="field text-[14.5px]" defaultValue={q.accept.join("; ")} onBlur={(e) => onChange({ ...q, accept: e.target.value.split(";").map((x) => x.trim()).filter(Boolean).slice(0, 20) })} placeholder="x = 3; 3" />
        </label>
        <label className="flex flex-col gap-1 text-[13px] font-bold text-ink-2">
          {t({ ru: "Шаблон (регулярное выражение, необязательно)", uz: "Shablon (muntazam ifoda, ixtiyoriy)" })}
          <input className="field font-mono text-[13.5px]" value={q.pattern ?? ""} onChange={(e) => onChange({ ...q, pattern: e.target.value.slice(0, 200) || undefined })} placeholder="x\s*=\s*3" spellCheck={false} />
        </label>
        <p className="text-[12.5px] text-muted">{t({ ru: "Регистр и лишние пробелы не важны.", uz: "Katta-kichik harf va ortiqcha bo'shliqlar ahamiyatsiz." })}</p>
      </div>
    );
  if (q.type === "number")
    return (
      <div className="flex flex-col gap-3">
        {common}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-[13px] font-bold text-ink-2">
            {t({ ru: "Ответ", uz: "Javob" })}
            <input type="number" step="any" className="field text-[14.5px]" value={Number.isFinite(q.answer) ? q.answer : ""} onChange={(e) => onChange({ ...q, answer: e.target.value === "" ? NaN : Number(e.target.value) })} />
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-bold text-ink-2">
            {t({ ru: "Допуск ±", uz: "Xatolik ±" })}
            <input type="number" step="any" min={0} className="field text-[14.5px]" value={q.tolerance} onChange={(e) => onChange({ ...q, tolerance: Math.abs(Number(e.target.value) || 0) })} />
          </label>
        </div>
        <LangInput label={t({ ru: "Единица (необязательно)", uz: "Birlik (ixtiyoriy)" })} value={q.unit} onChange={(unit) => onChange({ ...q, unit: unit.ru || unit.uz ? unit : undefined })} max={30} />
      </div>
    );
  return (
    <div className="flex flex-col gap-3">
      {common}
      <p className="flex items-start gap-2 rounded-field bg-surface-2 px-3 py-2.5 text-[13.5px] text-ink-2">
        <span className="mt-0.5 flex-none text-muted"><I.Info size={15} /></span>
        {t({ ru: "Ответы этого типа вопроса в демо-редакторе не меняются: можно править текст вопроса, баллы, порядок или удалить его.", uz: "Bu turdagi savol javoblari demo-muharrirda o'zgarmaydi: savol matni, ballar, tartibni o'zgartirish yoki o'chirish mumkin." })}
      </p>
    </div>
  );
}
