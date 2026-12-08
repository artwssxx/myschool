"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { L } from "@/lib/i18n";
import { previewImport, toCsvRow, type CsvField, type ImportRow } from "@/lib/library/csv";
import { downloadText, useFlash } from "../bits";
import { useLib } from "../LibraryProvider";
import { deskHref } from "./common";

// Импорт фонда из CSV (выгрузка из Excel, другой АБИС, накладная поставщика):
// предпросмотр — что добавится, что изменится, где ошибки — и только потом запись.

const FIELD_LABEL: Record<CsvField, L> = {
  title: { ru: "Название", uz: "Nomi" },
  authors: { ru: "Авторы", uz: "Mualliflar" },
  year: { ru: "Год", uz: "Yil" },
  publisher: { ru: "Издательство", uz: "Nashriyot" },
  isbn: { ru: "ISBN", uz: "ISBN" },
  lang: { ru: "Язык", uz: "Til" },
  type: { ru: "Тип", uz: "Tur" },
  subjects: { ru: "Предметы", uz: "Fanlar" },
  grades: { ru: "Классы", uz: "Sinflar" },
  copies: { ru: "Экземпляры", uz: "Nusxalar" },
  shelf: { ru: "Полка", uz: "Javon" },
};

const HEAD = "Название;Авторы;Год;Издательство;ISBN;Язык;Тип;Предметы;Классы;Экземпляры;Полка";

/** Пример файла на данных школы: новое издание, докупка к существующему, строка с ошибкой. */
function sampleCsv(lib: ReturnType<typeof useLib>): string {
  const subj = lib.seed.subjects.find((s) => /матем|алгеб/i.test(s.name.ru)) ?? lib.seed.subjects[0];
  const ex = lib.editions.find((e) => e.type === "fiction" && e.inv && e.isbn && !e.hidden);
  const rows: (string | number)[][] = [
    ["Alpomish", "Xalq dostoni", 2023, "Yangi asr avlodi", "", "uz", "badiiy", "", "5-7", 4, "B-03"],
    [`${subj ? subj.name.ru : "Математика"}: сборник задач`, "Н. Абдуллаев", 2024, "Ўқитувчи", "", "ru", "пособие", subj ? subj.name.ru : "", "", 6, "F-06"],
    ["The Little Prince", "Antoine de Saint-Exupéry", 2019, "Penguin", "", "en", "fiction", "", "", 3, "D-02"],
    ["Физика в задачах", "И. Петров", "20x4", "Демо", "", "ru", "пособие", "", "8-9", 2, "F-01"],
  ];
  if (ex) rows.splice(2, 0, [ex.title, ex.authors.join(", "), ex.year, ex.publisher, ex.isbn, ex.lang, ex.type, "", "", 2, ex.shelf]);
  return [HEAD, ...rows.map((r) => toCsvRow(r))].join("\n") + "\n";
}

type Filter = "all" | ImportRow["status"];

