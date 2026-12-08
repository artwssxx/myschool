"use client";

import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { FONT_KEYS, NEUTRALS, normHex, PATTERNS, RADII, sanitizeTheme, SCHEMES, STYLES, themeDiff, themeSnippet } from "@/lib/admin/theme";
import { useDemoState } from "@/lib/demo-store";
import type { L } from "@/lib/i18n";
import type { LogoMark, ModuleKey, SchoolConfig, SchoolTheme } from "@/lib/schools/types";
import { contrast } from "@/lib/theme/color";
import { themeStyle } from "@/lib/theme/engine";
import { FONT_FAMILIES } from "@/lib/theme/fonts";
import { logoSvg } from "@/lib/theme/logo";
import { ConfirmButton, CopyButton, Field, Flash, Select, useAudit, useFlash, useUrlState } from "./client";
import { ADMIN_KEYS } from "./keys";
import { Badge, DemoNote } from "./ui";

// Настройки школы: профиль (черновик правок), разделы кабинета ученика (демо), редактор оформления
// с живым превью. Сохраняется только черновик в браузере; применяет изменения разработчик
// (фрагмент для schools/<slug>.ts).

type Tab = "profile" | "modules" | "theme";

type ProfileKey = "name" | "motto" | "about" | "city" | "address" | "phone" | "email" | "website" | "telegram" | "shortName";
type Profile = Partial<Record<ProfileKey, string | L>>;

interface Draft {
  profile?: Profile;
  modules?: ModuleKey[];
  theme?: SchoolTheme;
}

const NO_DRAFT: Draft = {};
const MARKS: LogoMark[] = ["shield", "circle", "hex", "leaf", "star", "book", "sun", "chip"];

const FIELDS: { key: ProfileKey; label: L; bi: boolean; long?: boolean }[] = [
  { key: "name", label: { ru: "Полное название", uz: "To'liq nomi" }, bi: true },
  { key: "shortName", label: { ru: "Короткое название", uz: "Qisqa nomi" }, bi: false },
  { key: "motto", label: { ru: "Девиз", uz: "Shior" }, bi: true },
  { key: "about", label: { ru: "О школе", uz: "Maktab haqida" }, bi: true, long: true },
  { key: "city", label: { ru: "Город", uz: "Shahar" }, bi: true },
  { key: "address", label: { ru: "Адрес", uz: "Manzil" }, bi: true },
  { key: "phone", label: { ru: "Телефон", uz: "Telefon" }, bi: false },
  { key: "email", label: { ru: "Email", uz: "Email" }, bi: false },
  { key: "website", label: { ru: "Сайт", uz: "Sayt" }, bi: false },
  { key: "telegram", label: { ru: "Telegram-канал", uz: "Telegram kanal" }, bi: false },
];

const LABEL: Record<string, L> = {
  neutral: { ru: "Фон", uz: "Fon" },
  cool: { ru: "Холодный", uz: "Sovuq" },
  warm: { ru: "Тёплый", uz: "Iliq" },
  light: { ru: "Светлая", uz: "Yorug'" },
  dark: { ru: "Тёмная", uz: "Qorong'i" },
  sharp: { ru: "Строгие", uz: "Qat'iy" },
  soft: { ru: "Умеренные", uz: "O'rtacha" },
  round: { ru: "Мягкие", uz: "Yumshoq" },
  classic: { ru: "Классика", uz: "Klassik" },
  modern: { ru: "Модерн", uz: "Zamonaviy" },
  playful: { ru: "Живой", uz: "Jonli" },
  none: { ru: "Без узора", uz: "Naqshsiz" },
  grid: { ru: "Сетка", uz: "To'r" },
  dots: { ru: "Точки", uz: "Nuqtalar" },
  waves: { ru: "Волны", uz: "To'lqinlar" },
  girih: { ru: "Гирих", uz: "Girih" },
  shield: { ru: "Щит", uz: "Qalqon" },
  circle: { ru: "Круг", uz: "Doira" },
  hex: { ru: "Шестиугольник", uz: "Olti burchak" },
  leaf: { ru: "Лист", uz: "Barg" },
  star: { ru: "Звезда", uz: "Yulduz" },
  book: { ru: "Книга", uz: "Kitob" },
  sun: { ru: "Солнце", uz: "Quyosh" },
  chip: { ru: "Чип", uz: "Chip" },
};
const NEUTRAL_LABEL: Record<string, L> = { cool: LABEL.cool, warm: LABEL.warm, neutral: { ru: "Серый", uz: "Kulrang" } };

