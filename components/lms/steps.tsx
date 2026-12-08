"use client";

import { useState } from "react";
import { I } from "@/components/icons";
import { fmtDay, type L, type Lang } from "@/lib/i18n";
import { openStatus } from "@/lib/lms/progress";
import type { CardsBlock, PublicOpen, Review, StepState, TextBlock, VideoBlock } from "@/lib/lms/types";
import { youtubeEmbed, youtubeId, youtubeStart } from "@/lib/lms/youtube";
import { Bar } from "./bits";
import { LI } from "./icons";
import Markdown, { MdInline } from "./Markdown";

// Шаги урока: текст, видео, карточки, открытый ответ. Тест и код — в своих файлах.

export type Tr = (s: L) => string;
const now = () => new Date().toISOString();

export function TextStep({ block, tc }: { block: TextBlock; tc: Tr }) {
  return (
    <>
      {block.title && <h2 className="h-display mb-3 text-[22px]">{tc(block.title)}</h2>}
      <Markdown text={tc(block.body)} />
    </>
  );
}

/** Видео YouTube: сначала обложка, ролик (youtube-nocookie) загружается по нажатию. */
export function VideoStep({ block, tc, t }: { block: VideoBlock; tc: Tr; t: Tr }) {
  const [play, setPlay] = useState(false);
  const id = youtubeId(block.url);
  return (
    <>
      <h2 className="h-display mb-3 text-[22px]">{tc(block.title)}</h2>
      <div className="relative aspect-video w-full overflow-hidden rounded-card border border-line bg-surface-2">
        {id && play ? (
          <iframe
            className="absolute inset-0 h-full w-full"
            src={youtubeEmbed(id, youtubeStart(block.url), true)}
            title={tc(block.title)}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : id ? (
          <button type="button" onClick={() => setPlay(true)} className="group absolute inset-0 flex flex-col items-center justify-center gap-3 text-ink" aria-label={t({ ru: "Смотреть видео", uz: "Videoni ko'rish" })}>
            <span className="pat-dots absolute inset-0 opacity-50" aria-hidden="true" />
            <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-pri text-pri-ink shadow-lg transition-transform group-hover:scale-105">
              <I.Play size={28} />
            </span>
            <span className="relative px-4 text-center text-[15px] font-bold">{tc(block.title)}</span>
            <span className="relative text-[13px] text-muted">
              YouTube{block.minutes ? ` · ${block.minutes} ${t({ ru: "мин", uz: "daq" })}` : ""}
            </span>
          </button>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-muted">
            <I.Alert size={22} />
            {t({ ru: "Это видео нельзя показать.", uz: "Bu videoni ko'rsatib bo'lmaydi." })}
          </div>
        )}
      </div>
      {block.note && <p className="mt-3 flex items-start gap-2 text-[14px] text-muted"><span className="mt-0.5 flex-none"><I.Info size={16} /></span>{tc(block.note)}</p>}
      {id && (
        <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-[14px] font-semibold text-pri-text">
          <I.External size={15} />
          {t({ ru: "Открыть на YouTube", uz: "YouTube'da ochish" })}
        </a>
      )}
    </>
  );
}

/** Карточки: перевернуть, «знаю» или «ещё повторю». Шаг засчитан, когда все отмечены «знаю». */
export function CardsStep({ block, st, tc, t, onSave }: { block: CardsBlock; st?: StepState; tc: Tr; t: Tr; onSave: (p: Partial<StepState>) => void }) {
  const known = new Set(st?.known ?? []);
  const queue = block.cards.filter((c) => !known.has(c.id));
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = queue.length ? queue[pos % queue.length] : null;
  const total = block.cards.length;

  const mark = (ok: boolean) => {
    setFlipped(false);
    if (!card) return;
    if (ok) {
      const next = [...known, card.id];
      onSave({ known: next, done: st?.done || next.length >= total, at: now() });
    } else setPos((p) => p + 1);
  };

  return (
    <>
      <h2 className="h-display mb-1 text-[22px]">{tc(block.title)}</h2>
      <div className="mb-4 flex items-center gap-3 text-[13.5px] text-muted">
        <Bar pct={(known.size / total) * 100} tone={known.size >= total ? "good" : "pri"} className="flex-1" />
        <span className="tabular-nums">{t({ ru: `знаю ${known.size} из ${total}`, uz: `${total} tadan ${known.size} tasini bilaman` })}</span>
      </div>
      {card ? (
        <>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className={`relative flex min-h-[200px] w-full flex-col items-center justify-center gap-3 rounded-card border-2 px-5 py-8 text-center transition-colors ${flipped ? "border-pri bg-pri-soft" : "border-line bg-surface-2"}`}
            aria-live="polite"
          >
            <span className="text-[12px] font-bold uppercase tracking-wider text-muted">{flipped ? t({ ru: "Ответ", uz: "Javob" }) : t({ ru: "Вопрос", uz: "Savol" })}</span>
            <span className="text-[22px] font-extrabold leading-snug text-ink">
              <MdInline text={tc(flipped ? card.back : card.front)} />
            </span>
            {!flipped && (
              <span className="flex items-center gap-1.5 text-[13px] text-muted">
                <LI.Flip size={15} />
                {t({ ru: "Нажмите, чтобы перевернуть", uz: "Aylantirish uchun bosing" })}
              </span>
            )}
          </button>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-sec min-h-12" onClick={() => mark(false)}>
              <I.Repeat size={18} />
              {t({ ru: "Ещё повторю", uz: "Yana takrorlayman" })}
            </button>
            <button type="button" className="btn btn-pri min-h-12" onClick={() => mark(true)}>
              <I.Check size={18} />
              {t({ ru: "Знаю", uz: "Bilaman" })}
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-card bg-good-soft p-5">
          <div className="flex items-center gap-2 text-[16px] font-bold text-good">
            <I.CheckCircle size={20} />
            {t({ ru: `Все ${total} карточек выучены`, uz: `Barcha ${total} ta kartochka o'rganildi` })}
          </div>
          <button type="button" className="btn btn-sec" onClick={() => { setPos(0); onSave({ known: [], done: true, at: now() }); }}>
            <I.Repeat size={18} />
            {t({ ru: "Повторить ещё раз", uz: "Yana bir bor takrorlash" })}
          </button>
        </div>
      )}
    </>
  );
}

/** Открытый ответ: ученик пишет, учитель ставит баллы и комментарий. */
export function OpenStep({ block, st, review, tc, t, lang, onSave, preview }: { block: PublicOpen; st?: StepState; review?: Review; tc: Tr; t: Tr; lang: Lang; onSave: (p: Partial<StepState>) => void; preview?: boolean }) {
  const os = openStatus(st, review);
  const [text, setText] = useState(st?.text ?? "");
  const [editing, setEditing] = useState(os === "none" || os === "revise");
  const showForm = editing || os === "none";
  const submit = () => {
    onSave({ done: true, text: text.trim(), at: now() });
    setEditing(false);
  };
  return (
    <>
      <h2 className="h-display mb-3 text-[22px]">{tc(block.title)}</h2>
      <Markdown text={tc(block.prompt)} />
      <div className="mt-4 rounded-field bg-surface-2 px-4 py-3">
        <div className="mb-1.5 text-[13px] font-bold uppercase tracking-wide text-muted">
          {t({ ru: `Как оценит учитель · до ${block.maxScore} баллов`, uz: `O'qituvchi qanday baholaydi · ${block.maxScore} ballgacha` })}
        </div>
        <ul className="list-disc pl-5 text-[14.5px] text-ink-2 marker:text-muted">
          {block.criteria.map((c, i) => (
            <li key={i}>{tc(c)}</li>
          ))}
        </ul>
      </div>

      {os !== "none" && !editing && (
        <div className="mt-4">
          <StatusBox os={os} review={review} t={t} lang={lang} max={block.maxScore} />
          <div className="mt-3 rounded-field border border-line px-4 py-3">
            <div className="mb-1 text-[12.5px] font-bold text-muted">
              {t({ ru: "Ваш ответ", uz: "Sizning javobingiz" })}
              {st?.at && ` · ${fmtDay(lang, st.at.slice(0, 10))}`}
            </div>
            <p className="whitespace-pre-wrap break-words text-[15px] text-ink">{st?.text}</p>
          </div>
          {(os === "pending" || os === "revise") && (
            <button type="button" className="btn btn-sec mt-3" onClick={() => { setText(st?.text ?? ""); setEditing(true); }}>
              <I.Pencil size={17} />
              {os === "revise" ? t({ ru: "Исправить и отправить снова", uz: "Tuzatib, qayta yuborish" }) : t({ ru: "Изменить ответ", uz: "Javobni o'zgartirish" })}
            </button>
          )}
        </div>
      )}

      {showForm && (
        <div className="mt-4">
          {os === "revise" && <StatusBox os={os} review={review} t={t} lang={lang} max={block.maxScore} />}
          <label className="mb-1.5 mt-3 block text-[14px] font-bold text-ink-2" htmlFor={`open-${block.id}`}>
            {t({ ru: "Ваш ответ", uz: "Sizning javobingiz" })}
          </label>
          <textarea
            id={`open-${block.id}`}
            className="field min-h-44 font-body text-[15px] leading-relaxed"
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 4000))}
            placeholder={t({ ru: "Напишите решение и объяснение…", uz: "Yechim va izohni yozing…" })}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12.5px] tabular-nums text-muted">{text.length} / 4000</span>
            <div className="flex gap-2">
              {os !== "none" && (
                <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
                  {t({ ru: "Отмена", uz: "Bekor qilish" })}
                </button>
              )}
              <button type="button" className="btn btn-pri" disabled={text.trim().length < 10} onClick={submit}>
                <I.Send size={17} />
                {preview ? t({ ru: "Отправить (предпросмотр)", uz: "Yuborish (oldindan ko'rish)" }) : t({ ru: "Отправить учителю", uz: "O'qituvchiga yuborish" })}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function StatusBox({ os, review, t, lang, max }: { os: ReturnType<typeof openStatus>; review?: Review; t: Tr; lang: Lang; max: number }) {
  if (os === "pending")
    return (
      <div className="flex items-start gap-2.5 rounded-field bg-warn-soft px-4 py-3 text-[14.5px] text-ink">
        <span className="mt-0.5 flex-none text-warn"><I.Clock size={18} /></span>
        {t({ ru: "Ответ отправлен и ждёт проверки учителя. Шаг уже засчитан, баллы появятся после проверки.", uz: "Javob yuborildi va o'qituvchi tekshiruvini kutmoqda. Qadam hisoblandi, ballar tekshiruvdan so'ng paydo bo'ladi." })}
      </div>
    );
  if (!review) return null;
  const ok = os === "accepted";
  return (
    <div className={`rounded-field px-4 py-3 ${ok ? "bg-good-soft" : "bg-bad-soft"}`}>
      <div className={`flex flex-wrap items-center gap-2 text-[15px] font-bold ${ok ? "text-good" : "text-bad"}`}>
        {ok ? <I.CheckCircle size={18} /> : <I.Repeat size={18} />}
        {ok ? t({ ru: `Принято: ${review.score} из ${max}`, uz: `Qabul qilindi: ${max} dan ${review.score}` }) : t({ ru: "Учитель вернул на доработку", uz: "O'qituvchi qayta ishlashga qaytardi" })}
        <span className="text-[12.5px] font-semibold text-muted">{fmtDay(lang, review.at.slice(0, 10))}</span>
      </div>
      {review.comment && <p className="mt-1 text-[14.5px] text-ink">«{review.comment}»</p>}
    </div>
  );
}
