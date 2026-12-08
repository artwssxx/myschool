"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { demoId } from "@/lib/demo-store";
import { fmtDay } from "@/lib/i18n";
import { IMPORTANCE_LABEL } from "@/lib/library/labels";
import { searchCatalog } from "@/lib/library/search";
import type { Importance, ReadingItem, ReadingList } from "@/lib/library/types";
import { Sheet, SubjectChip, useFlash } from "../bits";
import { Cover } from "../Cover";
import { useLib } from "../LibraryProvider";
import { deskHref } from "./common";
import { Select } from "./Fund";

// Списки чтения: для классов и предметов, с обязательными и дополнительными книгами и сроками.
// Ученики видят их в «Библиотеке → Списки чтения» с прогрессом.

export function ListsAdmin() {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const [flashNode, flash] = useFlash();
  const [cls, setCls] = useState("");
  const [edit, setEdit] = useState<ReadingList | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const lists = lib.lists.filter((l) => !cls || l.classIds.includes(cls)).sort((a, b) => b.created.localeCompare(a.created));
  const className = (id: string) => {
    const c = lib.seed.classes.find((x) => x.id === id);
    return c ? t(c.name) : id;
  };

  const blank = (): ReadingList => ({
    id: demoId("rl"),
    title: { ru: "", uz: "" },
    authorId: lib.seed.librarian.id,
    authorName: lib.seed.librarian.name,
    classIds: cls ? [cls] : [],
    quarter: lib.seed.quarter,
    created: lib.today,
    items: [],
  });

  return (
    <>
      {flashNode}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Select label={t({ ru: "Класс", uz: "Sinf" })} value={cls} onChange={setCls} options={[["", t({ ru: "Все классы", uz: "Barcha sinflar" })], ...lib.seed.classes.map((c) => [c.id, t(c.name)] as [string, string])]} />
        <span className="flex-1 text-[13.5px] text-muted">{t({ ru: `Списков: ${lists.length}`, uz: `Ro'yxatlar: ${lists.length}` })}</span>
        <button type="button" className="btn btn-pri" onClick={() => setEdit(blank())}>
          <I.Plus size={16} />
          {t({ ru: "Новый список", uz: "Yangi ro'yxat" })}
        </button>
      </div>

      {lists.length === 0 ? (
        <div className="card card-pad text-[14.5px] text-muted">{t({ ru: "Списков пока нет.", uz: "Hozircha ro'yxatlar yo'q." })}</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {lists.map((l) => {
            const req = l.items.filter((i) => i.importance === "required").length;
            return (
              <section key={l.id} className="card card-pad min-w-0">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-[16.5px] font-bold leading-snug">{t(l.title)}</h2>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
                      <span>{l.authorName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t({ ru: `${l.quarter}-я четверть`, uz: `${l.quarter}-chorak` })}</span>
                      {l.subjectId && <SubjectChip id={l.subjectId} />}
                    </div>
                  </div>
                  <div className="flex flex-none gap-1">
                    <button type="button" className="flex h-10 w-10 items-center justify-center rounded-btn text-ink-2 hover:bg-surface-2" onClick={() => setEdit(l)} aria-label={t({ ru: "Изменить список", uz: "Ro'yxatni o'zgartirish" })}>
                      <I.Pencil size={16} />
                    </button>
                    <button type="button" className="flex h-10 w-10 items-center justify-center rounded-btn text-ink-2 hover:bg-surface-2" onClick={() => setConfirmDel(l.id)} aria-label={t({ ru: "Удалить список", uz: "Ro'yxatni o'chirish" })}>
                      <I.Trash size={16} />
                    </button>
                  </div>
                </div>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {l.classIds.map((c) => (
                    <span key={c} className="chip bg-surface-2 text-ink-2">
                      {className(c)}
                    </span>
                  ))}
                </div>
                <div className="mb-1 text-[12.5px] font-semibold text-muted">
                  {t({ ru: `обязательных ${req}, дополнительных ${l.items.length - req}`, uz: `majburiy ${req}, qo'shimcha ${l.items.length - req}` })}
                </div>
                <ul>
                  {l.items.map((it) => {
                    const e = lib.edition(it.editionId);
                    const a = lib.avail(it.editionId);
                    return (
                      <li key={it.editionId} className="flex items-center gap-2 border-t border-line py-2 text-[13.5px] first:border-0">
                        <span className={`h-2 w-2 flex-none rounded-full ${it.importance === "required" ? "bg-pri" : "bg-line-2"}`} aria-hidden="true" />
                        <Link href={deskHref(base, `/books/${it.editionId}`)} className="min-w-0 flex-1 truncate hover:underline">
                          {e?.title ?? it.editionId}
                        </Link>
                        {e && e.inv && l.classIds.length > 0 && a.total < 3 && !e.textId && <span className="chip flex-none bg-warn-soft text-warn">{t({ ru: `всего ${a.total} экз.`, uz: `jami ${a.total} nusxa` })}</span>}
                        {it.due && <span className="flex-none text-[12px] text-muted">{fmtDay(lang, it.due, true)}</span>}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {edit && (
        <ListEditor
          key={edit.id}
          list={edit}
          onClose={() => setEdit(null)}
          onSave={(l) => {
            lib.act.saveList(l);
            setEdit(null);
            flash(t({ ru: "Список сохранён — ученики уже видят его", uz: "Ro'yxat saqlandi — o'quvchilar uni ko'rmoqda" }));
          }}
        />
      )}

      <Sheet
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        title={t({ ru: "Удалить список?", uz: "Ro'yxat o'chirilsinmi?" })}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDel(null)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button
              type="button"
              className="btn btn-pri"
              onClick={() => {
                if (confirmDel) lib.act.removeList(confirmDel);
                setConfirmDel(null);
                flash(t({ ru: "Список удалён", uz: "Ro'yxat o'chirildi" }), "warn");
              }}
            >
              {t({ ru: "Удалить", uz: "O'chirish" })}
            </button>
          </>
        }
      >
        <p className="text-[14.5px]">{t({ ru: "Ученики перестанут видеть этот список. Книги в фонде останутся.", uz: "O'quvchilar bu ro'yxatni ko'rmay qoladi. Fonddagi kitoblar qoladi." })}</p>
      </Sheet>
    </>
  );
}

function ListEditor({ list, onClose, onSave }: { list: ReadingList; onClose: () => void; onSave: (l: ReadingList) => void }) {
  const t = useT();
  const lib = useLib();
  const [l, setL] = useState<ReadingList>(list);
  const [q, setQ] = useState("");
  const [tried, setTried] = useState(false);
  const found = useMemo(() => (q.trim().length >= 2 ? searchCatalog(lib.visible, { q }, "relevance", { subjectNames: lib.subjectNames }).filter((e) => !l.items.some((i) => i.editionId === e.id)).slice(0, 6) : []), [q, lib, l.items]);
  const grades = [...new Set(lib.seed.classes.map((c) => c.grade))].sort((a, b) => a - b);
  const setItem = (id: string, patch: Partial<ReadingItem>) => setL((x) => ({ ...x, items: x.items.map((i) => (i.editionId === id ? { ...i, ...patch } : i)) }));
  const errs = {
    title: !l.title.ru.trim() && !l.title.uz.trim(),
    classes: !l.classIds.length,
    items: !l.items.length,
  };
  const save = () => {
    setTried(true);
    if (errs.title || errs.classes || errs.items) return;
    const ru = l.title.ru.trim() || l.title.uz.trim();
    const uz = l.title.uz.trim() || l.title.ru.trim();
    onSave({ ...l, title: { ru, uz }, note: l.note?.trim() || undefined });
  };
  const toggleClass = (id: string) => setL((x) => ({ ...x, classIds: x.classIds.includes(id) ? x.classIds.filter((c) => c !== id) : [...x.classIds, id] }));

  return (
    <Sheet
      open
      wide
      onClose={onClose}
      title={lib.lists.some((x) => x.id === list.id) ? t({ ru: "Изменить список", uz: "Ro'yxatni o'zgartirish" }) : t({ ru: "Новый список чтения", uz: "Yangi o'qish ro'yxati" })}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
          <button type="button" className="btn btn-pri" onClick={save} disabled={!lib.ready}>
            {t({ ru: "Сохранить", uz: "Saqlash" })}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13.5px] font-bold">{t({ ru: "Название (рус.)", uz: "Nomi (rus.)" })}</span>
            <input className="field" value={l.title.ru} onChange={(e) => setL({ ...l, title: { ...l.title, ru: e.target.value.slice(0, 120) } })} placeholder="Литература: 3-я четверть" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13.5px] font-bold">{t({ ru: "Название (узб.)", uz: "Nomi (o'zb.)" })}</span>
            <input className="field" value={l.title.uz} onChange={(e) => setL({ ...l, title: { ...l.title, uz: e.target.value.slice(0, 120) } })} placeholder="Adabiyot: 3-chorak" />
          </label>
        </div>
        {tried && errs.title && <p className="-mt-2 text-[13px] font-semibold text-bad">{t({ ru: "Нужно название хотя бы на одном языке", uz: "Kamida bitta tilda nom kerak" })}</p>}
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13.5px] font-bold">{t({ ru: "Предмет", uz: "Fan" })}</span>
            <select className="field" value={l.subjectId ?? ""} onChange={(e) => setL({ ...l, subjectId: e.target.value || undefined })}>
              <option value="">{t({ ru: "Без предмета", uz: "Fansiz" })}</option>
              {lib.seed.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {t(s.name)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13.5px] font-bold">{t({ ru: "Четверть", uz: "Chorak" })}</span>
            <select className="field" value={l.quarter} onChange={(e) => setL({ ...l, quarter: Number(e.target.value) })}>
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {t({ ru: `${n}-я`, uz: `${n}-chorak` })}
                </option>
              ))}
            </select>
          </label>
        </div>
        <fieldset>
          <legend className="mb-1.5 text-[13.5px] font-bold">{t({ ru: "Классы", uz: "Sinflar" })}</legend>
          <div className="flex flex-col gap-1.5">
            {grades.map((g) => (
              <div key={g} className="flex flex-wrap gap-1.5">
                {lib.seed.classes
                  .filter((c) => c.grade === g)
                  .map((c) => {
                    const on = l.classIds.includes(c.id);
                    return (
                      <button key={c.id} type="button" aria-pressed={on} onClick={() => toggleClass(c.id)} className={`min-h-10 min-w-14 rounded-chip border px-3 text-[13.5px] font-bold ${on ? "border-ink bg-ink text-surface" : "border-line-2 text-ink-2"}`}>
                        {t(c.name)}
                      </button>
                    );
                  })}
              </div>
            ))}
          </div>
          {tried && errs.classes && <p className="mt-1 text-[13px] font-semibold text-bad">{t({ ru: "Выберите хотя бы один класс", uz: "Kamida bitta sinfni tanlang" })}</p>}
        </fieldset>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13.5px] font-bold">{t({ ru: "Комментарий для учеников", uz: "O'quvchilar uchun izoh" })}</span>
          <textarea className="field" rows={2} value={l.note ?? ""} onChange={(e) => setL({ ...l, note: e.target.value.slice(0, 400) })} />
        </label>

        <div>
          <div className="mb-1.5 text-[13.5px] font-bold">{t({ ru: "Книги", uz: "Kitoblar" })}</div>
          {l.items.length > 0 && (
            <ul className="mb-3">
              {l.items.map((it) => {
                const e = lib.edition(it.editionId);
                return (
                  <li key={it.editionId} className="flex flex-wrap items-center gap-2 border-t border-line py-2 first:border-0">
                    <span className="min-w-0 flex-1 basis-40 text-[14px] font-semibold">{e?.title ?? it.editionId}</span>
                    <select className="field !min-h-10 !w-auto !py-1.5 text-[13px]" value={it.importance} onChange={(ev) => setItem(it.editionId, { importance: ev.target.value as Importance })} aria-label={t({ ru: "Важность", uz: "Muhimligi" })}>
                      {(["required", "extra"] as Importance[]).map((x) => (
                        <option key={x} value={x}>
                          {t(IMPORTANCE_LABEL[x])}
                        </option>
                      ))}
                    </select>
                    <input type="date" className="field !min-h-10 !w-auto !py-1.5 text-[13px]" value={it.due ?? ""} min={lib.today} onChange={(ev) => setItem(it.editionId, { due: ev.target.value || undefined })} aria-label={t({ ru: "Прочитать до", uz: "Qachongacha o'qish" })} />
                    <button type="button" className="flex h-10 w-10 items-center justify-center rounded-btn text-ink-2 hover:bg-surface-2" onClick={() => setL((x) => ({ ...x, items: x.items.filter((i) => i.editionId !== it.editionId) }))} aria-label={t({ ru: "Убрать из списка", uz: "Ro'yxatdan olib tashlash" })}>
                      <I.Close size={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <label className="relative block">
            <span className="sr-only">{t({ ru: "Добавить книгу", uz: "Kitob qo'shish" })}</span>
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
              <I.Plus size={17} />
            </span>
            <input className="field !pl-10" value={q} onChange={(e) => setQ(e.target.value.slice(0, 60))} placeholder={t({ ru: "Добавить книгу: название или автор", uz: "Kitob qo'shish: nomi yoki muallif" })} />
          </label>
          {found.length > 0 && (
            <ul className="mt-2">
              {found.map((e) => {
                const a = lib.avail(e.id);
                return (
                  <li key={e.id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 rounded-btn px-2 py-1.5 text-left hover:bg-surface-2"
                      onClick={() => {
                        setL((x) => ({ ...x, items: [...x.items, { editionId: e.id, importance: x.items.some((i) => i.importance === "required") ? "extra" : "required" }] }));
                        setQ("");
                      }}
                    >
                      <Cover book={e} size="xs" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-bold">{e.title}</span>
                        <span className="block truncate text-[12.5px] text-muted">
                          {e.authors.join(", ")} · {e.textId && !e.inv ? t({ ru: "онлайн", uz: "onlayn" }) : t({ ru: `${a.total} экз.`, uz: `${a.total} nusxa` })}
                          {e.textId && e.inv ? t({ ru: " и онлайн", uz: " va onlayn" }) : ""}
                        </span>
                      </span>
                      <I.Plus size={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {tried && errs.items && <p className="mt-1 text-[13px] font-semibold text-bad">{t({ ru: "Добавьте хотя бы одну книгу", uz: "Kamida bitta kitob qo'shing" })}</p>}
          {l.items.length > 0 && (
            <p className="mt-2 text-[12.5px] text-muted">
              {t({ ru: `Учеников в выбранных классах: ${lib.seed.classes.filter((c) => l.classIds.includes(c.id)).reduce((s, c) => s + c.students, 0)}. Если бумажных экземпляров мало — добавьте электронную версию или докупите книги.`, uz: `Tanlangan sinflardagi o'quvchilar: ${lib.seed.classes.filter((c) => l.classIds.includes(c.id)).reduce((s, c) => s + c.students, 0)}. Qog'oz nusxalar kam bo'lsa — elektron versiyani qo'shing yoki kitob sotib oling.` })}
            </p>
          )}
        </div>
      </div>
    </Sheet>
  );
}
