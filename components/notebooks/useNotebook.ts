"use client";

import { useCallback, useMemo } from "react";
import { useDemoState } from "@/lib/demo-store";
import { NB_KEYS, type ChatMsg, type NbSource, type Notebook, type StudioItem } from "@/lib/notebooks/types";

/** Тетрадь из демо-хранилища: своя или предмета (auto — с сервера) + добавленные источники, чат и «Студия». */
export function useNotebook(id: string, autoNb: Notebook | null) {
  const [own, setOwn, ready] = useDemoState<Notebook[]>(NB_KEYS.notebooks, []);
  const [extra, setExtra] = useDemoState<Record<string, NbSource[]>>(NB_KEYS.sources, {});
  const [off, setOff] = useDemoState<Record<string, true>>(NB_KEYS.off, {});
  const [chats, setChats] = useDemoState<Record<string, ChatMsg[]>>(NB_KEYS.chat, {});
  const [studio, setStudio] = useDemoState<Record<string, StudioItem[]>>(NB_KEYS.studio, {});

  const nb = autoNb ?? own.find((n) => n.id === id) ?? null;
  const added = useMemo(() => extra[id] ?? [], [extra, id]);
  const sources = useMemo(() => (nb ? [...nb.sources, ...added] : []), [nb, added]);
  const selected = useMemo(() => sources.filter((s) => !off[s.id]), [sources, off]);

  const toggle = useCallback(
    (sid: string, on?: boolean) =>
      setOff((o) => {
        const isOff = !!o[sid];
        const want = on ?? isOff;
        if (want) {
          const { [sid]: _drop, ...rest } = o;
          return rest;
        }
        return { ...o, [sid]: true };
      }),
    [setOff],
  );
  const setAll = useCallback(
    (on: boolean) =>
      setOff((o) => {
        const next = { ...o };
        for (const s of sources) {
          if (on) delete next[s.id];
          else next[s.id] = true;
        }
        return next;
      }),
    [setOff, sources],
  );
  const addSource = useCallback((s: NbSource) => setExtra((e) => ({ ...e, [id]: [...(e[id] ?? []), s] })), [setExtra, id]);
  const removeSource = useCallback((sid: string) => setExtra((e) => ({ ...e, [id]: (e[id] ?? []).filter((s) => s.id !== sid) })), [setExtra, id]);
  const pushChat = useCallback((m: ChatMsg) => setChats((c) => ({ ...c, [id]: [...(c[id] ?? []), m].slice(-60) })), [setChats, id]);
  const clearChat = useCallback(() => setChats((c) => ({ ...c, [id]: [] })), [setChats, id]);
  const addStudio = useCallback((it: StudioItem) => setStudio((s) => ({ ...s, [id]: [it, ...(s[id] ?? [])].slice(0, 20) })), [setStudio, id]);
  const removeStudio = useCallback((sid: string) => setStudio((s) => ({ ...s, [id]: (s[id] ?? []).filter((x) => x.id !== sid) })), [setStudio, id]);
  const removeNotebook = useCallback(() => {
    setOwn((list) => list.filter((n) => n.id !== id));
    setExtra((e) => {
      const { [id]: _drop, ...rest } = e;
      return rest;
    });
  }, [setOwn, setExtra, id]);
  const rename = useCallback((title: string) => setOwn((list) => list.map((n) => (n.id === id ? { ...n, title } : n))), [setOwn, id]);

  return {
    ready,
    nb,
    sources,
    added,
    selected,
    off,
    toggle,
    setAll,
    addSource,
    removeSource,
    chat: chats[id] ?? [],
    pushChat,
    clearChat,
    studio: studio[id] ?? [],
    addStudio,
    removeStudio,
    removeNotebook,
    rename,
  };
}

export type NotebookStore = ReturnType<typeof useNotebook>;

/** Запрос к ИИ конспектов. */
export async function askNotebook(body: unknown): Promise<{ mode: "ai" | "rules"; chat?: { text: string; cites: number[] }; studio?: import("@/lib/notebooks/types").StudioResult } | { error: string }> {
  try {
    const res = await fetch("/api/notebooks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (res.status === 429) return { error: "rate" };
    if (!res.ok) return { error: "server" };
    return await res.json();
  } catch {
    return { error: "network" };
  }
}