export default function SettingsEditor({ config, modules, initialTab }: { config: SchoolConfig; modules: { key: ModuleKey; label: L }[]; initialTab: Tab }) {
  const t = useT();
  const [q, setQ] = useUrlState({ tab: initialTab });
  const tabs: { key: Tab; label: L; icon: typeof I.Settings }[] = [
    { key: "profile", label: { ru: "Профиль школы", uz: "Maktab profili" }, icon: I.Home },
    { key: "modules", label: { ru: "Разделы ученика", uz: "O'quvchi bo'limlari" }, icon: I.Grid },
    { key: "theme", label: { ru: "Оформление", uz: "Bezak" }, icon: I.Palette },
  ];
  return (
    <>
      <div className="tabs-row mb-4" role="tablist">
        {tabs.map((x) => (
          <button key={x.key} type="button" role="tab" aria-selected={q.tab === x.key} className="tab" onClick={() => setQ({ tab: x.key })}>
            <x.icon size={16} />
            {t(x.label)}
          </button>
        ))}
      </div>
      {q.tab === "profile" && <ProfileTab config={config} />}
      {q.tab === "modules" && <ModulesTab config={config} modules={modules} />}
      {q.tab === "theme" && <ThemeTab config={config} />}
    </>
  );
}

function useDraft() {
  return useDemoState<Draft>(ADMIN_KEYS.settings, NO_DRAFT);
}

// ——— Профиль ———

