"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { InfoPage } from "@/lib/bot/store";
import { AdminKeyField, ERRORS, postJson, useAdminKey } from "./AdminKey";

const MAX_PAGES = 12;

// Редактор информационных страниц бота для гостей и родителей: заголовок и текст на двух языках, порядок.
export default function PagesEditor({ initial, custom, adminKeySet }: { initial: InfoPage[]; custom: boolean; adminKeySet: boolean }) {
  const { school, lang } = useSchool();
  const t = useT();
  const router = useRouter();
  const [pages, setPages] = useState<InfoPage[]>(initial);
  const [open, setOpen] = useState<number | null>(null);
  const [key, setKey] = useAdminKey();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);

  const edit = (i: number, fn: (p: InfoPage) => InfoPage) => {
    setPages((ps) => ps.map((p, j) => (j === i ? fn(p) : p)));
    setDirty(true);
  };
  const move = (i: number, d: -1 | 1) => {
    setPages((ps) => {
      const a = [...ps];
      const j = i + d;
      if (j < 0 || j >= a.length) return ps;
      [a[i], a[j]] = [a[j], a[i]];
      return a;
    });
    setOpen((o) => (o === i ? i + d : o));
    setDirty(true);
  };
  const remove = (i: number) => {
    setPages((ps) => ps.filter((_, j) => j !== i));
    setOpen(null);
    setDirty(true);
  };
  const add = () => {
    setPages((ps) => [...ps, { id: `p${Date.now().toString(36).slice(-6)}`, title: { ru: "", uz: "" }, body: { ru: "", uz: "" } }]);
    setOpen(pages.length);
    setDirty(true);
  };
  const save = async (reset = false) => {
    setBusy(true);
    setMsg(null);
    const r = await postJson("/api/telegram/pages", { slug: school.slug, key, pages: reset ? null : pages });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: t(ERRORS[String(r.json.error)] ?? ERRORS.network) });
    if (!reset && Array.isArray(r.json.pages)) setPages(r.json.pages as InfoPage[]);
    setDirty(false);
    setMsg({ ok: true, text: reset ? t({ ru: "Вернули стандартные страницы.", uz: "Standart sahifalar qaytarildi." }) : t({ ru: "Сохранено: бот уже показывает новые страницы.", uz: "Saqlandi: bot yangi sahifalarni ko'rsatmoqda." }) });
    router.refresh();
  };

  const canWrite = adminKeySet && !!key && !busy;
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-2">
        {pages.map((p, i) => {
          const isOpen = open === i;
          const title = p.title[lang] || p.title.ru || t({ ru: "Без заголовка", uz: "Sarlavhasiz" });
          return (
            <li key={p.id} className="rounded-field border border-line">
              <div className="flex items-center gap-1 p-1.5 pl-3">
                <button type="button" className="min-h-10 min-w-0 flex-1 truncate text-left text-[14.5px] font-semibold" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}>
                  <span className="mr-2 tabular-nums text-muted">{i + 1}.</span>
                  {title}
                </button>
                <button type="button" className="btn btn-ghost h-10 w-10 p-0 disabled:opacity-40" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t({ ru: "Выше", uz: "Yuqoriga" })}>
                  <I.ChevronDown size={18} className="rotate-180" />
                </button>
                <button type="button" className="btn btn-ghost h-10 w-10 p-0 disabled:opacity-40" onClick={() => move(i, 1)} disabled={i === pages.length - 1} aria-label={t({ ru: "Ниже", uz: "Pastga" })}>
                  <I.ChevronDown size={18} />
                </button>
                <button type="button" className="btn btn-ghost h-10 w-10 p-0 disabled:opacity-40" onClick={() => setOpen(isOpen ? null : i)} aria-label={t({ ru: "Изменить", uz: "Tahrirlash" })}>
                  <I.Pencil size={17} />
                </button>
              </div>
              {isOpen && (
                <div className="grid gap-3 border-t border-line p-3 sm:grid-cols-2">
                  {(["ru", "uz"] as const).map((lg) => (
                    <div key={lg} className="flex min-w-0 flex-col gap-2">
                      <label className="block">
                        <span className="mb-1 block text-[12.5px] font-semibold text-muted">{lg === "ru" ? t({ ru: "Заголовок (русский)", uz: "Sarlavha (ruscha)" }) : t({ ru: "Заголовок (узбекский)", uz: "Sarlavha (o'zbekcha)" })}</span>
                        <input className="field" maxLength={60} value={p.title[lg]} onChange={(e) => edit(i, (x) => ({ ...x, title: { ...x.title, [lg]: e.target.value } }))} />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-[12.5px] font-semibold text-muted">{lg === "ru" ? t({ ru: "Текст (русский)", uz: "Matn (ruscha)" }) : t({ ru: "Текст (узбекский)", uz: "Matn (o'zbekcha)" })}</span>
                        <textarea className="field min-h-[140px] resize-y" maxLength={1500} value={p.body[lg]} onChange={(e) => edit(i, (x) => ({ ...x, body: { ...x.body, [lg]: e.target.value } }))} />
                      </label>
                    </div>
                  ))}
                  <div className="sm:col-span-2">
                    <button type="button" className="btn btn-ghost text-bad" onClick={() => remove(i)}>
                      <I.Trash size={17} />
                      {t({ ru: "Удалить страницу", uz: "Sahifani o'chirish" })}
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {pages.length < MAX_PAGES && (
        <div>
          <button type="button" className="btn btn-sec disabled:opacity-50" onClick={add}>
            <I.Plus size={17} />
            {t({ ru: "Добавить страницу", uz: "Sahifa qo'shish" })}
          </button>
        </div>
      )}
      <AdminKeyField id="pages-key" value={key} onChange={setKey} enabled={adminKeySet} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-pri disabled:opacity-50" onClick={() => save(false)} disabled={!canWrite || !pages.length}>
          <I.Check size={17} />
          {t({ ru: "Сохранить страницы", uz: "Sahifalarni saqlash" })}
        </button>
        {custom && (
          <button type="button" className="btn btn-sec disabled:opacity-50" onClick={() => save(true)} disabled={!canWrite}>
            {t({ ru: "Вернуть стандартные", uz: "Standartlarini qaytarish" })}
          </button>
        )}
      </div>
      {dirty && !msg && <p className="text-[13px] text-muted">{t({ ru: "Есть несохранённые изменения.", uz: "Saqlanmagan o'zgarishlar bor." })}</p>}
      {msg && (
        <p role="status" className={`rounded-field p-3 text-[14px] ${msg.ok ? "bg-good-soft text-good" : "bg-bad-soft text-bad"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}
