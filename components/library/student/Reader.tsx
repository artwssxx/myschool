"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { useDemoState } from "@/lib/demo-store";
import { fmtDay } from "@/lib/i18n";
import { LIB_KEYS } from "@/lib/library/keys";
import { HL_CLASS, HL_COLORS, HL_DOT, HL_LABEL } from "@/lib/library/labels";
import { fmtDuration } from "@/lib/library/logic";
import { allBlocks, searchText, segments } from "@/lib/library/text-format";
import type { EText, Highlight, HighlightColor, TextBlock } from "@/lib/library/types";
import { demoId } from "@/lib/demo-store";
import { Segmented, Sheet } from "../bits";
import { useLib } from "../LibraryProvider";

// Читалка электронных материалов: оглавление, поиск в тексте, размер шрифта и интервал,
// листание или прокрутка, закладки, выделения четырьмя цветами с заметками.
// Позиция, время чтения, закладки и заметки сохраняются (демо — в браузере).

interface Settings {
  size: number; // 0–4
  lh: number; // 0–2
  flow: "scroll" | "pages";
  font: "body" | "head";
}
const DEFAULTS: Settings = { size: 2, lh: 1, flow: "scroll", font: "body" };
const SIZES = [15, 17, 19, 21, 24];
const LHS = [1.45, 1.65, 1.9];

type Panel = null | "toc" | "search" | "notes" | "settings";
type Tool = null | { mode: "new"; pid: string; start: number; end: number; text: string; x: number; y: number } | { mode: "edit"; id: string; x: number; y: number };

