"use client";

import { createContext, useCallback, useContext, useMemo, useRef } from "react";
import { demoId, useDemoCollection, useDemoState } from "@/lib/demo-store";
import { LIB_KEYS } from "@/lib/library/keys";
import {
  availabilityMap,
  canIssue,
  canRenew,
  dueDateFor,
  expandCopies,
  invId,
  isOpen,
  nextInv,
  NO_AVAIL,
  placeHold,
  promoteQueue,
  type Avail,
  type IssueCheck,
  type RenewCheck,
} from "@/lib/library/logic";
import type { LibSeed } from "@/lib/library/seed";
import type { Bookmark, Copy, CopyStatus, Edition, Highlight, Hold, Loan, Progress, ProgressMap, Reader, ReadingList, ShelfMap, ShelfState, Suggestion } from "@/lib/library/types";

// Состояние библиотеки в браузере: демо-данные с сервера + правки из демо-хранилища (lib.*).
// Один и тот же провайдер у ученика и библиотекаря — действия одного видны другому.

type Coll<T extends { id: string }> = ReturnType<typeof useDemoCollection<T>>;

export interface Lib {
  seed: LibSeed;
  ready: boolean;
  today: string;
  editions: Edition[];
  /** Издания, видимые ученику (без скрытых). */
  visible: Edition[];
  edition: (id: string) => Edition | undefined;
  copies: Copy[];
  loans: Loan[];
  holds: Hold[];
  lists: ReadingList[];
  suggestions: Suggestion[];
  notes: Highlight[];
  bookmarks: Bookmark[];
  shelf: ShelfMap;
  progress: ProgressMap;
  searchLog: Record<string, { n: number; last: string }>;
  avail: (editionId: string) => Avail;
  reader: (id: string) => Reader | undefined;
  subject: (id: string) => LibSeed["subjects"][number] | undefined;
  subjectNames: (id: string) => string[];
  coll: { editions: Coll<Edition>; copies: Coll<Copy>; loans: Coll<Loan>; holds: Coll<Hold>; lists: Coll<ReadingList>; suggestions: Coll<Suggestion>; notes: Coll<Highlight>; bookmarks: Coll<Bookmark> };
  act: Actions;
}

export interface Actions {
  issue: (copyId: string, readerId: string, due?: string) => IssueCheck & { loan?: Loan };
  returnLoan: (loanId: string) => void;
  renew: (loanId: string, by: "student" | "librarian") => RenewCheck;
  hold: (editionId: string, readerId: string) => ReturnType<typeof placeHold>;
  cancelHold: (holdId: string) => void;
  issueHold: (holdId: string) => (IssueCheck & { loan?: Loan }) | { ok: false; reason: "noFreeCopy" };
  markLost: (loanId: string) => void;
  remind: (loanId: string, via: "telegram" | "curator") => void;
  setCopyStatus: (copyId: string, status: CopyStatus, note?: string) => void;
  addCopies: (editionId: string, n: number) => string[];
  saveEdition: (id: string, patch: Partial<Edition>) => void;
  addEdition: (e: Omit<Edition, "id" | "cover" | "added"> & Partial<Pick<Edition, "cover">>, copies: number) => Edition;
  saveList: (l: ReadingList) => void;
  removeList: (id: string) => void;
  suggest: (s: Omit<Suggestion, "id" | "created" | "status">) => void;
  decide: (id: string, status: "approved" | "rejected", comment: string) => void;
  logSearch: (q: string) => void;
  setShelf: (editionId: string, state: ShelfState | null) => void;
  saveProgress: (editionId: string, patch: Partial<Progress>) => void;
  /** Добавить время чтения (секунды). */
  tickReading: (editionId: string, seconds: number) => void;
}

const Ctx = createContext<Lib | null>(null);

const COVERS = ["#1f3a6d", "#7c2d12", "#14532d", "#4c1d95", "#831843", "#0c4a6e", "#713f12", "#134e4a"];

