"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { demoId, useDemoState } from "@/lib/demo-store";
import { FLASH_KEYS, type Deck } from "@/lib/flashcards/types";

/**
 * «Копировать к себе» на публичной странице колоды. Готовая колода школы просто возвращается
 * в список (если была скрыта); своя — копируется в колоды ученика этого устройства.
 */
export default function CopyDeck({ title, cards, readyId, today, className = "btn btn-pri" }: { title: string; cards: { front: string; back: string }[]; readyId?: string; today: string; className?: string }) {
  const t = useT();
  const { base } = useSchool();
  const router = useRouter();
  const [, setDecks] = useDemoState<Deck[]>(FLASH_KEYS.decks, []);
  const [, setHidden] = useDemoState<Record<string, true>>(FLASH_KEYS.hidden, {});
  const [busy, setBusy] = useState(false);
  const copy = () => {
    setBusy(true);
    if (readyId) {
      setHidden((h) => {
        const { [readyId]: _drop, ...rest } = h;
        return rest;
      });
      router.push(`${base}/app/flashcards/${readyId}`);
      return;
    }
    const deck: Deck = { id: demoId("deck"), title, source: "copied", createdAt: today, cards: cards.map((c) => ({ id: demoId("card"), front: c.front, back: c.back })) };
    setDecks((list) => [deck, ...list]);
    router.push(`${base}/app/flashcards/${deck.id}`);
  };
  return (
    <button type="button" className={className} onClick={copy} disabled={busy}>
      <I.Copy size={17} />
      {t({ ru: "Копировать к себе", uz: "O'zimga nusxalash" })}
    </button>
  );
}