function ProfileTab({ config }: { config: SchoolConfig }) {
  const t = useT();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const [draft, setDraft] = useDraft();
  const base = (k: ProfileKey): string | L => (config[k] as string | L | undefined) ?? (FIELDS.find((f) => f.key === k)?.bi ? { ru: "", uz: "" } : "");
  const [form, setForm] = useState<Record<ProfileKey, string | L>>(() => Object.fromEntries(FIELDS.map((f) => [f.key, draft.profile?.[f.key] ?? base(f.key)])) as Record<ProfileKey, string | L>);
  const changed = FIELDS.filter((f) => JSON.stringify(form[f.key]) !== JSON.stringify(base(f.key)));
  const saved = FIELDS.filter((f) => draft.profile?.[f.key] !== undefined);
  const show2 = (v: string | L) => (typeof v === "string" ? v : `${v.ru} / ${v.uz}`);
  const snippet = changed.map((f) => `  ${f.key}: ${typeof form[f.key] === "string" ? JSON.stringify(form[f.key]) : `{ ru: ${JSON.stringify((form[f.key] as L).ru)}, uz: ${JSON.stringify((form[f.key] as L).uz)} }`},`).join("\n");

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section className="card card-pad min-w-0">
        <div className="grid gap-4">
          {FIELDS.map((f) => {
            const v = form[f.key];
            const on = changed.includes(f);
            const set = (nv: string | L) => setForm((p) => ({ ...p, [f.key]: nv }));
            return f.bi ? (
              <fieldset key={f.key} className="m-0 grid gap-2 border-0 p-0">
                <legend className="mb-1.5 flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-wider text-muted">
                  {t(f.label)}
                  {on && <Badge tone="acc">{t({ ru: "изменено", uz: "o'zgartirilgan" })}</Badge>}
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(["ru", "uz"] as const).map((lg) =>
                    f.long ? (
                      <textarea key={lg} className="field min-h-[7rem] py-2.5" aria-label={`${t(f.label)} (${lg})`} value={(v as L)[lg]} onChange={(e) => set({ ...(v as L), [lg]: e.target.value })} placeholder={lg === "ru" ? "RU" : "UZ"} />
                    ) : (
                      <input key={lg} className="field" aria-label={`${t(f.label)} (${lg})`} value={(v as L)[lg]} onChange={(e) => set({ ...(v as L), [lg]: e.target.value })} placeholder={lg === "ru" ? "RU" : "UZ"} />
                    ),
                  )}
                </div>
              </fieldset>
            ) : (
              <Field key={f.key} label={`${t(f.label)}${on ? ` · ${t({ ru: "изменено", uz: "o'zgartirilgan" })}` : ""}`}>
                <input className="field" value={v as string} onChange={(e) => set(e.target.value)} />
              </Field>
            );
          })}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-pri"
            disabled={!changed.length && !saved.length}
            onClick={() => {
              const profile: Profile = {};
              for (const f of changed) profile[f.key] = form[f.key];
              setDraft((d) => ({ ...d, profile }));
              audit.write("settings", { ru: `Черновик профиля школы: изменено полей ${changed.length}`, uz: `Maktab profili qoralamasi: ${changed.length} ta maydon o'zgartirildi` });
              show(t({ ru: "Черновик сохранён", uz: "Qoralama saqlandi" }));
            }}
          >
            <I.Check size={17} />
            {t({ ru: "Сохранить черновик", uz: "Qoralamani saqlash" })}
          </button>
          {(changed.length > 0 || saved.length > 0) && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setForm(Object.fromEntries(FIELDS.map((f) => [f.key, base(f.key)])) as Record<ProfileKey, string | L>);
                setDraft((d) => ({ ...d, profile: undefined }));
              }}
            >
              <I.Repeat size={17} />
              {t({ ru: "Вернуть как было", uz: "Avvalgi holatga qaytarish" })}
            </button>
          )}
        </div>
      </section>
      <aside className="grid min-w-0 content-start gap-4">
        <section className="card card-pad">
          <h2 className="mb-3 mt-0 text-[15px] font-bold text-ink-2">{t({ ru: "Черновик изменений", uz: "O'zgarishlar qoralamasi" })}</h2>
          {changed.length ? (
            <>
              <ul className="m-0 grid grid-cols-1 list-none gap-2.5 p-0 text-[14px]">
                {changed.map((f) => (
                  <li key={f.key} className="grid gap-0.5 rounded-field bg-surface-2 px-3 py-2">
                    <span className="text-[12.5px] font-bold uppercase tracking-wide text-muted">{t(f.label)}</span>
                    <span className="text-muted line-through">{show2(base(f.key)) || "—"}</span>
                    <span className="font-semibold text-ink">{show2(form[f.key]) || "—"}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton text={snippet} label={t({ ru: "Скопировать для разработчика", uz: "Dasturchi uchun nusxa olish" })} />
              </div>
            </>
          ) : (
            <p className="m-0 text-[14px] text-muted">{t({ ru: "Изменений нет. Правьте поля слева — здесь появится список.", uz: "O'zgarishlar yo'q. Chapdagi maydonlarni tahrirlang — ro'yxat shu yerda chiqadi." })}</p>
          )}
        </section>
        <DemoNote>
          {t({
            ru: "Профиль школы хранится в конфигурации (schools/<школа>.ts). Здесь сохраняется только черновик в этом браузере: отправьте его разработчику — изменения появятся на сайте после выкладки.",
            uz: "Maktab profili konfiguratsiyada saqlanadi (schools/<maktab>.ts). Bu yerda faqat shu brauzerdagi qoralama saqlanadi: uni dasturchiga yuboring — o'zgarishlar saytga chiqarilgandan keyin ko'rinadi.",
          })}
        </DemoNote>
      </aside>
      <Flash msg={flash} />
    </div>
  );
}

// ——— Разделы кабинета ученика ———

function ModulesTab({ config, modules }: { config: SchoolConfig; modules: { key: ModuleKey; label: L }[] }) {
  const t = useT();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const [draft, setDraft] = useDraft();
  const on = new Set(draft.modules ?? config.modules);
  const diff = modules.filter((m) => on.has(m.key) !== config.modules.includes(m.key));
  const toggle = (k: ModuleKey) => {
    const next = new Set(on);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    const list = modules.map((m) => m.key).filter((x) => next.has(x));
    setDraft((d) => ({ ...d, modules: list }));
    const label = modules.find((m) => m.key === k)!.label;
    audit.write("settings", next.has(k) ? { ru: `Включён раздел «${label.ru}» для учеников (черновик)`, uz: `O'quvchilar uchun «${label.uz}» bo'limi yoqildi (qoralama)` } : { ru: `Выключен раздел «${label.ru}» для учеников (черновик)`, uz: `O'quvchilar uchun «${label.uz}» bo'limi o'chirildi (qoralama)` });
    show(t({ ru: "Сохранено в черновик", uz: "Qoralamaga saqlandi" }));
  };
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section className="card card-pad min-w-0">
        <ul className="m-0 grid grid-cols-1 list-none gap-1 p-0 sm:grid-cols-2">
          {modules.map((m) => {
            const fixed = m.key === "today";
            const admission = m.key === "admission" && !config.admission.enabled;
            return (
              <li key={m.key}>
                <label className={`flex min-h-12 items-center gap-3 rounded-field px-3 py-2 ${fixed ? "opacity-60" : "cursor-pointer hover:bg-surface-2"}`}>
                  <input type="checkbox" className="h-5 w-5 flex-none accent-[var(--pri)]" checked={on.has(m.key)} disabled={fixed} onChange={() => toggle(m.key)} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-semibold text-ink">{t(m.label)}</span>
                    {fixed && <span className="block text-[12.5px] text-muted">{t({ ru: "главная страница, всегда включена", uz: "bosh sahifa, doim yoqilgan" })}</span>}
                    {admission && <span className="block text-[12.5px] text-muted">{t({ ru: "нужна также настройка поступления", uz: "qabul sozlamasi ham kerak" })}</span>}
                  </span>
                  {diff.includes(m) && <Badge tone="acc">{t({ ru: "черновик", uz: "qoralama" })}</Badge>}
                </label>
              </li>
            );
          })}
        </ul>
      </section>
      <aside className="grid min-w-0 content-start gap-4">
        <section className="card card-pad">
          <h2 className="mb-2 mt-0 text-[15px] font-bold text-ink-2">{t({ ru: "Черновик изменений", uz: "O'zgarishlar qoralamasi" })}</h2>
          <p className="mb-3 mt-0 text-[14px] text-muted">{t({ ru: `Включено разделов: ${on.size} из ${modules.length}`, uz: `Yoqilgan bo'limlar: ${modules.length} tadan ${on.size} ta` })}</p>
          {diff.length ? (
            <>
              <ul className="m-0 grid grid-cols-1 list-none gap-1.5 p-0 text-[14px]">
                {diff.map((m) => (
                  <li key={m.key} className="flex items-center gap-2">
                    <Badge tone={on.has(m.key) ? "good" : "muted"}>{on.has(m.key) ? t({ ru: "включить", uz: "yoqish" }) : t({ ru: "выключить", uz: "o'chirish" })}</Badge>
                    {t(m.label)}
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton text={`  modules: [${modules.filter((m) => on.has(m.key)).map((m) => JSON.stringify(m.key)).join(", ")}],`} label={t({ ru: "Скопировать для разработчика", uz: "Dasturchi uchun nusxa olish" })} />
                <button type="button" className="btn btn-ghost" onClick={() => setDraft((d) => ({ ...d, modules: undefined }))}>
                  {t({ ru: "Сбросить", uz: "Bekor qilish" })}
                </button>
              </div>
            </>
          ) : (
            <p className="m-0 text-[14px] text-muted">{t({ ru: "Совпадает с текущими настройками школы.", uz: "Maktabning joriy sozlamalari bilan bir xil." })}</p>
          )}
        </section>
        <DemoNote>{t({ ru: "В демо выключение раздела не скрывает его у ученика: меню строится из конфигурации школы.", uz: "Demoda bo'limni o'chirish uni o'quvchidan yashirmaydi: menyu maktab konfiguratsiyasidan quriladi." })}</DemoNote>
      </aside>
      <Flash msg={flash} />
    </div>
  );
}

// ——— Оформление ———

function Chips<T extends string>({ value, options, onChange, label, labels }: { value: T; options: readonly T[]; onChange: (v: T) => void; label: string; labels: Record<string, L> }) {
  const t = useT();
  return (
    <div className="grid gap-1.5">
      <span className="text-[12.5px] font-bold uppercase tracking-wider text-muted">{label}</span>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={value === o} className={`btn h-10 px-3 text-[13.5px] ${value === o ? "btn-pri" : "btn-sec"}`} onClick={() => onChange(o)}>
            {t(labels[o] ?? { ru: o, uz: o })}
          </button>
        ))}
      </div>
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setText(value);
  }
  const ok = normHex(text) != null;
  return (
    <Field label={label}>
      <span className="flex items-center gap-2">
        <input type="color" className="h-11 w-12 flex-none cursor-pointer rounded-field border border-line bg-surface p-1" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} />
        <input
          className={`field font-mono uppercase ${ok ? "" : "border-bad"}`}
          value={text}
          maxLength={7}
          aria-invalid={!ok}
          onChange={(e) => {
            setText(e.target.value);
            const n = normHex(e.target.value);
            if (n) onChange(n);
          }}
        />
      </span>
    </Field>
  );
}

