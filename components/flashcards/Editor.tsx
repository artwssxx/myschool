"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { MAX_CARDS, parseCards } from "@/lib/flashcards/import";
import type { Deck, FlashSeed } from "@/lib/flashcards/types";
import { demoId } from "@/lib/demo-store";
import { Field } from "./Dialogs";
import { NotFoundDeck } from "./Study";
import { cardId, useFlash } from "./useFlash";

type Row = { id: string; front: string; back: string };
const blank = (): Row => ({ id: cardId(), front: "", back: "" });

/** Редактор колоды: название, описание, карточки. Новая колода — deckId = null. */
export default function Editor({ seed, deckId }: { seed: FlashSeed; deckId: string | null }) {
  const t = useT();
  const { base } = useSchool();
  const router = useRouter();
  const flash = useFlash(seed);
  const deck = deckId ? flash.find(deckId) : null;
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tried, setTried] = useState(false);
  const [newId] = useState(() => demoId("deck"));

  useEffect(() => {
    if (loaded || !flash.ready) return;
    if (deck) {
      setTitle(deck.title);
      setDescription(deck.description ?? "");
      setRows(deck.cards.length ? deck.cards.map((c) => ({ ...c })) : [blank(), blank(), blank()]);
    } else setRows([blank(), blank(), blank()]);
    setLoaded(true);
  }, [flash.ready, deck, loaded]);

  if (deckId && !deck) return <NotFoundDeck ready={flash.ready} />;
  if (deck?.source === "ready")
    return (
      <div className="card card-pad flex flex-col items-start gap-3">
        <p className="text-[15px] text-ink-2">{t({ ru: "Готовую колоду собирает школа, её нельзя менять. Сделайте копию на странице колоды.", uz: "Tayyor to'plamni maktab yig'adi, uni o'zgartirib bo'lmaydi. To'plam sahifasida nusxa oling." })}</p>
        <Link href={`${base}/app/flashcards/${deck.id}`} className="btn btn-sec">
          {t({ ru: "К колоде", uz: "To'plamga" })}
        </Link>
      </div>
    );

  const filled = rows.filter((r) => r.front.trim() || r.back.trim());
  const incomplete = (r: Row) => !!(r.front.trim() || r.back.trim()) && !(r.front.trim() && r.back.trim());
  const problems: string[] = [];
  if (!title.trim()) problems.push(t({ ru: "Введите название.", uz: "Nomni kiriting." }));
  if (!filled.some((r) => r.front.trim() && r.back.trim())) problems.push(t({ ru: "Добавьте хотя бы одну карточку.", uz: "Kamida bitta kartochka qo'shing." }));
  if (filled.some(incomplete)) problems.push(t({ ru: "Заполните обе стороны или удалите карточку.", uz: "Ikkala tomonni to'ldiring yoki kartochkani o'chiring." }));
  if (filled.length > MAX_CARDS) problems.push(t({ ru: `В колоде не больше ${MAX_CARDS} карточек.`, uz: `To'plamda ${MAX_CARDS} tadan ortiq kartochka bo'lmaydi.` }));

  const set = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const move = (i: number, d: -1 | 1) =>
    setRows((rs) => {
      const j = i + d;
      if (j < 0 || j >= rs.length) return rs;
      const out = [...rs];
      [out[i], out[j]] = [out[j], out[i]];
      return out;
    });
  const onPaste = (i: number, e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const text = e.clipboardData.getData("text");
    if (!/[\n\t]/.test(text)) return;
    const parsed = parseCards(text);
    if (!parsed.cards.length) return;
    e.preventDefault();
    const add = parsed.cards.map((c) => ({ id: cardId(), ...c }));
    setRows((rs) => {
      const cur = rs[i];
      const replace = !cur.front.trim() && !cur.back.trim();
      return [...rs.slice(0, replace ? i : i + 1), ...add, ...rs.slice(i + 1)];
    });
  };

  const save = (study: boolean) => {
    setTried(true);
    if (problems.length) return;
    const cards = filled.map((r) => ({ id: r.id, front: r.front.trim(), back: r.back.trim() }));
    const next: Deck = deck
      ? { ...deck, title: title.trim(), description: description.trim() || undefined, cards }
      : { id: newId, title: title.trim(), description: description.trim() || undefined, source: "own", cards, createdAt: seed.today };
    flash.saveDeck(next);
    router.push(`${base}/app/flashcards/${next.id}${study ? "/study" : ""}`);
  };

  const back = deck ? `${base}/app/flashcards/${deck.id}` : `${base}/app/flashcards`;
  if (!loaded) return <div className="card min-h-[240px]" />;
  return (
    <div className="mx-auto max-w-[860px]">
      <Link href={back} className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ArrowLeft size={17} />
        {deck ? t({ ru: "К колоде", uz: "To'plamga" }) : t({ ru: "Все колоды", uz: "Barcha to'plamlar" })}
      </Link>
      <h1 className="h-display mb-5 text-[28px] sm:text-[34px]">{deck ? t({ ru: "Редактировать карточки", uz: "Kartochkalarni tahrirlash" }) : t({ ru: "Новая колода", uz: "Yangi to'plam" })}</h1>

      <div className="card card-pad mb-4 flex flex-col gap-4">
        <Field label={t({ ru: "Название", uz: "Nomi" })}>
          <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder={t({ ru: "Например: Физика — формулы", uz: "Masalan: Fizika — formulalar" })} />
        </Field>
        <Field label={t({ ru: "Описание (необязательно)", uz: "Tavsif (ixtiyoriy)" })}>
          <input className="field" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} />
        </Field>
      </div>

      <p className="mb-3 flex items-start gap-2 px-1 text-[13px] text-muted">
        <span className="mt-0.5 flex-none">
          <I.Info size={14} />
        </span>
        {t({
          ru: "Вставьте строки «термин, табуляция, определение» — получится много карточек сразу. Неизменённые карточки сохраняют прогресс.",
          uz: "«atama, tabulyatsiya, ta'rif» qatorlarini qo'ying — birdaniga ko'p kartochka hosil bo'ladi. O'zgartirilmagan kartochkalar natijasini saqlaydi.",
        })}
      </p>

      <ol className="flex flex-col gap-3">
        {rows.map((r, i) => {
          const bad = tried && incomplete(r);
          return (
            <li key={r.id} className={`card p-4 ${bad ? "ring-2 ring-bad" : ""}`}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-muted">{t({ ru: `Карточка ${i + 1}`, uz: `${i + 1}-kartochka` })}</span>
                <div className="flex items-center gap-1">
                  <button type="button" className="flex h-10 w-10 items-center justify-center rounded-btn text-muted hover:bg-surface-2 disabled:opacity-30" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t({ ru: "Выше", uz: "Yuqoriga" })}>
                    <I.ChevronDown size={18} className="rotate-180" />
                  </button>
                  <button type="button" className="flex h-10 w-10 items-center justify-center rounded-btn text-muted hover:bg-surface-2 disabled:opacity-30" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={t({ ru: "Ниже", uz: "Pastga" })}>
                    <I.ChevronDown size={18} />
                  </button>
                  <button type="button" className="flex h-10 w-10 items-center justify-center rounded-btn text-muted hover:bg-bad-soft hover:text-bad" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} aria-label={t({ ru: `Удалить карточку ${i + 1}`, uz: `${i + 1}-kartochkani o'chirish` })}>
                    <I.Trash size={17} />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <textarea
                  className="field min-h-[64px] resize-y"
                  value={r.front}
                  onChange={(e) => set(i, { front: e.target.value })}
                  onPaste={(e) => onPaste(i, e)}
                  placeholder={t({ ru: "Термин или вопрос", uz: "Atama yoki savol" })}
                  aria-label={t({ ru: `Карточка ${i + 1}: термин`, uz: `${i + 1}-kartochka: atama` })}
                  maxLength={1000}
                />
                <textarea
                  className="field min-h-[64px] resize-y"
                  value={r.back}
                  onChange={(e) => set(i, { back: e.target.value })}
                  placeholder={t({ ru: "Определение или ответ", uz: "Ta'rif yoki javob" })}
                  aria-label={t({ ru: `Карточка ${i + 1}: определение`, uz: `${i + 1}-kartochka: ta'rif` })}
                  maxLength={1000}
                />
              </div>
            </li>
          );
        })}
      </ol>
      <button type="button" className="btn btn-sec mt-3 w-full" onClick={() => setRows((rs) => [...rs, blank()])}>
        <I.Plus size={18} />
        {t({ ru: "Добавить карточку", uz: "Kartochka qo'shish" })}
      </button>

      {tried && problems.length > 0 && (
        <ul className="mt-4 flex flex-col gap-1 rounded-field bg-bad-soft px-4 py-3 text-[13.5px] font-semibold text-bad" role="alert">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-10 -mx-1 mt-4 flex flex-wrap justify-end gap-2 bg-bg/95 px-1 py-3 backdrop-blur-sm lg:bottom-0">
        <Link href={back} className="btn btn-ghost">
          {t({ ru: "Отмена", uz: "Bekor qilish" })}
        </Link>
        <button type="button" className="btn btn-sec" onClick={() => save(true)}>
          {deck ? t({ ru: "Сохранить и учить", uz: "Saqlash va o'rganish" }) : t({ ru: "Создать и учить", uz: "Yaratish va o'rganish" })}
        </button>
        <button type="button" className="btn btn-pri" onClick={() => save(false)}>
          {deck ? t({ ru: "Сохранить", uz: "Saqlash" }) : t({ ru: "Создать", uz: "Yaratish" })}
        </button>
      </div>
    </div>
  );
}
