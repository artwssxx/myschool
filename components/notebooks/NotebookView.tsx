"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Field } from "@/components/flashcards/Dialogs";
import Sheet from "@/components/flashcards/Sheet";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { SubjectIcon } from "@/components/ui";
import type { Subject } from "@/lib/data/helpers";
import { demoId } from "@/lib/demo-store";
import { fmtDay, type L } from "@/lib/i18n";
import { parseDefinition, splitSentences } from "@/lib/notebooks/rules";
import { NB_LIMITS, type NbSource, type Notebook, type SourceKind } from "@/lib/notebooks/types";
import { CitedText } from "./Cite";
import { sourcesLabel } from "./NotebookList";
import Studio from "./Studio";
import { askNotebook, useNotebook, type NotebookStore } from "./useNotebook";

export type NbTab = "sources" | "chat" | "studio";

const KIND: Record<SourceKind, { label: L; icon: (p: { size?: number }) => React.ReactNode }> = {
  lesson: { label: { ru: "Урок", uz: "Dars" }, icon: I.BookOpen },
  homework: { label: { ru: "Домашнее задание", uz: "Uy vazifasi" }, icon: I.Pencil },
  control: { label: { ru: "Контрольная", uz: "Nazorat ishi" }, icon: I.Target },
  text: { label: { ru: "Заметка", uz: "Yozuv" }, icon: I.FileText },
  link: { label: { ru: "Ссылка", uz: "Havola" }, icon: I.Link },
};

// ── Источники ─────────────────────────────────────────────────────────────────────────

