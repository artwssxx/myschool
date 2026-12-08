"use client";

import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDayWd, isISODate } from "@/lib/admin/format";
import type { NewsItem } from "@/lib/data/helpers";
import { DEMO_KEYS, demoId, useDemoCollection } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import { ConfirmButton, Dialog, Field, Flash, Select, useAudit, useFlash, useUrlState } from "./client";
import { Badge, EmptyRow } from "./ui";

// Новости школы: публикация, правка, закрепление на двух языках. Общая коллекция DEMO_KEYS.news —
// ученики и родители видят опубликованное в своей ленте.

const TAG: Record<NewsItem["tag"], L> = {
  announcement: { ru: "Объявление", uz: "E'lon" },
  event: { ru: "Событие", uz: "Tadbir" },
  achievement: { ru: "Достижение", uz: "Yutuq" },
  admission: { ru: "Поступление", uz: "Qabul" },
};

export default function NewsAdmin({ seed, today, studentNews, initial }: { seed: NewsItem[]; today: string; studentNews: string; initial: { tag: string } }) {
  const t = useT();
  const { lang } = useSchool();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const col = useDemoCollection<NewsItem>(DEMO_KEYS.news, seed);
  const [f, setF] = useUrlState(initial);
  const [edit, setEdit] = useState<NewsItem | null>(null);
  const list = col.items.filter((n) => !f.tag || n.tag === f.tag).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.date.localeCompare(a.date));
  const blank: NewsItem = { id: "", date: today, tag: "announcement", title: { ru: "", uz: "" }, body: { ru: "", uz: "" } };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="tabs-row min-w-0 flex-1" role="tablist">
          <button type="button" role="tab" aria-selected={!f.tag} className="tab" onClick={() => setF({ tag: "" })}>
            {t({ ru: "Все", uz: "Barchasi" })}
          </button>
          {(Object.keys(TAG) as NewsItem["tag"][]).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={f.tag === k} className="tab" onClick={() => setF({ tag: k })}>
              {t(TAG[k])}
            </button>
          ))}
        </div>
        <a href={studentNews} className="btn btn-ghost">
          <I.Eye size={17} />
          {t({ ru: "Как видят ученики", uz: "O'quvchilar qanday ko'radi" })}
        </a>
        <button type="button" className="btn btn-pri" onClick={() => setEdit(blank)}>
          <I.Plus size={17} />
          {t({ ru: "Новость", uz: "Yangilik" })}
        </button>
      </div>
      {list.length ? (
        <ul className="m-0 grid grid-cols-1 list-none gap-3 p-0">
          {list.map((n) => (
            <li key={n.id} className="card card-pad min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {n.pinned && (
                  <Badge tone="pri">
                    <I.Pin size={13} />
                    {t({ ru: "Закреплена", uz: "Mahkamlangan" })}
                  </Badge>
                )}
                <Badge tone={n.tag === "achievement" ? "acc" : "muted"}>{t(TAG[n.tag])}</Badge>
                <span className="text-[13px] text-muted">{fmtDayWd(lang, n.date)}</span>
                {n.date > today && <Badge tone="warn">{t({ ru: "отложена", uz: "kechiktirilgan" })}</Badge>}
              </div>
              <h2 className="h-display mb-1 mt-2 text-[19px]">{t(n.title)}</h2>
              <p className="m-0 line-clamp-3 text-[14.5px] leading-relaxed text-ink-2">{t(n.body)}</p>
              {(!n.title.uz || !n.body.uz || !n.title.ru || !n.body.ru) && <p className="mb-0 mt-2 text-[13px] font-semibold text-warn">{t({ ru: "Нет перевода на второй язык", uz: "Ikkinchi tilga tarjima yo'q" })}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn btn-sec h-10" onClick={() => setEdit(n)}>
                  <I.Pencil size={16} />
                  {t({ ru: "Изменить", uz: "Tahrirlash" })}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost h-10"
                  onClick={() => {
                    col.update(n.id, { pinned: !n.pinned });
                    audit.write("news", n.pinned ? { ru: `Откреплена новость «${n.title.ru}»`, uz: `«${n.title.uz}» yangiligi bo'shatildi` } : { ru: `Закреплена новость «${n.title.ru}»`, uz: `«${n.title.uz}» yangiligi mahkamlandi` });
                  }}
                >
                  <I.Pin size={16} />
                  {n.pinned ? t({ ru: "Открепить", uz: "Bo'shatish" }) : t({ ru: "Закрепить", uz: "Mahkamlash" })}
                </button>
                <ConfirmButton
                  className="btn btn-ghost h-10 text-bad"
                  title={t({ ru: "Удалить новость?", uz: "Yangilik o'chirilsinmi?" })}
                  text={t(n.title)}
                  confirm={t({ ru: "Удалить", uz: "O'chirish" })}
                  danger
                  onConfirm={() => {
                    col.remove(n.id);
                    audit.write("news", { ru: `Удалена новость «${n.title.ru}»`, uz: `«${n.title.uz}» yangiligi o'chirildi` });
                    show(t({ ru: "Новость удалена", uz: "Yangilik o'chirildi" }));
                  }}
                >
                  <I.Trash size={16} />
                  {t({ ru: "Удалить", uz: "O'chirish" })}
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyRow icon={I.News}>{t({ ru: "Новостей нет.", uz: "Yangiliklar yo'q." })}</EmptyRow>
      )}
      {edit && (
        <NewsDialog
          n={edit}
          today={today}
          onClose={() => setEdit(null)}
          onSave={(n) => {
            if (n.id) col.update(n.id, n);
            else col.add({ ...n, id: demoId("news") });
            audit.write("news", n.id ? { ru: `Изменена новость «${n.title.ru}»`, uz: `«${n.title.uz}» yangiligi tahrirlandi` } : { ru: `Опубликована новость «${n.title.ru}»`, uz: `«${n.title.uz}» yangiligi e'lon qilindi` });
            show(n.id ? t({ ru: "Сохранено", uz: "Saqlandi" }) : t({ ru: "Опубликовано: ученики и родители увидят в ленте", uz: "E'lon qilindi: o'quvchi va ota-onalar lentada ko'radi" }));
            setEdit(null);
          }}
        />
      )}
      <Flash msg={flash} />
    </>
  );
}

