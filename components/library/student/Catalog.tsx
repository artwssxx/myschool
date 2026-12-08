"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { plural } from "@/lib/i18n";
import { BOOK_LANGS, BOOK_TYPES, LANG_LABEL, TYPE_LABEL } from "@/lib/library/labels";
import { CATALOG_SORTS, searchCatalog, type CatalogFilter, type CatalogSort } from "@/lib/library/search";
import type { BookLang, BookType } from "@/lib/library/types";
import { replaceQuery, Segmented, Sheet } from "../bits";
import { useLib } from "../LibraryProvider";
import { BookRow, BookTile } from "./BookTile";

// Каталог: поиск (латиница ↔ кириллица), фильтры, сортировка, плитка/список. Всё состояние — в адресе.

export interface CatalogInit {
  q: string;
  subject?: string;
  grade?: number;
  lang?: BookLang;
  type?: BookType;
  available: boolean;
  electronic: boolean;
  col?: string;
  sort: CatalogSort;
  view: "grid" | "list";
}

const SORT_LABEL: Record<CatalogSort, { ru: string; uz: string }> = {
  relevance: { ru: "По релевантности", uz: "Mosligi bo'yicha" },
  new: { ru: "Сначала новые", uz: "Avval yangilari" },
  title: { ru: "По названию", uz: "Nomi bo'yicha" },
  author: { ru: "По автору", uz: "Muallif bo'yicha" },
  year: { ru: "По году издания", uz: "Nashr yili bo'yicha" },
};