export function LibraryProvider({ seed, children }: { seed: LibSeed; children: React.ReactNode }) {
  const today = seed.today;
  const editions = useDemoCollection<Edition>(LIB_KEYS.editions, seed.editions);
  const seedCopies = useMemo(() => seed.editions.flatMap((e) => expandCopies(e, seed.prefix)), [seed.editions, seed.prefix]);
  const copies = useDemoCollection<Copy>(LIB_KEYS.copies, seedCopies);
  const loans = useDemoCollection<Loan>(LIB_KEYS.loans, seed.loans);
  const holds = useDemoCollection<Hold>(LIB_KEYS.holds, seed.holds);
  const lists = useDemoCollection<ReadingList>(LIB_KEYS.lists, seed.lists);
  const suggestions = useDemoCollection<Suggestion>(LIB_KEYS.suggestions, seed.suggestions);
  const notes = useDemoCollection<Highlight>(LIB_KEYS.notes, seed.reading.notes);
  const emptyMarks = useMemo<Bookmark[]>(() => [], []);
  const bookmarks = useDemoCollection<Bookmark>(LIB_KEYS.bookmarks, emptyMarks);
  const [shelf, setShelfMap] = useDemoState<ShelfMap>(LIB_KEYS.shelf, seed.reading.shelf);
  const [progress, setProgressMap] = useDemoState<ProgressMap>(LIB_KEYS.progress, seed.reading.progress);
  const [searchLog, setSearchLog] = useDemoState<Record<string, { n: number; last: string }>>(LIB_KEYS.searches, {});

  const edMap = useMemo(() => new Map(editions.items.map((e) => [e.id, e])), [editions.items]);
  const availMap = useMemo(() => availabilityMap(copies.items, loans.items, holds.items, today), [copies.items, loans.items, holds.items, today]);
  const readerMap = useMemo(() => new Map(seed.readers.map((r) => [r.id, r])), [seed.readers]);
  const subjMap = useMemo(() => new Map(seed.subjects.map((s) => [s.id, s])), [seed.subjects]);

  const promote = useCallback(
    (editionId: string, state: { copies: Copy[]; loans: Loan[]; holds: Hold[] }) => {
      for (const p of promoteQueue(editionId, state, today)) holds.update(p.id, p.patch);
    },
    [holds, today],
  );

  // Несколько добавлений подряд (импорт CSV) в одном такте видят ещё старый список экземпляров —
  // поэтому следующий инвентарный номер и цвет обложки держим в счётчиках.
  const invNext = useRef(0);
  const coverNext = useRef(0);
  const takeInv = (n: number) => {
    const from = Math.max(nextInv(copies.items, seed.prefix), invNext.current);
    invNext.current = from + n;
    return from;
  };
  const takeCover = () => COVERS[(editions.items.length + coverNext.current++) % COVERS.length];

  const act = useMemo<Actions>(() => {
    const issue: Actions["issue"] = (copyId, readerId, due) => {
      const state = { copies: copies.items, loans: loans.items, holds: holds.items, editions: editions.items };
      const check = canIssue(copyId, readerId, state, today);
      if (!check.ok) return check;
      const copy = copies.items.find((c) => c.id === copyId)!;
      const e = edMap.get(copy.editionId);
      const loan: Loan = { id: demoId("ln"), copyId, editionId: copy.editionId, readerId, issued: today, due: due ?? dueDateFor(e?.type ?? "fiction", today, e?.readingRoom), renewals: 0, holdId: check.holdId };
      loans.add(loan);
      if (check.holdId) holds.update(check.holdId, { status: "fulfilled", closed: today });
      return { ...check, loan };
    };
    return {
      issue,
      returnLoan: (loanId) => {
        const l = loans.items.find((x) => x.id === loanId);
        if (!l || !isOpen(l)) return;
        loans.update(loanId, { returned: today });
        promote(l.editionId, { copies: copies.items, loans: loans.items.map((x) => (x.id === loanId ? { ...x, returned: today } : x)), holds: holds.items });
      },
      renew: (loanId, by) => {
        const l = loans.items.find((x) => x.id === loanId);
        if (!l) return { ok: false, reason: "closed" };
        const r = canRenew(l, holds.items, today, by);
        if (r.ok) loans.update(loanId, { due: r.due, renewals: l.renewals + 1 });
        return r;
      },
      hold: (editionId, readerId) => {
        const e = edMap.get(editionId);
        const r = placeHold(e ?? { id: editionId }, readerId, { copies: copies.items, loans: loans.items, holds: holds.items }, today, demoId("hd"));
        if (r.ok) holds.add(r.hold);
        return r;
      },
      cancelHold: (holdId) => {
        const h = holds.items.find((x) => x.id === holdId);
        if (!h) return;
        holds.update(holdId, { status: "cancelled", closed: today });
        promote(h.editionId, { copies: copies.items, loans: loans.items, holds: holds.items.map((x) => (x.id === holdId ? { ...x, status: "cancelled" as const } : x)) });
      },
      issueHold: (holdId) => {
        const h = holds.items.find((x) => x.id === holdId);
        if (!h) return { ok: false, reason: "noFreeCopy" };
        const busy = new Set(loans.items.filter(isOpen).map((l) => l.copyId));
        const copy = copies.items.find((c) => c.editionId === h.editionId && c.status === "ok" && !busy.has(c.id));
        if (!copy) return { ok: false, reason: "noFreeCopy" };
        return issue(copy.id, h.readerId);
      },
      markLost: (loanId) => {
        const l = loans.items.find((x) => x.id === loanId);
        if (!l) return;
        loans.update(loanId, { lost: today });
        copies.update(l.copyId, { status: "lost", changed: today, note: "Утерян читателем" });
      },
      remind: (loanId, via) => loans.update(loanId, { reminded: today, remindedVia: via }),
      setCopyStatus: (copyId, status, note) => {
        const c = copies.items.find((x) => x.id === copyId);
        if (!c) return;
        copies.update(copyId, { status, changed: today, note });
        promote(c.editionId, { copies: copies.items.map((x) => (x.id === copyId ? { ...x, status } : x)), loans: loans.items, holds: holds.items });
      },
      addCopies: (editionId, n) => {
        let next = takeInv(n);
        const ids: string[] = [];
        const added: Copy[] = [];
        for (let i = 0; i < n; i++) {
          const c: Copy = { id: invId(seed.prefix, next++), editionId, status: "ok", acquired: Number(today.slice(0, 4)), changed: today };
          copies.add(c);
          added.push(c);
          ids.push(c.id);
        }
        promote(editionId, { copies: [...copies.items, ...added], loans: loans.items, holds: holds.items });
        return ids;
      },
      saveEdition: (id, patch) => editions.update(id, patch),
      addEdition: (draft, n) => {
        const id = demoId("e");
        const e: Edition = { ...draft, id, cover: draft.cover ?? takeCover(), added: today };
        editions.add(e);
        if (n > 0) {
          let next = takeInv(n);
          for (let i = 0; i < n; i++) copies.add({ id: invId(seed.prefix, next++), editionId: id, status: "ok", acquired: Number(today.slice(0, 4)), changed: today });
        }
        return e;
      },
      saveList: (l) => (lists.items.some((x) => x.id === l.id) ? lists.update(l.id, l) : lists.add(l)),
      removeList: (id) => lists.remove(id),
      suggest: (s) => suggestions.add({ ...s, id: demoId("sg"), created: today, status: "pending" }),
      decide: (id, status, comment) => {
        const s = suggestions.items.find((x) => x.id === id);
        if (!s) return;
        let editionId: string | undefined;
        if (status === "approved" && s.kind === "upload") {
          const e: Edition = {
            id: demoId("e"),
            title: s.title,
            authors: [s.fromName],
            year: Number(today.slice(0, 4)),
            publisher: seed.schoolName,
            isbn: "",
            lang: s.lang ?? "uz",
            type: "electronic",
            subjectIds: s.subjectId ? [s.subjectId] : [],
            grades: [],
            topics: [],
            about: { ru: s.note, uz: s.note },
            shelf: "",
            cover: takeCover(),
            added: today,
            fileName: s.fileName,
            collections: ["school-materials"],
          };
          editions.add(e);
          editionId = e.id;
        }
        suggestions.update(id, { status, comment: comment.trim() || undefined, decided: today, editionId });
      },
      logSearch: (q) => {
        const k = q.trim().slice(0, 80);
        if (k.length < 3) return;
        setSearchLog((m) => ({ ...m, [k]: { n: (m[k]?.n ?? 0) + 1, last: today } }));
      },
      setShelf: (editionId, state) =>
        setShelfMap((m) => {
          const next = { ...m };
          if (state) next[editionId] = { state, at: today };
          else delete next[editionId];
          return next;
        }),
      saveProgress: (editionId, patch) =>
        setProgressMap((m) => {
          const prev = m[editionId] ?? { pos: "", pct: 0, seconds: 0, started: today, last: today };
          return { ...m, [editionId]: { ...prev, ...patch, last: today } };
        }),
      tickReading: (editionId, seconds) =>
        setProgressMap((m) => {
          const prev = m[editionId] ?? { pos: "", pct: 0, seconds: 0, started: today, last: today };
          return { ...m, [editionId]: { ...prev, seconds: prev.seconds + seconds, last: today } };
        }),
    };
  }, [copies, loans, holds, editions, lists, suggestions, edMap, promote, today, seed.prefix, seed.schoolName, setSearchLog, setShelfMap, setProgressMap]);

  const value = useMemo<Lib>(
    () => ({
      seed,
      ready: loans.ready,
      today,
      editions: editions.items,
      visible: editions.items.filter((e) => !e.hidden),
      edition: (id) => edMap.get(id),
      copies: copies.items,
      loans: loans.items,
      holds: holds.items,
      lists: lists.items,
      suggestions: suggestions.items,
      notes: notes.items,
      bookmarks: bookmarks.items,
      shelf,
      progress,
      searchLog,
      avail: (id) => availMap.get(id) ?? NO_AVAIL,
      reader: (id) => readerMap.get(id),
      subject: (id) => subjMap.get(id),
      subjectNames: (id) => {
        const s = subjMap.get(id);
        return s ? [s.name.ru, s.name.uz] : [];
      },
      coll: { editions, copies, loans, holds, lists, suggestions, notes, bookmarks },
      act,
    }),
    [seed, today, editions, copies, loans, holds, lists, suggestions, notes, bookmarks, shelf, progress, searchLog, edMap, availMap, readerMap, subjMap, act],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLib(): Lib {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLib outside LibraryProvider");
  return v;
}
