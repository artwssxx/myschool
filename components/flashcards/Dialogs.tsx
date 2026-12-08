"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { parseCards, SEPARATORS, type Separator } from "@/lib/flashcards/import";
import { decodeDeck, encodeDeck, parseShareInput, readyCode, readySubject } from "@/lib/flashcards/share";
import type { Deck, FlashSettings } from "@/lib/flashcards/types";
import { fmtDay, plural } from "@/lib/i18n";
import Sheet from "./Sheet";
import { cardId, type useFlash } from "./useFlash";

type Flash = ReturnType<typeof useFlash>;

const SEP_LABEL: Record<Separator | "auto", { ru: string; uz: string }> = {
  auto: { ru: "Автоматически", uz: "Avtomatik" },
  tab: { ru: "Табуляция", uz: "Tabulyatsiya" },
  semicolon: { ru: "Точка с запятой", uz: "Nuqtali vergul" },
  comma: { ru: "Запятая", uz: "Vergul" },
};

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-bold text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[12.5px] text-muted">{hint}</span>}
    </label>
  );
}

/** Импорт карточек из текста или файла .txt/.csv/.tsv. */
export function ImportDialog({ open, onClose, flash, today }: { open: boolean; onClose: () => void; flash: Flash; today: string }) {
  const t = useT();
  const { lang, base } = useSchool();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [sep, setSep] = useState<Separator | "auto">("auto");
  const res = useMemo(() => parseCards(text, sep), [text, sep]);

  useEffect(() => {
    if (open) {
      setTitle(t({ ru: `Импорт ${fmtDay("ru", today)}`, uz: `Import ${fmtDay("uz", today)}` }));
      setText("");
      setSep("auto");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onFile = (f: File | undefined) => {
    if (!f) return;
    if (!title || title.startsWith("Импорт") || title.startsWith("Import")) setTitle(f.name.replace(/\.[a-z0-9]+$/i, ""));
    const r = new FileReader();
    r.onload = () => setText(String(r.result ?? ""));
    r.readAsText(f);
  };

  const submit = () => {
    if (!res.cards.length) return;
    const deck = flash.createDeck({ title: title.trim() || t({ ru: "Импорт", uz: "Import" }), source: "import", cards: res.cards.map((c) => ({ id: cardId(), ...c })) }, today);
    onClose();
    router.push(`${base}/app/flashcards/${deck.id}`);
  };

  const n = res.cards.length;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      wide
      title={t({ ru: "Импорт карточек", uz: "Kartochkalarni import qilish" })}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
          <button type="button" className="btn btn-pri" disabled={!n} onClick={submit}>
            {t({ ru: `Импортировать ${n} ${plural(n, "карточку", "карточки", "карточек")}`, uz: `${n} ta kartochkani import qilish` })}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label={t({ ru: "Название колоды", uz: "To'plam nomi" })}>
          <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </Field>
        <Field
          label={t({ ru: "Карточки: строка — одна карточка", uz: "Kartochkalar: bir qator — bitta kartochka" })}
          hint={t({ ru: "Термин и определение через табуляцию, точку с запятой или запятую. Можно вставить из таблицы.", uz: "Atama va ta'rif tabulyatsiya, nuqtali vergul yoki vergul bilan ajratiladi. Jadvaldan qo'yish mumkin." })}
        >
          <textarea className="field min-h-[160px] font-mono text-[14px]" value={text} onChange={(e) => setText(e.target.value)} placeholder={"Фотосинтез\tОбразование органических веществ на свету\nХлорофилл; зелёный пигмент"} spellCheck={false} />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn btn-sec cursor-pointer">
            <I.Upload size={17} />
            {t({ ru: "Выбрать файл", uz: "Faylni tanlash" })}
            <input type="file" accept=".txt,.csv,.tsv,text/plain,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          <span className="text-[12.5px] text-muted">.txt, .csv, .tsv</span>
        </div>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-bold text-ink-2">{t({ ru: "Между термином и определением", uz: "Atama va ta'rif orasida" })}</legend>
          <div className="flex flex-wrap gap-1.5">
            {(["auto", ...SEPARATORS] as const).map((s) => (
              <button key={s} type="button" aria-pressed={sep === s} onClick={() => setSep(s)} className={`chip min-h-9 px-3 text-[13px] ${sep === s ? "bg-ink text-surface" : "bg-surface-2 text-ink-2"}`}>
                {t(SEP_LABEL[s])}
                {s === "auto" && text && ` · ${t(SEP_LABEL[res.separator]).toLowerCase()}`}
              </button>
            ))}
          </div>
        </fieldset>
        {text.trim() && (
          <div className="rounded-field bg-surface-2 p-3 text-[13.5px]">
            <div className="font-semibold text-ink">
              {lang === "ru" ? `Найдено ${n} ${plural(n, "карточка", "карточки", "карточек")}.` : `${n} ta kartochka topildi.`}
              {res.skipped > 0 && (
                <span className="ml-1 text-warn">
                  {lang === "ru" ? `Пропущено ${res.skipped} ${plural(res.skipped, "строка", "строки", "строк")} без разделителя.` : `Ajratuvchisiz ${res.skipped} ta qator o'tkazib yuborildi.`}
                </span>
              )}
            </div>
            {n > 0 && (
              <ul className="mt-2 divide-y divide-line">
                {res.cards.slice(0, 4).map((c, i) => (
                  <li key={i} className="grid grid-cols-2 gap-3 py-1.5 text-ink-2">
                    <span className="truncate font-semibold text-ink">{c.front}</span>
                    <span className="truncate">{c.back}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Sheet>
  );
}

/** Объединить несколько колод в одну: прогресс карточек сохраняется. */
export function MergeDialog({ open, onClose, flash, today }: { open: boolean; onClose: () => void; flash: Flash; today: string }) {
  const t = useT();
  const { base } = useSchool();
  const router = useRouter();
  const [sel, setSel] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [dropOwn, setDropOwn] = useState(true);
  useEffect(() => {
    if (open) {
      setSel([]);
      setTitle("");
      setDropOwn(true);
    }
  }, [open]);

  const chosen = flash.decks.filter((d) => sel.includes(d.id));
  const total = new Set(chosen.flatMap((d) => d.cards.map((c) => c.id))).size;
  const submit = () => {
    if (chosen.length < 2) return;
    const seen = new Set<string>();
    const cards = chosen.flatMap((d) => d.cards).filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)));
    const deck = flash.createDeck({ title: title.trim() || chosen.map((d) => d.title).join(" + ").slice(0, 120), source: "merged", cards, description: chosen.map((d) => d.title).join(", ") }, today);
    if (dropOwn) for (const d of chosen) if (d.source !== "ready") flash.removeDeck(d.id);
    onClose();
    router.push(`${base}/app/flashcards/${deck.id}`);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t({ ru: "Объединить колоды", uz: "To'plamlarni birlashtirish" })}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
          <button type="button" className="btn btn-pri" disabled={chosen.length < 2} onClick={submit}>
            {t({ ru: "Объединить", uz: "Birlashtirish" })}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-[14px] text-ink-2">{t({ ru: "Выберите две колоды или больше. Прогресс карточек сохранится.", uz: "Ikki yoki undan ko'p to'plamni tanlang. Kartochkalar bo'yicha natijalar saqlanadi." })}</p>
        <ul className="flex flex-col gap-1">
          {flash.decks.map((d) => {
            const on = sel.includes(d.id);
            return (
              <li key={d.id}>
                <label className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-field px-3 py-2 ${on ? "bg-pri-soft" : "hover:bg-surface-2"}`}>
                  <input type="checkbox" className="h-4 w-4 accent-[var(--pri)]" checked={on} onChange={() => setSel((s) => (on ? s.filter((x) => x !== d.id) : [...s, d.id]))} />
                  <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold text-ink">{d.title}</span>
                  <span className="flex-none text-[12.5px] text-muted">{d.cards.length}</span>
                </label>
              </li>
            );
          })}
        </ul>
        <Field label={t({ ru: "Название новой колоды", uz: "Yangi to'plam nomi" })}>
          <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder={chosen.map((d) => d.title).join(" + ")} />
        </Field>
        <label className="flex items-center gap-3 text-[14px] text-ink-2">
          <input type="checkbox" className="h-4 w-4 accent-[var(--pri)]" checked={dropOwn} onChange={(e) => setDropOwn(e.target.checked)} />
          {t({ ru: "Удалить исходные свои колоды (готовые останутся)", uz: "Asl o'z to'plamlarimni o'chirish (tayyorlari qoladi)" })}
        </label>
        {chosen.length >= 2 && (
          <div className="text-[13px] font-semibold text-muted">{t({ ru: `В новой колоде: ${total} ${plural(total, "карточка", "карточки", "карточек")}`, uz: `Yangi to'plamda: ${total} ta kartochka` })}</div>
        )}
      </div>
    </Sheet>
  );
}

/** Получить колоду по ссылке или коду. */
export function GetSharedDialog({ open, onClose, flash, today }: { open: boolean; onClose: () => void; flash: Flash; today: string }) {
  const t = useT();
  const { base } = useSchool();
  const router = useRouter();
  const [value, setValue] = useState("");
  useEffect(() => {
    if (open) setValue("");
  }, [open]);
  const code = parseShareInput(value);
  const subject = code ? readySubject(code) : null;
  const ready = subject ? flash.find(`r-${subject}`) : null;
  const decoded = code && !subject ? decodeDeck(code) : null;
  const preview = ready ? { title: ready.title, n: ready.cards.length } : decoded ? { title: decoded.title, n: decoded.cards.length } : null;

  const submit = () => {
    if (ready) {
      flash.setHidden((h) => {
        const { [ready.id]: _drop, ...rest } = h;
        return rest;
      });
      onClose();
      router.push(`${base}/app/flashcards/${ready.id}`);
      return;
    }
    if (!decoded) return;
    const deck = flash.createDeck({ title: decoded.title, source: "copied", cards: decoded.cards.map((c) => ({ id: cardId(), ...c })) }, today);
    onClose();
    router.push(`${base}/app/flashcards/${deck.id}`);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t({ ru: "Колода по ссылке", uz: "Havola orqali to'plam" })}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
          <button type="button" className="btn btn-pri" disabled={!preview} onClick={submit}>
            {t({ ru: "Копировать к себе", uz: "O'zimga nusxalash" })}
          </button>
        </>
      }
    >
      <Field label={t({ ru: "Ссылка или код колоды", uz: "To'plam havolasi yoki kodi" })}>
        <input className="field" value={value} onChange={(e) => setValue(e.target.value)} placeholder="https://…/share/deck/…" autoComplete="off" />
      </Field>
      {value.trim() && !preview && <p className="mt-2 text-[13px] font-semibold text-bad">{t({ ru: "Это не ссылка на колоду.", uz: "Bu to'plam havolasi emas." })}</p>}
      {preview && (
        <div className="mt-3 flex items-center gap-3 rounded-field bg-surface-2 px-3 py-2.5">
          <span className="text-pri-text">
            <I.Cards size={20} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[14.5px] font-bold text-ink">{preview.title}</div>
            <div className="text-[12.5px] text-muted">{t({ ru: `${preview.n} ${plural(preview.n, "карточка", "карточки", "карточек")}`, uz: `${preview.n} ta kartochka` })}</div>
          </div>
        </div>
      )}
    </Sheet>
  );
}

/** Дневные лимиты и порядок новых карточек. */
export function SettingsDialog({ open, onClose, flash }: { open: boolean; onClose: () => void; flash: Flash }) {
  const t = useT();
  const [s, setS] = useState<FlashSettings>(flash.settings);
  useEffect(() => {
    if (open) setS(flash.settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const hiddenIds = Object.keys(flash.hidden);
  const num = (v: string, max: number) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t({ ru: "Настройки карточек", uz: "Kartochkalar sozlamalari" })}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t({ ru: "Отмена", uz: "Bekor qilish" })}
          </button>
          <button
            type="button"
            className="btn btn-pri"
            onClick={() => {
              flash.setSettings(s);
              onClose();
            }}
          >
            {t({ ru: "Сохранить", uz: "Saqlash" })}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t({ ru: "Новых в день", uz: "Kuniga yangi" })}>
            <input className="field tabular-nums" type="number" inputMode="numeric" min={0} max={999} value={s.newPerDay} onChange={(e) => setS({ ...s, newPerDay: num(e.target.value, 999) })} />
          </Field>
          <Field label={t({ ru: "Повторений в день", uz: "Kuniga takrorlash" })}>
            <input className="field tabular-nums" type="number" inputMode="numeric" min={0} max={9999} value={s.reviewsPerDay} onChange={(e) => setS({ ...s, reviewsPerDay: num(e.target.value, 9999) })} />
          </Field>
        </div>
        <p className="-mt-2 text-[12.5px] text-muted">{t({ ru: "Лимиты действуют для каждой колоды отдельно.", uz: "Limitlar har bir to'plam uchun alohida amal qiladi." })}</p>
        <label className="flex min-h-11 items-center justify-between gap-3 rounded-field bg-surface-2 px-3">
          <span className="text-[14.5px] font-semibold text-ink">{t({ ru: "Перемешивать новые карточки", uz: "Yangi kartochkalarni aralashtirish" })}</span>
          <input type="checkbox" className="h-5 w-5 accent-[var(--pri)]" checked={s.shuffle} onChange={(e) => setS({ ...s, shuffle: e.target.checked })} />
        </label>
        {hiddenIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13.5px] text-ink-2">
            {t({ ru: `Скрыто готовых колод: ${hiddenIds.length}`, uz: `Yashirilgan tayyor to'plamlar: ${hiddenIds.length}` })}
            <button type="button" className="btn btn-sec" onClick={() => flash.setHidden({})}>
              {t({ ru: "Вернуть все", uz: "Hammasini qaytarish" })}
            </button>
          </div>
        )}
      </div>
    </Sheet>
  );
}

/** Ссылка на колоду: готовая — коротким кодом, своя — целиком в ссылке. */
export function ShareDialog({ open, onClose, deck }: { open: boolean; onClose: () => void; deck: Deck }) {
  const t = useT();
  const { base } = useSchool();
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
    if (open) setCopied(false);
  }, [open]);
  const code = deck.source === "ready" && deck.subjectId ? readyCode(deck.subjectId) : encodeDeck({ title: deck.title, cards: deck.cards });
  const url = code ? `${origin}${base}/share/deck/${code}` : null;
  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  const canShare = typeof navigator !== "undefined" && "share" in navigator;
  return (
    <Sheet open={open} onClose={onClose} title={t({ ru: "Поделиться колодой", uz: "To'plamni ulashish" })}>
      {url ? (
        <div className="flex flex-col gap-3">
          <p className="text-[14px] text-ink-2">
            {t({
              ru: "По ссылке колоду можно посмотреть, поучить в браузере и скопировать к себе. Прогресс не передаётся.",
              uz: "Havola orqali to'plamni ko'rish, brauzerda o'rganish va o'zingizga nusxalash mumkin. Natijalar uzatilmaydi.",
            })}
          </p>
          <input className="field text-[13px]" readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label={t({ ru: "Ссылка", uz: "Havola" })} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-pri" onClick={copy}>
              {copied ? <I.Check size={17} /> : <I.Copy size={17} />}
              {copied ? t({ ru: "Скопировано", uz: "Nusxalandi" }) : t({ ru: "Копировать ссылку", uz: "Havolani nusxalash" })}
            </button>
            {canShare && (
              <button type="button" className="btn btn-sec" onClick={() => navigator.share({ title: deck.title, url }).catch(() => {})}>
                <I.Send size={17} />
                {t({ ru: "Отправить", uz: "Yuborish" })}
              </button>
            )}
            <a className="btn btn-ghost" href={url} target="_blank" rel="noreferrer">
              <I.External size={17} />
              {t({ ru: "Открыть", uz: "Ochish" })}
            </a>
          </div>
        </div>
      ) : (
        <p className="text-[14px] text-ink-2">
          {t({ ru: "Колода слишком большая для ссылки. Разделите её на части или удалите лишние карточки.", uz: "To'plam havola uchun juda katta. Uni qismlarga bo'ling yoki ortiqcha kartochkalarni o'chiring." })}
        </p>
      )}
    </Sheet>
  );
}
