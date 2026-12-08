"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { NAV } from "@/components/app/nav";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { Feedback } from "@/lib/data/helpers";
import { DEMO_KEYS, demoId, useDemoCollection } from "@/lib/demo-store";
import { fmtDay, LANG_COOKIE, type L, type Lang } from "@/lib/i18n";
import { DEFAULT_SETTINGS, useStudentSettings, type StudentSettings } from "./demo";

// Настройки ученика (клиентские части): оформление, уведомления, обратная связь.
// Всё хранится в демо-хранилище браузера (STUDENT_KEYS.settings, DEMO_KEYS.feedback).

function Saved({ show }: { show: boolean }) {
  const t = useT();
  return (
    <span aria-live="polite" className={`inline-flex flex-none items-center gap-1 whitespace-nowrap text-[13px] font-semibold text-good transition-opacity ${show ? "opacity-100" : "opacity-0"}`}>
      <I.Check size={14} />
      {t({ ru: "Сохранено", uz: "Saqlandi" })}
    </span>
  );
}

function useFlash(): [boolean, () => void] {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const id = setTimeout(() => setOn(false), 1400);
    return () => clearTimeout(id);
  }, [on]);
  return [on, () => setOn(true)];
}

function Section({ title, hint, children, aside }: { title: string; hint?: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="card card-pad">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-[16px] font-bold text-ink">{title}</h2>
          {hint && <p className="mt-0.5 text-[13.5px] text-muted">{hint}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Choice<T extends string | number>({ value, options, onChange, label }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={`inline-flex min-h-10 items-center gap-2 rounded-btn border px-3.5 text-[14px] font-semibold ${value === o.v ? "border-pri bg-pri-soft text-pri-text" : "border-line bg-surface text-ink-2 hover:bg-surface-2"}`}
        >
          {value === o.v && <I.Check size={15} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onChange, label, hint, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <label className={`flex min-h-12 cursor-pointer items-center gap-3 py-2 ${disabled ? "opacity-50" : ""}`}>
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-semibold text-ink">{label}</span>
        {hint && <span className="block text-[13px] text-muted">{hint}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden="true"
        className="relative h-7 w-12 flex-none rounded-full bg-line-2 transition-colors peer-checked:bg-pri peer-focus-visible:ring-2 peer-focus-visible:ring-pri/50 after:absolute after:left-0.5 after:top-0.5 after:h-6 after:w-6 after:rounded-full after:bg-surface after:shadow after:transition-transform peer-checked:after:translate-x-5"
      />
    </label>
  );
}

// ── Оформление ──────────────────────────────────────────────────────────────────────────

type Scheme = "school" | "light" | "dark";

export function AppearanceSettings() {
  const { school, lang, base } = useSchool();
  const t = useT();
  const router = useRouter();
  const [settings, setSettings, ready] = useStudentSettings();
  const [scheme, setScheme] = useState<Scheme>("school");
  const [flash, ping] = useFlash();
  const key = `ms-scheme:${school.slug}`;

  useEffect(() => {
    try {
      const v = localStorage.getItem(key);
      setScheme(v === "light" || v === "dark" ? v : "school");
    } catch {}
  }, [key]);

  const setLang = (l: Lang) => {
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    router.refresh();
  };
  const applyScheme = (s: Scheme) => {
    setScheme(s);
    const el = document.querySelector<HTMLElement>(`[data-school="${school.slug}"]`);
    try {
      if (s === "school") localStorage.removeItem(key);
      else localStorage.setItem(key, s);
    } catch {}
    if (el) el.dataset.scheme = s === "school" ? school.theme.scheme : s;
    ping();
  };

  // Разделы, доступные для нижней панели: включённые у школы, без «Настроек».
  const items = useMemo(
    () => NAV.student.groups.flatMap((g) => g.items).filter((i) => (!i.module || school.modules.includes(i.module)) && i.key !== "settings"),
    [school.modules],
  );
  const tabs = settings.tabs.filter((k) => items.some((i) => i.key === k));
  const toggleTab = (k: string) => {
    const has = tabs.includes(k);
    if (!has && tabs.length >= 4) return;
    const next = has ? tabs.filter((x) => x !== k) : [...tabs, k];
    setSettings({ ...settings, tabs: next });
    ping();
  };
  const move = (k: string, d: -1 | 1) => {
    const i = tabs.indexOf(k);
    const j = i + d;
    if (i < 0 || j < 0 || j >= tabs.length) return;
    const next = [...tabs];
    [next[i], next[j]] = [next[j], next[i]];
    setSettings({ ...settings, tabs: next });
    ping();
  };

  return (
    <div className="flex flex-col gap-4">
      <Section title={t({ ru: "Язык", uz: "Til" })} hint={t({ ru: "Язык кабинета и уведомлений", uz: "Kabinet va bildirishnomalar tili" })}>
        <Choice<Lang> label={t({ ru: "Язык", uz: "Til" })} value={lang} onChange={setLang} options={[{ v: "ru", label: "Русский" }, { v: "uz", label: "O'zbekcha" }]} />
      </Section>

      <Section title={t({ ru: "Тема", uz: "Mavzu" })} hint={t({ ru: "Цвета школы сохраняются в любой теме", uz: "Maktab ranglari har qanday mavzuda saqlanadi" })} aside={<Saved show={flash} />}>
        <Choice<Scheme>
          label={t({ ru: "Тема", uz: "Mavzu" })}
          value={scheme}
          onChange={applyScheme}
          options={[
            { v: "school", label: t({ ru: `Как у школы (${school.theme.scheme === "dark" ? "тёмная" : "светлая"})`, uz: `Maktabdagidek (${school.theme.scheme === "dark" ? "qorong'i" : "yorug'"})` }) },
            { v: "light", label: t({ ru: "Светлая", uz: "Yorug'" }) },
            { v: "dark", label: t({ ru: "Тёмная", uz: "Qorong'i" }) },
          ]}
        />
      </Section>

      <Section
        title={t({ ru: "Нижняя панель на телефоне", uz: "Telefondagi pastki panel" })}
        hint={t({ ru: `Выберите 4 раздела — выбрано ${tabs.length} из 4. Остальные — в меню.`, uz: `4 ta bo'limni tanlang — 4 tadan ${tabs.length} tasi tanlangan. Qolganlari — menyuda.` })}
        aside={<Saved show={flash} />}
      >
        <div className="mb-4 grid grid-cols-4 gap-1 rounded-card border border-line bg-surface-2 p-1.5" aria-label={t({ ru: "Как будет выглядеть", uz: "Qanday ko'rinadi" })}>
          {Array.from({ length: 4 }, (_, i) => {
            const it = items.find((x) => x.key === tabs[i]);
            const Icon = it?.icon;
            return (
              <div key={i} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-btn px-1 text-center text-[11.5px] font-semibold ${it ? "bg-surface text-ink-2" : "border border-dashed border-line-2 text-muted"}`}>
                {Icon ? <Icon size={18} /> : <I.Plus size={16} />}
                <span className="line-clamp-1 [overflow-wrap:anywhere]">{it ? t(it.tab ?? it.label) : t({ ru: "пусто", uz: "bo'sh" })}</span>
              </div>
            );
          })}
        </div>
        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {items.map((it) => {
            const idx = tabs.indexOf(it.key);
            const on = idx >= 0;
            const Icon = it.icon;
            return (
              <li key={it.key} className={`flex min-h-11 items-center gap-2 rounded-field border px-2.5 ${on ? "border-pri/50 bg-pri-soft" : "border-line"}`}>
                <label className={`flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 ${!on && tabs.length >= 4 ? "cursor-not-allowed opacity-50" : ""}`}>
                  <input type="checkbox" className="h-5 w-5 flex-none accent-[var(--pri)]" checked={on} disabled={!ready || (!on && tabs.length >= 4)} onChange={() => toggleTab(it.key)} />
                  <Icon size={17} />
                  <span className="min-w-0 truncate text-[14px] font-semibold text-ink">{t(it.label)}</span>
                </label>
                {on && (
                  <span className="flex flex-none items-center gap-0.5">
                    <span className="w-5 text-center text-[13px] font-bold tabular-nums text-pri-text">{idx + 1}</span>
                    <button type="button" onClick={() => move(it.key, -1)} disabled={idx === 0} className="flex h-10 w-9 items-center justify-center rounded-btn text-ink-2 hover:bg-surface disabled:opacity-30" aria-label={t({ ru: "Левее", uz: "Chaproqqa" })}>
                      <I.ChevronLeft size={16} />
                    </button>
                    <button type="button" onClick={() => move(it.key, 1)} disabled={idx === tabs.length - 1} className="flex h-10 w-9 items-center justify-center rounded-btn text-ink-2 hover:bg-surface disabled:opacity-30" aria-label={t({ ru: "Правее", uz: "O'ngroqqa" })}>
                      <I.ChevronRight size={16} />
                    </button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={() => (setSettings({ ...settings, tabs: DEFAULT_SETTINGS.tabs }), ping())}
          className="btn btn-ghost mt-3 min-h-10 px-3"
        >
          <I.Repeat size={15} />
          {t({ ru: "Как было", uz: "Avvalgidek" })}
        </button>
        <p className="mt-2 text-[12.5px] text-muted">
          {t({
            ru: "Выбор сохраняется на этом устройстве. В демо нижняя панель пока показывает стандартный набор.",
            uz: "Tanlov shu qurilmada saqlanadi. Demoda pastki panel hozircha standart to'plamni ko'rsatadi.",
          })}{" "}
          <a href={`${base}/app`} className="font-semibold text-pri-text hover:underline">
            {t({ ru: "На главную", uz: "Bosh sahifaga" })}
          </a>
        </p>
      </Section>
    </div>
  );
}

// ── Уведомления ─────────────────────────────────────────────────────────────────────────

export function NotifySettings({ telegram }: { telegram: React.ReactNode }) {
  const t = useT();
  const [s, set, ready] = useStudentSettings();
  const [flash, ping] = useFlash();
  const n = s.notify;
  const patch = (p: Partial<StudentSettings["notify"]>) => {
    set({ ...s, notify: { ...n, ...p } });
    ping();
  };
  return (
    <div className="flex flex-col gap-4">
      <Section title={t({ ru: "Оценки", uz: "Baholar" })} aside={<Saved show={flash} />}>
        <div className="divide-y divide-line">
          <Toggle on={n.marks} disabled={!ready} onChange={(v) => patch({ marks: v })} label={t({ ru: "Сообщать о новых оценках", uz: "Yangi baholar haqida xabar berish" })} />
          <div className={`py-3 ${n.marks ? "" : "pointer-events-none opacity-50"}`}>
            <div className="mb-2 text-[14px] font-semibold text-ink">{t({ ru: "Какие оценки", uz: "Qaysi baholar" })}</div>
            <Choice<"all" | "below">
              label={t({ ru: "Какие оценки", uz: "Qaysi baholar" })}
              value={n.markMode}
              onChange={(v) => patch({ markMode: v })}
              options={[
                { v: "all", label: t({ ru: "Все", uz: "Hammasi" }) },
                { v: "below", label: t({ ru: "Только низкие", uz: "Faqat past" }) },
              ]}
            />
            {n.markMode === "below" && (
              <div className="mt-3">
                <div className="mb-2 text-[13.5px] text-muted">{t({ ru: "Порог: присылать оценки не выше", uz: "Chegara: shu bahodan yuqori bo'lmaganlarini yuborish" })}</div>
                <Choice<2 | 3 | 4>
                  label={t({ ru: "Порог", uz: "Chegara" })}
                  value={n.threshold}
                  onChange={(v) => patch({ threshold: v })}
                  options={[2, 3, 4].map((v) => ({ v: v as 2 | 3 | 4, label: `«${v}»` }))}
                />
              </div>
            )}
          </div>
          <Toggle on={n.controlsOnly} disabled={!ready || !n.marks} onChange={(v) => patch({ controlsOnly: v })} label={t({ ru: "Только за контрольные", uz: "Faqat nazorat ishlari uchun" })} hint={t({ ru: "Оценки за уроки — только в кабинете", uz: "Dars baholari — faqat kabinetda" })} />
        </div>
      </Section>

      <Section title={t({ ru: "Учёба", uz: "O'qish" })}>
        <div className="divide-y divide-line">
          <Toggle on={n.absences} disabled={!ready} onChange={(v) => patch({ absences: v })} label={t({ ru: "Пропуски и опоздания", uz: "Qoldirilgan darslar va kechikishlar" })} hint={t({ ru: "И новые отработки", uz: "Va yangi qayta topshirishlar" })} />
          <Toggle on={n.homework} disabled={!ready} onChange={(v) => patch({ homework: v })} label={t({ ru: "Домашние задания", uz: "Uy vazifalari" })} hint={t({ ru: "Новые задания и проверенные работы", uz: "Yangi vazifalar va tekshirilgan ishlar" })} />
          <Toggle on={n.news} disabled={!ready} onChange={(v) => patch({ news: v })} label={t({ ru: "Новости школы", uz: "Maktab yangiliklari" })} />
          <Toggle on={n.mailForward} disabled={!ready} onChange={(v) => patch({ mailForward: v })} label={t({ ru: "Письма в почте кабинета", uz: "Kabinet pochtasidagi xatlar" })} />
          <div className="py-3">
            <div className="mb-2 text-[14px] font-semibold text-ink">{t({ ru: "Напоминать об уроке", uz: "Dars haqida eslatish" })}</div>
            <Choice<0 | 5 | 10 | 15>
              label={t({ ru: "Напоминать об уроке", uz: "Dars haqida eslatish" })}
              value={n.lessonReminder}
              onChange={(v) => patch({ lessonReminder: v })}
              options={[
                { v: 0, label: t({ ru: "Нет", uz: "Yo'q" }) },
                ...([5, 10, 15] as const).map((v) => ({ v, label: t({ ru: `За ${v} мин`, uz: `${v} daqiqa oldin` }) })),
              ]}
            />
          </div>
        </div>
      </Section>

      <Section title="Telegram" hint={t({ ru: "Уведомления приходят в Telegram-бот школы", uz: "Bildirishnomalar maktab Telegram-botiga keladi" })}>
        {telegram}
      </Section>
    </div>
  );
}

// ── Обратная связь ──────────────────────────────────────────────────────────────────────

const FB_KIND: Record<Feedback["kind"], L> = {
  idea: { ru: "Идея", uz: "G'oya" },
  problem: { ru: "Проблема", uz: "Muammo" },
  other: { ru: "Другое", uz: "Boshqa" },
};
const FB_STATUS: Record<Feedback["status"], { label: L; tone: string }> = {
  new: { label: { ru: "Отправлено", uz: "Yuborildi" }, tone: "bg-surface-2 text-ink-2" },
  in_progress: { label: { ru: "В работе", uz: "Ishlanmoqda" }, tone: "bg-warn-soft text-warn" },
  done: { label: { ru: "Сделано", uz: "Bajarildi" }, tone: "bg-good-soft text-good" },
  declined: { label: { ru: "Отклонено", uz: "Rad etildi" }, tone: "bg-bad-soft text-bad" },
};

export function FeedbackCenter({ seed, me, today }: { seed: Feedback[]; me: string; today: string }) {
  const t = useT();
  const { lang } = useSchool();
  const col = useDemoCollection<Feedback>(DEMO_KEYS.feedback, seed);
  const mine = useMemo(() => col.items.filter((f) => f.role === "student" && f.from === me).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)), [col.items, me]);
  const [kind, setKind] = useState<Feedback["kind"]>("idea");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const errTitle = title.trim().length < 3;
  const errText = text.trim().length < 5;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (errTitle || errText) return;
    col.add({ id: demoId("fb"), from: me, role: "student", kind, title: title.trim(), text: text.trim(), date: today, status: "new" });
    setTitle("");
    setText("");
    setTried(false);
    setSent(true);
  };

  return (
    <div className="flex flex-col gap-4">
      <Section title={t({ ru: "Написать в школу", uz: "Maktabga yozish" })} hint={t({ ru: "Идея, проблема или вопрос по кабинету — ответит администрация", uz: "Kabinet bo'yicha g'oya, muammo yoki savol — ma'muriyat javob beradi" })}>
        <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
          <Choice<Feedback["kind"]> label={t({ ru: "Тип", uz: "Turi" })} value={kind} onChange={setKind} options={(["idea", "problem", "other"] as const).map((v) => ({ v, label: t(FB_KIND[v]) }))} />
          <label className="flex flex-col gap-1">
            <span className="text-[13.5px] font-semibold text-ink-2">{t({ ru: "Коротко", uz: "Qisqacha" })}</span>
            <input
              className="field"
              value={title}
              maxLength={120}
              onChange={(e) => (setTitle(e.target.value), setSent(false))}
              placeholder={kind === "problem" ? t({ ru: "Например: не открывается расписание", uz: "Masalan: jadval ochilmayapti" }) : t({ ru: "Например: напоминание о контрольной", uz: "Masalan: nazorat ishi haqida eslatma" })}
              aria-invalid={tried && errTitle}
            />
            {tried && errTitle && <span className="text-[13px] font-semibold text-bad">{t({ ru: "Напишите хотя бы пару слов", uz: "Hech bo'lmaganda bir necha so'z yozing" })}</span>}
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[13.5px] font-semibold text-ink-2">{t({ ru: "Подробности", uz: "Batafsil" })}</span>
            <textarea className="field min-h-28" value={text} maxLength={2000} onChange={(e) => (setText(e.target.value), setSent(false))} aria-invalid={tried && errText} />
            {tried && errText && <span className="text-[13px] font-semibold text-bad">{t({ ru: "Опишите подробнее", uz: "Batafsilroq yozing" })}</span>}
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="btn btn-pri">
              <I.Send size={16} />
              {t({ ru: "Отправить", uz: "Yuborish" })}
            </button>
            {sent && (
              <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-good" role="status">
                <I.Check size={15} />
                {t({ ru: "Отправлено — ответ появится ниже", uz: "Yuborildi — javob quyida paydo bo'ladi" })}
              </span>
            )}
          </div>
        </form>
      </Section>

      <Section title={t({ ru: "Мои обращения", uz: "Murojaatlarim" })}>
        {mine.length ? (
          <ul className="flex flex-col divide-y divide-line">
            {mine.map((f) => (
              <li key={f.id} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="chip bg-surface-2 text-ink-2">{t(FB_KIND[f.kind])}</span>
                  <span className={`chip ${FB_STATUS[f.status].tone}`}>{t(FB_STATUS[f.status].label)}</span>
                  <span className="ml-auto text-[13px] text-muted">{fmtDay(lang, f.date, true)}</span>
                </div>
                <div className="mt-1.5 text-[14.5px] font-bold text-ink [overflow-wrap:anywhere]">{f.title}</div>
                <p className="text-[14px] text-ink-2 [overflow-wrap:anywhere]">{f.text}</p>
                {f.reply && (
                  <div className="mt-2 rounded-field bg-pri-soft px-3 py-2 text-[14px] text-pri-text">
                    <span className="font-bold">{t({ ru: "Ответ школы: ", uz: "Maktab javobi: " })}</span>
                    {f.reply}
                  </div>
                )}
                {f.status === "new" && (
                  <button type="button" onClick={() => col.remove(f.id)} className="btn btn-ghost mt-1 min-h-10 px-2 text-[13px]">
                    <I.Trash size={14} />
                    {t({ ru: "Отозвать", uz: "Qaytarib olish" })}
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-muted">{t({ ru: "Вы ещё ничего не отправляли.", uz: "Siz hali hech narsa yubormagansiz." })}</p>
        )}
      </Section>
    </div>
  );
}