export function Reader({ edition, text, startChapter }: { edition: { id: string; title: string; authors: string[] }; text: EText; startChapter?: string }) {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const [settings, setSettings, settingsReady] = useDemoState<Settings>(LIB_KEYS.reader, DEFAULTS);
  const st = { ...DEFAULTS, ...settings };
  const [panel, setPanel] = useState<Panel>(null);
  const [tool, setTool] = useState<Tool>(null);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const [anchor, setAnchor] = useState<string>("");
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [flashPid, setFlashPid] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [narrow, setNarrow] = useState(false);

  const viewport = useRef<HTMLDivElement>(null);
  const article = useRef<HTMLElement>(null);
  const restored = useRef(false);
  const lastActive = useRef(Date.now());
  const [dims, setDims] = useState({ w: 0, h: 0 });

  const blocks = useMemo(() => allBlocks(text), [text]);
  const blockIndex = useMemo(() => new Map(blocks.map((b, i) => [b.id, i])), [blocks]);
  const chapterOf = useCallback((pid: string) => text.chapters.find((c) => pid.startsWith(`${c.id}-`)), [text]);
  const notes = lib.notes.filter((n) => n.editionId === edition.id);
  const notesByPid = useMemo(() => {
    const m = new Map<string, Highlight[]>();
    for (const n of notes) m.set(n.pid, [...(m.get(n.pid) ?? []), n]);
    return m;
  }, [notes]);
  const marks = lib.bookmarks.filter((b) => b.editionId === edition.id);
  const markedPids = new Set(marks.map((b) => b.pid));
  const progress = lib.progress[edition.id];
  const paged = st.flow === "pages";

  // Читалка — на весь экран: прокрутку страницы под ней выключаем.
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const mq = window.matchMedia("(max-width: 639px)");
    const onMq = () => setNarrow(mq.matches);
    onMq();
    mq.addEventListener("change", onMq);
    return () => {
      html.style.overflow = prev;
      mq.removeEventListener("change", onMq);
    };
  }, []);

  // Размер области чтения (для режима страниц).
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setDims({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setDims({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const pad = dims.w < 640 ? 20 : Math.max(32, Math.round((dims.w - 720) / 2));
  const padY = 28;

  const offsetOf = useCallback((el: HTMLElement) => {
    const a = article.current!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { left: r.left - a.left, top: r.top - a.top };
  }, []);

  // Абзац, к которому возвращаемся при перестройке (смена режима, шрифта, размера окна).
  const keep = useRef("");
  // Пока идёт перестройка, «текущий абзац» не пересчитываем — иначе он съедет на начало.
  const lock = useRef(0);
  const setPos = useCallback((pid: string) => {
    keep.current = pid;
    setAnchor(pid);
  }, []);

  const find = useCallback((pid: string) => {
    const art = article.current;
    if (!art) return null;
    const el = art.querySelector<HTMLElement>(`[data-pid="${pid}"]`) ?? art.querySelector<HTMLElement>(`[data-chapter="${pid}"]`);
    return el ? { el, pid: el.dataset.pid ?? el.dataset.first ?? pid } : null;
  }, []);

  // Показать абзац: в режиме страниц — открыть его страницу, в режиме прокрутки — прокрутить к нему.
  const position = useCallback(
    (el: HTMLElement) => {
      lock.current = Date.now() + 500;
      if (paged) setPage(Math.max(0, Math.floor((offsetOf(el).left + 1) / (dims.w || 1))));
      else {
        const vp = viewport.current!;
        vp.scrollTop = Math.max(0, el.getBoundingClientRect().top - vp.getBoundingClientRect().top + vp.scrollTop - 16);
      }
    },
    [paged, dims.w, offsetOf],
  );

  // Пересчёт страниц и возврат к тому же абзацу после смены настроек или размера.
  useLayoutEffect(() => {
    const art = article.current;
    if (!art || !dims.w) return;
    if (paged) {
      const els = art.querySelectorAll<HTMLElement>("[data-pid]");
      const last = els[els.length - 1];
      if (last) setPages(Math.max(1, Math.floor((offsetOf(last).left + 1) / dims.w) + 1));
    }
    if (!restored.current || !keep.current) return;
    const f = find(keep.current);
    if (f) position(f.el);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paged, dims.w, paged ? dims.h : 0, st.size, st.lh, st.font]);

  const goTo = useCallback(
    (pid: string, flash = false) => {
      const f = find(pid);
      if (!f) return;
      position(f.el);
      setPos(f.pid);
      if (flash) {
        setFlashPid(f.pid);
        setTimeout(() => setFlashPid(null), 1800);
      }
    },
    [find, position, setPos],
  );

  // Открыть с сохранённого места (или с главы из ?c=).
  useLayoutEffect(() => {
    if (restored.current || !dims.w || !settingsReady || !lib.ready) return;
    restored.current = true;
    // ?c= — глава, ?p= — абзац (из заметок и закладок); иначе — сохранённое место.
    if (!(startChapter && find(startChapter) && (goTo(startChapter), true)) && progress?.pos) goTo(progress.pos);
    if (!progress) lib.act.saveProgress(edition.id, { pos: blocks[0]?.id ?? "", pct: 0, started: lib.today });
  }, [dims.w, settingsReady, lib.ready, startChapter, progress, goTo, find, lib, edition.id, blocks]);

  // Текущий абзац: в режиме прокрутки — по прокрутке, в режиме страниц — первый на странице.
  const updateAnchor = useCallback(() => {
    const art = article.current;
    if (!art || Date.now() < lock.current) return;
    const els = art.querySelectorAll<HTMLElement>("[data-pid]");
    if (paged) {
      for (const el of els) {
        if (offsetOf(el).left >= page * dims.w - 2) {
          setPos(el.dataset.pid!);
          return;
        }
      }
    } else {
      const vp = viewport.current!.getBoundingClientRect();
      for (const el of els) {
        if (el.getBoundingClientRect().bottom > vp.top + 60) {
          setPos(el.dataset.pid!);
          return;
        }
      }
    }
  }, [paged, page, dims.w, offsetOf, setPos]);

  useEffect(() => {
    if (paged) updateAnchor();
  }, [page, paged, updateAnchor]);

  const atEnd = useCallback(() => {
    if (paged) return page >= pages - 1;
    const vp = viewport.current;
    return !!vp && vp.scrollTop + vp.clientHeight >= vp.scrollHeight - 8;
  }, [paged, page, pages]);

  const pct = anchor ? Math.round(((blockIndex.get(anchor) ?? 0) / Math.max(1, blocks.length - 1)) * 100) : (progress?.pct ?? 0);
  const shownPct = restored.current && atEnd() ? 100 : pct;

  // Сохраняем позицию (с задержкой).
  useEffect(() => {
    if (!anchor || !restored.current) return;
    const id = setTimeout(() => {
      const end = atEnd();
      lib.act.saveProgress(edition.id, { pos: anchor, pct: end ? 100 : Math.max(pct, 0) });
    }, 700);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor, page]);

  // Время чтения: каждые 15 секунд, пока вкладка видна и читатель недавно что-то делал.
  useEffect(() => {
    const mark = () => (lastActive.current = Date.now());
    const evs = ["pointermove", "keydown", "wheel", "touchstart", "scroll"];
    for (const e of evs) window.addEventListener(e, mark, { passive: true, capture: true });
    const id = setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - lastActive.current < 120_000) lib.act.tickReading(edition.id, 15);
    }, 15_000);
    return () => {
      clearInterval(id);
      for (const e of evs) window.removeEventListener(e, mark, { capture: true });
    };
  }, [lib.act, edition.id]);

  const turn = useCallback(
    (d: number) => {
      setTool(null);
      lock.current = 0;
      if (paged) setPage((p) => Math.max(0, Math.min(pages - 1, p + d)));
      else viewport.current?.scrollBy({ top: d * (viewport.current.clientHeight - 80), behavior: "smooth" });
    },
    [paged, pages],
  );

  // Клавиатура: листание, поиск, закладка.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || noteFor) return;
      if (e.key === "Escape") {
        if (tool) setTool(null);
        else setPanel(null);
      } else if (paged && (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && !e.shiftKey))) {
        e.preventDefault();
        turn(1);
      } else if (paged && (e.key === "ArrowLeft" || e.key === "PageUp" || (e.key === " " && e.shiftKey))) {
        e.preventDefault();
        turn(-1);
      } else if (e.key === "/") {
        e.preventDefault();
        setPanel("search");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paged, turn, tool, noteFor]);

  // Свайп в режиме страниц.
  const touch = useRef<{ x: number; y: number } | null>(null);

  // Выделение текста → панель цветов.
  const onSelect = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    const startEl = (range.startContainer.nodeType === 1 ? (range.startContainer as Element) : range.startContainer.parentElement)?.closest<HTMLElement>("[data-pid]");
    if (!startEl || !article.current?.contains(startEl)) return;
    const pid = startEl.dataset.pid!;
    const pre = document.createRange();
    pre.selectNodeContents(startEl);
    pre.setEnd(range.startContainer, range.startOffset);
    const start = pre.toString().length;
    const block = blocks[blockIndex.get(pid) ?? -1];
    if (!block) return;
    // Выделение за пределами абзаца обрезаем по его концу.
    const endInside = startEl.contains(range.endContainer);
    let end = endInside ? start + range.toString().length : block.text.length;
    end = Math.min(end, block.text.length);
    const raw = block.text.slice(start, end);
    const lead = raw.length - raw.trimStart().length;
    const trail = raw.length - raw.trimEnd().length;
    if (end - start - lead - trail < 2) return;
    const rect = range.getBoundingClientRect();
    setTool({ mode: "new", pid, start: start + lead, end: end - trail, text: raw.trim(), x: rect.left + rect.width / 2, y: rect.top });
  }, [blocks, blockIndex]);

  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const onChange = () => {
      clearTimeout(id);
      id = setTimeout(() => {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed) onSelect();
      }, 280);
    };
    document.addEventListener("selectionchange", onChange);
    return () => {
      clearTimeout(id);
      document.removeEventListener("selectionchange", onChange);
    };
  }, [onSelect]);

  const addHighlight = (color: HighlightColor, withNote = false) => {
    if (!tool) return;
    if (tool.mode === "edit") {
      lib.coll.notes.update(tool.id, { color });
      if (withNote) openNote(tool.id);
      setTool(null);
      return;
    }
    const overlapping = (notesByPid.get(tool.pid) ?? []).filter((n) => n.start < tool.end && n.end > tool.start);
    for (const o of overlapping) lib.coll.notes.remove(o.id);
    const h: Highlight = { id: demoId("hl"), editionId: edition.id, pid: tool.pid, start: tool.start, end: tool.end, text: tool.text, color, note: overlapping.find((o) => o.note)?.note, created: lib.today };
    lib.coll.notes.add(h);
    window.getSelection()?.removeAllRanges();
    setTool(null);
    if (withNote) openNote(h.id, h.note);
  };
  const openNote = (id: string, current?: string) => {
    setNoteFor(id);
    setNoteText(current ?? notes.find((n) => n.id === id)?.note ?? "");
  };

  const toggleBookmark = () => {
    const pid = anchor || blocks[0]?.id;
    if (!pid) return;
    const existing = marks.find((b) => b.pid === pid);
    if (existing) lib.coll.bookmarks.remove(existing.id);
    else {
      const b = blocks[blockIndex.get(pid) ?? 0];
      lib.coll.bookmarks.add({ id: demoId("bm"), editionId: edition.id, pid, label: b.text.slice(0, 90), created: lib.today });
    }
  };
  const bookmarked = !!anchor && markedPids.has(anchor);
  const chapter = anchor ? chapterOf(anchor) : text.chapters[0];
  const hits = useMemo(() => searchText(text, query), [text, query]);

  const fontSize = SIZES[Math.max(0, Math.min(4, st.size))];
  const lineHeight = LHS[Math.max(0, Math.min(2, st.lh))];
  const articleStyle: React.CSSProperties = paged
    ? { columnWidth: `${Math.max(100, dims.w - 2 * pad)}px`, columnGap: `${2 * pad}px`, columnFill: "auto", height: `${Math.max(120, dims.h - 2 * padY)}px`, padding: `0 ${pad}px`, transform: `translateX(${-page * dims.w}px)`, transition: "transform .25s ease", fontSize, lineHeight }
    : { fontSize, lineHeight };

  const renderBlock = (b: TextBlock) => {
    const hl = notesByPid.get(b.id) ?? [];
    const parts = segments(b.text, hl);
    const content = parts.map((p, i) =>
      p.hl ? (
        <mark
          key={i}
          data-hl={p.hl.id}
          className={`cursor-pointer rounded-[3px] text-inherit ${HL_CLASS[p.hl.color]} ${p.hl.note ? "underline decoration-dotted underline-offset-4" : ""}`}
          title={p.hl.note || undefined}
        >
          {p.text}
        </mark>
      ) : (
        <span key={i}>{p.text}</span>
      ),
    );
    const flash = flashPid === b.id ? "bg-acc-soft" : "";
    const marker = markedPids.has(b.id) ? <span aria-hidden="true" className="absolute -left-4 top-1 h-[1.1em] w-1 rounded-full bg-pri" /> : null;
    const common = { "data-pid": b.id, className: "" } as const;
    switch (b.kind) {
      case "h":
        return (
          <h3 key={b.id} {...common} className={`relative mb-2 mt-6 font-head text-[1.08em] font-bold [break-after:avoid] ${flash}`}>
            {marker}
            {content}
          </h3>
        );
      case "li":
        return (
          <p key={b.id} {...common} className={`relative mb-2 pl-6 before:absolute before:left-1.5 before:top-[0.65em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-muted before:content-[''] ${flash}`}>
            {marker}
            {content}
          </p>
        );
      case "quote":
        return (
          <p key={b.id} {...common} className={`relative mb-3 rounded-r-btn border-l-[3px] border-pri bg-surface-2 py-2 pl-4 pr-3 ${flash}`}>
            {marker}
            {content}
          </p>
        );
      case "code":
        return (
          <pre key={b.id} {...common} className={`relative mb-4 overflow-x-auto whitespace-pre-wrap rounded-btn bg-surface-2 p-3 font-mono text-[0.85em] leading-relaxed [break-inside:avoid] ${flash}`}>
            {marker}
            {content}
          </pre>
        );
      default:
        return (
          <p key={b.id} {...common} className={`relative mb-[0.9em] ${flash}`}>
            {marker}
            {content}
          </p>
        );
    }
  };

  const toolStyle: React.CSSProperties | undefined = tool
    ? narrow
      ? undefined
      : { left: Math.max(12, Math.min(tool.x - 150, (typeof window !== "undefined" ? window.innerWidth : 1200) - 312)), top: Math.max(64, tool.y - 60) }
    : undefined;
  const editing = tool?.mode === "edit" ? notes.find((n) => n.id === tool.id) : undefined;

  const panelTitle: Record<Exclude<Panel, null>, string> = {
    toc: t({ ru: "Оглавление", uz: "Mundarija" }),
    search: t({ ru: "Поиск в тексте", uz: "Matndan qidirish" }),
    notes: t({ ru: "Закладки и заметки", uz: "Xatcho'plar va eslatmalar" }),
    settings: t({ ru: "Настройки чтения", uz: "O'qish sozlamalari" }),
  };

  const iconBtn = (on: boolean) => `flex h-10 w-10 flex-none items-center justify-center rounded-btn ${on ? "bg-pri-soft text-pri-text" : "text-ink-2 hover:bg-surface-2"}`;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-bg text-ink" role="dialog" aria-modal="true" aria-label={edition.title}>
      <header className="flex h-14 flex-none items-center gap-1 border-b border-line bg-surface px-2 sm:px-4">
        <Link href={`${base}/app/library/book/${edition.id}`} className={iconBtn(false)} aria-label={t({ ru: "Закрыть читалку", uz: "O'quvchini yopish" })}>
          <I.ChevronLeft size={20} />
        </Link>
        <div className="min-w-0 flex-1 px-1">
          <div className="truncate text-[14.5px] font-bold leading-tight">{edition.title}</div>
          <div className="truncate text-[12px] text-muted">{chapter?.title}</div>
        </div>
        <button type="button" className={iconBtn(panel === "toc")} onClick={() => setPanel(panel === "toc" ? null : "toc")} aria-label={panelTitle.toc} aria-pressed={panel === "toc"}>
          <I.Menu size={19} />
        </button>
        <button type="button" className={iconBtn(panel === "search")} onClick={() => setPanel(panel === "search" ? null : "search")} aria-label={panelTitle.search} aria-pressed={panel === "search"}>
          <I.Search size={19} />
        </button>
        <button type="button" className={`${iconBtn(panel === "notes")} max-sm:!hidden`} onClick={() => setPanel(panel === "notes" ? null : "notes")} aria-label={panelTitle.notes} aria-pressed={panel === "notes"}>
          <I.Notebook size={19} />
        </button>
        <button type="button" className={iconBtn(panel === "settings")} onClick={() => setPanel(panel === "settings" ? null : "settings")} aria-label={panelTitle.settings} aria-pressed={panel === "settings"}>
          <span className="text-[16px] font-bold">Aa</span>
        </button>
        <button type="button" className={iconBtn(bookmarked)} onClick={toggleBookmark} aria-pressed={bookmarked} aria-label={bookmarked ? t({ ru: "Убрать закладку", uz: "Xatcho'pni olib tashlash" }) : t({ ru: "Добавить закладку", uz: "Xatcho'p qo'shish" })}>
          <I.Pin size={19} />
        </button>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <div
          ref={viewport}
          className={`relative min-w-0 flex-1 ${paged ? "overflow-hidden" : "overflow-y-auto"}`}
          onScroll={() => {
            if (!paged) {
              updateAnchor();
              if (tool) setTool(null);
            }
          }}
          onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
          onTouchEnd={(e) => {
            const s = touch.current;
            touch.current = null;
            if (!paged || !s) return;
            const dx = e.changedTouches[0].clientX - s.x;
            const dy = e.changedTouches[0].clientY - s.y;
            if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && window.getSelection()?.isCollapsed !== false) turn(dx < 0 ? 1 : -1);
          }}
        >
          <article
            ref={article}
            lang={/[а-яё]/i.test(text.chapters[0]?.blocks[0]?.text ?? "") ? "ru" : undefined}
            className={`${st.font === "head" ? "font-head" : "font-body"} ${paged ? "relative" : "relative mx-auto max-w-[70ch] px-5 py-8 sm:px-8 pb-24"} text-ink [overflow-wrap:anywhere]`}
            style={{ ...articleStyle, marginTop: paged ? padY : undefined }}
            onClick={(e) => {
              const m = (e.target as HTMLElement).closest<HTMLElement>("mark[data-hl]");
              const sel = window.getSelection();
              if (m && (!sel || sel.isCollapsed)) {
                const r = m.getBoundingClientRect();
                setTool({ mode: "edit", id: m.dataset.hl!, x: r.left + r.width / 2, y: r.top });
              }
            }}
          >
            {text.chapters.map((c, ci) => (
              <section key={c.id} aria-labelledby={`h-${c.id}`}>
                <h2 id={`h-${c.id}`} data-chapter={c.id} data-first={c.blocks[0]?.id} className={`h-display mb-4 text-[1.45em] leading-tight [break-after:avoid] ${ci ? "mt-10" : ""}`}>
                  {c.title}
                </h2>
                {c.blocks.map(renderBlock)}
              </section>
            ))}
            <p className="mt-10 border-t border-line pt-4 text-[0.8em] text-muted [break-inside:avoid]">
              {t({ ru: "Конец текста.", uz: "Matn tugadi." })} {progress?.seconds ? t({ ru: `Вы читали ${fmtDuration(progress.seconds, "ru")}.`, uz: `Siz ${fmtDuration(progress.seconds, "uz")} o'qidingiz.` }) : ""}
            </p>
          </article>
        </div>

        {panel && (
          <>
            <button type="button" className="absolute inset-0 z-10 bg-black/30 lg:hidden" aria-label={t({ ru: "Закрыть панель", uz: "Panelni yopish" })} onClick={() => setPanel(null)} />
            <aside className="absolute inset-x-0 bottom-0 z-20 flex max-h-[75%] flex-col rounded-t-card border-t border-line bg-surface shadow-xl lg:static lg:inset-auto lg:max-h-none lg:w-[360px] lg:flex-none lg:rounded-none lg:border-l lg:border-t-0 lg:shadow-none" aria-label={panelTitle[panel]}>
              <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
                <h2 className="text-[15px] font-bold">{panelTitle[panel]}</h2>
                <button type="button" className={iconBtn(false)} onClick={() => setPanel(null)} aria-label={t({ ru: "Закрыть", uz: "Yopish" })}>
                  <I.Close size={18} />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                {(panel === "toc" || panel === "notes") && (
                  <div className="mb-3 sm:hidden">
                    <Segmented
                      value={panel}
                      onChange={(v) => setPanel(v)}
                      label={panelTitle[panel]}
                      options={[
                        { value: "toc", label: t({ ru: "Оглавление", uz: "Mundarija" }) },
                        { value: "notes", label: t({ ru: `Заметки${notes.length + marks.length ? ` (${notes.length + marks.length})` : ""}`, uz: `Eslatmalar${notes.length + marks.length ? ` (${notes.length + marks.length})` : ""}` }) },
                      ]}
                    />
                  </div>
                )}
                {panel === "toc" && (
                  <ol className="flex flex-col">
                    {text.chapters.map((c, i) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => {
                            goTo(c.id);
                            if (narrow) setPanel(null);
                          }}
                          aria-current={chapter?.id === c.id ? "true" : undefined}
                          className={`flex min-h-11 w-full items-center gap-3 rounded-btn px-3 py-2 text-left text-[14.5px] ${chapter?.id === c.id ? "bg-pri-soft font-bold text-pri-text" : "hover:bg-surface-2"}`}
                        >
                          <span className="w-5 flex-none text-right text-[12.5px] tabular-nums text-muted">{i + 1}</span>
                          {c.title}
                        </button>
                      </li>
                    ))}
                  </ol>
                )}

                {panel === "search" && (
                  <div>
                    <input
                      type="search"
                      autoFocus
                      value={query}
                      onChange={(e) => setQuery(e.target.value.slice(0, 60))}
                      className="field mb-3"
                      placeholder={t({ ru: "Слово или фраза", uz: "So'z yoki ibora" })}
                      aria-label={panelTitle.search}
                    />
                    {query.trim().length >= 2 && (
                      <div className="mb-2 text-[12.5px] font-semibold text-muted">
                        {hits.length ? t({ ru: `Найдено: ${hits.length}`, uz: `Topildi: ${hits.length}` }) : t({ ru: "Ничего не найдено", uz: "Hech narsa topilmadi" })}
                      </div>
                    )}
                    <ul className="flex flex-col gap-1">
                      {hits.map((h, i) => (
                        <li key={`${h.pid}-${h.start}-${i}`}>
                          <button
                            type="button"
                            onClick={() => {
                              goTo(h.pid, true);
                              if (narrow) setPanel(null);
                            }}
                            className="w-full rounded-btn px-3 py-2 text-left text-[13.5px] leading-snug hover:bg-surface-2"
                          >
                            <span className="mb-0.5 block text-[11.5px] font-bold uppercase tracking-wide text-muted">{h.chapter}</span>
                            {h.before}
                            <mark className="rounded-[3px] bg-warn-soft px-0.5 text-ink">{h.match}</mark>
                            {h.after}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {panel === "notes" && (
                  <div className="flex flex-col gap-4">
                    <section>
                      <h3 className="mb-1.5 px-1 text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Закладки", uz: "Xatcho'plar" })}</h3>
                      {marks.length ? (
                        <ul className="flex flex-col gap-1">
                          {marks.map((b) => (
                            <li key={b.id} className="flex items-start gap-1">
                              <button type="button" onClick={() => { goTo(b.pid, true); if (narrow) setPanel(null); }} className="min-w-0 flex-1 rounded-btn px-3 py-2 text-left text-[13.5px] hover:bg-surface-2">
                                <span className="block text-[11.5px] font-bold text-muted">{chapterOf(b.pid)?.title}</span>
                                <span className="line-clamp-2">{b.label}</span>
                              </button>
                              <button type="button" onClick={() => lib.coll.bookmarks.remove(b.id)} className={iconBtn(false)} aria-label={t({ ru: "Удалить закладку", uz: "Xatcho'pni o'chirish" })}>
                                <I.Trash size={16} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="px-1 text-[13.5px] text-muted">{t({ ru: "Нажмите на значок закладки вверху, чтобы запомнить место.", uz: "Joyni eslab qolish uchun yuqoridagi xatcho'p belgisini bosing." })}</p>
                      )}
                    </section>
                    <section>
                      <h3 className="mb-1.5 px-1 text-[12.5px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Выделения и заметки", uz: "Belgilar va eslatmalar" })}</h3>
                      {notes.length ? (
                        <ul className="flex flex-col gap-1">
                          {[...notes].sort((a, b) => (blockIndex.get(a.pid) ?? 0) - (blockIndex.get(b.pid) ?? 0) || a.start - b.start).map((n) => (
                            <li key={n.id} className="flex items-start gap-1">
                              <button type="button" onClick={() => { goTo(n.pid, true); if (narrow) setPanel(null); }} className="min-w-0 flex-1 rounded-btn px-3 py-2 text-left text-[13.5px] hover:bg-surface-2">
                                <span className="flex items-start gap-2">
                                  <span className={`mt-1.5 h-2.5 w-2.5 flex-none rounded-full ${HL_DOT[n.color]}`} aria-hidden="true" />
                                  <span className="min-w-0">
                                    <span className="line-clamp-3">{n.text}</span>
                                    {n.note && <span className="mt-1 block text-[12.5px] text-ink-2">{n.note}</span>}
                                  </span>
                                </span>
                              </button>
                              <button type="button" onClick={() => openNote(n.id)} className={iconBtn(false)} aria-label={t({ ru: "Заметка", uz: "Eslatma" })}>
                                <I.Pencil size={16} />
                              </button>
                              <button type="button" onClick={() => lib.coll.notes.remove(n.id)} className={iconBtn(false)} aria-label={t({ ru: "Удалить выделение", uz: "Belgini o'chirish" })}>
                                <I.Trash size={16} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="px-1 text-[13.5px] text-muted">{t({ ru: "Выделите текст, чтобы отметить его цветом или добавить заметку.", uz: "Rang bilan belgilash yoki eslatma qo'shish uchun matnni belgilang." })}</p>
                      )}
                    </section>
                    <Link href={`${base}/app/library/my?tab=notes`} className="btn btn-sec self-start text-[13.5px]">
                      {t({ ru: "Все заметки и экспорт", uz: "Barcha eslatmalar va eksport" })}
                    </Link>
                  </div>
                )}

                {panel === "settings" && (
                  <div className="flex flex-col gap-5 px-1">
                    <div>
                      <div className="mb-2 text-[13px] font-bold text-ink-2">{t({ ru: "Размер текста", uz: "Matn o'lchami" })}</div>
                      <div className="flex items-center gap-3">
                        <button type="button" className="btn btn-sec !min-h-10 !px-3" onClick={() => setSettings({ ...st, size: Math.max(0, st.size - 1) })} disabled={st.size <= 0} aria-label={t({ ru: "Меньше", uz: "Kichikroq" })}>
                          <span className="text-[13px] font-bold">A</span>
                        </button>
                        <div className="flex-1 text-center text-[14px] font-bold tabular-nums">{fontSize}px</div>
                        <button type="button" className="btn btn-sec !min-h-10 !px-3" onClick={() => setSettings({ ...st, size: Math.min(4, st.size + 1) })} disabled={st.size >= 4} aria-label={t({ ru: "Больше", uz: "Kattaroq" })}>
                          <span className="text-[19px] font-bold">A</span>
                        </button>
                      </div>
                    </div>
                    <div>
                      <div className="mb-2 text-[13px] font-bold text-ink-2">{t({ ru: "Межстрочный интервал", uz: "Qatorlar oralig'i" })}</div>
                      <Segmented
                        value={String(st.lh) as "0" | "1" | "2"}
                        onChange={(v) => setSettings({ ...st, lh: Number(v) })}
                        label={t({ ru: "Интервал", uz: "Oraliq" })}
                        options={[
                          { value: "0", label: t({ ru: "Узкий", uz: "Zich" }) },
                          { value: "1", label: t({ ru: "Обычный", uz: "Oddiy" }) },
                          { value: "2", label: t({ ru: "Широкий", uz: "Keng" }) },
                        ]}
                      />
                    </div>
                    <div>
                      <div className="mb-2 text-[13px] font-bold text-ink-2">{t({ ru: "Режим", uz: "Rejim" })}</div>
                      <Segmented
                        value={st.flow}
                        onChange={(v) => {
                          setSettings({ ...st, flow: v });
                        }}
                        label={t({ ru: "Режим", uz: "Rejim" })}
                        options={[
                          { value: "scroll", label: t({ ru: "Прокрутка", uz: "Aylantirish" }) },
                          { value: "pages", label: t({ ru: "Страницы", uz: "Sahifalar" }) },
                        ]}
                      />
                    </div>
                    <div>
                      <div className="mb-2 text-[13px] font-bold text-ink-2">{t({ ru: "Шрифт", uz: "Shrift" })}</div>
                      <Segmented
                        value={st.font}
                        onChange={(v) => setSettings({ ...st, font: v })}
                        label={t({ ru: "Шрифт", uz: "Shrift" })}
                        options={[
                          { value: "body", label: t({ ru: "Основной", uz: "Asosiy" }) },
                          { value: "head", label: t({ ru: "Как в заголовках", uz: "Sarlavhadagidek" }) },
                        ]}
                      />
                    </div>
                    <p className="text-[12.5px] text-muted">{t({ ru: "Настройки сохраняются на этом устройстве. Клавиши: стрелки — листать, / — поиск, Esc — закрыть панель.", uz: "Sozlamalar shu qurilmada saqlanadi. Tugmalar: strelkalar — varaqlash, / — qidiruv, Esc — panelni yopish." })}</p>
                  </div>
                )}
              </div>
            </aside>
          </>
        )}
      </div>

      <footer className="flex h-14 flex-none items-center gap-3 border-t border-line bg-surface px-3 sm:px-5">
        {paged && (
          <button type="button" onClick={() => turn(-1)} disabled={page <= 0} className={`${iconBtn(false)} disabled:opacity-40`} aria-label={t({ ru: "Предыдущая страница", uz: "Oldingi sahifa" })}>
            <I.ChevronLeft size={20} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center justify-between gap-2 text-[12px] font-semibold tabular-nums text-muted">
            <span>{paged ? t({ ru: `Стр. ${page + 1} из ${pages}`, uz: `${pages} dan ${page + 1}-sahifa` }) : t({ ru: `Прочитано ${shownPct}%`, uz: `${shownPct}% o'qildi` })}</span>
            <span>{progress?.seconds ? fmtDuration(progress.seconds, lang) : progress?.started ? t({ ru: `начато ${fmtDay(lang, progress.started, true)}`, uz: `${fmtDay(lang, progress.started, true)} boshlangan` }) : ""}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            <div className="h-full rounded-full bg-pri transition-[width]" style={{ width: `${paged ? ((page + 1) / pages) * 100 : shownPct}%` }} />
          </div>
        </div>
        {paged && (
          <button type="button" onClick={() => turn(1)} disabled={page >= pages - 1} className={`${iconBtn(false)} disabled:opacity-40`} aria-label={t({ ru: "Следующая страница", uz: "Keyingi sahifa" })}>
            <I.ChevronRight size={20} />
          </button>
        )}
      </footer>

      {tool && (
        <div
          className={`z-[55] flex items-center gap-1 rounded-btn border border-line bg-surface p-1.5 shadow-xl ${narrow ? "fixed inset-x-3 bottom-[68px] justify-center" : "fixed"}`}
          style={toolStyle}
          role="toolbar"
          aria-label={t({ ru: "Выделение", uz: "Belgilash" })}
          onMouseDown={(e) => e.preventDefault()}
        >
          {HL_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => addHighlight(c)}
              className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-2 ${editing?.color === c ? "ring-2 ring-ink" : ""}`}
              aria-label={t(HL_LABEL[c])}
              title={t(HL_LABEL[c])}
            >
              <span className={`h-6 w-6 rounded-full border border-line-2 ${HL_CLASS[c]}`} />
            </button>
          ))}
          <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />
          <button type="button" onClick={() => addHighlight(editing?.color ?? "yellow", true)} className="flex h-10 items-center gap-1.5 rounded-btn px-2.5 text-[13.5px] font-bold hover:bg-surface-2">
            <I.Pencil size={16} />
            {t({ ru: "Заметка", uz: "Eslatma" })}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                lib.coll.notes.remove(editing.id);
                setTool(null);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-btn text-bad hover:bg-surface-2"
              aria-label={t({ ru: "Удалить выделение", uz: "Belgini o'chirish" })}
            >
              <I.Trash size={16} />
            </button>
          )}
          <button type="button" onClick={() => setTool(null)} className="flex h-10 w-10 items-center justify-center rounded-btn text-muted hover:bg-surface-2" aria-label={t({ ru: "Закрыть", uz: "Yopish" })}>
            <I.Close size={16} />
          </button>
        </div>
      )}

      <Sheet
        open={!!noteFor}
        onClose={() => setNoteFor(null)}
        title={t({ ru: "Заметка к выделению", uz: "Belgiga eslatma" })}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setNoteFor(null)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button
              type="button"
              className="btn btn-pri"
              onClick={() => {
                if (noteFor) lib.coll.notes.update(noteFor, { note: noteText.trim() || undefined });
                setNoteFor(null);
              }}
            >
              {t({ ru: "Сохранить", uz: "Saqlash" })}
            </button>
          </>
        }
      >
        {noteFor && <blockquote className="mb-3 border-l-[3px] border-pri pl-3 text-[14px] text-ink-2">{notes.find((n) => n.id === noteFor)?.text}</blockquote>}
        <textarea value={noteText} onChange={(e) => setNoteText(e.target.value.slice(0, 1000))} rows={5} className="field" placeholder={t({ ru: "Ваша мысль, вопрос к учителю, пример для эссе…", uz: "Fikringiz, o'qituvchiga savol, esse uchun misol…" })} />
      </Sheet>
    </div>
  );
}
