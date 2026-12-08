"use client";

import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDayWd, norm } from "@/lib/admin/format";
import type { Audience, KnowledgeEntry } from "@/lib/admin/seed";
import { demoId, useDemoCollection } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import { ConfirmButton, Dialog, Field, Flash, Select, useAudit, useFlash, useUrlState } from "./client";
import { ADMIN_KEYS } from "./keys";
import { Badge, DemoNote, EmptyRow } from "./ui";

// База знаний ИИ-помощника и бота: записи о школе на двух языках, теги и аудитория.
// «Проверить вопрос» показывает, какие записи помощник возьмёт для ответа (поиск по словам).

const AUD: Record<Audience, L> = {
  guests: { ru: "Гости (бот)", uz: "Mehmonlar (bot)" },
  students: { ru: "Ученики", uz: "O'quvchilar" },
  parents: { ru: "Родители", uz: "Ota-onalar" },
};
const AUDS: Audience[] = ["guests", "students", "parents"];

/** Слова запроса длиной от 3 букв без окончаний (грубо, для демо). */
function words(s: string): string[] {
  return norm(s)
    .split(/[^a-zа-яёo'ʻ0-9]+/i)
    .filter((w) => w.length >= 3)
    .map((w) => w.slice(0, Math.max(3, w.length - 2)));
}

export function matchEntries(entries: KnowledgeEntry[], q: string, aud?: Audience): { e: KnowledgeEntry; score: number }[] {
  const qs = words(q);
  if (!qs.length) return [];
  return entries
    .filter((e) => !aud || e.audience.includes(aud))
    .map((e) => {
      const hay = norm(`${e.title.ru} ${e.title.uz} ${e.text.ru} ${e.text.uz} ${e.tags.join(" ")}`);
      const tags = e.tags.map(norm);
      const score = qs.reduce((a, w) => a + (hay.includes(w) ? 1 : 0) + (tags.some((tg) => tg.startsWith(w)) ? 2 : 0), 0);
      return { e, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

export default function KnowledgeBase({ seed, today, initial }: { seed: KnowledgeEntry[]; today: string; initial: { q: string; aud: string; tag: string } }) {
  const t = useT();
  const { lang } = useSchool();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const col = useDemoCollection<KnowledgeEntry>(ADMIN_KEYS.knowledge, seed);
  const [f, setF] = useUrlState(initial);
  const [edit, setEdit] = useState<KnowledgeEntry | null>(null);
  const [probe, setProbe] = useState("");
  const [probeAud, setProbeAud] = useState<Audience>("parents");

  const tags = useMemo(() => [...new Set(col.items.flatMap((e) => e.tags))].sort(), [col.items]);
  const q = norm(f.q);
  const list = col.items
    .filter((e) => !f.aud || e.audience.includes(f.aud as Audience))
    .filter((e) => !f.tag || e.tags.includes(f.tag))
    .filter((e) => !q || norm(`${e.title.ru} ${e.title.uz} ${e.text.ru} ${e.text.uz}`).includes(q))
    .sort((a, b) => b.updated.localeCompare(a.updated));
  const hits = matchEntries(col.items, probe, probeAud);
  const blank: KnowledgeEntry = { id: "", key: "", title: { ru: "", uz: "" }, text: { ru: "", uz: "" }, tags: [], audience: ["students", "parents"], updated: today };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <div className="card card-pad mb-3 flex flex-wrap items-center gap-3">
          <label className="relative min-w-[13rem] flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
              <I.Search size={18} />
            </span>
            <input className="field pl-10" value={f.q} onChange={(e) => setF({ q: e.target.value })} placeholder={t({ ru: "Поиск по записям", uz: "Yozuvlar bo'yicha qidirish" })} aria-label={t({ ru: "Поиск", uz: "Qidiruv" })} />
          </label>
          <button type="button" className="btn btn-pri" onClick={() => setEdit(blank)}>
            <I.Plus size={17} />
            {t({ ru: "Запись", uz: "Yozuv" })}
          </button>
          <div className="flex w-full flex-wrap items-center gap-1.5">
            {AUDS.map((a) => (
              <button key={a} type="button" aria-pressed={f.aud === a} className={`chip min-h-9 px-3 ${f.aud === a ? "bg-pri text-pri-ink" : "bg-surface-2 text-ink-2"}`} onClick={() => setF({ aud: f.aud === a ? "" : a })}>
                {t(AUD[a])}
              </button>
            ))}
            <Select value={f.tag} onChange={(v) => setF({ tag: v })} ariaLabel={t({ ru: "Тег", uz: "Teg" })} className="ml-auto w-full sm:w-[12rem]">
              <option value="">{t({ ru: "Все теги", uz: "Barcha teglar" })}</option>
              {tags.map((tg) => (
                <option key={tg} value={tg}>
                  #{tg}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {list.length ? (
          <ul className="m-0 grid grid-cols-1 list-none gap-2.5 p-0">
            {list.map((e) => (
              <li key={e.id} className="card card-pad min-w-0">
                <div className="flex flex-wrap items-start gap-2">
                  <h2 className="m-0 min-w-0 flex-1 text-[16px] font-bold text-ink">{t(e.title)}</h2>
                  <button type="button" className="btn btn-ghost h-10 w-10 px-0" onClick={() => setEdit(e)} aria-label={t({ ru: "Изменить", uz: "Tahrirlash" })}>
                    <I.Pencil size={16} />
                  </button>
                </div>
                <p className="mb-2 mt-1 line-clamp-3 text-[14px] leading-relaxed text-ink-2">{t(e.text)}</p>
                <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
                  {e.audience.map((a) => (
                    <Badge key={a} tone="pri">
                      {t(AUD[a])}
                    </Badge>
                  ))}
                  {e.tags.map((tg) => (
                    <span key={tg} className="text-muted">
                      #{tg}
                    </span>
                  ))}
                  <span className="ml-auto text-muted">{t({ ru: "обновлено", uz: "yangilangan" })} {fmtDayWd(lang, e.updated, true)}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyRow icon={I.Database}>{t({ ru: "Записей не найдено.", uz: "Yozuvlar topilmadi." })}</EmptyRow>
        )}
      </div>

      <aside className="grid min-w-0 content-start gap-4">
        <section className="card card-pad">
          <h2 className="mb-2 mt-0 flex items-center gap-2 text-[15px] font-bold text-ink-2">
            <span className="text-muted">
              <I.Sparkles size={17} />
            </span>
            {t({ ru: "Проверить вопрос", uz: "Savolni tekshirish" })}
          </h2>
          <p className="mb-3 mt-0 text-[13px] text-muted">{t({ ru: "Какие записи помощник возьмёт для ответа на такой вопрос.", uz: "Bunday savolga javob berish uchun yordamchi qaysi yozuvlarni oladi." })}</p>
          <input className="field" value={probe} onChange={(e) => setProbe(e.target.value)} placeholder={t({ ru: "Например: во сколько начинаются уроки?", uz: "Masalan: darslar soat nechada boshlanadi?" })} aria-label={t({ ru: "Вопрос", uz: "Savol" })} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {AUDS.map((a) => (
              <button key={a} type="button" aria-pressed={probeAud === a} className={`chip min-h-9 px-3 ${probeAud === a ? "bg-pri text-pri-ink" : "bg-surface-2 text-ink-2"}`} onClick={() => setProbeAud(a)}>
                {t(AUD[a])}
              </button>
            ))}
          </div>
          {probe.trim() && (
            <div className="mt-3" aria-live="polite">
              {hits.length ? (
                <ol className="m-0 grid gap-2 pl-5 text-[14px]">
                  {hits.map((h) => (
                    <li key={h.e.id}>
                      <b>{t(h.e.title)}</b>
                      <span className="block line-clamp-2 text-[13px] text-muted">{t(h.e.text)}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="m-0 rounded-field bg-warn-soft px-3 py-2 text-[13.5px]">{t({ ru: "Подходящих записей нет — помощник ответит «уточните в приёмной». Стоит добавить запись.", uz: "Mos yozuv yo'q — yordamchi «qabulxonadan aniqlang» deb javob beradi. Yozuv qo'shish kerak." })}</p>
              )}
            </div>
          )}
        </section>
        <DemoNote>
          {t({
            ru: "Помощник отвечает о школе только по этим записям и не придумывает факты. Гости — это Telegram-бот и публичная страница школы. В демо правки хранятся в браузере.",
            uz: "Yordamchi maktab haqida faqat shu yozuvlar asosida javob beradi va fakt to'qimaydi. Mehmonlar — Telegram-bot va maktabning ochiq sahifasi. Demoda o'zgarishlar brauzerda saqlanadi.",
          })}
        </DemoNote>
      </aside>

      {edit && (
        <EntryDialog
          e={edit}
          onClose={() => setEdit(null)}
          onRemove={
            edit.id
              ? () => {
                  col.remove(edit.id);
                  audit.write("knowledge", { ru: `База знаний: удалена запись «${edit.title.ru}»`, uz: `Bilimlar bazasi: «${edit.title.uz}» yozuvi o'chirildi` });
                  setEdit(null);
                }
              : undefined
          }
          onSave={(e) => {
            const v = { ...e, updated: today };
            if (e.id) col.update(e.id, v);
            else col.add({ ...v, id: demoId("kb"), key: demoId("k") });
            audit.write("knowledge", e.id ? { ru: `База знаний: обновлена запись «${e.title.ru}»`, uz: `Bilimlar bazasi: «${e.title.uz}» yozuvi yangilandi` } : { ru: `База знаний: добавлена запись «${e.title.ru}»`, uz: `Bilimlar bazasi: «${e.title.uz}» yozuvi qo'shildi` });
            show(t({ ru: "Сохранено", uz: "Saqlandi" }));
            setEdit(null);
          }}
        />
      )}
      <Flash msg={flash} />
    </div>
  );
}

function EntryDialog({ e, onClose, onSave, onRemove }: { e: KnowledgeEntry; onClose: () => void; onSave: (e: KnowledgeEntry) => void; onRemove?: () => void }) {
  const t = useT();
  const [v, setV] = useState(e);
  const [tagText, setTagText] = useState(e.tags.join(", "));
  const ok = v.title.ru.trim() && v.title.uz.trim() && v.text.ru.trim() && v.text.uz.trim() && v.audience.length > 0;
  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={e.id ? t(e.title) : t({ ru: "Новая запись", uz: "Yangi yozuv" })}
      footer={
        <>
          {onRemove && (
            <ConfirmButton className="btn btn-ghost mr-auto text-bad" title={t({ ru: "Удалить запись?", uz: "Yozuv o'chirilsinmi?" })} text={t({ ru: "Помощник перестанет использовать эти сведения.", uz: "Yordamchi bu ma'lumotlardan foydalanmay qo'yadi." })} confirm={t({ ru: "Удалить", uz: "O'chirish" })} danger onConfirm={onRemove}>
              <I.Trash size={17} />
              {t({ ru: "Удалить", uz: "O'chirish" })}
            </ConfirmButton>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
          <button
            type="button"
            className="btn btn-pri"
            disabled={!ok}
            onClick={() => onSave({ ...v, tags: tagText.split(/[,\s]+/).map((x) => x.replace(/^#/, "").trim().toLowerCase()).filter(Boolean) })}
          >
            <I.Check size={17} />
            {t({ ru: "Сохранить", uz: "Saqlash" })}
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t({ ru: "Заголовок (рус.)", uz: "Sarlavha (rus.)" })}>
            <input className="field" value={v.title.ru} onChange={(x) => setV({ ...v, title: { ...v.title, ru: x.target.value } })} />
          </Field>
          <Field label={t({ ru: "Заголовок (узб.)", uz: "Sarlavha (o'zb.)" })}>
            <input className="field" value={v.title.uz} onChange={(x) => setV({ ...v, title: { ...v.title, uz: x.target.value } })} />
          </Field>
          <Field label={t({ ru: "Текст (рус.)", uz: "Matn (rus.)" })}>
            <textarea className="field min-h-[9rem] py-2.5" value={v.text.ru} onChange={(x) => setV({ ...v, text: { ...v.text, ru: x.target.value } })} />
          </Field>
          <Field label={t({ ru: "Текст (узб.)", uz: "Matn (o'zb.)" })}>
            <textarea className="field min-h-[9rem] py-2.5" value={v.text.uz} onChange={(x) => setV({ ...v, text: { ...v.text, uz: x.target.value } })} />
          </Field>
        </div>
        <Field label={t({ ru: "Теги через запятую", uz: "Teglar vergul bilan" })}>
          <input className="field" value={tagText} onChange={(x) => setTagText(x.target.value)} placeholder="uniform, forma" />
        </Field>
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-1.5 text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Кому отвечать этим", uz: "Kimga shu bilan javob berish" })}</legend>
          <div className="flex flex-wrap gap-3">
            {AUDS.map((a) => (
              <label key={a} className="flex min-h-10 cursor-pointer items-center gap-2 text-[14.5px]">
                <input type="checkbox" className="h-5 w-5 accent-[var(--pri)]" checked={v.audience.includes(a)} onChange={() => setV({ ...v, audience: v.audience.includes(a) ? v.audience.filter((x) => x !== a) : [...v.audience, a] })} />
                {t(AUD[a])}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </Dialog>
  );
}
