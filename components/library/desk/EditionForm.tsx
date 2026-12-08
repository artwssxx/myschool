"use client";

import { useState } from "react";
import { useT } from "@/components/school/SchoolProvider";
import type { L } from "@/lib/i18n";
import { parseGrades } from "@/lib/library/csv";
import { BOOK_LANGS, BOOK_TYPES, LANG_LABEL, TYPE_LABEL } from "@/lib/library/labels";
import { isValidIsbn } from "@/lib/library/logic";
import type { BookLang, BookType, Edition } from "@/lib/library/types";
import { useLib } from "../LibraryProvider";

// Форма издания: новое (с числом экземпляров) или правка существующего.

export type EditionDraft = Omit<Edition, "id" | "cover" | "added">;

interface FormState {
  title: string;
  authors: string;
  year: string;
  publisher: string;
  isbn: string;
  lang: BookLang;
  type: BookType;
  subjectIds: string[];
  grades: string;
  topics: string;
  aboutRu: string;
  aboutUz: string;
  shelf: string;
  readingRoom: boolean;
  copies: string;
}

function toState(e?: Edition): FormState {
  return {
    title: e?.title ?? "",
    authors: e?.authors.join(", ") ?? "",
    year: e ? String(e.year) : "",
    publisher: e?.publisher ?? "",
    isbn: e?.isbn ?? "",
    lang: e?.lang ?? "uz",
    type: e?.type ?? "fiction",
    subjectIds: e?.subjectIds ?? [],
    grades: e?.grades.length ? (isRange(e.grades) ? `${e.grades[0]}-${e.grades[e.grades.length - 1]}` : e.grades.join(", ")) : "",
    topics: e?.topics.join(", ") ?? "",
    aboutRu: e?.about.ru ?? "",
    aboutUz: e?.about.uz ?? "",
    shelf: e?.shelf ?? "",
    readingRoom: !!e?.readingRoom,
    copies: "1",
  };
}

const isRange = (g: number[]) => g.length > 1 && g.every((x, i) => i === 0 || x === g[i - 1] + 1);

