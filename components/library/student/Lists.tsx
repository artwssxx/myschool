"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay } from "@/lib/i18n";
import { IMPORTANCE_LABEL } from "@/lib/library/labels";
import { isOpen, isRead, listProgress, listsForClass } from "@/lib/library/logic";
import type { ReadingItem, ReadingList } from "@/lib/library/types";
import { AvailLine, Bar, SubjectChip } from "../bits";
import { Cover } from "../Cover";
import { useLib } from "../LibraryProvider";
import { bookHref } from "./BookTile";

// Списки чтения для класса ученика: обязательное и дополнительное, сроки, прогресс «прочитано 3 из 5».

export function StudentLists() {
  const t = useT();
  const lib = useLib();
  const me = lib.seed.me;
  const lists = listsForClass(lib.lists, me.classId);
  const read = (id: string) => isRead(id, { shelf: lib.shelf, progress: lib.progress, loans: lib.loans, readerId: me.readerId });

  if (!lists.length)
    return (
      <div className="card card-pad text-[15px] text-muted">
        {t({ ru: "Для вашего класса пока нет списков чтения. Учителя и библиотекарь добавляют их по четвертям.", uz: "Sinfingiz uchun hozircha o'qish ro'yxatlari yo'q. O'qituvchilar va kutubxonachi ularni choraklar bo'yicha qo'shadi." })}
      </div>
    );

  const total = lists.reduce(
    (acc, l) => {
      const p = listProgress(l, read);
      return { done: acc.done + p.required.done, total: acc.total + p.required.total };
    },
    { done: 0, total: 0 },
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="card card-pad flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Обязательное чтение", uz: "Majburiy o'qish" })}</div>
          <div className="mt-0.5 text-[22px] font-bold">
            {t({ ru: `Прочитано ${total.done} из ${total.total}`, uz: `${total.total} tadan ${total.done} tasi o'qildi` })}
          </div>
          <p className="text-[13.5px] text-muted">
            {t({ ru: "Книга считается прочитанной, если вы сдали её в библиотеку, дочитали онлайн или отметили «Прочитал».", uz: "Kitobni kutubxonaga topshirsangiz, onlayn oxirigacha o'qisangiz yoki «O'qib bo'ldim» deb belgilasangiz, u o'qilgan hisoblanadi." })}
          </p>
        </div>
        <div className="sm:w-64">
          <Bar value={total.total ? (total.done / total.total) * 100 : 0} tone={total.done === total.total ? "good" : "pri"} label={t({ ru: "Прогресс", uz: "Natija" })} />
        </div>
      </div>
      {lists.map((l) => (
        <ListCard key={l.id} list={l} read={read} />
      ))}
    </div>
  );
}

function ListCard({ list, read }: { list: ReadingList; read: (id: string) => boolean }) {
  const t = useT();
  const lib = useLib();
  const p = listProgress(list, read);
  const groups: ReadingItem["importance"][] = ["required", "extra"];
  return (
    <section id={list.id} className="card card-pad scroll-mt-24" aria-labelledby={`${list.id}-h`}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`${list.id}-h`} className="h-display text-[20px] leading-tight">
            {t(list.title)}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
            <span>{list.authorName}</span>
            <span aria-hidden="true">·</span>
            <span>{t({ ru: `${list.quarter}-я четверть`, uz: `${list.quarter}-chorak` })}</span>
            {list.subjectId && <SubjectChip id={list.subjectId} />}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 text-right">
          <span className={`chip ${p.required.done === p.required.total ? "bg-good-soft text-good" : "bg-pri-soft text-pri-text"}`}>
            {t({ ru: `Прочитано ${p.required.done} из ${p.required.total}`, uz: `${p.required.total} tadan ${p.required.done} tasi o'qildi` })}
          </span>
          {p.extra.total > 0 && <span className="text-[12px] text-muted">{t({ ru: `дополнительно: ${p.extra.done} из ${p.extra.total}`, uz: `qo'shimcha: ${p.extra.total} tadan ${p.extra.done}` })}</span>}
        </div>
      </div>
      {list.note && <p className="mb-3 rounded-btn bg-surface-2 px-3 py-2 text-[14px] text-ink-2">{list.note}</p>}
      {groups.map((g) => {
        const items = list.items.filter((i) => i.importance === g);
        if (!items.length) return null;
        return (
          <div key={g} className="mt-2">
            <h3 className="mb-1 text-[12.5px] font-bold uppercase tracking-wider text-muted">{t(IMPORTANCE_LABEL[g])}</h3>
            <ul>
              {items.map((it) => (
                <Item key={it.editionId} item={it} done={read(it.editionId)} />
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

function Item({ item, done }: { item: ReadingItem; done: boolean }) {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const e = lib.edition(item.editionId);
  if (!e) return null;
  const me = lib.seed.me;
  const onHand = lib.loans.some((l) => l.editionId === e.id && l.readerId === me.readerId && isOpen(l));
  const pr = lib.progress[e.id];
  const late = !done && item.due && item.due < lib.today;
  return (
    <li className="flex gap-3 border-t border-line py-3 first:border-0">
      <Link href={bookHref(base, e.id)} className="flex-none" tabIndex={-1} aria-hidden="true">
        <Cover book={e} size="xs" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={bookHref(base, e.id)} className="line-clamp-2 text-[14.5px] font-bold leading-snug hover:underline">
          {e.title}
        </Link>
        <div className="truncate text-[12.5px] text-muted">{e.authors.join(", ")}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12.5px]">
          {done ? (
            <span className="chip bg-good-soft text-good">
              <I.Check size={13} />
              {t({ ru: "Прочитано", uz: "O'qildi" })}
            </span>
          ) : onHand ? (
            <span className="chip bg-pri-soft text-pri-text">{t({ ru: "У вас на руках", uz: "Sizning qo'lingizda" })}</span>
          ) : pr ? (
            <span className="chip bg-pri-soft text-pri-text">{t({ ru: `Читаю, ${pr.pct}%`, uz: `O'qiyapman, ${pr.pct}%` })}</span>
          ) : (
            <AvailLine e={e} compact />
          )}
          {item.due && <span className={late ? "font-semibold text-bad" : "text-muted"}>{t({ ru: `до ${fmtDay(lang, item.due)}`, uz: `${fmtDay(lang, item.due)}gacha` })}</span>}
        </div>
        {item.note && <p className="mt-1 text-[13px] text-ink-2">{item.note}</p>}
      </div>
      {!done && e.textId && (
        <Link href={`${base}/app/library/read/${e.id}`} className="btn btn-sec !min-h-10 flex-none self-center !px-3 text-[13.5px]" aria-label={t({ ru: `Читать онлайн: ${e.title}`, uz: `Onlayn o'qish: ${e.title}` })}>
          <I.BookOpen size={15} />
          <span className="hidden sm:inline">{t({ ru: "Читать", uz: "O'qish" })}</span>
        </Link>
      )}
    </li>
  );
}