function SourceRow({ s, on, focus, removable, onToggle, onRemove }: { s: NbSource; on: boolean; focus: boolean; removable: boolean; onToggle: () => void; onRemove: () => void }) {
  const t = useT();
  const { lang } = useSchool();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);
  const k = KIND[s.kind];
  useEffect(() => {
    if (focus) {
      setOpen(true);
      ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [focus]);
  return (
    <li ref={ref} id={`src-${s.id}`} className={`rounded-field border transition-colors ${focus ? "border-pri bg-pri-soft" : "border-line bg-surface"}`}>
      <div className="flex items-start gap-1">
        <label className="flex min-h-11 flex-1 cursor-pointer items-start gap-2.5 py-2.5 pl-3 pr-1">
          <input type="checkbox" checked={on} onChange={onToggle} className="mt-0.5 h-[18px] w-[18px] flex-none accent-[var(--pri)]" />
          <span className="min-w-0 flex-1">
            <span className={`block text-[14px] font-semibold leading-snug ${on ? "text-ink" : "text-muted"}`}>{s.title}</span>
            <span className="mt-0.5 flex items-center gap-1 text-[12px] text-muted">
              <k.icon size={13} />
              {t(k.label)}
              {s.date && ` · ${fmtDay(lang, s.date, true)}`}
            </span>
          </span>
        </label>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex h-11 w-10 flex-none items-center justify-center rounded-btn text-muted hover:text-ink" aria-label={open ? t({ ru: "Свернуть", uz: "Yig'ish" }) : t({ ru: "Показать текст", uz: "Matnni ko'rsatish" })}>
          <I.ChevronDown size={17} className={open ? "rotate-180" : ""} />
        </button>
      </div>
      {open && (
        <div className="border-t border-line px-3 pb-3 pt-2">
          {s.url && (
            <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="mb-1.5 flex items-center gap-1 break-all text-[13px] font-semibold text-pri-text hover:underline">
              <I.External size={14} className="flex-none" />
              {s.url}
            </a>
          )}
          <p className="max-h-64 overflow-y-auto whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-2">{s.text}</p>
          {removable && (
            <button type="button" onClick={onRemove} className="btn btn-ghost mt-2 !px-2 text-bad">
              <I.Trash size={15} />
              {t({ ru: "Убрать источник", uz: "Manbani olib tashlash" })}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

type AddMode = "text" | "link" | "lesson";

function AddSource({ open, onClose, store, library, subjects }: { open: boolean; onClose: () => void; store: NotebookStore; library: Notebook[]; subjects: Subject[] }) {
  const t = useT();
  const [mode, setMode] = useState<AddMode>("text");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [libSubject, setLibSubject] = useState(library[0]?.subjectId ?? "");
  const [err, setErr] = useState<string | null>(null);
  const have = new Set(store.sources.map((s) => s.id));
  const full = store.sources.length >= NB_LIMITS.sources;
  const lessons = library.find((n) => n.subjectId === libSubject)?.sources.filter((s) => s.kind === "lesson") ?? [];

  const reset = () => {
    setTitle("");
    setText("");
    setUrl("");
    setErr(null);
  };
  const close = () => {
    reset();
    onClose();
  };
  const submit = () => {
    if (full) return;
    if (mode === "link") {
      let u: URL | null = null;
      try {
        u = new URL(url.trim());
      } catch {}
      if (!u || !/^https?:$/.test(u.protocol)) return setErr(t({ ru: "Вставьте ссылку, которая начинается с https://", uz: "https:// bilan boshlanadigan havolani kiriting" }));
      if (text.trim().length < 20) return setErr(t({ ru: "Вставьте текст со страницы: ИИ читает только добавленный текст.", uz: "Sahifadagi matnni qo'shing: AI faqat qo'shilgan matnni o'qiydi." }));
      store.addSource({ id: demoId("src"), kind: "link", title: title.trim() || u.hostname, url: u.toString(), text: text.trim().slice(0, NB_LIMITS.sourceChars) });
    } else {
      if (text.trim().length < 20) return setErr(t({ ru: "Слишком короткий текст.", uz: "Matn juda qisqa." }));
      store.addSource({ id: demoId("src"), kind: "text", title: title.trim() || text.trim().split(/\s+/).slice(0, 6).join(" "), text: text.trim().slice(0, NB_LIMITS.sourceChars) });
    }
    close();
  };

  const modes: { id: AddMode; label: L }[] = [
    { id: "text", label: { ru: "Текст", uz: "Matn" } },
    { id: "link", label: { ru: "Ссылка", uz: "Havola" } },
    { id: "lesson", label: { ru: "Уроки", uz: "Darslar" } },
  ];

  return (
    <Sheet
      open={open}
      onClose={close}
      title={t({ ru: "Добавить источник", uz: "Manba qo'shish" })}
      footer={
        mode === "lesson" ? (
          <button type="button" className="btn btn-sec" onClick={close}>
            {t({ ru: "Готово", uz: "Tayyor" })}
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-ghost" onClick={close}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button type="button" className="btn btn-pri" onClick={submit} disabled={full}>
              {t({ ru: "Добавить", uz: "Qo'shish" })}
            </button>
          </>
        )
      }
    >
      <div className="tabs-row mb-4" role="tablist">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            className="tab min-h-10"
            onClick={() => {
              setMode(m.id);
              setErr(null);
            }}
          >
            {t(m.label)}
          </button>
        ))}
      </div>
      {full && <p className="mb-3 text-[13px] font-semibold text-warn">{t({ ru: `В тетради уже ${NB_LIMITS.sources} источников — это максимум.`, uz: `Daftarda allaqachon ${NB_LIMITS.sources} ta manba bor — bu eng ko'pi.` })}</p>}
      {mode === "lesson" ? (
        <div className="flex flex-col gap-3">
          <Field label={t({ ru: "Предмет", uz: "Fan" })}>
            <select className="field" value={libSubject} onChange={(e) => setLibSubject(e.target.value)}>
              {library.map((n) => (
                <option key={n.id} value={n.subjectId}>
                  {n.title}
                </option>
              ))}
            </select>
          </Field>
          <ul className="flex flex-col gap-1.5">
            {lessons.map((s) => {
              const added = have.has(s.id);
              return (
                <li key={s.id} className="flex items-center gap-2 rounded-field bg-surface-2 py-1.5 pl-3 pr-1.5">
                  <span className="min-w-0 flex-1 text-[14px] text-ink">{s.title.replace(/^[^:]+:\s*/, "")}</span>
                  <button
                    type="button"
                    disabled={added || full}
                    onClick={() => store.addSource({ ...s })}
                    className={`btn flex-none !px-3 ${added ? "btn-ghost text-good" : "btn-sec"}`}
                    aria-label={added ? t({ ru: "Добавлено", uz: "Qo'shildi" }) : t({ ru: `Добавить: ${s.title}`, uz: `Qo'shish: ${s.title}` })}
                  >
                    {added ? <I.Check size={16} /> : <I.Plus size={16} />}
                  </button>
                </li>
              );
            })}
            {!lessons.length && <li className="text-[14px] text-muted">{t({ ru: "По этому предмету пока нет уроков с материалами.", uz: "Bu fan bo'yicha hozircha materialli darslar yo'q." })}</li>}
          </ul>
          {subjects.length > 0 && <p className="text-[12.5px] text-muted">{t({ ru: "Материалы пройденных уроков любого предмета.", uz: "Istalgan fanning o'tilgan darslari materiallari." })}</p>}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {mode === "link" && (
            <Field label={t({ ru: "Адрес страницы", uz: "Sahifa manzili" })}>
              <input className="field" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" maxLength={500} />
            </Field>
          )}
          <Field label={t({ ru: "Название", uz: "Nomi" })}>
            <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder={mode === "link" ? t({ ru: "Например: статья в энциклопедии", uz: "Masalan: ensiklopediyadagi maqola" }) : t({ ru: "Например: мои заметки к уроку", uz: "Masalan: darsga yozuvlarim" })} />
          </Field>
          <Field
            label={mode === "link" ? t({ ru: "Текст со страницы", uz: "Sahifadagi matn" }) : t({ ru: "Текст", uz: "Matn" })}
            hint={
              mode === "link"
                ? t({ ru: "Скопируйте нужную часть страницы. Ответы строятся только по этому тексту.", uz: "Sahifaning kerakli qismini nusxalang. Javoblar faqat shu matn asosida tuziladi." })
                : t({ ru: "Определения вида «Термин — это …» превратятся в карточки и глоссарий.", uz: "«Atama — bu …» ko'rinishidagi ta'riflar kartochka va glossariyga aylanadi." })
            }
          >
            <textarea className="field min-h-40" value={text} onChange={(e) => setText(e.target.value)} maxLength={NB_LIMITS.sourceChars} />
          </Field>
          {err && (
            <p className="text-[13px] font-semibold text-bad" role="alert">
              {err}
            </p>
          )}
        </div>
      )}
    </Sheet>
  );
}

function Sources({ store, focus, canAdd, onAdd }: { store: NotebookStore; focus: string | null; canAdd: boolean; onAdd: () => void }) {
  const t = useT();
  const addedIds = new Set(store.added.map((s) => s.id));
  const allOn = store.selected.length === store.sources.length;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] text-muted">{t({ ru: `Выбрано ${store.selected.length} из ${store.sources.length}`, uz: `${store.sources.length} tadan ${store.selected.length} ta tanlangan` })}</span>
        {store.sources.length > 1 && (
          <button type="button" className="btn btn-ghost !px-2 text-[13px]" onClick={() => store.setAll(!allOn)}>
            {allOn ? t({ ru: "Снять все", uz: "Tanlovni bekor qilish" }) : t({ ru: "Выбрать все", uz: "Hammasini tanlash" })}
          </button>
        )}
      </div>
      {store.sources.length ? (
        <ul className="flex flex-col gap-2">
          {store.sources.map((s) => (
            <SourceRow key={s.id} s={s} on={!store.off[s.id]} focus={focus === s.id} removable={addedIds.has(s.id)} onToggle={() => store.toggle(s.id)} onRemove={() => store.removeSource(s.id)} />
          ))}
        </ul>
      ) : (
        <p className="rounded-field bg-surface-2 p-3 text-[14px] text-ink-2">{t({ ru: "Добавьте первый источник: заметку, текст со страницы или материалы уроков.", uz: "Birinchi manbani qo'shing: yozuv, sahifadagi matn yoki dars materiallari." })}</p>
      )}
      {canAdd && (
        <button type="button" onClick={onAdd} className="btn btn-sec w-full">
          <I.Plus size={17} />
          {t({ ru: "Добавить источник", uz: "Manba qo'shish" })}
        </button>
      )}
    </div>
  );
}

// ── Чат ───────────────────────────────────────────────────────────────────────────────

function suggestions(store: NotebookStore, lang: "ru" | "uz"): string[] {
  const out: string[] = [];
  const terms: string[] = [];
  for (const s of store.selected) {
    for (const sent of splitSentences(s.text)) {
      const d = parseDefinition(sent);
      if (d && d.term.length <= 40 && !terms.includes(d.term)) terms.push(d.term);
      if (terms.length >= 2) break;
    }
    if (terms.length >= 2) break;
  }
  for (const term of terms) out.push(lang === "ru" ? `Что такое ${term.charAt(0).toLowerCase()}${term.slice(1)}?` : `${term} nima?`);
  out.push(lang === "ru" ? "Какие главные мысли в материалах?" : "Materiallardagi asosiy fikrlar qanday?");
  const control = store.selected.find((s) => s.kind === "control");
  if (control) out.push(lang === "ru" ? "Что повторить к контрольной?" : "Nazorat ishiga nimalarni takrorlash kerak?");
  return out.slice(0, 4);
}

function Chat({ store, onOpen }: { store: NotebookStore; onOpen: (id: string) => void }) {
  const t = useT();
  const { school, lang } = useSchool();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const tips = useMemo(() => suggestions(store, lang), [store, lang]);
  const n = store.chat.length;

  useEffect(() => {
    if (n) end.current?.scrollIntoView({ block: "nearest" });
  }, [n, busy]);

  const send = async (text: string) => {
    const question = text.trim().slice(0, NB_LIMITS.question);
    if (!question || busy || !store.selected.length) return;
    const history = store.chat.slice(-NB_LIMITS.history).map((m) => ({ role: m.role, text: m.text.slice(0, 4000) }));
    const srcs = store.selected;
    store.pushChat({ role: "user", text: question });
    setQ("");
    setErr(null);
    setBusy(true);
    const res = await askNotebook({ slug: school.slug, lang, action: "chat", question, history, sources: srcs.map((s) => ({ title: s.title, text: s.text.slice(0, NB_LIMITS.sourceChars) })) });
    setBusy(false);
    if ("error" in res || !res.chat) {
      setErr("error" in res && res.error === "rate" ? t({ ru: "Слишком много вопросов подряд. Подождите минуту.", uz: "Ketma-ket savollar juda ko'p. Bir daqiqa kuting." }) : t({ ru: "Не удалось получить ответ. Проверьте интернет и попробуйте ещё раз.", uz: "Javob olinmadi. Internetni tekshirib, qayta urinib ko'ring." }));
      return;
    }
    store.pushChat({ role: "assistant", text: res.chat.text, mode: res.mode, sources: srcs.map((s, i) => ({ n: i + 1, id: s.id, title: s.title })) });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3" aria-live="polite">
        {!n && (
          <div className="rounded-field bg-surface-2 p-4">
            <div className="mb-1 flex items-center gap-2 text-[15px] font-bold text-ink">
              <I.Sparkles size={18} />
              {t({ ru: "Спросите по материалам", uz: "Materiallar bo'yicha so'rang" })}
            </div>
            <p className="text-[13.5px] text-ink-2">
              {t({ ru: "Ответ строится только по выбранным источникам. Цифры в ответе — ссылки: нажмите, чтобы открыть источник.", uz: "Javob faqat tanlangan manbalar asosida tuziladi. Javobdagi raqamlar — havolalar: manbani ochish uchun bosing." })}
            </p>
          </div>
        )}
        {store.chat.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-auto max-w-[85%] rounded-card rounded-br-chip bg-pri px-3.5 py-2.5 text-[14.5px] text-pri-ink">
              <span className="whitespace-pre-wrap break-words">{m.text}</span>
            </div>
          ) : (
            <div key={i} className="max-w-[95%]">
              <div className="rounded-card rounded-bl-chip border border-line bg-surface px-3.5 py-2.5 text-[14.5px] leading-relaxed text-ink">
                <CitedText text={m.text} map={m.sources ?? []} onOpen={onOpen} />
              </div>
              {m.mode === "rules" && <div className="mt-1 px-1 text-[11.5px] text-muted">{t({ ru: "Ответ без ИИ: найденные фрагменты источников", uz: "AIsiz javob: manbalardan topilgan parchalar" })}</div>}
            </div>
          ),
        )}
        {busy && (
          <div className="flex items-center gap-2 px-1 text-[13.5px] text-muted">
            <I.Clock size={16} />
            {t({ ru: "Читаю источники…", uz: "Manbalarni o'qiyapman…" })}
          </div>
        )}
        {err && (
          <p className="px-1 text-[13px] font-semibold text-bad" role="alert">
            {err}
          </p>
        )}
        <div ref={end} />
      </div>

      {!n && store.selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tips.map((s) => (
            <button key={s} type="button" onClick={() => send(s)} disabled={busy} className="min-h-10 rounded-btn border border-line-2 bg-surface px-3 py-1.5 text-left text-[13.5px] font-semibold text-ink-2 hover:bg-surface-2 hover:text-ink">
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-10 -mx-1 bg-bg/95 px-1 py-2 backdrop-blur-sm lg:bottom-0"
        onSubmit={(e) => {
          e.preventDefault();
          send(q);
        }}
      >
        <div className="flex items-end gap-2 rounded-field border border-line-2 bg-surface p-1.5 focus-within:border-pri">
          <textarea
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(q);
              }
            }}
            rows={1}
            maxLength={NB_LIMITS.question}
            placeholder={store.selected.length ? t({ ru: "Вопрос по источникам", uz: "Manbalar bo'yicha savol" }) : t({ ru: "Сначала выберите источники", uz: "Avval manbalarni tanlang" })}
            aria-label={t({ ru: "Вопрос", uz: "Savol" })}
            className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-[15px] text-ink outline-none placeholder:text-muted"
            disabled={!store.selected.length}
          />
          <button type="submit" className="btn btn-pri h-10 w-10 flex-none !p-0" disabled={busy || !q.trim() || !store.selected.length} aria-label={t({ ru: "Отправить", uz: "Yuborish" })}>
            <I.Send size={18} />
          </button>
        </div>
        {n > 0 && (
          <div className="mt-1 flex justify-end">
            <button type="button" className="btn btn-ghost !min-h-9 !px-2 text-[12.5px] text-muted" onClick={() => store.clearChat()}>
              <I.Trash size={14} />
              {t({ ru: "Очистить чат", uz: "Chatni tozalash" })}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

// ── Страница тетради ──────────────────────────────────────────────────────────────────

export default function NotebookView({ id, auto, library, subjects, today, tab: initialTab }: { id: string; auto: Notebook | null; library: Notebook[]; subjects: Subject[]; today: string; tab: NbTab }) {
  const t = useT();
  const { lang, base } = useSchool();
  const router = useRouter();
  const store = useNotebook(id, auto);
  const [tab, setTab] = useState<NbTab>(initialTab);
  const [focus, setFocus] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const path = `${base}/app/notebooks`;

  const go = (next: NbTab) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url.toString());
  };
  const openSource = (sid: string) => {
    setFocus(sid);
    if (!window.matchMedia("(min-width: 1280px)").matches) go("sources");
    window.setTimeout(() => setFocus((f) => (f === sid ? null : f)), 4000);
  };

  if (!store.ready && !auto) return <div className="h-40" aria-busy="true" />;
  const nb = store.nb;
  if (!nb)
    return (
      <div className="card card-pad text-center">
        <p className="mb-3 text-[15px] text-ink-2">{t({ ru: "Тетрадь не найдена. Возможно, она удалена или создана на другом устройстве.", uz: "Daftar topilmadi. Ehtimol, u o'chirilgan yoki boshqa qurilmada yaratilgan." })}</p>
        <Link href={path} className="btn btn-sec">
          {t({ ru: "Все тетради", uz: "Barcha daftarlar" })}
        </Link>
      </div>
    );
  const subject = subjects.find((s) => s.id === nb.subjectId);
  const tabs: { id: NbTab; label: L; count?: number }[] = [
    { id: "sources", label: { ru: "Источники", uz: "Manbalar" }, count: store.sources.length },
    { id: "chat", label: { ru: "Чат", uz: "Chat" } },
    { id: "studio", label: { ru: "Студия", uz: "Studiya" } },
  ];
  const panel = (p: NbTab) => (tab === p ? "" : "hidden xl:block");
  const head = (label: L) => <h2 className="mb-3 hidden text-[15px] font-bold text-ink xl:block">{t(label)}</h2>;

  return (
    <>
      <Link href={path} className="mb-3 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ChevronLeft size={17} />
        {t({ ru: "Конспекты", uz: "Konspektlar" })}
      </Link>
      <header className="mb-4 flex items-start gap-3">
        {subject ? (
          <SubjectIcon subject={subject} size={44} />
        ) : (
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-chip bg-pri-soft text-pri-text">
            <I.Notebook size={22} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="h-display break-words text-[24px] leading-tight text-ink sm:text-[28px]">{nb.title}</h1>
          <p className="mt-0.5 text-[13.5px] text-muted">
            {nb.auto ? t({ ru: "Тетрадь предмета", uz: "Fan daftari" }) : t({ ru: "Моя тетрадь", uz: "Mening daftarim" })} · {sourcesLabel(lang, store.sources.length)}
          </p>
        </div>
        {!nb.auto && (
          <div className="flex flex-none gap-1">
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-btn border border-line-2 text-muted hover:text-ink"
              onClick={() => {
                setName(nb.title);
                setRenaming(true);
              }}
              aria-label={t({ ru: "Переименовать", uz: "Nomini o'zgartirish" })}
            >
              <I.Pencil size={17} />
            </button>
            <button type="button" className="flex h-10 w-10 items-center justify-center rounded-btn border border-line-2 text-muted hover:text-bad" onClick={() => setConfirmDel(true)} aria-label={t({ ru: "Удалить тетрадь", uz: "Daftarni o'chirish" })}>
              <I.Trash size={17} />
            </button>
          </div>
        )}
      </header>

      <div className="tabs-row mb-4 xl:hidden" role="tablist">
        {tabs.map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={tab === x.id} className="tab min-h-10" onClick={() => go(x.id)}>
            {t(x.label)}
            {x.count !== undefined && <span className="ml-1.5 tabular-nums opacity-70">{x.count}</span>}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[280px_minmax(0,1fr)_340px] xl:items-start">
        <section className={`${panel("sources")} xl:sticky xl:top-20`} aria-label={t({ ru: "Источники", uz: "Manbalar" })}>
          {head({ ru: "Источники", uz: "Manbalar" })}
          <Sources store={store} focus={focus} canAdd={store.ready} onAdd={() => setAdding(true)} />
        </section>
        <section className={panel("chat")} aria-label={t({ ru: "Чат", uz: "Chat" })}>
          {head({ ru: "Чат по источникам", uz: "Manbalar bo'yicha chat" })}
          <Chat store={store} onOpen={openSource} />
        </section>
        <section className={panel("studio")} aria-label={t({ ru: "Студия", uz: "Studiya" })}>
          {head({ ru: "Студия", uz: "Studiya" })}
          <Studio store={store} today={today} onOpen={openSource} />
        </section>
      </div>

      <AddSource open={adding} onClose={() => setAdding(false)} store={store} library={library} subjects={subjects} />

      <Sheet
        open={renaming}
        onClose={() => setRenaming(false)}
        title={t({ ru: "Название тетради", uz: "Daftar nomi" })}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setRenaming(false)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button
              type="button"
              className="btn btn-pri"
              disabled={!name.trim()}
              onClick={() => {
                store.rename(name.trim());
                setRenaming(false);
              }}
            >
              {t({ ru: "Сохранить", uz: "Saqlash" })}
            </button>
          </>
        }
      >
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} aria-label={t({ ru: "Название", uz: "Nomi" })} />
      </Sheet>

      <Sheet
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        title={t({ ru: "Удалить тетрадь?", uz: "Daftar o'chirilsinmi?" })}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDel(false)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button
              type="button"
              className="btn btn-pri"
              onClick={() => {
                store.removeNotebook();
                router.push(path);
              }}
            >
              {t({ ru: "Удалить", uz: "O'chirish" })}
            </button>
          </>
        }
      >
        <p className="text-[14.5px] text-ink-2">{t({ ru: "Источники, чат и результаты «Студии» этой тетради будут удалены с этого устройства.", uz: "Bu daftarning manbalari, chati va «Studiya» natijalari shu qurilmadan o'chiriladi." })}</p>
      </Sheet>
    </>
  );
}
