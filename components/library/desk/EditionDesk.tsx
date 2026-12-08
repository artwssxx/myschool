"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay } from "@/lib/i18n";
import { COPY_STATUS_LABEL, LANG_LABEL, TYPE_LABEL } from "@/lib/library/labels";
import { holdState, isOpen, queueOf } from "@/lib/library/logic";
import type { Copy } from "@/lib/library/types";
import { Sheet, useFlash } from "../bits";
import { Cover } from "../Cover";
import { useLib } from "../LibraryProvider";
import { deskHref, ISSUE_ERROR, LoanDue, ReaderLink } from "./common";
import { EditionForm } from "./EditionForm";

// Карточка издания у библиотекаря: данные (правка), экземпляры (добавить, списать, утерян, вернуть), очередь, история выдач.

export function EditionDesk({ id, created }: { id: string; created?: boolean }) {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const [flashNode, flash] = useFlash();
  const [editing, setEditing] = useState(false);
  const [addN, setAddN] = useState("1");
  const [off, setOff] = useState<{ copy: Copy; status: "writtenOff" | "lost" } | null>(null);
  const [reason, setReason] = useState("");
  const e = lib.edition(id);

  if (!e)
    return (
      <div className="card card-pad text-[15px]">
        {lib.ready ? t({ ru: "Издание не найдено — возможно, его удалили.", uz: "Nashr topilmadi — ehtimol, o'chirilgan." }) : t({ ru: "Загрузка…", uz: "Yuklanmoqda…" })}{" "}
        <Link href={deskHref(base, "/books")} className="font-semibold text-pri-text underline">
          {t({ ru: "К фонду", uz: "Fondga" })}
        </Link>
      </div>
    );

  const copies = lib.copies.filter((c) => c.editionId === e.id).sort((a, b) => a.id.localeCompare(b.id));
  const openLoans = new Map(lib.loans.filter((l) => l.editionId === e.id && isOpen(l)).map((l) => [l.copyId, l]));
  const a = lib.avail(e.id);
  const queue = queueOf(e.id, lib.holds, lib.today);
  const ready = lib.holds.filter((h) => h.editionId === e.id && holdState(h, lib.today) === "ready");
  const history = lib.loans.filter((l) => l.editionId === e.id).sort((x, y) => y.issued.localeCompare(x.issued));
  const lost = copies.filter((c) => c.status === "lost").length;
  const written = copies.filter((c) => c.status === "writtenOff").length;

  return (
    <>
      {flashNode}
      {created && (
        <div className="mb-4 flex items-center gap-2 rounded-card bg-good-soft p-3.5 text-[14px] font-semibold text-good" role="status">
          <I.CheckCircle size={18} />
          {t({ ru: "Издание добавлено в фонд. Наклейте инвентарные номера на экземпляры.", uz: "Nashr fondga qo'shildi. Nusxalarga inventar raqamlarini yopishtiring." })}
        </div>
      )}
      <div className="mb-6 flex flex-col gap-5 sm:flex-row">
        <div className="w-[112px] flex-none self-start sm:w-[150px]">
          <Cover book={e} size="md" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap gap-1.5">
            <span className="chip bg-surface-2 text-ink-2">{t(TYPE_LABEL[e.type])}</span>
            <span className="chip bg-surface-2 text-ink-2">{t(LANG_LABEL[e.lang])}</span>
            {e.hidden && <span className="chip bg-warn-soft text-warn">{t({ ru: "Скрыто из каталога", uz: "Katalogdan yashirilgan" })}</span>}
            {e.readingRoom && <span className="chip bg-surface-2 text-ink-2">{t({ ru: "Читальный зал", uz: "O'quv zali" })}</span>}
            {e.textId && <span className="chip bg-pri-soft text-pri-text">{t({ ru: "Есть онлайн", uz: "Onlayn bor" })}</span>}
          </div>
          <h1 className="h-display text-[26px] leading-tight sm:text-[32px]">{e.title}</h1>
          <div className="mt-1 text-[15px] text-ink-2">{e.authors.join(", ") || "—"}</div>
          <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-1.5 text-[13.5px] sm:grid-cols-4">
            <Meta k={t({ ru: "Год", uz: "Yil" })} v={String(e.year)} />
            <Meta k={t({ ru: "Издательство", uz: "Nashriyot" })} v={e.publisher || "—"} />
            <Meta k="ISBN" v={e.isbn ? `${e.isbn}${e.isbnDemo ? t({ ru: " (демо)", uz: " (demo)" }) : ""}` : "—"} />
            <Meta k={t({ ru: "Полка", uz: "Javon" })} v={e.shelf || "—"} />
            <Meta k={t({ ru: "Классы", uz: "Sinflar" })} v={e.grades.length ? `${e.grades[0]}–${e.grades[e.grades.length - 1]}` : t({ ru: "все", uz: "hamma" })} />
            <Meta k={t({ ru: "Предметы", uz: "Fanlar" })} v={e.subjectIds.map((s) => (lib.subject(s) ? t(lib.subject(s)!.name) : s)).join(", ") || "—"} />
            <Meta k={t({ ru: "В фонде с", uz: "Fondda" })} v={fmtDay(lang, e.added)} />
            {e.fileName && <Meta k={t({ ru: "Файл", uz: "Fayl" })} v={e.fileName} />}
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-sec" onClick={() => setEditing(true)}>
              <I.Pencil size={16} />
              {t({ ru: "Редактировать", uz: "Tahrirlash" })}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                lib.act.saveEdition(e.id, { hidden: !e.hidden || undefined });
                flash(e.hidden ? t({ ru: "Издание снова видно ученикам", uz: "Nashr yana o'quvchilarga ko'rinadi" }) : t({ ru: "Издание скрыто из каталога учеников", uz: "Nashr o'quvchilar katalogidan yashirildi" }));
              }}
            >
              <I.Eye size={16} />
              {e.hidden ? t({ ru: "Показать в каталоге", uz: "Katalogda ko'rsatish" }) : t({ ru: "Скрыть из каталога", uz: "Katalogdan yashirish" })}
            </button>
            <Link href={`${base}/app/library/book/${e.id}`} className="btn btn-ghost">
              <I.External size={16} />
              {t({ ru: "Как видит ученик", uz: "O'quvchi qanday ko'radi" })}
            </Link>
          </div>
        </div>
      </div>

      {e.inv || copies.length ? (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <Num label={t({ ru: "В фонде", uz: "Fondda" })} v={a.total} />
          <Num label={t({ ru: "Свободно", uz: "Bo'sh" })} v={Math.max(0, a.available)} tone={a.available > 0 ? "good" : "bad"} />
          <Num label={t({ ru: "На руках", uz: "Qo'lda" })} v={a.onLoan} />
          <Num label={t({ ru: "Отложено", uz: "Ajratilgan" })} v={a.reserved} />
          <Num label={t({ ru: "Очередь", uz: "Navbat" })} v={a.waiting} tone={a.waiting ? "warn" : "ink"} />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
        <section className="card card-pad min-w-0" aria-labelledby="ed-copies">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="ed-copies" className="text-[15px] font-bold">
              {t({ ru: "Экземпляры", uz: "Nusxalar" })} <span className="font-semibold text-muted">{copies.length}</span>
              {lost + written > 0 && <span className="ml-2 text-[12.5px] font-semibold text-muted">{t({ ru: `утеряно ${lost}, списано ${written}`, uz: `yo'qolgan ${lost}, chiqarilgan ${written}` })}</span>}
            </h2>
            <form
              className="flex items-center gap-2"
              onSubmit={(ev) => {
                ev.preventDefault();
                const n = Number(addN);
                if (!Number.isInteger(n) || n < 1 || n > 100) return;
                const ids = lib.act.addCopies(e.id, n);
                if (!e.inv) lib.act.saveEdition(e.id, { inv: { from: 0, n: 0, acquired: Number(lib.today.slice(0, 4)) } });
                flash(t({ ru: `Добавлено: ${ids[0]}${ids.length > 1 ? ` — ${ids[ids.length - 1]}` : ""}`, uz: `Qo'shildi: ${ids[0]}${ids.length > 1 ? ` — ${ids[ids.length - 1]}` : ""}` }));
              }}
            >
              <label className="sr-only" htmlFor="add-n">
                {t({ ru: "Сколько экземпляров добавить", uz: "Nechta nusxa qo'shish" })}
              </label>
              <input id="add-n" className="field !min-h-10 !w-16 !py-1.5 text-center" inputMode="numeric" value={addN} onChange={(ev) => setAddN(ev.target.value.replace(/\D/g, "").slice(0, 3))} />
              <button type="submit" className="btn btn-sec !min-h-10 !px-3 text-[13.5px]" disabled={!lib.ready}>
                <I.Plus size={15} />
                {t({ ru: "Добавить", uz: "Qo'shish" })}
              </button>
            </form>
          </div>
          {copies.length ? (
            <div className="relative -mx-1 overflow-x-auto px-1">
              <table className="w-full min-w-[520px] text-left text-[13.5px]">
                <thead className="border-b border-line text-[12px] font-bold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="py-2 pr-3">{t({ ru: "Инв. №", uz: "Inv. №" })}</th>
                    <th className="py-2 pr-3">{t({ ru: "Состояние", uz: "Holati" })}</th>
                    <th className="py-2 pr-3">{t({ ru: "Поступил", uz: "Kelgan" })}</th>
                    <th className="py-2 text-right">
                      <span className="sr-only">{t({ ru: "Действия", uz: "Amallar" })}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {copies.map((c) => {
                    const loan = openLoans.get(c.id);
                    return (
                      <tr key={c.id}>
                        <td className="whitespace-nowrap py-2 pr-3 font-mono font-semibold">{c.id}</td>
                        <td className="py-2 pr-3">
                          {loan ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <ReaderLink reader={lib.reader(loan.readerId)} />
                              <LoanDue loan={loan} />
                            </div>
                          ) : (
                            <span className={`chip ${c.status === "ok" ? "bg-good-soft text-good" : c.status === "lost" ? "bg-bad-soft text-bad" : "bg-surface-2 text-muted"}`}>{t(COPY_STATUS_LABEL[c.status])}</span>
                          )}
                          {c.note && c.status !== "ok" && <div className="mt-0.5 text-[12px] text-muted">{c.note}</div>}
                        </td>
                        <td className="py-2 pr-3 tabular-nums text-ink-2">{c.acquired}</td>
                        <td className="py-2 text-right">
                          {loan ? null : c.status === "ok" ? (
                            <div className="flex justify-end gap-1">
                              <button type="button" className="btn btn-ghost !min-h-10 !px-2.5 text-[13px]" onClick={() => (setOff({ copy: c, status: "writtenOff" }), setReason(""))}>
                                {t({ ru: "Списать", uz: "Chiqarish" })}
                              </button>
                              <button type="button" className="btn btn-ghost !min-h-10 !px-2.5 text-[13px]" onClick={() => (setOff({ copy: c, status: "lost" }), setReason(""))}>
                                {t({ ru: "Утерян", uz: "Yo'qolgan" })}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-ghost !min-h-10 !px-2.5 text-[13px]"
                              onClick={() => {
                                lib.act.setCopyStatus(c.id, "ok", undefined);
                                flash(t({ ru: `${c.id} снова в фонде`, uz: `${c.id} yana fondda` }));
                              }}
                            >
                              {t({ ru: "Вернуть в фонд", uz: "Fondga qaytarish" })}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-[14px] text-muted">{t({ ru: "Бумажных экземпляров нет — только электронная версия.", uz: "Qog'oz nusxalari yo'q — faqat elektron versiya." })}</p>
          )}
        </section>

        <div className="flex min-w-0 flex-col gap-5">
          <section className="card card-pad" aria-labelledby="ed-queue">
            <h2 id="ed-queue" className="mb-2 text-[15px] font-bold">
              {t({ ru: "Брони и очередь", uz: "Bronlar va navbat" })}
            </h2>
            {ready.length + queue.length ? (
              <ol>
                {ready.map((h) => (
                  <li key={h.id} className="flex items-center gap-2 border-t border-line py-2 first:border-0 first:pt-0 text-[13.5px]">
                    <span className="chip flex-none bg-good-soft text-good">{t({ ru: "отложена", uz: "ajratilgan" })}</span>
                    <span className="min-w-0 flex-1 truncate">
                      <ReaderLink reader={lib.reader(h.readerId)} />
                    </span>
                    <button
                      type="button"
                      className="btn btn-sec !min-h-10 flex-none !px-3 text-[13px]"
                      onClick={() => {
                        const r = lib.act.issueHold(h.id);
                        if (r.ok) flash(t({ ru: "Выдано по брони", uz: "Bron bo'yicha berildi" }));
                        else flash(t(ISSUE_ERROR[r.reason]), "bad");
                      }}
                    >
                      {t({ ru: "Выдать", uz: "Berish" })}
                    </button>
                  </li>
                ))}
                {queue.map((h, i) => (
                  <li key={h.id} className="flex items-center gap-2 border-t border-line py-2 first:border-0 first:pt-0 text-[13.5px]">
                    <span className="w-6 flex-none text-right font-bold tabular-nums text-muted">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">
                      <ReaderLink reader={lib.reader(h.readerId)} />
                    </span>
                    <span className="flex-none text-[12px] text-muted">{fmtDay(lang, h.created, true)}</span>
                    <button type="button" className="btn btn-ghost !min-h-10 flex-none !px-2.5 text-[13px]" onClick={() => lib.act.cancelHold(h.id)}>
                      {t({ ru: "Снять", uz: "Olib tashlash" })}
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-[14px] text-muted">{t({ ru: "Очереди нет.", uz: "Navbat yo'q." })}</p>
            )}
          </section>
          <section className="card card-pad" aria-labelledby="ed-hist">
            <h2 id="ed-hist" className="mb-2 text-[15px] font-bold">
              {t({ ru: "История выдач", uz: "Berish tarixi" })} <span className="font-semibold text-muted">{history.length}</span>
            </h2>
            {history.length ? (
              <ul>
                {history.slice(0, 15).map((l) => (
                  <li key={l.id} className="flex items-center gap-2 border-t border-line py-2 text-[13px] first:border-0 first:pt-0">
                    <span className="w-14 flex-none text-muted">{fmtDay(lang, l.issued, true)}</span>
                    <span className="min-w-0 flex-1 truncate">
                      <ReaderLink reader={lib.reader(l.readerId)} />
                    </span>
                    <LoanDue loan={l} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] text-muted">{t({ ru: "Ещё не выдавали.", uz: "Hali berilmagan." })}</p>
            )}
          </section>
        </div>
      </div>

      <Sheet open={editing} onClose={() => setEditing(false)} title={t({ ru: "Правка издания", uz: "Nashrni tahrirlash" })} wide>
        <EditionForm
          edition={e}
          submitLabel={t({ ru: "Сохранить", uz: "Saqlash" })}
          onCancel={() => setEditing(false)}
          onSave={(draft) => {
            lib.act.saveEdition(e.id, draft);
            setEditing(false);
            flash(t({ ru: "Изменения сохранены", uz: "O'zgarishlar saqlandi" }));
          }}
        />
      </Sheet>

      <Sheet
        open={!!off}
        onClose={() => setOff(null)}
        title={off?.status === "lost" ? t({ ru: `Экземпляр ${off.copy.id} утерян`, uz: `${off.copy.id} nusxasi yo'qolgan` }) : t({ ru: `Списать ${off?.copy.id ?? ""}`, uz: `${off?.copy.id ?? ""} ni hisobdan chiqarish` })}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setOff(null)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button
              type="button"
              className="btn btn-pri"
              onClick={() => {
                if (!off) return;
                lib.act.setCopyStatus(off.copy.id, off.status, reason.trim() || undefined);
                flash(off.status === "lost" ? t({ ru: `${off.copy.id} отмечен как утерянный`, uz: `${off.copy.id} yo'qolgan deb belgilandi` }) : t({ ru: `${off.copy.id} списан`, uz: `${off.copy.id} hisobdan chiqarildi` }), "warn");
                setOff(null);
              }}
            >
              {t({ ru: "Подтвердить", uz: "Tasdiqlash" })}
            </button>
          </>
        }
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-[13.5px] font-bold">{t({ ru: "Причина (для акта)", uz: "Sababi (dalolatnoma uchun)" })}</span>
          <input className="field" value={reason} onChange={(ev) => setReason(ev.target.value.slice(0, 120))} placeholder={off?.status === "lost" ? t({ ru: "Например: не найден при инвентаризации", uz: "Masalan: inventarizatsiyada topilmadi" }) : t({ ru: "Например: ветхость, устаревшее издание", uz: "Masalan: eskirgan, yaroqsiz" })} />
        </label>
        <p className="mt-3 text-[13px] text-muted">{t({ ru: "Экземпляр перестанет выдаваться. Решение можно отменить кнопкой «Вернуть в фонд».", uz: "Nusxa berilmay qoladi. Qarorni «Fondga qaytarish» tugmasi bilan bekor qilish mumkin." })}</p>
      </Sheet>
    </>
  );
}

function Meta({ k, v }: { k: string; v: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] text-muted">{k}</dt>
      <dd className="truncate font-semibold" title={v}>
        {v}
      </dd>
    </div>
  );
}

function Num({ label, v, tone = "ink" }: { label: string; v: number; tone?: "ink" | "good" | "bad" | "warn" }) {
  const color = { ink: "text-ink", good: "text-good", bad: "text-bad", warn: "text-warn" }[tone];
  return (
    <div className="card px-4 py-3">
      <div className="text-[12.5px] font-semibold text-muted">{label}</div>
      <div className={`text-[24px] font-bold tabular-nums ${color}`}>{v}</div>
    </div>
  );
}
