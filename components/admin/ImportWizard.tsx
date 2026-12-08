"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import { previewImport, sampleCsv, type ExistingStudent, type ImportPreview } from "@/lib/admin/csv";
import { demoId } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import { downloadText, useAudit } from "./client";
import { useStudentPatches } from "./store";
import { Badge, EmptyRow, TD, TH } from "./ui";

// Импорт учеников из CSV: вставить или загрузить → предпросмотр «новые / изменились / ошибки» → подтвердить.

type Group = "added" | "changed" | "errors";

export default function ImportWizard({ existing, classes, root, sampleMove }: { existing: ExistingStudent[]; classes: { id: string; name: L }[]; root: string; sampleMove: { lastName: string; firstName: string; moveTo: string } | null }) {
  const t = useT();
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [group, setGroup] = useState<Group>("added");
  const [applyMoves, setApplyMoves] = useState(true);
  const [done, setDone] = useState<{ added: number; moved: number } | null>(null);
  const [patches, setPatches] = useStudentPatches();
  const { write } = useAudit();
  const fileRef = useRef<HTMLInputElement>(null);
  const cname = (id: string) => t(classes.find((c) => c.id === id)?.name ?? { ru: id, uz: id });

  // Учитываем уже сделанные переводы и импортированных учеников.
  const current = useMemo<ExistingStudent[]>(() => {
    const out = existing.map((s) => (patches[s.id]?.classId ? { ...s, classId: patches[s.id].classId! } : s));
    for (const p of Object.values(patches)) if (p.imported && p.firstName && p.lastName && p.classId) out.push({ id: p.id, firstName: p.firstName, lastName: p.lastName, classId: p.classId, parentPhone: p.parentPhone });
    return out;
  }, [existing, patches]);

  const check = (src = text) => {
    const p = previewImport(src, current, classes);
    setPreview(p);
    setDone(null);
    setGroup(p.added.length ? "added" : p.changed.length ? "changed" : "errors");
  };

  const onFile = (f: File | undefined) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result ?? "");
      setText(s);
      setFileName(f.name);
      check(s);
    };
    r.readAsText(f, "utf-8");
  };

  const confirm = () => {
    if (!preview) return;
    const moves = applyMoves ? preview.changed.filter((c) => c.changes.some((x) => x.field === "classId")) : [];
    setPatches((prev) => {
      const next = { ...prev };
      for (const r of preview.added) {
        const id = demoId("imp");
        next[id] = { id, firstName: r.firstName, lastName: r.lastName, classId: r.classId, parentPhone: r.parentPhone, birthDate: r.birthDate, imported: true };
      }
      for (const c of preview.changed) {
        const to = c.changes.find((x) => x.field === "classId")?.to;
        const phone = c.changes.find((x) => x.field === "parentPhone")?.to;
        if ((to && applyMoves) || phone) next[c.existing.id] = { ...(next[c.existing.id] ?? { id: c.existing.id }), ...(to && applyMoves ? { classId: to } : {}), ...(phone ? { parentPhone: phone } : {}) };
      }
      return next;
    });
    write("import", { ru: `Импорт учеников из CSV: добавлено ${preview.added.length}, переведено ${moves.length}`, uz: `CSV dan o'quvchilar importi: ${preview.added.length} ta qo'shildi, ${moves.length} ta o'tkazildi` });
    setDone({ added: preview.added.length, moved: moves.length });
    setPreview(null);
    setText("");
    setFileName(null);
  };

  const sample = () =>
    downloadText(
      "students-sample.csv",
      sampleCsv(
        classes.slice(0, 2).map((c) => t(c.name)),
        sampleMove ? [sampleMove] : [],
      ),
    );

  const counts = preview ? { added: preview.added.length, changed: preview.changed.length, errors: preview.errors.length } : null;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="grid min-w-0 gap-4">
        {done && (
          <section className="card card-pad flex flex-wrap items-center gap-3 ring-2 ring-good/30">
            <span className="flex h-10 w-10 items-center justify-center rounded-chip bg-good-soft text-good">
              <I.CheckCircle size={20} />
            </span>
            <div className="min-w-0 flex-1 text-[15px]">
              <b>{t({ ru: "Импорт выполнен.", uz: "Import bajarildi." })}</b> {t({ ru: `Добавлено учеников: ${done.added}, переведено: ${done.moved}.`, uz: `Qo'shilgan o'quvchilar: ${done.added}, o'tkazilgan: ${done.moved}.` })}
            </div>
            <Link href={`${root}/students`} className="btn btn-sec">
              {t({ ru: "К списку учеников", uz: "O'quvchilar ro'yxatiga" })}
            </Link>
          </section>
        )}

        <section className="card card-pad">
          <h2 className="h-display mb-3 text-[19px]">{t({ ru: "1. Файл или текст", uz: "1. Fayl yoki matn" })}</h2>
          <div className="mb-3 flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept=".csv,.txt,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
            <button className="btn btn-sec" onClick={() => fileRef.current?.click()}>
              <I.Upload size={17} />
              {t({ ru: "Загрузить CSV", uz: "CSV yuklash" })}
            </button>
            <button className="btn btn-ghost" onClick={sample}>
              <I.Download size={17} />
              {t({ ru: "Скачать пример", uz: "Namunani yuklab olish" })}
            </button>
            {fileName && <span className="chip self-center bg-surface-2 text-ink-2">{fileName}</span>}
          </div>
          <label className="grid gap-1.5">
            <span className="text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Или вставьте строки таблицы", uz: "Yoki jadval qatorlarini qo'ying" })}</span>
            <textarea
              className="field min-h-[180px] font-mono text-[13px] leading-relaxed"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={"Фамилия;Имя;Класс;Телефон родителя;Дата рождения\nAbdullayeva;Madina;5-А;+998 90 123 45 67;2015-03-14"}
              spellCheck={false}
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn btn-pri" disabled={!text.trim()} onClick={() => check()}>
              <I.Eye size={17} />
              {t({ ru: "Проверить", uz: "Tekshirish" })}
            </button>
            {(text || preview) && (
              <button className="btn btn-ghost" onClick={() => (setText(""), setPreview(null), setFileName(null))}>
                {t({ ru: "Очистить", uz: "Tozalash" })}
              </button>
            )}
          </div>
        </section>

        {preview && counts && (
          <section className="card card-pad">
            <h2 className="h-display mb-3 text-[19px]">{t({ ru: "2. Предпросмотр", uz: "2. Oldindan ko'rish" })}</h2>
            <div className="tabs-row mb-4" role="tablist">
              {(["added", "changed", "errors"] as Group[]).map((g) => (
                <button key={g} role="tab" aria-selected={group === g} className="tab" onClick={() => setGroup(g)}>
                  {g === "added" ? t({ ru: "Новые", uz: "Yangilar" }) : g === "changed" ? t({ ru: "Изменились", uz: "O'zgarganlar" }) : t({ ru: "Ошибки", uz: "Xatolar" })} · {counts[g]}
                </button>
              ))}
            </div>
            {preview.unchanged > 0 && <p className="mb-3 text-[13.5px] text-muted">{t({ ru: `Без изменений: ${preview.unchanged} — эти строки пропустим.`, uz: `O'zgarishsiz: ${preview.unchanged} — bu qatorlar o'tkazib yuboriladi.` })}</p>}

            {group === "added" &&
              (preview.added.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-[14px]">
                    <thead>
                      <tr>
                        <th className={TH}>{t({ ru: "Строка", uz: "Qator" })}</th>
                        <th className={TH}>{t({ ru: "Ученик", uz: "O'quvchi" })}</th>
                        <th className={TH}>{t({ ru: "Класс", uz: "Sinf" })}</th>
                        <th className={TH}>{t({ ru: "Телефон родителя", uz: "Ota-ona telefoni" })}</th>
                        <th className={TH}>{t({ ru: "Дата рождения", uz: "Tug'ilgan sana" })}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.added.map((r) => (
                        <tr key={r.line}>
                          <td className={`${TD} tabular-nums text-muted`}>{r.line}</td>
                          <td className={`${TD} whitespace-nowrap font-semibold`}>
                            {r.lastName} {r.firstName}
                          </td>
                          <td className={TD}>{cname(r.classId)}</td>
                          <td className={`${TD} whitespace-nowrap tabular-nums`}>{r.parentPhone ?? "—"}</td>
                          <td className={`${TD} tabular-nums`}>{r.birthDate ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyRow>{t({ ru: "Новых учеников нет.", uz: "Yangi o'quvchilar yo'q." })}</EmptyRow>
              ))}

            {group === "changed" &&
              (preview.changed.length ? (
                <>
                  <label className="mb-3 flex items-center gap-2.5 text-[14.5px] font-semibold">
                    <input type="checkbox" className="h-5 w-5 accent-[var(--pri)]" checked={applyMoves} onChange={(e) => setApplyMoves(e.target.checked)} />
                    {t({ ru: "Перевести учеников в новые классы", uz: "O'quvchilarni yangi sinflarga o'tkazish" })}
                  </label>
                  <ul className="m-0 grid grid-cols-1 list-none gap-2 p-0">
                    {preview.changed.map((c) => (
                      <li key={c.row.line} className="rounded-field border border-line px-3.5 py-2.5 text-[14px]">
                        <div className="font-semibold">
                          {c.row.lastName} {c.row.firstName} <span className="font-normal text-muted">· {t({ ru: "строка", uz: "qator" })} {c.row.line}</span>
                        </div>
                        {c.changes.map((x) => (
                          <div key={x.field} className="mt-1 flex flex-wrap items-center gap-2 text-ink-2">
                            <span className="text-muted">{x.field === "classId" ? t({ ru: "Класс", uz: "Sinf" }) : t({ ru: "Телефон", uz: "Telefon" })}:</span>
                            <span className="line-through decoration-muted">{x.field === "classId" ? cname(x.from) : x.from}</span>
                            <I.ArrowRight size={15} />
                            <b>{x.field === "classId" ? cname(x.to) : x.to}</b>
                          </div>
                        ))}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <EmptyRow>{t({ ru: "Изменений у уже учащихся нет.", uz: "O'qiyotganlarda o'zgarishlar yo'q." })}</EmptyRow>
              ))}

            {group === "errors" &&
              (preview.errors.length ? (
                <ul className="m-0 grid grid-cols-1 list-none gap-2 p-0">
                  {preview.errors.map((e, i) => (
                    <li key={i} className="flex items-start gap-3 rounded-field bg-bad-soft px-3.5 py-2.5 text-[14px]">
                      <span className="flex-none font-bold tabular-nums text-bad">
                        {t({ ru: "Строка", uz: "Qator" })} {e.line}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold text-ink">{t(e.message)}</span>
                        <span className="block truncate font-mono text-[12.5px] text-muted">{e.raw.join(" ; ")}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyRow>{t({ ru: "Ошибок нет.", uz: "Xatolar yo'q." })}</EmptyRow>
              ))}

            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <button className="btn btn-pri" disabled={!counts.added && !counts.changed} onClick={confirm}>
                <I.Check size={17} />
                {t({ ru: `Подтвердить импорт (${counts.added + (applyMoves ? counts.changed : 0)})`, uz: `Importni tasdiqlash (${counts.added + (applyMoves ? counts.changed : 0)})` })}
              </button>
              {counts.errors > 0 && <Badge tone="warn">{t({ ru: `Строки с ошибками (${counts.errors}) не загрузятся — исправьте файл и проверьте снова`, uz: `Xatoli qatorlar (${counts.errors}) yuklanmaydi — faylni tuzatib, qayta tekshiring` })}</Badge>}
            </div>
          </section>
        )}
      </div>

      <aside className="card card-pad h-fit">
        <h2 className="h-display mb-2 text-[19px]">{t({ ru: "Формат файла", uz: "Fayl formati" })}</h2>
        <p className="mb-3 text-[14px] text-ink-2">
          {t({ ru: "CSV из Excel или Google Таблиц. Разделитель — запятая, точка с запятой или табуляция; первая строка — заголовки.", uz: "Excel yoki Google Jadvaldan CSV. Ajratuvchi — vergul, nuqtali vergul yoki tabulyatsiya; birinchi qator — sarlavhalar." })}
        </p>
        <ul className="m-0 grid grid-cols-1 list-none gap-2.5 p-0 text-[14px]">
          {[
            { h: { ru: "Фамилия", uz: "Familiya" }, req: true, note: { ru: "или familiya, last_name", uz: "yoki фамилия, last_name" } },
            { h: { ru: "Имя", uz: "Ism" }, req: true, note: { ru: "или ism, first_name", uz: "yoki имя, first_name" } },
            { h: { ru: "Класс", uz: "Sinf" }, req: true, note: { ru: "10-А, 10А, 10-A — как удобно", uz: "10-A, 10A, 10-А — qanday qulay" } },
            { h: { ru: "Телефон родителя", uz: "Ota-ona telefoni" }, req: false, note: { ru: "+998 90 123 45 67 или 901234567", uz: "+998 90 123 45 67 yoki 901234567" } },
            { h: { ru: "Дата рождения", uz: "Tug'ilgan sana" }, req: false, note: { ru: "2015-03-14 или 14.03.2015", uz: "2015-03-14 yoki 14.03.2015" } },
            { h: { ru: "id", uz: "id" }, req: false, note: { ru: "номер ученика в школе — если есть тёзки", uz: "maktabdagi raqam — adashlar bo'lsa" } },
          ].map((c) => (
            <li key={c.h.ru} className="flex items-start justify-between gap-2">
              <span className="min-w-0">
                <span className="block font-semibold">{t(c.h)}</span>
                <span className="block text-[12.5px] text-muted">{t(c.note)}</span>
              </span>
              <Badge tone={c.req ? "pri" : "muted"}>{c.req ? t({ ru: "обязательно", uz: "majburiy" }) : t({ ru: "можно не указывать", uz: "ixtiyoriy" })}</Badge>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[13px] text-muted">
          {t({
            ru: "Ученик ищется по id, а без него — по фамилии и имени. Если он уже учится в другом классе — это перевод. Строки с ошибками не загружаются.",
            uz: "O'quvchi id bo'yicha, u bo'lmasa — familiya va ism bo'yicha qidiriladi. Agar u boshqa sinfda o'qisa — bu o'tkazish. Xatoli qatorlar yuklanmaydi.",
          })}
        </p>
      </aside>
    </div>
  );
}