function NewsDialog({ n, today, onClose, onSave }: { n: NewsItem; today: string; onClose: () => void; onSave: (n: NewsItem) => void }) {
  const t = useT();
  const [v, setV] = useState<NewsItem>(n);
  const [lng, setLng] = useState<"ru" | "uz">("ru");
  const missing = (["ru", "uz"] as const).filter((x) => !v.title[x].trim() || !v.body[x].trim());
  const ok = !missing.length && isISODate(v.date);
  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={n.id ? t({ ru: "Изменить новость", uz: "Yangilikni tahrirlash" }) : t({ ru: "Новая новость", uz: "Yangi yangilik" })}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
          <button type="button" className="btn btn-pri" disabled={!ok} onClick={() => onSave({ ...v, title: { ru: v.title.ru.trim(), uz: v.title.uz.trim() }, body: { ru: v.body.ru.trim(), uz: v.body.uz.trim() } })}>
            <I.Send size={17} />
            {n.id ? t({ ru: "Сохранить", uz: "Saqlash" }) : v.date > today ? t({ ru: "Запланировать", uz: "Rejalashtirish" }) : t({ ru: "Опубликовать", uz: "E'lon qilish" })}
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label={t({ ru: "Рубрика", uz: "Ruknlar" })}>
            <Select value={v.tag} onChange={(x) => setV({ ...v, tag: x as NewsItem["tag"] })} ariaLabel={t({ ru: "Рубрика", uz: "Ruknlar" })}>
              {(Object.keys(TAG) as NewsItem["tag"][]).map((k) => (
                <option key={k} value={k}>
                  {t(TAG[k])}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t({ ru: "Дата публикации", uz: "E'lon sanasi" })}>
            <input type="date" className="field" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} />
          </Field>
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[14.5px]">
            <input type="checkbox" className="h-5 w-5 accent-[var(--pri)]" checked={!!v.pinned} onChange={(e) => setV({ ...v, pinned: e.target.checked })} />
            {t({ ru: "Закрепить", uz: "Mahkamlash" })}
          </label>
        </div>
        <div className="tabs-row" role="tablist" aria-label={t({ ru: "Язык текста", uz: "Matn tili" })}>
          {(["ru", "uz"] as const).map((x) => (
            <button key={x} type="button" role="tab" aria-selected={lng === x} className="tab" onClick={() => setLng(x)}>
              {x === "ru" ? "Русский" : "O'zbekcha"}
              {missing.includes(x) && <span className="ml-1 h-2 w-2 rounded-full bg-warn" aria-label={t({ ru: "не заполнено", uz: "to'ldirilmagan" })} />}
            </button>
          ))}
        </div>
        <Field label={t({ ru: "Заголовок", uz: "Sarlavha" })}>
          <input className="field" lang={lng} value={v.title[lng]} maxLength={120} onChange={(e) => setV({ ...v, title: { ...v.title, [lng]: e.target.value } })} />
        </Field>
        <Field label={t({ ru: "Текст", uz: "Matn" })} hint={missing.length ? t({ ru: "Заполните заголовок и текст на обоих языках.", uz: "Sarlavha va matnni ikkala tilda to'ldiring." }) : undefined}>
          <textarea className="field min-h-[10rem] py-2.5 leading-relaxed" lang={lng} value={v.body[lng]} onChange={(e) => setV({ ...v, body: { ...v.body, [lng]: e.target.value } })} />
        </Field>
      </div>
    </Dialog>
  );
}
