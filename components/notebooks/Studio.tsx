"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { demoId, useDemoState } from "@/lib/demo-store";
import { FLASH_KEYS, type Deck } from "@/lib/flashcards/types";
import { fmtDay, type L } from "@/lib/i18n";
import type { QuizQuestion } from "@/lib/notebooks/rules";
import type { StudioItem, StudioKind } from "@/lib/notebooks/types";
import { CiteChip, CitedText, type CiteMap } from "./Cite";
import { askNotebook, type NotebookStore } from "./useNotebook";

export const STUDIO: { kind: StudioKind; label: L; hint: L; icon: (p: { size?: number }) => React.ReactNode }[] = [
  { kind: "summary", label: { ru: "Краткий конспект", uz: "Qisqa konspekt" }, hint: { ru: "Главные мысли", uz: "Asosiy fikrlar" }, icon: I.FileText },
  { kind: "quiz", label: { ru: "Тест", uz: "Test" }, hint: { ru: "Вопросы для самопроверки", uz: "O'zini tekshirish savollari" }, icon: I.Target },
  { kind: "cards", label: { ru: "Карточки", uz: "Kartochkalar" }, hint: { ru: "Термин — определение", uz: "Atama — ta'rif" }, icon: I.Cards },
  { kind: "outline", label: { ru: "План ответа", uz: "Javob rejasi" }, hint: { ru: "Для устного ответа", uz: "Og'zaki javob uchun" }, icon: I.Layers },
  { kind: "glossary", label: { ru: "Глоссарий", uz: "Glossariy" }, hint: { ru: "Термины по алфавиту", uz: "Atamalar alifbo bo'yicha" }, icon: I.Book },
];

