"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay, type L } from "@/lib/i18n";
import { loanState, overdueDays } from "@/lib/library/logic";
import type { Loan, Reader } from "@/lib/library/types";
import { useLib } from "../LibraryProvider";

// Общие мелочи рабочего места библиотекаря.

export function deskHref(base: string, path = "") {
  return `${base}/library${path}`;
}

/** Ссылка на читателя в «Выдаче». */
export function ReaderLink({ reader, className = "" }: { reader?: Reader; className?: string }) {
  const { base } = useSchool();
  const t = useT();
  if (!reader) return <span className="text-muted">—</span>;
  return (
    <Link href={deskHref(base, `/circulation?reader=${reader.id}`)} className={`min-w-0 hover:underline ${className}`}>
      <span className="font-semibold">{reader.name}</span>
      <span className="text-muted">, {t(reader.className)}</span>
    </Link>
  );
}

/** Срок выдачи: «до 12 дек», «просрочено 5 дн.». */
export function LoanDue({ loan }: { loan: Loan }) {
  const { lang } = useSchool();
  const t = useT();
  const { today } = useLib();
  const st = loanState(loan, today);
  if (st === "lost") return <span className="chip bg-bad-soft text-bad">{t({ ru: "Утеряна", uz: "Yo'qolgan" })}</span>;
  if (st === "returned") return <span className="text-[13px] text-muted">{t({ ru: `сдана ${fmtDay(lang, loan.returned!, true)}`, uz: `${fmtDay(lang, loan.returned!, true)} topshirildi` })}</span>;
  if (st === "overdue") {
    const d = overdueDays(loan, today);
    return <span className="chip bg-bad-soft text-bad">{t({ ru: `просрочено ${d} дн.`, uz: `${d} kun kechikdi` })}</span>;
  }
  return <span className={`chip ${st === "dueSoon" ? "bg-warn-soft text-warn" : "bg-surface-2 text-ink-2"}`}>{t({ ru: `до ${fmtDay(lang, loan.due, true)}`, uz: `${fmtDay(lang, loan.due, true)}gacha` })}</span>;
}

/** Плитка с числом для обзора. */
export function Tile({ label, value, tone = "ink", href, hint, icon: Icon }: { label: string; value: React.ReactNode; tone?: "ink" | "good" | "warn" | "bad" | "pri"; href?: string; hint?: string; icon?: (p: { size?: number }) => React.ReactNode }) {
  const color = { ink: "text-ink", pri: "text-pri-text", good: "text-good", warn: "text-warn", bad: "text-bad" }[tone];
  const body = (
    <>
      <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-muted">
        <span>{label}</span>
        {Icon && <Icon size={17} />}
      </div>
      <div className={`h-display mt-1 text-[32px] tabular-nums leading-none ${color}`}>{value}</div>
      {hint && <div className="mt-1.5 text-[12.5px] text-muted">{hint}</div>}
    </>
  );
  return href ? (
    <Link href={href} className="card card-pad block transition-colors hover:border-line-2">
      {body}
    </Link>
  ) : (
    <div className="card card-pad">{body}</div>
  );
}

export function Section({ title, icon: Icon, href, more, children, className = "" }: { title: string; icon?: (p: { size?: number }) => React.ReactNode; href?: string; more?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card card-pad min-w-0 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-bold">
          {Icon && (
            <span className="text-muted">
              <Icon size={17} />
            </span>
          )}
          {title}
        </h2>
        {href && (
          <Link href={href} className="flex flex-none items-center gap-0.5 text-[13px] font-semibold text-muted hover:text-ink">
            {more}
            <I.ChevronRight size={15} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export const ISSUE_ERROR: Record<"noCopy" | "lost" | "writtenOff" | "onLoan" | "readingRoom" | "noFreeCopy", L> = {
  noCopy: { ru: "Экземпляра с таким номером нет в фонде", uz: "Bunday raqamli nusxa fondda yo'q" },
  lost: { ru: "Экземпляр отмечен как утерянный", uz: "Nusxa yo'qolgan deb belgilangan" },
  writtenOff: { ru: "Экземпляр списан", uz: "Nusxa hisobdan chiqarilgan" },
  onLoan: { ru: "Экземпляр сейчас на руках — сначала примите его", uz: "Nusxa hozir qo'lda — avval uni qabul qiling" },
  readingRoom: { ru: "Только для читального зала — на дом не выдаётся", uz: "Faqat o'quv zali uchun — uyga berilmaydi" },
  noFreeCopy: { ru: "Нет свободного экземпляра", uz: "Bo'sh nusxa yo'q" },
};