export function CsvImport() {
  const { base } = useSchool();
  const t = useT();
  const lib = useLib();
  const [flashNode, flash] = useFlash();
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [done, setDone] = useState<{ added: number; changed: number; copies: number } | null>(null);
  const year = Number(lib.today.slice(0, 4));
  const subjects = useMemo(() => lib.seed.subjects.map((s) => ({ id: s.id, name: s.name })), [lib.seed.subjects]);
  const preview = useMemo(() => (text.trim() ? previewImport(text, lib.editions, subjects, year) : null), [text, lib.editions, subjects, year]);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 2_000_000) {
      flash(t({ ru: "Файл больше 2 МБ — разбейте его на части", uz: "Fayl 2 MB dan katta — uni qismlarga bo'ling" }), "bad");
      return;
    }
    setFileName(f.name);
    setDone(null);
    setText(await f.text());
  };

  const apply = () => {
    if (!preview) return;
    let added = 0;
    let changed = 0;
    let copies = 0;
    for (const r of preview.rows) {
      if (r.status === "new" && r.draft) {
        const draft = r.copies > 0 && r.draft.type !== "electronic" ? { ...r.draft, inv: { from: 0, n: 0, acquired: year } } : r.draft;
        lib.act.addEdition(draft, r.draft.type === "electronic" ? 0 : r.copies);
        added++;
        copies += r.draft.type === "electronic" ? 0 : r.copies;
      } else if (r.status === "changed" && r.matchId && r.draft) {
        if (r.changes.some((c) => c.field !== "copies")) lib.act.saveEdition(r.matchId, r.draft);
        if (r.copies > 0) {
          lib.act.addCopies(r.matchId, r.copies);
          copies += r.copies;
        }
        changed++;
      }
    }
    setDone({ added, changed, copies });
    setText("");
    setFileName("");
    flash(t({ ru: `Импорт завершён: новых ${added}, обновлено ${changed}`, uz: `Import tugadi: yangi ${added}, yangilangan ${changed}` }));
  };

  const rows = preview ? preview.rows.filter((r) => filter === "all" || r.status === filter) : [];
  const canApply = !!preview && preview.counts.new + preview.counts.changed > 0;

  return (
    <>
      {flashNode}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <section className="card card-pad min-w-0">
          <h2 className="mb-1 text-[16px] font-bold">{t({ ru: "1. Файл", uz: "1. Fayl" })}</h2>
          <p className="mb-3 text-[13.5px] text-muted">
            {t({ ru: "CSV из Excel или другой программы: разделитель «;», «,» или табуляция, первая строка — заголовки на русском, узбекском или английском.", uz: "Excel yoki boshqa dasturdan CSV: ajratgich «;», «,» yoki tabulyatsiya, birinchi qator — rus, o'zbek yoki ingliz tilidagi sarlavhalar." })}
          </p>
          <div className="mb-3 flex flex-wrap gap-2">
            <label className="btn btn-pri cursor-pointer">
              <I.Upload size={16} />
              {t({ ru: "Выбрать файл", uz: "Faylni tanlash" })}
              <input type="file" accept=".csv,.tsv,.txt,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
            <button type="button" className="btn btn-sec" onClick={() => (setText(sampleCsv(lib)), setFileName(t({ ru: "пример.csv", uz: "namuna.csv" })), setDone(null))}>
              {t({ ru: "Вставить пример", uz: "Namunani qo'yish" })}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => downloadText("shablon-fond.csv", "\ufeff" + HEAD + "\n", "text/csv")}>
              <I.Download size={16} />
              {t({ ru: "Шаблон", uz: "Shablon" })}
            </button>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13.5px] font-bold">{fileName || t({ ru: "…или вставьте строки сюда", uz: "…yoki qatorlarni shu yerga qo'ying" })}</span>
            <textarea className="field font-mono text-[12.5px]" rows={7} value={text} onChange={(e) => (setText(e.target.value.slice(0, 400_000)), setDone(null))} spellCheck={false} />
          </label>
        </section>

        <aside className="card card-pad text-[13.5px]">
          <h2 className="mb-2 text-[15px] font-bold">{t({ ru: "Как сопоставляем", uz: "Qanday solishtiramiz" })}</h2>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-ink-2">
            <li>{t({ ru: "Сначала по ISBN, потом по названию и году — такое издание обновится, а не задвоится.", uz: "Avval ISBN, keyin nomi va yili bo'yicha — bunday nashr yangilanadi, takrorlanmaydi." })}</li>
            <li>{t({ ru: "«Экземпляры» у существующего издания — сколько новых экземпляров добавить.", uz: "Mavjud nashrdagi «Nusxalar» — nechta yangi nusxa qo'shish." })}</li>
            <li>{t({ ru: "Язык: uz, uz_cyrl, ru, en (или «узбекский», «ўзбекча», «русский»).", uz: "Til: uz, uz_cyrl, ru, en (yoki «o'zbekcha», «ўзбекча», «ruscha»)." })}</li>
            <li>{t({ ru: "Строки с ошибками не записываются — исправьте файл и загрузите снова.", uz: "Xatoli qatorlar yozilmaydi — faylni tuzatib, qayta yuklang." })}</li>
          </ul>
        </aside>
      </div>

      {done && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-card bg-good-soft p-4 text-[14px] text-good" role="status">
          <I.CheckCircle size={18} />
          <span className="font-semibold">
            {t({ ru: `Готово: новых изданий ${done.added}, обновлено ${done.changed}, экземпляров добавлено ${done.copies}.`, uz: `Tayyor: yangi nashrlar ${done.added}, yangilangan ${done.changed}, qo'shilgan nusxalar ${done.copies}.` })}
          </span>
          <Link href={deskHref(base, "/books?sort=new")} className="font-bold underline">
            {t({ ru: "Открыть фонд", uz: "Fondni ochish" })}
          </Link>
        </div>
      )}

      {preview && (
        <section className="card card-pad mt-5 min-w-0" aria-labelledby="imp-prev">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="imp-prev" className="text-[16px] font-bold">
              {t({ ru: "2. Проверка", uz: "2. Tekshiruv" })}
            </h2>
            <button type="button" className="btn btn-pri" disabled={!canApply || !lib.ready} onClick={apply}>
              {t({ ru: `Записать: ${preview.counts.new + preview.counts.changed}`, uz: `Yozish: ${preview.counts.new + preview.counts.changed}` })}
            </button>
          </div>
          {preview.missing.includes("title") ? (
            <p className="rounded-btn bg-bad-soft p-3 text-[14px] font-semibold text-bad">{t({ ru: "Не нашли колонку с названием. Первая строка должна быть заголовками: Название;Авторы;Год…", uz: "Nomi ustuni topilmadi. Birinchi qator sarlavhalar bo'lishi kerak: Nomi;Muallif;Yil…" })}</p>
          ) : (
            <>
              {preview.missing.length > 0 && (
                <p className="mb-3 text-[13px] text-warn">
                  {t({ ru: "Нет колонок: ", uz: "Ustunlar yo'q: " })}
                  {preview.missing.map((f) => t(FIELD_LABEL[f])).join(", ")}
                  {t({ ru: " — возьмём значения по умолчанию.", uz: " — standart qiymatlar olinadi." })}
                </p>
              )}
              <div className="mb-3 flex flex-wrap gap-2" role="radiogroup" aria-label={t({ ru: "Показать", uz: "Ko'rsatish" })}>
                {(
                  [
                    ["all", t({ ru: "Все", uz: "Hammasi" }), preview.rows.length, ""],
                    ["new", t({ ru: "Новые", uz: "Yangi" }), preview.counts.new, "text-good"],
                    ["changed", t({ ru: "Изменения", uz: "O'zgarishlar" }), preview.counts.changed, "text-pri-text"],
                    ["same", t({ ru: "Без изменений", uz: "O'zgarishsiz" }), preview.counts.same, "text-muted"],
                    ["error", t({ ru: "Ошибки", uz: "Xatolar" }), preview.counts.error, "text-bad"],
                  ] as [Filter, string, number, string][]
                ).map(([k, label, n, color]) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={filter === k}
                    onClick={() => setFilter(k)}
                    className={`flex min-h-10 items-center gap-1.5 rounded-chip border px-3 text-[13.5px] font-bold ${filter === k ? "border-ink bg-surface-2" : "border-line-2 text-ink-2"}`}
                  >
                    {label} <span className={`tabular-nums ${color}`}>{n}</span>
                  </button>
                ))}
              </div>
              <div className="relative -mx-1 overflow-x-auto px-1">
                <table className="w-full min-w-[640px] text-left text-[13.5px]">
                  <thead className="border-b border-line text-[12px] font-bold uppercase tracking-wider text-muted">
                    <tr>
                      <th className="w-14 py-2 pr-2">{t({ ru: "Стр.", uz: "Qator" })}</th>
                      <th className="w-36 py-2 pr-2">{t({ ru: "Итог", uz: "Natija" })}</th>
                      <th className="py-2 pr-2">{t({ ru: "Издание", uz: "Nashr" })}</th>
                      <th className="py-2">{t({ ru: "Подробности", uz: "Tafsilotlar" })}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line align-top">
                    {rows.map((r) => (
                      <tr key={r.line}>
                        <td className="py-2 pr-2 tabular-nums text-muted">{r.line}</td>
                        <td className="py-2 pr-2">
                          <StatusChip s={r.status} />
                        </td>
                        <td className="py-2 pr-2">
                          <div className="font-bold">{r.title}</div>
                          {r.draft && (
                            <div className="text-[12.5px] text-muted">
                              {[r.draft.authors.join(", "), r.draft.year, r.draft.lang, r.draft.shelf].filter(Boolean).join(" · ")}
                            </div>
                          )}
                        </td>
                        <td className="py-2 text-[13px]">
                          {r.errors.map((e, i) => (
                            <div key={i} className="font-semibold text-bad">
                              {t(e)}
                            </div>
                          ))}
                          {r.status === "new" && <span className="text-ink-2">{r.copies ? t({ ru: `экземпляров: ${r.copies}`, uz: `nusxalar: ${r.copies}` }) : t({ ru: "без экземпляров", uz: "nusxasiz" })}</span>}
                          {r.changes.map((c, i) => (
                            <div key={i} className="text-ink-2">
                              <span className="font-semibold">{t(FIELD_LABEL[c.field])}:</span> {c.from ? <span className="text-muted line-through">{c.from}</span> : null} {c.to}
                            </div>
                          ))}
                          {r.status === "same" && <span className="text-muted">{t({ ru: "уже в фонде", uz: "fondda bor" })}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </>
  );
}

function StatusChip({ s }: { s: ImportRow["status"] }) {
  const t = useT();
  const map: Record<ImportRow["status"], [string, L]> = {
    new: ["bg-good-soft text-good", { ru: "Новое", uz: "Yangi" }],
    changed: ["bg-pri-soft text-pri-text", { ru: "Изменение", uz: "O'zgarish" }],
    same: ["bg-surface-2 text-muted", { ru: "Без изменений", uz: "O'zgarishsiz" }],
    error: ["bg-bad-soft text-bad", { ru: "Ошибка", uz: "Xato" }],
  };
  return <span className={`chip ${map[s][0]}`}>{t(map[s][1])}</span>;
}