function Quiz({ questions, map, onOpen }: { questions: QuizQuestion[]; map: CiteMap; onOpen: (id: string) => void }) {
  const t = useT();
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const score = questions.filter((q, i) => picked[i] === q.answer).length;
  return (
    <div className="flex flex-col gap-4">
      {questions.map((q, i) => (
        <fieldset key={i}>
          <legend className="mb-2 text-[14.5px] font-semibold text-ink">
            {i + 1}. {q.q}
          </legend>
          <div className="flex flex-col gap-1.5">
            {q.options.map((o, j) => {
              const on = picked[i] === j;
              const tone = checked ? (j === q.answer ? "bg-good-soft text-good ring-1 ring-good" : on ? "bg-bad-soft text-bad" : "bg-surface-2 text-ink-2") : on ? "bg-pri-soft text-ink ring-1 ring-pri" : "bg-surface-2 text-ink-2 hover:bg-pri-soft";
              return (
                <label key={j} className={`flex min-h-10 cursor-pointer items-start gap-2.5 rounded-field px-3 py-2 text-[14px] ${tone}`}>
                  <input type="radio" name={`q${i}`} className="mt-1 accent-[var(--pri)]" checked={on} disabled={checked} onChange={() => setPicked((p) => ({ ...p, [i]: j }))} />
                  <span>{o}</span>
                </label>
              );
            })}
          </div>
          {checked && (q.explain || q.cite) && (
            <p className="mt-1.5 text-[13px] text-muted">
              {q.explain}
              {q.cite && <CiteChip n={q.cite} map={map} onOpen={onOpen} />}
            </p>
          )}
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        {checked ? (
          <>
            <span className={`text-[15px] font-bold ${score === questions.length ? "text-good" : "text-ink"}`}>{t({ ru: `Верно: ${score} из ${questions.length}`, uz: `To'g'ri: ${questions.length} tadan ${score} ta` })}</span>
            <button
              type="button"
              className="btn btn-sec"
              onClick={() => {
                setPicked({});
                setChecked(false);
              }}
            >
              <I.Repeat size={16} />
              {t({ ru: "Заново", uz: "Qaytadan" })}
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-pri" onClick={() => setChecked(true)} disabled={Object.keys(picked).length === 0}>
            {t({ ru: "Проверить", uz: "Tekshirish" })}
          </button>
        )}
      </div>
    </div>
  );
}

function SaveCards({ item, title, today }: { item: StudioItem; title: string; today: string }) {
  const t = useT();
  const { base } = useSchool();
  const [, setDecks] = useDemoState<Deck[]>(FLASH_KEYS.decks, []);
  const [saved, setSaved] = useState<string | null>(null);
  if (item.result.kind !== "cards" || !item.result.cards.length) return null;
  const cards = item.result.cards;
  const save = () => {
    const deck: Deck = { id: demoId("deck"), title, description: t({ ru: "Сделано в «Конспектах»", uz: "«Konspektlar»da yaratilgan" }), source: "notebook", createdAt: today, cards: cards.map((c) => ({ id: demoId("card"), front: c.front, back: c.back })) };
    setDecks((list) => [deck, ...list]);
    setSaved(deck.id);
  };
  return saved ? (
    <Link href={`${base}/app/flashcards/${saved}`} className="btn btn-sec">
      <I.Check size={16} />
      {t({ ru: "Открыть колоду", uz: "To'plamni ochish" })}
    </Link>
  ) : (
    <button type="button" className="btn btn-pri" onClick={save}>
      <I.Cards size={16} />
      {t({ ru: "Сохранить в колоду карточек", uz: "Kartochkalar to'plamiga saqlash" })}
    </button>
  );
}

function Result({ item, nbTitle, today, onOpen, onRemove }: { item: StudioItem; nbTitle: string; today: string; onOpen: (id: string) => void; onRemove: () => void }) {
  const t = useT();
  const { lang } = useSchool();
  const meta = STUDIO.find((x) => x.kind === item.result.kind)!;
  const map = item.sources;
  const r = item.result;
  const local = new Date(new Date(item.at).getTime() + 5 * 3600 * 1000).toISOString();
  const time = `${fmtDay(lang, local.slice(0, 10), true)}, ${local.slice(11, 16)}`;
  let body: React.ReactNode;
  let empty = false;
  if (r.kind === "summary") {
    empty = !r.points.length;
    body = (
      <ul className="flex list-disc flex-col gap-2 pl-5 text-[14px] text-ink-2 marker:text-muted">
        {r.points.map((p, i) => (
          <li key={i}>
            {p.text}
            {p.cites.map((n) => (
              <CiteChip key={n} n={n} map={map} onOpen={onOpen} />
            ))}
          </li>
        ))}
      </ul>
    );
  } else if (r.kind === "quiz") {
    empty = !r.questions.length;
    body = <Quiz questions={r.questions} map={map} onOpen={onOpen} />;
  } else if (r.kind === "cards") {
    empty = !r.cards.length;
    body = (
      <div className="flex flex-col gap-3">
        <ul className="divide-y divide-line rounded-field bg-surface-2 px-3">
          {r.cards.map((c, i) => (
            <li key={i} className="py-2 text-[14px]">
              <div className="font-semibold text-ink">
                {c.front}
                {c.cite && <CiteChip n={c.cite} map={map} onOpen={onOpen} />}
              </div>
              <div className="text-ink-2">{c.back}</div>
            </li>
          ))}
        </ul>
        <div>
          <SaveCards item={item} title={`${nbTitle}: ${t({ ru: "карточки", uz: "kartochkalar" })}`} today={today} />
        </div>
      </div>
    );
  } else if (r.kind === "outline") {
    empty = !r.outline.items.length;
    body = (
      <div>
        <div className="mb-2 text-[15px] font-bold text-ink">{r.outline.title}</div>
        <ol className="flex list-decimal flex-col gap-2.5 pl-5 text-[14px] marker:font-bold marker:text-muted">
          {r.outline.items.map((it, i) => (
            <li key={i}>
              <div className="font-semibold text-ink">{it.heading}</div>
              <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 text-ink-2 marker:text-muted">
                {it.points.map((p, j) => (
                  <li key={j}>
                    {p.text}
                    {p.cite && <CiteChip n={p.cite} map={map} onOpen={onOpen} />}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    );
  } else {
    empty = !r.terms.length;
    body = (
      <dl className="flex flex-col gap-2 text-[14px]">
        {r.terms.map((x, i) => (
          <div key={i}>
            <dt className="font-semibold text-ink">
              {x.term}
              {x.cite && <CiteChip n={x.cite} map={map} onOpen={onOpen} />}
            </dt>
            <dd className="text-ink-2">{x.def}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <article className="card p-4">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 flex-none items-center justify-center rounded-chip bg-pri-soft text-pri-text">
            <meta.icon size={17} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[14.5px] font-bold text-ink">{t(meta.label)}</div>
            <div className="text-[12px] text-muted">
              {time} · {item.mode === "ai" ? t({ ru: "ИИ", uz: "AI" }) : t({ ru: "без ИИ, по правилам", uz: "AIsiz, qoidalar bo'yicha" })}
            </div>
          </div>
        </div>
        <button type="button" onClick={onRemove} className="flex h-9 w-9 flex-none items-center justify-center rounded-btn text-muted hover:bg-surface-2 hover:text-ink" aria-label={t({ ru: "Удалить", uz: "O'chirish" })}>
          <I.Trash size={16} />
        </button>
      </div>
      {empty ? (
        <p className="text-[14px] text-muted">
          {r.kind === "cards" || r.kind === "glossary"
            ? t({ ru: "В источниках не нашлось определений вида «термин — это определение». Добавьте конспект с определениями.", uz: "Manbalarda «atama — bu ta'rif» ko'rinishidagi ta'riflar topilmadi. Ta'riflari bor konspekt qo'shing." })
            : t({ ru: "Недостаточно текста в источниках. Добавьте материалы.", uz: "Manbalarda matn yetarli emas. Materiallar qo'shing." })}
        </p>
      ) : (
        body
      )}
    </article>
  );
}

/** «Студия»: краткий конспект, тест, карточки, план ответа и глоссарий по выбранным источникам. */
export default function Studio({ store, today, onOpen }: { store: NotebookStore; today: string; onOpen: (id: string) => void }) {
  const t = useT();
  const { school, lang } = useSchool();
  const [busy, setBusy] = useState<StudioKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const nbTitle = store.nb?.title ?? "";

  const run = async (kind: StudioKind) => {
    if (!store.selected.length || busy) return;
    setBusy(kind);
    setError(null);
    const srcs = store.selected;
    const res = await askNotebook({ slug: school.slug, lang, action: kind, sources: srcs.map((s) => ({ title: s.title, text: s.text.slice(0, 12000) })), question: kind === "outline" ? nbTitle : undefined });
    setBusy(null);
    if ("error" in res || !res.studio) {
      setError("error" in res && res.error === "rate" ? t({ ru: "Слишком много запросов. Подождите минуту.", uz: "So'rovlar juda ko'p. Bir daqiqa kuting." }) : t({ ru: "Не получилось. Попробуйте ещё раз.", uz: "Bo'lmadi. Qayta urinib ko'ring." }));
      return;
    }
    store.addStudio({ id: demoId("st"), at: new Date().toISOString(), mode: res.mode, result: res.studio, sources: srcs.map((s, i) => ({ n: i + 1, id: s.id, title: s.title })) });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        {STUDIO.map((s) => (
          <button
            key={s.kind}
            type="button"
            onClick={() => run(s.kind)}
            disabled={!store.selected.length || !!busy}
            className={`flex min-h-[64px] flex-col items-start justify-center gap-0.5 rounded-field border border-line-2 bg-surface px-3 py-2 text-left hover:bg-surface-2 disabled:opacity-60 ${s.kind === "summary" ? "col-span-2" : ""}`}
          >
            <span className="flex items-center gap-2 text-[14px] font-bold text-ink">
              {busy === s.kind ? <I.Clock size={16} /> : <s.icon size={16} />}
              {t(s.label)}
            </span>
            <span className="text-[12px] text-muted">{busy === s.kind ? t({ ru: "Готовлю…", uz: "Tayyorlanmoqda…" }) : t(s.hint)}</span>
          </button>
        ))}
      </div>
      {!store.selected.length && <p className="text-[13px] text-muted">{t({ ru: "Выберите хотя бы один источник.", uz: "Kamida bitta manbani tanlang." })}</p>}
      {error && (
        <p className="text-[13px] font-semibold text-bad" role="alert">
          {error}
        </p>
      )}
      {store.studio.map((it) => (
        <Result key={it.id} item={it} nbTitle={nbTitle} today={today} onOpen={onOpen} onRemove={() => store.removeStudio(it.id)} />
      ))}
      {!store.studio.length && (
        <p className="text-[13px] text-muted">
          {t({ ru: "Результаты появятся здесь и сохранятся на этом устройстве.", uz: "Natijalar shu yerda paydo bo'ladi va shu qurilmada saqlanadi." })}
        </p>
      )}
    </div>
  );
}

export { CitedText };
