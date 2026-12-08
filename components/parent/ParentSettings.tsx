"use client";

import { useEffect, useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import { DEMO_KEYS, useDemoState } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";

// Настройки родителя (демо-хранилище, ключ DEMO_KEYS.settings + ".parent"): какие уведомления и когда,
// дети в кабинете (переключатель и привязка ещё одного ребёнка по коду школы).

export const PARENT_SETTINGS_KEY = `${DEMO_KEYS.settings}.parent`;

export interface ParentSettingsValue {
  notify: {
    marks: "all" | "low" | "off";
    absences: "instant" | "evening" | "off";
    homework: boolean;
    excuses: boolean;
    news: boolean;
    digest: "off" | "18:00" | "20:00" | "21:00";
  };
  /** Выбранный ребёнок (id). */
  child?: string;
  /** Заявки на привязку ещё одного ребёнка: код от школы и дата. */
  requests: { code: string; name: string; at: string }[];
}

export const DEFAULT_PARENT_SETTINGS: ParentSettingsValue = {
  notify: { marks: "all", absences: "instant", homework: false, excuses: true, news: true, digest: "20:00" },
  requests: [],
};

function useParentSettings() {
  const [v, set, ready] = useDemoState<ParentSettingsValue>(PARENT_SETTINGS_KEY, DEFAULT_PARENT_SETTINGS);
  const merged = useMemo<ParentSettingsValue>(() => ({ ...DEFAULT_PARENT_SETTINGS, ...v, notify: { ...DEFAULT_PARENT_SETTINGS.notify, ...(v.notify ?? {}) }, requests: v.requests ?? [] }), [v]);
  return [merged, set, ready] as const;
}

function Segmented<T extends string>({ label, value, options, onChange, disabled }: { label: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          disabled={disabled}
          onClick={() => onChange(o.v)}
          className={`min-h-10 rounded-btn border px-3.5 text-[13.5px] font-bold ${value === o.v ? "border-pri bg-pri text-pri-ink" : "border-line-2 bg-surface text-ink-2 hover:bg-surface-2"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <div className="text-[14.5px] font-semibold text-ink">{title}</div>
        {hint && <div className="text-[13px] text-muted">{hint}</div>}
      </div>
      <div className="flex-none">{children}</div>
    </div>
  );
}

function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className="inline-flex min-h-10 items-center">
      <span className={`relative inline-block h-7 w-12 rounded-full transition-colors ${on ? "bg-pri" : "bg-line-2"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-surface shadow transition-all ${on ? "left-6" : "left-1"}`} />
      </span>
    </button>
  );
}

/** Уведомления родителя. */
export function ParentNotify() {
  const t = useT();
  const [s, set, ready] = useParentSettings();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const id = window.setTimeout(() => setSaved(false), 1600);
    return () => window.clearTimeout(id);
  }, [saved]);
  const patch = (p: Partial<ParentSettingsValue["notify"]>) => {
    set({ ...s, notify: { ...s.notify, ...p } });
    setSaved(true);
  };
  const n = s.notify;
  return (
    <section className="card card-pad">
      <div className="mb-1 flex items-center justify-between gap-2">
        <h2 className="text-[16px] font-bold text-ink">{t({ ru: "Что присылать", uz: "Nimalarni yuborish" })}</h2>
        <span className={`inline-flex items-center gap-1 text-[13px] font-semibold text-good transition-opacity ${saved ? "opacity-100" : "opacity-0"}`} aria-live="polite">
          <I.Check size={15} />
          {saved ? t({ ru: "Сохранено", uz: "Saqlandi" }) : ""}
        </span>
      </div>
      <p className="mb-2 text-[13.5px] text-muted">{t({ ru: "Уведомления приходят в Telegram и в колокольчик кабинета.", uz: "Bildirishnomalar Telegramga va kabinetdagi qo'ng'iroqchaga keladi." })}</p>
      <div className="divide-y divide-line">
        <Row title={t({ ru: "Оценки", uz: "Baholar" })} hint={t({ ru: "«Только низкие» — двойки и тройки", uz: "«Faqat past» — «2» va «3»" })}>
          <Segmented label={t({ ru: "Оценки", uz: "Baholar" })} value={n.marks} disabled={!ready} onChange={(v) => patch({ marks: v })} options={[{ v: "all", label: t({ ru: "Все", uz: "Hammasi" }) }, { v: "low", label: t({ ru: "Только низкие", uz: "Faqat past" }) }, { v: "off", label: t({ ru: "Не присылать", uz: "Yubormaslik" }) }]} />
        </Row>
        <Row title={t({ ru: "Пропуски и опоздания", uz: "Qoldirishlar va kechikishlar" })}>
          <Segmented label={t({ ru: "Пропуски", uz: "Qoldirishlar" })} value={n.absences} disabled={!ready} onChange={(v) => patch({ absences: v })} options={[{ v: "instant", label: t({ ru: "Сразу", uz: "Darhol" }) }, { v: "evening", label: t({ ru: "Вечером", uz: "Kechqurun" }) }, { v: "off", label: t({ ru: "Нет", uz: "Yo'q" }) }]} />
        </Row>
        <Row title={t({ ru: "Сводка дня", uz: "Kunlik xulosa" })} hint={t({ ru: "Оценки, пропуски и домашка на завтра одним сообщением", uz: "Baholar, qoldirishlar va ertangi uy vazifasi bitta xabarda" })}>
          <Segmented label={t({ ru: "Сводка дня", uz: "Kunlik xulosa" })} value={n.digest} disabled={!ready} onChange={(v) => patch({ digest: v })} options={[{ v: "18:00", label: "18:00" }, { v: "20:00", label: "20:00" }, { v: "21:00", label: "21:00" }, { v: "off", label: t({ ru: "Нет", uz: "Yo'q" }) }]} />
        </Row>
        <Row title={t({ ru: "Домашка не отмечена к вечеру", uz: "Uy vazifasi kechgacha belgilanmagan" })}>
          <Switch on={n.homework} disabled={!ready} onChange={(v) => patch({ homework: v })} label={t({ ru: "Домашка не отмечена к вечеру", uz: "Uy vazifasi kechgacha belgilanmagan" })} />
        </Row>
        <Row title={t({ ru: "Решения по справкам", uz: "Arizalar bo'yicha qarorlar" })}>
          <Switch on={n.excuses} disabled={!ready} onChange={(v) => patch({ excuses: v })} label={t({ ru: "Решения по справкам", uz: "Arizalar bo'yicha qarorlar" })} />
        </Row>
        <Row title={t({ ru: "Объявления школы и собрания", uz: "Maktab e'lonlari va yig'ilishlar" })}>
          <Switch on={n.news} disabled={!ready} onChange={(v) => patch({ news: v })} label={t({ ru: "Объявления школы и собрания", uz: "Maktab e'lonlari va yig'ilishlar" })} />
        </Row>
      </div>
    </section>
  );
}

/** Дети в кабинете: переключатель (если детей несколько) и привязка ещё одного ребёнка по коду школы. */
export function ParentChildren({ kids }: { kids: { id: string; name: string; sub: string }[] }) {
  const t = useT();
  const [s, set, ready] = useParentSettings();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const active = kids.find((k) => k.id === s.child) ?? kids[0];
  const add = () => {
    const c = code.trim().toUpperCase().replace(/\s+/g, "");
    if (!/^[A-Z0-9-]{6,16}$/.test(c)) return setErr(t({ ru: "Код — 6–16 латинских букв и цифр, его выдаёт классный руководитель.", uz: "Kod — 6–16 ta lotin harfi va raqam, uni sinf rahbari beradi." }));
    if (name.trim().length < 2) return setErr(t({ ru: "Укажите имя ребёнка.", uz: "Farzandning ismini kiriting." }));
    set({ ...s, requests: [...s.requests.filter((r) => r.code !== c), { code: c, name: name.trim(), at: new Date().toISOString().slice(0, 10) }] });
    setCode("");
    setName("");
    setErr(null);
  };
  const labels: Record<string, L> = { title: { ru: "Дети", uz: "Farzandlar" } };
  return (
    <section className="card card-pad">
      <h2 className="mb-3 text-[16px] font-bold text-ink">{t(labels.title)}</h2>
      <ul className="flex flex-col gap-2" role="radiogroup" aria-label={t({ ru: "Чей кабинет открыт", uz: "Kimning kabineti ochiq" })}>
        {kids.map((k) => (
          <li key={k.id}>
            <button
              type="button"
              role="radio"
              aria-checked={active?.id === k.id}
              disabled={!ready}
              onClick={() => set({ ...s, child: k.id })}
              className={`flex w-full items-center gap-3 rounded-field border px-3 py-2.5 text-left ${active?.id === k.id ? "border-pri bg-pri-soft" : "border-line bg-surface hover:bg-surface-2"}`}
            >
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-pri text-[14px] font-bold text-pri-ink">
                {k.name
                  .split(" ")
                  .map((x) => x[0])
                  .slice(0, 2)
                  .join("")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold text-ink">{k.name}</span>
                <span className="block truncate text-[13px] text-muted">{k.sub}</span>
              </span>
              {active?.id === k.id && <I.CheckCircle size={19} className="flex-none text-pri-text" />}
            </button>
          </li>
        ))}
        {s.requests.map((r) => (
          <li key={r.code} className="flex items-center gap-3 rounded-field border border-dashed border-line-2 px-3 py-2.5">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-surface-2 text-muted">
              <I.Clock size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold text-ink">{r.name}</span>
              <span className="block text-[13px] text-muted">{t({ ru: `Код ${r.code} · ждёт подтверждения школы`, uz: `Kod ${r.code} · maktab tasdig'ini kutmoqda` })}</span>
            </span>
            <button type="button" onClick={() => set({ ...s, requests: s.requests.filter((x) => x.code !== r.code) })} className="flex h-10 w-10 flex-none items-center justify-center rounded-btn text-muted hover:bg-surface-2 hover:text-ink" aria-label={t({ ru: "Отменить заявку", uz: "Arizani bekor qilish" })}>
              <I.Close size={17} />
            </button>
          </li>
        ))}
      </ul>
      <details className="mt-4 rounded-field bg-surface-2 px-3 py-2">
        <summary className="flex min-h-10 cursor-pointer items-center gap-2 text-[14px] font-bold text-ink">
          <I.Plus size={16} />
          {t({ ru: "Добавить ещё ребёнка", uz: "Yana farzand qo'shish" })}
        </summary>
        <div className="flex flex-col gap-3 pb-2 pt-1">
          <p className="text-[13.5px] text-muted">{t({ ru: "Если в школе учатся несколько детей, попросите у классного руководителя код привязки для каждого — все будут в одном кабинете.", uz: "Maktabda bir nechta farzandingiz o'qisa, har biri uchun sinf rahbaridan bog'lash kodini so'rang — hammasi bitta kabinetda bo'ladi." })}</p>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={t({ ru: "Имя и фамилия ребёнка", uz: "Farzandning ismi va familiyasi" })} aria-label={t({ ru: "Имя ребёнка", uz: "Farzand ismi" })} />
          <div className="flex gap-2">
            <input className="field font-mono uppercase" value={code} onChange={(e) => setCode(e.target.value)} maxLength={20} placeholder="MS-7K3Q2" aria-label={t({ ru: "Код привязки", uz: "Bog'lash kodi" })} />
            <button type="button" className="btn btn-pri flex-none" onClick={add} disabled={!ready}>
              {t({ ru: "Добавить", uz: "Qo'shish" })}
            </button>
          </div>
          {err && (
            <p className="text-[13px] font-semibold text-bad" role="alert">
              {err}
            </p>
          )}
        </div>
      </details>
    </section>
  );
}
