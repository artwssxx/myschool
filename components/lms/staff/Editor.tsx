"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { useDemoState } from "@/lib/demo-store";
import { fmtDay } from "@/lib/i18n";
import type { Block, Course, Lesson, Module } from "@/lib/lms/types";
import { KindIcon } from "../bits";
import { KIND } from "../labels";
import { LMS_KEYS, useLms } from "../LmsProvider";
import { BlockEditor, blockProblems, blockTitle, newBlock } from "./BlockEdit";
import { LangInput, MoveButtons, move, newId } from "./EditorFields";

// Редактор курса: структура (модули и уроки — добавить, переименовать, переставить кнопками),
// шаги урока, черновик в демо-хранилище (lms.draft.<id>) и публикация версии с заметкой.

export interface VersionEntry {
  version: number;
  at: string;
  note: string;
  by: string;
}
export interface VersionStore {
  list: VersionEntry[];
  /** Последняя опубликованная редакция (для «есть неопубликованные изменения»). */
  published: Course | null;
}
export const EMPTY_VERSIONS: VersionStore = { list: [], published: null };

/** Черновик курса: начинается со встроенной версии. Ключ и начальное значение общие с предпросмотром. */
export function useDraft(course: Course) {
  return useDemoState<Course>(LMS_KEYS.draft(course.id), course);
}