export function Catalog({ init }: { init: CatalogInit }) {
  const { base } = useSchool();
  const t = useT();
  const lib = useLib();
  const [s, setS] = useState<CatalogInit>(init);
  const [qInput, setQInput] = useState(init.q);
  const [sheet, setSheet] = useState(false);
  const logged = useRef<string>("");

  // Запрос применяется с небольшой задержкой — пока печатают, список не дёргается.
  useEffect(() => {
    const id = setTimeout(() => setS((p) => (p.q === qInput ? p : { ...p, q: qInput })), 250);
    return () => clearTimeout(id);
  }, [qInput]);

  useEffect(() => {
    replaceQuery({
      q: s.q.trim() || undefined,
      subject: s.subject,
      grade: s.grade,
      lang: s.lang,
      type: s.type,
      avail: s.available ? 1 : undefined,
      e: s.electronic ? 1 : undefined,
      col: s.col,
      sort: s.sort === "relevance" ? undefined : s.sort,
      view: s.view === "grid" ? undefined : s.view,
    });
  }, [s]);

  const filter: CatalogFilter = { q: s.q, subject: s.subject, grade: s.grade, lang: s.lang, type: s.type, available: s.available, electronic: s.electronic, collection: s.col };
  const sort: CatalogSort = s.sort === "relevance" && !s.q.trim() ? "new" : s.sort;
  const results = useMemo(
    () => searchCatalog(lib.visible, filter, sort, { available: (id) => lib.avail(id).available, subjectNames: lib.subjectNames }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lib.visible, lib.avail, s.q, s.subject, s.grade, s.lang, s.type, s.available, s.electronic, s.col, sort],
  );

  // Поиски без результата — в статистику библиотекаря.
  useEffect(() => {
    const q = s.q.trim();
    if (results.length || q.length < 3 || logged.current === q) return;
    const id = setTimeout(() => {
      logged.current = q;
      lib.act.logSearch(q);
    }, 1200);
    return () => clearTimeout(id);
  }, [results.length, s.q, lib.act]);

  const activeCount = [s.subject, s.grade, s.lang, s.type, s.available || undefined, s.electronic || undefined, s.col].filter(Boolean).length;
  const set = (patch: Partial<CatalogInit>) => setS((p) => ({ ...p, ...patch }));
  const clear = () => setS((p) => ({ ...p, subject: undefined, grade: undefined, lang: undefined, type: undefined, available: false, electronic: false, col: undefined }));
  const subjects = lib.seed.subjects.filter((x) => lib.visible.some((e) => e.subjectIds.includes(x.id)));
  const langs = BOOK_LANGS.filter((l) => lib.visible.some((e) => e.lang === l));
  const types = BOOK_TYPES.filter((ty) => lib.visible.some((e) => e.type === ty));
  const col = s.col ? lib.seed.collections.find((c) => c.id === s.col) : undefined;

  const filters = (
    <div className="flex flex-col gap-4">
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-bold text-ink-2">{t({ ru: "Предмет", uz: "Fan" })}</span>
        <select className="field" value={s.subject ?? ""} onChange={(e) => set({ subject: e.target.value || undefined })}>
          <option value="">{t({ ru: "Все предметы", uz: "Barcha fanlar" })}</option>
          {subjects.map((x) => (
            <option key={x.id} value={x.id}>
              {t(x.name)}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-bold text-ink-2">{t({ ru: "Класс", uz: "Sinf" })}</legend>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => set({ grade: undefined })} aria-pressed={!s.grade} className={`min-h-10 rounded-btn border px-3 text-[13.5px] font-bold ${!s.grade ? "border-transparent bg-ink text-surface" : "border-line-2 text-ink-2 hover:bg-surface-2"}`}>
            {t({ ru: "Любой", uz: "Istalgan" })}
          </button>
          {lib.seed.grades.map((g) => (
            <button key={g} type="button" onClick={() => set({ grade: s.grade === g ? undefined : g })} aria-pressed={s.grade === g} className={`min-h-10 min-w-10 rounded-btn border px-2 text-[13.5px] font-bold tabular-nums ${s.grade === g ? "border-transparent bg-ink text-surface" : "border-line-2 text-ink-2 hover:bg-surface-2"}`}>
              {g}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-bold text-ink-2">{t({ ru: "Язык", uz: "Til" })}</span>
        <select className="field" value={s.lang ?? ""} onChange={(e) => set({ lang: (e.target.value || undefined) as BookLang | undefined })}>
          <option value="">{t({ ru: "Любой", uz: "Istalgan" })}</option>
          {langs.map((l) => (
            <option key={l} value={l}>
              {t(LANG_LABEL[l])}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-bold text-ink-2">{t({ ru: "Тип", uz: "Turi" })}</span>
        <select className="field" value={s.type ?? ""} onChange={(e) => set({ type: (e.target.value || undefined) as BookType | undefined })}>
          <option value="">{t({ ru: "Любой", uz: "Istalgan" })}</option>
          {types.map((ty) => (
            <option key={ty} value={ty}>
              {t(TYPE_LABEL[ty])}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-col gap-1">
        <Toggle checked={s.available} onChange={(v) => set({ available: v })} label={t({ ru: "Есть в наличии", uz: "Mavjud" })} hint={t({ ru: "Можно взять сегодня", uz: "Bugun olish mumkin" })} />
        <Toggle checked={s.electronic} onChange={(v) => set({ electronic: v })} label={t({ ru: "Есть электронная", uz: "Elektron varianti bor" })} hint={t({ ru: "Читать онлайн", uz: "Onlayn o'qish" })} />
      </div>
      {activeCount > 0 && (
        <button type="button" onClick={clear} className="btn btn-ghost self-start !px-2 text-[13.5px]">
          <I.Close size={15} />
          {t({ ru: "Сбросить фильтры", uz: "Filtrlarni tozalash" })}
        </button>
      )}
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
      <aside className="hidden lg:block" aria-label={t({ ru: "Фильтры", uz: "Filtrlar" })}>
        <div className="sticky top-24">{filters}</div>
      </aside>

      <div className="min-w-0">
        <div className="mb-3 flex gap-2" role="search">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{t({ ru: "Поиск по названию, автору или теме", uz: "Nomi, muallif yoki mavzu bo'yicha qidirish" })}</span>
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
              <I.Search size={18} />
            </span>
            <input
              type="search"
              value={qInput}
              onChange={(e) => setQInput(e.target.value.slice(0, 80))}
              className="field !pl-10"
              placeholder={t({ ru: "Название, автор, тема — можно латиницей или кириллицей", uz: "Nomi, muallif, mavzu — lotin yoki kirill yozuvida" })}
            />
          </label>
          <button type="button" onClick={() => setSheet(true)} className="btn btn-sec relative flex-none !px-3 lg:hidden" aria-label={t({ ru: "Фильтры", uz: "Filtrlar" })}>
            <I.Filter size={18} />
            <span className="hidden sm:inline">{t({ ru: "Фильтры", uz: "Filtrlar" })}</span>
            {activeCount > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-pri px-1 text-[11px] font-extrabold text-pri-ink">{activeCount}</span>}
          </button>
        </div>

        {(col || activeCount > 0) && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {col && <ActiveChip label={t(col.title)} onRemove={() => set({ col: undefined })} />}
            {s.subject && <ActiveChip label={t(lib.subject(s.subject)?.name ?? { ru: s.subject, uz: s.subject })} onRemove={() => set({ subject: undefined })} />}
            {s.grade && <ActiveChip label={t({ ru: `${s.grade} класс`, uz: `${s.grade}-sinf` })} onRemove={() => set({ grade: undefined })} />}
            {s.lang && <ActiveChip label={t(LANG_LABEL[s.lang])} onRemove={() => set({ lang: undefined })} />}
            {s.type && <ActiveChip label={t(TYPE_LABEL[s.type])} onRemove={() => set({ type: undefined })} />}
            {s.available && <ActiveChip label={t({ ru: "Есть в наличии", uz: "Mavjud" })} onRemove={() => set({ available: false })} />}
            {s.electronic && <ActiveChip label={t({ ru: "Есть электронная", uz: "Elektron varianti bor" })} onRemove={() => set({ electronic: false })} />}
          </div>
        )}

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[13.5px] font-semibold text-muted" aria-live="polite">
            {t({ ru: `Найдено: ${results.length} ${plural(results.length, "издание", "издания", "изданий")}`, uz: `Topildi: ${results.length} ta nashr` })}
          </div>
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="lib-sort">
              {t({ ru: "Сортировка", uz: "Saralash" })}
            </label>
            <select id="lib-sort" className="field !min-h-10 !w-auto !py-1.5 text-[13.5px]" value={s.sort} onChange={(e) => set({ sort: e.target.value as CatalogSort })}>
              {CATALOG_SORTS.map((x) => (
                <option key={x} value={x}>
                  {t(SORT_LABEL[x])}
                </option>
              ))}
            </select>
            <Segmented
              value={s.view}
              onChange={(v) => set({ view: v })}
              label={t({ ru: "Вид", uz: "Ko'rinish" })}
              iconOnly
              options={[
                { value: "grid", label: t({ ru: "Плитка", uz: "Plitka" }), icon: <I.Grid size={16} /> },
                { value: "list", label: t({ ru: "Список", uz: "Ro'yxat" }), icon: <I.Menu size={16} /> },
              ]}
            />
          </div>
        </div>

        {results.length === 0 ? (
          <div className="card card-pad">
            <div className="flex flex-col items-start gap-2 py-2 text-[15px] text-muted">
              <I.Search size={22} />
              <div className="font-semibold text-ink">{t({ ru: "Ничего не нашлось", uz: "Hech narsa topilmadi" })}</div>
              <div>{t({ ru: "Попробуйте другие слова или уберите часть фильтров.", uz: "Boshqa so'zlarni sinab ko'ring yoki filtrlarning bir qismini olib tashlang." })}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {activeCount > 0 && (
                  <button type="button" onClick={clear} className="btn btn-sec">
                    {t({ ru: "Сбросить фильтры", uz: "Filtrlarni tozalash" })}
                  </button>
                )}
                <Link href={`${base}/app/library/suggest${s.q.trim() ? `?title=${encodeURIComponent(s.q.trim())}` : ""}`} className="btn btn-pri">
                  <I.Plus size={16} />
                  {t({ ru: "Предложить книгу библиотеке", uz: "Kutubxonaga kitob taklif qilish" })}
                </Link>
              </div>
            </div>
          </div>
        ) : s.view === "grid" ? (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {results.map((e) => (
              <li key={e.id} className="min-w-0">
                <BookTile e={e} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="card px-4 py-1 sm:px-5">
            {results.map((e) => (
              <BookRow key={e.id} e={e} />
            ))}
          </div>
        )}
      </div>

      <Sheet
        open={sheet}
        onClose={() => setSheet(false)}
        title={t({ ru: "Фильтры", uz: "Filtrlar" })}
        footer={
          <button type="button" className="btn btn-pri w-full" data-autofocus onClick={() => setSheet(false)}>
            {t({ ru: `Показать ${results.length}`, uz: `${results.length} tasini ko'rsatish` })}
          </button>
        }
      >
        {filters}
      </Sheet>
    </div>
  );
}

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-btn px-1 py-1 hover:bg-surface-2">
      <span className="min-w-0">
        <span className="block text-[14px] font-bold">{label}</span>
        {hint && <span className="block text-[12px] text-muted">{hint}</span>}
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="relative h-6 w-11 flex-none rounded-full bg-line-2 transition-colors peer-checked:bg-pri peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-pri" aria-hidden="true">
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
      </span>
    </label>
  );
}

function ActiveChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  const t = useT();
  return (
    <button type="button" onClick={onRemove} className="chip min-h-8 bg-pri-soft text-pri-text hover:opacity-80" aria-label={t({ ru: `Убрать фильтр: ${label}`, uz: `Filtrni olib tashlash: ${label}` })}>
      {label}
      <I.Close size={13} />
    </button>
  );
}
