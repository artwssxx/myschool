"use client";

import { useT } from "@/components/school/SchoolProvider";
import CopyDeck from "./CopyDeck";
import { PracticeSession } from "./Study";

/** Учить колоду по ссылке прямо в браузере: круг по карточкам, ничего не сохраняется. */
export default function SharedStudy({ title, cards, backHref, readyId, today }: { title: string; cards: { front: string; back: string }[]; backHref: string; readyId?: string; today: string }) {
  const t = useT();
  return (
    <PracticeSession
      cards={cards.map((c, i) => ({ id: `s${i}`, ...c }))}
      title={title}
      backHref={backHref}
      backLabel={t({ ru: "К колоде", uz: "To'plamga" })}
      onCopy={<CopyDeck title={title} cards={cards} readyId={readyId} today={today} className="btn btn-sec" />}
    />
  );
}