function ThemeTab({ config }: { config: SchoolConfig }) {
  const t = useT();
  const { school } = useSchool();
  const audit = useAudit();
  const [flash, show] = useFlash();
  const [draft, setDraft] = useDraft();
  const base = config.theme;
  const theme = draft.theme ? sanitizeTheme(draft.theme, base) : base;
  const [scheme, setScheme] = useState<"light" | "dark">(theme.scheme);
  const set = (patch: Partial<SchoolTheme>) => setDraft((d) => ({ ...d, theme: sanitizeTheme({ ...(d.theme ? sanitizeTheme(d.theme, base) : base), ...patch }, base) }));
  const diff = themeDiff(base, theme);
  const vars = useMemo(() => themeStyle(theme, scheme) as Record<string, string>, [theme, scheme]);
  const snippet = themeSnippet(theme);
  const btnContrast = contrast(vars["--pri-ink"], vars["--pri"]);
  const textContrast = contrast(vars["--pri-text"], vars["--surface"]);
  const fontOpts = FONT_KEYS.map((k) => (
    <option key={k} value={k}>
      {FONT_FAMILIES[k]}
    </option>
  ));

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <section className="card card-pad min-w-0">
        <div className="grid gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ColorField label={t({ ru: "Основной цвет", uz: "Asosiy rang" })} value={theme.primary} onChange={(v) => set({ primary: v })} />
            <ColorField label={t({ ru: "Акцент", uz: "Aksent" })} value={theme.accent} onChange={(v) => set({ accent: v })} />
          </div>
          <Chips label={t({ ru: "Фон", uz: "Fon" })} value={theme.neutral} options={NEUTRALS} onChange={(v) => set({ neutral: v })} labels={NEUTRAL_LABEL} />
          <Chips label={t({ ru: "Тема по умолчанию", uz: "Standart mavzu" })} value={theme.scheme} options={SCHEMES} onChange={(v) => { set({ scheme: v }); setScheme(v); }} labels={LABEL} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t({ ru: "Шрифт заголовков", uz: "Sarlavha shrifti" })}>
              <Select value={theme.headingFont} onChange={(v) => set({ headingFont: v as SchoolTheme["headingFont"] })} ariaLabel={t({ ru: "Шрифт заголовков", uz: "Sarlavha shrifti" })}>
                {fontOpts}
              </Select>
            </Field>
            <Field label={t({ ru: "Шрифт текста", uz: "Matn shrifti" })}>
              <Select value={theme.bodyFont} onChange={(v) => set({ bodyFont: v as SchoolTheme["bodyFont"] })} ariaLabel={t({ ru: "Шрифт текста", uz: "Matn shrifti" })}>
                {fontOpts}
              </Select>
            </Field>
          </div>
          <Chips label={t({ ru: "Скругления", uz: "Burchaklar" })} value={theme.radius} options={RADII} onChange={(v) => set({ radius: v })} labels={LABEL} />
          <Chips label={t({ ru: "Характер", uz: "Uslub" })} value={theme.style} options={STYLES} onChange={(v) => set({ style: v })} labels={LABEL} />
          <Chips label={t({ ru: "Узор обложки", uz: "Muqova naqshi" })} value={theme.pattern} options={PATTERNS} onChange={(v) => set({ pattern: v })} labels={LABEL} />
          <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
            <Field label={t({ ru: "Знак логотипа", uz: "Logotip belgisi" })}>
              <Select value={theme.logo.mark} onChange={(v) => set({ logo: { ...theme.logo, mark: v as LogoMark } })} ariaLabel={t({ ru: "Знак логотипа", uz: "Logotip belgisi" })}>
                {MARKS.map((m) => (
                  <option key={m} value={m}>
                    {t(LABEL[m])}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t({ ru: "Буквы", uz: "Harflar" })}>
              <input className="field text-center font-bold" maxLength={3} value={theme.logo.initials} onChange={(e) => set({ logo: { ...theme.logo, initials: e.target.value } })} />
            </Field>
          </div>
          {theme.logo.image && <p className="m-0 text-[12.5px] text-muted">{t({ ru: "У школы своя картинка логотипа — знак показан только в превью.", uz: "Maktabning o'z logotip rasmi bor — belgi faqat ko'rinishda ko'rsatiladi." })}</p>}
        </div>
      </section>

      <div className="grid min-w-0 content-start gap-4">
        <section className="card card-pad min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-[15px] font-bold text-ink-2">{t({ ru: "Превью", uz: "Ko'rinish" })}</h2>
            <div className="flex gap-1.5" role="radiogroup" aria-label={t({ ru: "Тема превью", uz: "Ko'rinish mavzusi" })}>
              {SCHEMES.map((s) => (
                <button key={s} type="button" role="radio" aria-checked={scheme === s} className={`btn h-10 px-3 text-[13.5px] ${scheme === s ? "btn-pri" : "btn-sec"}`} onClick={() => setScheme(s)}>
                  {s === "light" ? <I.Sun size={16} /> : <I.Moon size={16} />}
                  {t(LABEL[s])}
                </button>
              ))}
            </div>
          </div>
          <Preview theme={theme} vars={vars} name={config.shortName} motto={t(config.motto)} />
          <ul className="m-0 mt-3 flex list-none flex-wrap gap-2 p-0 text-[13px]">
            <li>
              <Badge tone={btnContrast >= 4.5 ? "good" : btnContrast >= 3 ? "warn" : "bad"}>
                {t({ ru: `Текст на кнопке: ${btnContrast.toFixed(1).replace(".", ",")}:1`, uz: `Tugmadagi matn: ${btnContrast.toFixed(1).replace(".", ",")}:1` })}
              </Badge>
            </li>
            <li>
              <Badge tone={textContrast >= 4.5 ? "good" : "warn"}>
                {t({ ru: `Цветной текст на карточке: ${textContrast.toFixed(1).replace(".", ",")}:1`, uz: `Kartochkadagi rangli matn: ${textContrast.toFixed(1).replace(".", ",")}:1` })}
              </Badge>
            </li>
          </ul>
          <p className="mb-0 mt-2 text-[12.5px] text-muted">{t({ ru: "Контраст текста движок подбирает сам; норма для текста — не ниже 4,5:1.", uz: "Matn kontrastini dvijok o'zi tanlaydi; matn uchun me'yor — 4,5:1 dan past emas." })}</p>
        </section>

        <section className="card card-pad min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-[15px] font-bold text-ink-2">{t({ ru: "Конфигурация темы", uz: "Mavzu konfiguratsiyasi" })}</h2>
            {diff.length > 0 && <Badge tone="acc">{t({ ru: `изменено полей: ${diff.length}`, uz: `o'zgargan maydonlar: ${diff.length}` })}</Badge>}
          </div>
          <pre className="m-0 max-h-[18rem] overflow-auto rounded-field bg-surface-2 p-3 font-mono text-[12.5px] leading-relaxed text-ink-2">{snippet}</pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyButton text={snippet} className="btn btn-pri" label={t({ ru: "Скопировать конфиг темы", uz: "Mavzu konfiguratsiyasidan nusxa olish" })} />
            {draft.theme && (
              <ConfirmButton
                title={t({ ru: "Вернуть тему школы?", uz: "Maktab mavzusi qaytarilsinmi?" })}
                text={t({ ru: "Черновик оформления будет удалён.", uz: "Bezak qoralamasi o'chiriladi." })}
                confirm={t({ ru: "Вернуть", uz: "Qaytarish" })}
                onConfirm={() => {
                  setDraft((d) => ({ ...d, theme: undefined }));
                  setScheme(base.scheme);
                  audit.write("settings", { ru: "Черновик оформления сброшен", uz: "Bezak qoralamasi bekor qilindi" });
                  show(t({ ru: "Тема школы восстановлена", uz: "Maktab mavzusi tiklandi" }));
                }}
              >
                <I.Repeat size={17} />
                {t({ ru: "Вернуть как было", uz: "Avvalgi holatga qaytarish" })}
              </ConfirmButton>
            )}
          </div>
          <p className="mb-0 mt-3 text-[13.5px] leading-relaxed text-muted">
            {t({
              ru: `Это блок theme для файла schools/${school.slug}.ts. Отправьте его разработчику или попросите Claude применить: «замени theme в schools/${school.slug}.ts на этот блок». Сайт школы сменит облик после выкладки; черновик хранится только в этом браузере.`,
              uz: `Bu schools/${school.slug}.ts fayli uchun theme bloki. Uni dasturchiga yuboring yoki Claude'dan qo'llashni so'rang: «schools/${school.slug}.ts dagi theme ni shu blokka almashtir». Maktab sayti chiqarilgandan keyin yangi ko'rinishga o'tadi; qoralama faqat shu brauzerda saqlanadi.`,
            })}
          </p>
        </section>
      </div>
      <Flash msg={flash} />
    </div>
  );
}