export default function Editor({ course, baseVersion, teacherName }: { course: Course; baseVersion: number; teacherName: string }) {
  const t = useT();
  const { lang, base } = useSchool();
  const lms = useLms();
  const [draft, setDraft, ready] = useDraft(course);
  const [versions, setVersions] = useDemoState<VersionStore>(LMS_KEYS.versions(course.id), EMPTY_VERSIONS);
  const [sel, setSel] = useState<string>(course.modules[0]?.lessons[0]?.id ?? "");
  const [openBlock, setOpenBlock] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [note, setNote] = useState("");
  const [flash, setFlash] = useState("");

  const lessons = draft.modules.flatMap((m) => m.lessons);
  const lesson = lessons.find((l) => l.id === sel) ?? lessons[0];
  const current = Math.max(baseVersion, ...versions.list.map((v) => v.version));
  const dirty = JSON.stringify(draft) !== JSON.stringify(versions.published ?? course);
  const problems = lessons.flatMap((l) => [
    ...(l.blocks.length ? [] : [`${t(l.title)}: ${t({ ru: "нет шагов", uz: "qadamlar yo'q" })}`]),
    ...l.blocks.flatMap((b) => blockProblems(b, t).map((p) => `${t(l.title)} · ${blockTitle(b, t)}: ${p}`)),
  ]);

  const setModules = (modules: Module[]) => setDraft((d) => ({ ...d, modules }));
  const setModule = (mi: number, m: Module) => setModules(draft.modules.map((x, i) => (i === mi ? m : x)));
  const setLesson = (lid: string, f: (l: Lesson) => Lesson) => setModules(draft.modules.map((m) => ({ ...m, lessons: m.lessons.map((l) => (l.id === lid ? f(l) : l)) })));
  const setBlocks = (blocks: Block[]) => lesson && setLesson(lesson.id, (l) => ({ ...l, blocks }));

  const addLesson = (mi: number) => {
    const l: Lesson = { id: newId("lesson"), title: { ru: "Новый урок", uz: "Yangi dars" }, minutes: 15, blocks: [newBlock("text")] };
    setModule(mi, { ...draft.modules[mi], lessons: [...draft.modules[mi].lessons, l] });
    setSel(l.id);
    setOpenBlock(l.blocks[0].id);
  };
  const addModule = () => {
    const l: Lesson = { id: newId("lesson"), title: { ru: "Новый урок", uz: "Yangi dars" }, minutes: 15, blocks: [newBlock("text")] };
    setModules([...draft.modules, { id: newId("module"), title: { ru: "Новый модуль", uz: "Yangi modul" }, lessons: [l] }]);
    setSel(l.id);
  };
  const moveLesson = (mi: number, li: number, d: -1 | 1) => setModule(mi, { ...draft.modules[mi], lessons: move(draft.modules[mi].lessons, li, d) });
  const pick = (id: string) => {
    setSel(id);
    setOpenBlock(null);
    window.requestAnimationFrame(() => {
      if (window.innerWidth < 1024) document.getElementById("lesson-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const publish = () => {
    if (problems.length || note.trim().length < 3) return;
    const v = current + 1;
    const at = new Date().toISOString();
    setVersions((s) => ({ list: [...s.list, { version: v, at, note: note.trim(), by: teacherName }], published: draft }));
    lms.addBroadcast({ id: `bc-${course.id}-v${v}`, courseId: course.id, title: { ru: `Версия ${v}`, uz: `${v}-versiya` }, body: { ru: note.trim(), uz: note.trim() }, at, by: teacherName, version: v });
    setPublishing(false);
    setNote("");
    setFlash(t({ ru: `Опубликована версия ${v}. Ученики увидят заметку во вкладке «Обновления».`, uz: `${v}-versiya e'lon qilindi. O'quvchilar izohni «Yangilanishlar» bo'limida ko'radi.` }));
  };
  const reset = () => {
    if (!window.confirm(t({ ru: "Сбросить черновик к последней опубликованной версии?", uz: "Qoralama oxirgi e'lon qilingan versiyaga qaytarilsinmi?" }))) return;
    setDraft(versions.published ?? course);
    setFlash("");
  };

  const root = `${base}/staff/courses/${course.id}`;
  return (
    <>
      <div className="card card-pad mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip bg-surface-2 text-ink-2">{t({ ru: `Опубликована версия ${current}`, uz: `E'lon qilingan versiya: ${current}` })}</span>
          {ready && (dirty ? <span className="chip bg-warn-soft text-warn">{t({ ru: "Есть неопубликованные изменения", uz: "E'lon qilinmagan o'zgarishlar bor" })}</span> : <span className="chip bg-good-soft text-good">{t({ ru: "Черновик совпадает с опубликованным", uz: "Qoralama e'lon qilingan bilan bir xil" })}</span>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`${root}/preview${lesson ? `?lesson=${lesson.id}` : ""}`} className="btn btn-sec">
            <I.Eye size={17} />
            {t({ ru: "Предпросмотр", uz: "Ko'rib chiqish" })}
          </Link>
          <button type="button" className="btn btn-ghost" onClick={reset} disabled={!dirty}>
            <I.Repeat size={17} />
            {t({ ru: "Сбросить", uz: "Qaytarish" })}
          </button>
          <button type="button" className="btn btn-pri" onClick={() => setPublishing((x) => !x)} disabled={!dirty} aria-expanded={publishing}>
            <I.Upload size={17} />
            {t({ ru: "Опубликовать", uz: "E'lon qilish" })}
          </button>
        </div>
      </div>

      {flash && (
        <p className="mb-4 flex items-center gap-2 rounded-field bg-good-soft px-4 py-3 text-[14.5px] font-semibold text-good" role="status">
          <I.CheckCircle size={18} />
          {flash}
        </p>
      )}

      {publishing && (
        <section className="card card-pad mb-4">
          <h2 className="mb-1 text-[16px] font-extrabold text-ink">{t({ ru: `Публикация версии ${current + 1}`, uz: `${current + 1}-versiyani e'lon qilish` })}</h2>
          {problems.length > 0 ? (
            <div className="rounded-field bg-bad-soft px-4 py-3 text-[14px] text-ink">
              <div className="mb-1 font-bold text-bad">{t({ ru: "Сначала исправьте:", uz: "Avval tuzating:" })}</div>
              <ul className="list-disc pl-5">
                {problems.slice(0, 8).map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          ) : (
            <>
              <label htmlFor="pub-note" className="mb-1 mt-2 block text-[13px] font-bold text-ink-2">
                {t({ ru: "Что изменилось (увидят ученики)", uz: "Nima o'zgardi (o'quvchilar ko'radi)" })}
              </label>
              <textarea id="pub-note" className="field min-h-24 text-[14.5px]" value={note} onChange={(e) => setNote(e.target.value.slice(0, 600))} placeholder={t({ ru: "Например: добавлен тест к уроку «Теорема Виета»", uz: "Masalan: «Viyet teoremasi» darsiga test qo'shildi" })} />
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn btn-pri" onClick={publish} disabled={note.trim().length < 3}>
                  <I.Upload size={17} />
                  {t({ ru: `Опубликовать версию ${current + 1}`, uz: `${current + 1}-versiyani e'lon qilish` })}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setPublishing(false)}>
                  {t({ ru: "Отмена", uz: "Bekor qilish" })}
                </button>
              </div>
            </>
          )}
          <p className="mt-3 text-[12.5px] text-muted">{t({ ru: "В демо ученики проходят встроенную версию курса, а ответы проверяет сервер. Изменения из редактора видны в предпросмотре, где ответы проверяются в браузере.", uz: "Demoda o'quvchilar kursning o'rnatilgan versiyasini o'tadi, javoblarni server tekshiradi. Muharrirdagi o'zgarishlar ko'rib chiqishda ko'rinadi, u yerda javoblar brauzerda tekshiriladi." })}</p>
        </section>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
        <section className="card card-pad lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto" aria-label={t({ ru: "Структура курса", uz: "Kurs tuzilmasi" })}>
          <h2 className="mb-3 text-[16px] font-extrabold text-ink">{t({ ru: "Структура", uz: "Tuzilma" })}</h2>
          <ol className="flex flex-col gap-4">
            {draft.modules.map((m, mi) => (
              <li key={m.id}>
                <div className="flex items-start gap-1">
                  <div className="min-w-0 flex-1">
                    <LangInput label={t({ ru: `Модуль ${mi + 1}`, uz: `${mi + 1}-modul` })} value={m.title} onChange={(title) => setModule(mi, { ...m, title })} required stack />
                  </div>
                </div>
                <div className="mt-1 flex justify-end">
                  <MoveButtons index={mi} count={draft.modules.length} label={t(m.title)} onMove={(d) => setModules(move(draft.modules, mi, d))} onDelete={draft.modules.length > 1 ? () => setModules(draft.modules.filter((_, i) => i !== mi)) : undefined} />
                </div>
                <ol className="mt-1 flex flex-col gap-1 border-l-2 border-line pl-2">
                  {m.lessons.map((l, li) => (
                    <li key={l.id} className={`flex items-center gap-1 rounded-field ${l.id === lesson?.id ? "bg-pri-soft" : ""}`}>
                      <button type="button" onClick={() => pick(l.id)} aria-current={l.id === lesson?.id ? "true" : undefined} className={`min-h-10 min-w-0 flex-1 px-2 py-1.5 text-left text-[14px] leading-snug ${l.id === lesson?.id ? "font-bold text-pri-text" : "text-ink hover:text-pri-text"}`}>
                        {t(l.title)}
                        <span className="block text-[11.5px] font-normal text-muted">{t({ ru: `${l.blocks.length} шаг. · ${l.minutes} мин`, uz: `${l.blocks.length} qadam · ${l.minutes} daq` })}</span>
                      </button>
                      <MoveButtons index={li} count={m.lessons.length} label={t(l.title)} onMove={(d) => moveLesson(mi, li, d)} onDelete={lessons.length > 1 ? () => setModule(mi, { ...m, lessons: m.lessons.filter((x) => x.id !== l.id) }) : undefined} />
                    </li>
                  ))}
                </ol>
                <button type="button" className="btn btn-ghost mt-1 min-h-10 text-[14px]" onClick={() => addLesson(mi)}>
                  <I.Plus size={16} />
                  {t({ ru: "Урок", uz: "Dars" })}
                </button>
              </li>
            ))}
          </ol>
          <button type="button" className="btn btn-sec mt-4 w-full" onClick={addModule}>
            <I.Plus size={16} />
            {t({ ru: "Модуль", uz: "Modul" })}
          </button>
        </section>

        <div id="lesson-editor" className="flex scroll-mt-20 flex-col gap-4">
          {lesson && (
            <section className="card card-pad">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px] sm:items-end">
                <LangInput label={t({ ru: "Название урока", uz: "Dars nomi" })} value={lesson.title} onChange={(title) => setLesson(lesson.id, (l) => ({ ...l, title }))} required />
                <label className="flex flex-col gap-1 text-[13px] font-bold text-ink-2">
                  {t({ ru: "Минут", uz: "Daqiqa" })}
                  <input type="number" min={1} max={240} className="field text-[14.5px]" value={lesson.minutes} onChange={(e) => setLesson(lesson.id, (l) => ({ ...l, minutes: Math.max(1, Math.min(240, Number(e.target.value) || 1)) }))} />
                </label>
              </div>
            </section>
          )}

          {lesson?.blocks.map((b, bi) => {
            const opened = openBlock === b.id;
            const issues = blockProblems(b, t);
            return (
              <section key={b.id} className={`card ${opened ? "ring-2 ring-pri/40" : ""}`}>
                <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
                  <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-surface-2 text-ink-2">
                    <KindIcon kind={b.kind} size={17} />
                  </span>
                  <button type="button" className="min-h-10 min-w-0 flex-1 text-left" onClick={() => setOpenBlock(opened ? null : b.id)} aria-expanded={opened}>
                    <span className="block text-[12px] font-bold uppercase tracking-wide text-muted">
                      {t({ ru: `Шаг ${bi + 1}`, uz: `${bi + 1}-qadam` })} · {t(KIND[b.kind])}
                      {b.kind === "quiz" && ` · ${b.questions.length}`}
                    </span>
                    <span className="block truncate text-[15px] font-bold text-ink">{blockTitle(b, t)}</span>
                    {issues.length > 0 && <span className="block truncate text-[12.5px] font-semibold text-bad">{issues[0]}</span>}
                  </button>
                  <MoveButtons index={bi} count={lesson.blocks.length} label={blockTitle(b, t)} onMove={(d) => setBlocks(move(lesson.blocks, bi, d))} onDelete={() => setBlocks(lesson.blocks.filter((x) => x.id !== b.id))} />
                </div>
                {opened && (
                  <div className="border-t border-line px-3 py-4 sm:px-4">
                    <BlockEditor block={b} onChange={(nb) => setBlocks(lesson.blocks.map((x) => (x.id === b.id ? nb : x)))} />
                  </div>
                )}
              </section>
            );
          })}

          {lesson && (
            <div className="card card-pad">
              <div className="mb-2 text-[13px] font-bold text-ink-2">{t({ ru: "Добавить шаг", uz: "Qadam qo'shish" })}</div>
              <div className="flex flex-wrap gap-2">
                {(["text", "video", "quiz"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="btn btn-sec"
                    onClick={() => {
                      const nb = newBlock(k);
                      setBlocks([...lesson.blocks, nb]);
                      setOpenBlock(nb.id);
                    }}
                  >
                    <KindIcon kind={k} size={17} />
                    {t(KIND[k])}
                  </button>
                ))}
              </div>
            </div>
          )}

          {versions.list.length > 0 && (
            <section className="card card-pad">
              <h2 className="mb-2 text-[15px] font-extrabold text-ink">{t({ ru: "Версии из редактора", uz: "Muharrirdagi versiyalar" })}</h2>
              <ol className="flex flex-col gap-2">
                {[...versions.list].reverse().map((v) => (
                  <li key={v.version} className="text-[14px] text-ink-2">
                    <b className="text-ink">{t({ ru: `Версия ${v.version}`, uz: `${v.version}-versiya` })}</b> · {fmtDay(lang, v.at.slice(0, 10))} · {v.note}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

