"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { demoId, useDemoState } from "@/lib/demo-store";
import { dayKey, deckCounts, type DeckCounts, type Limits } from "@/lib/flashcards/srs";
import { logAnswer } from "@/lib/flashcards/stats";
import { DEFAULT_SETTINGS, FLASH_KEYS, type CardState, type Deck, type FlashSeed, type FlashSettings, type StudyLog } from "@/lib/flashcards/types";

export type { FlashSeed };


/** Текущее время: на сервере и при гидрации — серверное, затем раз в 30 секунд из браузера. */
export function useNow(serverNow: number, every = 30_000): number {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), every);
    return () => window.clearInterval(id);
  }, [every]);
  return now;
}

/** Колоды, прогресс, настройки и журнал карточек из демо-хранилища (ключи flash.*). */
export function useFlash(seed: FlashSeed) {
  const [own, setOwn, ready] = useDemoState<Deck[]>(FLASH_KEYS.decks, []);
  const [hidden, setHidden] = useDemoState<Record<string, true>>(FLASH_KEYS.hidden, {});
  const [progress, setProgress] = useDemoState<Record<string, CardState>>(FLASH_KEYS.progress, seed.progress);
  const [settings, setSettings] = useDemoState<FlashSettings>(FLASH_KEYS.settings, DEFAULT_SETTINGS);
  const [log, setLog] = useDemoState<StudyLog>(FLASH_KEYS.log, seed.log);

  const decks = useMemo(() => [...own, ...seed.ready.filter((d) => !hidden[d.id])], [own, seed.ready, hidden]);
  const find = useCallback((id: string) => own.find((d) => d.id === id) ?? seed.ready.find((d) => d.id === id) ?? null, [own, seed.ready]);

  const limitsFor = useCallback(
    (deckId: string, now: number): Limits => {
      const day = log[dayKey(now)]?.decks[deckId];
      return { newLeft: Math.max(0, settings.newPerDay - (day?.n ?? 0)), reviewLeft: Math.max(0, settings.reviewsPerDay - (day?.r ?? 0)) };
    },
    [log, settings],
  );
  const countsFor = useCallback((deck: Deck, now: number): DeckCounts => deckCounts(deck.cards, progress, now, limitsFor(deck.id, now)), [progress, limitsFor]);

  const saveDeck = useCallback(
    (deck: Deck) => setOwn((list) => (list.some((d) => d.id === deck.id) ? list.map((d) => (d.id === deck.id ? deck : d)) : [deck, ...list])),
    [setOwn],
  );
  const createDeck = useCallback(
    (d: Omit<Deck, "id" | "createdAt"> & { id?: string }, today: string): Deck => {
      const deck: Deck = { ...d, id: d.id ?? demoId("deck"), createdAt: today };
      saveDeck(deck);
      return deck;
    },
    [saveDeck],
  );
  /** Своя колода удаляется, готовая — скрывается (вернуть можно в настройках). */
  const removeDeck = useCallback(
    (id: string) => {
      if (seed.ready.some((d) => d.id === id)) setHidden((h) => ({ ...h, [id]: true }));
      else setOwn((list) => list.filter((d) => d.id !== id));
    },
    [seed.ready, setHidden, setOwn],
  );
  const record = useCallback(
    (deckId: string, cardId: string, next: CardState, wasNew: boolean, ms: number, now: number) => {
      setProgress((p) => ({ ...p, [cardId]: next }));
      setLog((l) => logAnswer(l, dayKey(now), deckId, wasNew, ms));
    },
    [setProgress, setLog],
  );

  return { own, decks, hidden, setHidden, find, progress, settings, setSettings, log, limitsFor, countsFor, saveDeck, createDeck, removeDeck, record, ready };
}

/** Новый id карточки. */
export function cardId(): string {
  return demoId("card");
}