/** Превью: карточки, кнопки, поле, вкладки и меню со своими CSS-переменными темы. */
function Preview({ theme, vars, name, motto }: { theme: SchoolTheme; vars: Record<string, string>; name: string; motto: string }) {
  const t = useT();
  return (
    <div style={vars as React.CSSProperties} className="overflow-hidden rounded-[var(--r-card)] border border-line bg-bg font-body text-ink" aria-label={t({ ru: "Превью оформления", uz: "Bezak ko'rinishi" })}>
      <div className="grid sm:grid-cols-[10.5rem_minmax(0,1fr)]">
        <div className="hidden flex-col gap-1 p-3 sm:flex" style={{ background: "var(--side-bg)", color: "var(--side-text)", borderRight: "var(--side-border)" }}>
          <div className="mb-2 flex items-center gap-2">
            <span className="flex-none" dangerouslySetInnerHTML={{ __html: logoSvg(theme, 28) }} />
            <span className="truncate text-[13px] font-bold">{name}</span>
          </div>
          {[
            { ic: I.Home, l: { ru: "Главная", uz: "Bosh sahifa" }, on: true },
            { ic: I.Calendar, l: { ru: "Расписание", uz: "Jadval" } },
            { ic: I.Chart, l: { ru: "Оценки", uz: "Baholar" } },
            { ic: I.Book, l: { ru: "Библиотека", uz: "Kutubxona" } },
          ].map((x) => (
            <span key={x.l.ru} className="flex items-center gap-2 rounded-[var(--r-btn)] px-2 py-1.5 text-[12.5px] font-semibold" style={x.on ? { background: "var(--side-active-bg)", color: "var(--side-active-text)" } : { color: "var(--side-muted)" }}>
              <x.ic size={15} />
              {t(x.l)}
            </span>
          ))}
        </div>
        <div className="grid min-w-0 gap-3 p-3 sm:p-4">
          <div className="relative overflow-hidden rounded-[var(--r-card)] bg-pri-soft p-4">
            {theme.pattern !== "none" && <span aria-hidden="true" className={`absolute inset-0 pat-${theme.pattern}`} style={{ opacity: theme.pattern === "girih" ? 0.22 : 1 }} />}
            <div className="relative flex items-center gap-3">
              <span className="flex-none" dangerouslySetInnerHTML={{ __html: logoSvg(theme, 40) }} />
              <span className="min-w-0">
                <span className="h-display block truncate text-[22px] text-ink">{name}</span>
                <span className="block truncate text-[13px] text-ink-2">{motto}</span>
              </span>
            </div>
          </div>
          <div className="tabs-row">
            <span className="tab" aria-selected="true" role="tab">
              {t({ ru: "Сегодня", uz: "Bugun" })}
            </span>
            <span className="tab" role="tab">
              {t({ ru: "Неделя", uz: "Hafta" })}
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="card card-pad">
              <div className="text-[12px] font-bold uppercase tracking-wide text-muted">{t({ ru: "Средний балл", uz: "O'rtacha baho" })}</div>
              <div className="h-display mt-1 text-[30px] text-pri-text">4,62</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="chip bg-pri-soft text-pri-text">{t({ ru: "Алгебра", uz: "Algebra" })}</span>
                <span className="chip bg-acc-soft text-acc-text">{t({ ru: "Новое", uz: "Yangi" })}</span>
                <span className="chip bg-good-soft text-good">5</span>
              </div>
            </div>
            <div className="card card-pad grid gap-2">
              <input className="field" readOnly value={t({ ru: "Поле ввода", uz: "Kiritish maydoni" })} aria-label={t({ ru: "Поле ввода", uz: "Kiritish maydoni" })} />
              <div className="flex flex-wrap gap-2">
                <span className="btn btn-pri">{t({ ru: "Основная", uz: "Asosiy" })}</span>
                <span className="btn btn-sec">{t({ ru: "Вторая", uz: "Ikkinchi" })}</span>
                <span className="btn btn-ghost">{t({ ru: "Ссылка", uz: "Havola" })}</span>
              </div>
            </div>
          </div>
          <p className="m-0 text-[13.5px] text-ink-2">
            {t({ ru: "Текст страницы шрифтом", uz: "Sahifa matni shrifti" })} {FONT_FAMILIES[theme.bodyFont]}, {t({ ru: "заголовки", uz: "sarlavhalar" })} {FONT_FAMILIES[theme.headingFont]}.
          </p>
        </div>
      </div>
    </div>
  );
}
