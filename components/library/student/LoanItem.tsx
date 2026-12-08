"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay, type L } from "@/lib/i18n";
import { canRenew, MAX_RENEWALS, queuePosition } from "@/lib/library/logic";
import type { Hold, Loan } from "@/lib/library/types";
import { DueChip } from "../bits";
import { Cover } from "../Cover";
import { useLib } from "../LibraryProvider";
import { bookHref } from "./BookTile";

// Книга на руках у ученика (со сроком и «Продлить») и бронь (с местом в очереди).

export const RENEW_REASON: Record<"closed" | "overdue" | "limit" | "queue", L> = {
  closed: { ru: "Книга уже сдана", uz: "Kitob allaqachon topshirilgan" },
  overdue: { ru: "Срок прошёл — продлить можно только в библиотеке", uz: "Muddat o'tgan — faqat kutubxonada uzaytirish mumkin" },
  limit: { ru: `Уже продлевали ${MAX_RENEWALS} раза`, uz: `Allaqachon ${MAX_RENEWALS} marta uzaytirilgan` },
  queue: { ru: "На книгу очередь — продлить нельзя", uz: "Kitobga navbat bor — uzaytirib bo'lmaydi" },
};

export function LoanItem({ loan, flash }: { loan: Loan; flash: (m: string, tone?: "good" | "bad" | "warn") => void }) {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const e = lib.edition(loan.editionId);
  if (!e) return null;
  const check = canRenew(loan, lib.holds, lib.today, "student");
  const renew = () => {
    const r = lib.act.renew(loan.id, "student");
    if (r.ok) flash(t({ ru: `Продлено до ${fmtDay(lang, r.due)}`, uz: `${fmtDay(lang, r.due)}gacha uzaytirildi` }));
    else flash(t(RENEW_REASON[r.reason]), "warn");
  };
  return (
    <li className="flex gap-3.5 border-t border-line py-3.5 first:border-0 first:pt-1">
      <Link href={bookHref(base, e.id)} className="flex-none" tabIndex={-1} aria-hidden="true">
        <Cover book={e} size="sm" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={bookHref(base, e.id)} className="line-clamp-2 text-[15px] font-bold leading-snug hover:underline">
          {e.title}
        </Link>
        <div className="truncate text-[13px] text-muted">{e.authors.join(", ")}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-ink-2">
          <span>{t({ ru: `Вернуть до ${fmtDay(lang, loan.due)}`, uz: `${fmtDay(lang, loan.due)}gacha qaytarish` })}</span>
          <DueChip loan={loan} />
        </div>
        <div className="mt-1 text-[12px] text-muted">
          {t({ ru: `Экземпляр ${loan.copyId}`, uz: `Nusxa ${loan.copyId}` })}
          {loan.renewals ? t({ ru: ` · продлевали ${loan.renewals} раз`, uz: ` · ${loan.renewals} marta uzaytirilgan` }) : ""}
        </div>
      </div>
      <div className="flex flex-none flex-col items-end justify-center">
        <button
          type="button"
          onClick={renew}
          disabled={!lib.ready}
          className={`btn btn-sec !min-h-10 !px-3 text-[13.5px] ${check.ok ? "" : "opacity-60"}`}
          title={check.ok ? undefined : t(RENEW_REASON[check.reason])}
          aria-label={t({ ru: `Продлить: ${e.title}`, uz: `Uzaytirish: ${e.title}` })}
        >
          <I.Repeat size={15} />
          <span className="hidden sm:inline">{t({ ru: "Продлить", uz: "Uzaytirish" })}</span>
        </button>
      </div>
    </li>
  );
}

export function HoldItem({ hold, flash }: { hold: Hold; flash: (m: string, tone?: "good" | "bad" | "warn") => void }) {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const e = lib.edition(hold.editionId);
  if (!e) return null;
  const pos = queuePosition(hold, lib.holds, lib.today);
  const ready = hold.status === "ready" && hold.readyUntil && hold.readyUntil >= lib.today;
  return (
    <li className="flex gap-3.5 border-t border-line py-3.5 first:border-0 first:pt-1">
      <Link href={bookHref(base, e.id)} className="flex-none" tabIndex={-1} aria-hidden="true">
        <Cover book={e} size="sm" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={bookHref(base, e.id)} className="line-clamp-2 text-[15px] font-bold leading-snug hover:underline">
          {e.title}
        </Link>
        <div className="truncate text-[13px] text-muted">{e.authors.join(", ")}</div>
        <div className="mt-1.5">
          {ready ? (
            <span className="chip h-auto whitespace-normal bg-good-soft py-1 text-good">
              <I.CheckCircle size={13} />
              {t({ ru: `Ждёт вас до ${fmtDay(lang, hold.readyUntil!)} · полка выдачи`, uz: `${fmtDay(lang, hold.readyUntil!)}gacha sizni kutadi` })}
            </span>
          ) : (
            <span className="chip bg-warn-soft text-warn">
              <I.Users size={13} />
              {t({ ru: `В очереди: ${pos ?? "—"}-й`, uz: `Navbatda: ${pos ?? "—"}-o'rin` })}
            </span>
          )}
        </div>
        <div className="mt-1 text-[12px] text-muted">{t({ ru: `Бронь от ${fmtDay(lang, hold.created)}`, uz: `${fmtDay(lang, hold.created)} dagi bron` })}</div>
      </div>
      <div className="flex flex-none flex-col items-end justify-center">
        <button
          type="button"
          onClick={() => {
            lib.act.cancelHold(hold.id);
            flash(t({ ru: "Бронь отменена", uz: "Bron bekor qilindi" }));
          }}
          className="btn btn-ghost !min-h-10 !px-3 text-[13.5px]"
          aria-label={t({ ru: `Отменить бронь: ${e.title}`, uz: `Bronni bekor qilish: ${e.title}` })}
        >
          <I.Close size={15} />
          <span className="hidden sm:inline">{t({ ru: "Отменить", uz: "Bekor qilish" })}</span>
        </button>
      </div>
    </li>
  );
}