export function EditionForm({ edition, onSave, onCancel, submitLabel }: { edition?: Edition; onSave: (draft: EditionDraft, copies: number) => void; onCancel?: () => void; submitLabel: string }) {
  const t = useT();
  const lib = useLib();
  const [s, setS] = useState<FormState>(() => toState(edition));
  const [tried, setTried] = useState(false);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setS((x) => ({ ...x, [k]: v }));
  const year = Number(lib.today.slice(0, 4));

  const errors: Partial<Record<keyof FormState, L>> = {};
  if (s.title.trim().length < 2) errors.title = { ru: "Напишите название", uz: "Nomini yozing" };
  const y = Number(s.year);
  if (!s.year.trim() || !Number.isInteger(y) || y < 1800 || y > year + 1) errors.year = { ru: `Год издания — от 1800 до ${year + 1}`, uz: `Nashr yili — 1800 dan ${year + 1} gacha` };
  if (s.isbn.trim() && !isValidIsbn(s.isbn)) errors.isbn = { ru: "ISBN с ошибкой: не сходится контрольная цифра", uz: "ISBN xato: nazorat raqami mos emas" };
  const grades = parseGrades(s.grades);
  if (grades === null) errors.grades = { ru: "Пишите так: 5-7 или 5, 6, 7", uz: "Shunday yozing: 5-7 yoki 5, 6, 7" };
  const copies = Number(s.copies);
  if (!edition && s.type !== "electronic" && (!Number.isInteger(copies) || copies < 0 || copies > 200)) errors.copies = { ru: "От 0 до 200", uz: "0 dan 200 gacha" };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    setTried(true);
    if (Object.keys(errors).length) return;
    const draft: EditionDraft = {
      ...(edition ?? {}),
      title: s.title.trim(),
      authors: s.authors.split(/[,;]+/).map((a) => a.trim()).filter(Boolean),
      year: y,
      publisher: s.publisher.trim(),
      isbn: s.isbn.trim(),
      isbnDemo: edition?.isbn === s.isbn.trim() ? edition?.isbnDemo : undefined,
      lang: s.lang,
      type: s.type,
      subjectIds: s.subjectIds,
      grades: grades ?? [],
      topics: s.topics.split(/[,;]+/).map((a) => a.trim()).filter(Boolean),
      about: { ru: s.aboutRu.trim(), uz: s.aboutUz.trim() },
      shelf: s.shelf.trim().toUpperCase(),
      readingRoom: s.readingRoom || undefined,
    };
    if (!edition && s.type !== "electronic" && copies > 0) draft.inv = { from: 0, n: 0, acquired: year };
    onSave(draft, s.type === "electronic" ? 0 : copies);
  };

  const err = (k: keyof FormState) => (tried && errors[k] ? <span className="text-[13px] font-semibold text-bad">{t(errors[k]!)}</span> : null);
  const lbl = "flex flex-col gap-1.5";
  const cap = "text-[13.5px] font-bold";

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <label className={lbl}>
        <span className={cap}>{t({ ru: "Название", uz: "Nomi" })} *</span>
        <input className="field" value={s.title} onChange={(e) => set("title", e.target.value.slice(0, 200))} aria-invalid={tried && !!errors.title} />
        {err("title")}
      </label>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <label className={lbl}>
          <span className={cap}>{t({ ru: "Авторы (через запятую)", uz: "Mualliflar (vergul bilan)" })}</span>
          <input className="field" value={s.authors} onChange={(e) => set("authors", e.target.value.slice(0, 200))} />
        </label>
        <label className={lbl}>
          <span className={cap}>{t({ ru: "Год издания", uz: "Nashr yili" })} *</span>
          <input className="field" inputMode="numeric" value={s.year} onChange={(e) => set("year", e.target.value.replace(/\D/g, "").slice(0, 4))} aria-invalid={tried && !!errors.year} />
          {err("year")}
        </label>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className={lbl}>
          <span className={cap}>{t({ ru: "Издательство", uz: "Nashriyot" })}</span>
          <input className="field" value={s.publisher} onChange={(e) => set("publisher", e.target.value.slice(0, 120))} />
        </label>
        <label className={lbl}>
          <span className={cap}>ISBN</span>
          <input className="field font-mono" value={s.isbn} onChange={(e) => set("isbn", e.target.value.slice(0, 20))} aria-invalid={tried && !!errors.isbn} placeholder="978-…" />
          {err("isbn")}
        </label>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className={lbl}>
          <span className={cap}>{t({ ru: "Язык", uz: "Til" })}</span>
          <select className="field" value={s.lang} onChange={(e) => set("lang", e.target.value as BookLang)}>
            {BOOK_LANGS.map((l) => (
              <option key={l} value={l}>
                {t(LANG_LABEL[l])}
              </option>
            ))}
          </select>
        </label>
        <label className={lbl}>
          <span className={cap}>{t({ ru: "Тип", uz: "Tur" })}</span>
          <select className="field" value={s.type} onChange={(e) => set("type", e.target.value as BookType)}>
            {BOOK_TYPES.map((x) => (
              <option key={x} value={x}>
                {t(TYPE_LABEL[x])}
              </option>
            ))}
          </select>
        </label>
        <label className={lbl}>
          <span className={cap}>{t({ ru: "Полка", uz: "Javon" })}</span>
          <input className="field font-mono" value={s.shelf} onChange={(e) => set("shelf", e.target.value.slice(0, 12))} placeholder="B-12" />
        </label>
      </div>
      <fieldset>
        <legend className={`${cap} mb-1.5`}>{t({ ru: "Предметы", uz: "Fanlar" })}</legend>
        <div className="flex flex-wrap gap-1.5">
          {lib.seed.subjects.map((sub) => {
            const on = s.subjectIds.includes(sub.id);
            return (
              <button
                key={sub.id}
                type="button"
                aria-pressed={on}
                onClick={() => set("subjectIds", on ? s.subjectIds.filter((x) => x !== sub.id) : [...s.subjectIds, sub.id])}
                className={`flex min-h-10 items-center gap-1.5 rounded-chip border px-3 text-[13px] font-semibold ${on ? "border-ink bg-surface-2 text-ink" : "border-line-2 text-ink-2"}`}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: sub.color }} aria-hidden="true" />
                {t(sub.name)}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className={lbl}>
          <span className={cap}>{t({ ru: "Классы", uz: "Sinflar" })}</span>
          <input className="field" value={s.grades} onChange={(e) => set("grades", e.target.value.slice(0, 40))} placeholder={t({ ru: "5-7; пусто — для всех", uz: "5-7; bo'sh — hamma uchun" })} aria-invalid={tried && !!errors.grades} />
          {err("grades")}
        </label>
        <label className={lbl}>
          <span className={cap}>{t({ ru: "Темы и ключевые слова", uz: "Mavzular va kalit so'zlar" })}</span>
          <input className="field" value={s.topics} onChange={(e) => set("topics", e.target.value.slice(0, 200))} />
        </label>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className={lbl}>
          <span className={cap}>{t({ ru: "Описание (русский)", uz: "Tavsif (rus tilida)" })}</span>
          <textarea className="field" rows={3} value={s.aboutRu} onChange={(e) => set("aboutRu", e.target.value.slice(0, 800))} />
        </label>
        <label className={lbl}>
          <span className={cap}>{t({ ru: "Описание (узбекский)", uz: "Tavsif (o'zbek tilida)" })}</span>
          <textarea className="field" rows={3} value={s.aboutUz} onChange={(e) => set("aboutUz", e.target.value.slice(0, 800))} />
        </label>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        {!edition && s.type !== "electronic" && (
          <label className={`${lbl} w-40`}>
            <span className={cap}>{t({ ru: "Экземпляров", uz: "Nusxalar" })}</span>
            <input className="field" inputMode="numeric" value={s.copies} onChange={(e) => set("copies", e.target.value.replace(/\D/g, "").slice(0, 3))} aria-invalid={tried && !!errors.copies} />
            {err("copies")}
          </label>
        )}
        <label className="flex min-h-10 items-center gap-2 text-[14px]">
          <input type="checkbox" className="h-5 w-5" checked={s.readingRoom} onChange={(e) => set("readingRoom", e.target.checked)} />
          {t({ ru: "Только читальный зал (на дом не выдаётся)", uz: "Faqat o'quv zali (uyga berilmaydi)" })}
        </label>
      </div>
      {tried && Object.keys(errors).length > 0 && <p className="text-[13.5px] font-semibold text-bad">{t({ ru: "Исправьте поля, отмеченные выше.", uz: "Yuqorida belgilangan maydonlarni tuzating." })}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-pri" disabled={!lib.ready}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
        )}
      </div>
    </form>
  );
}
