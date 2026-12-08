"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay } from "@/lib/i18n";
import { LANG_LABEL } from "@/lib/library/labels";
import { fold } from "@/lib/library/search";
import type { Suggestion } from "@/lib/library/types";
import { SubjectChip, useFlash } from "../bits";
import { useLib } from "../LibraryProvider";
import { deskHref } from "./common";

// Проверка: заявки учеников «купите книгу» и материалы учителей для электронной полки.
// Одобренный материал сразу появляется в каталоге (подборка «Материалы школы»); отказ — только с комментарием.

export type ReviewTab = "pending" | "decided";

export function Review({ tab }: { tab: ReviewTab }) {
  const { base } = useSchool();
  const t = useT();
  const lib = useLib();
  const [flashNode, flash] = useFlash();
  const pending = lib.suggestions.filter((s) => s.status === "pending").sort((a, b) => a.created.localeCompare(b.created));
  const decided = lib.suggestions.filter((s) => s.status !== "pending").sort((a, b) => (b.decided ?? "").localeCompare(a.decided ?? ""));
  const list = tab === "pending" ? pending : decided;
  const uploads = list.filter((s) => s.kind === "upload");
  const suggests = list.filter((s) => s.kind === "suggest");

  return (
    <>
      {flashNode}
      <nav className="mb-5 flex flex-wrap gap-2" aria-label={t({ ru: "Проверка", uz: "Tekshirish" })}>
        {(
          [
            ["pending", t({ ru: "Ждут решения", uz: "Qaror kutmoqda" }), pending.length],
            ["decided", t({ ru: "Рассмотренные", uz: "Ko'rib chiqilgan" }), decided.length],
          ] as [ReviewTab, string, number][]
        ).map(([k, label, n]) => (
          <Link
            key={k}
            href={deskHref(base, `/review${k === "pending" ? "" : "?tab=decided"}`)}
            aria-current={tab === k ? "page" : undefined}
            className={`flex min-h-10 items-center gap-1.5 rounded-chip border px-3.5 text-[14px] font-bold ${tab === k ? "border-ink bg-ink text-surface" : "border-line-2 bg-surface text-ink-2 hover:border-ink"}`}
          >
            {label} <span className={`text-[12.5px] tabular-nums ${tab === k ? "opacity-80" : "text-muted"}`}>{n}</span>
          </Link>
        ))}
      </nav>

      {list.length === 0 ? (
        <div className="card card-pad flex items-center gap-2 text-[15px] text-muted">
          <I.CheckCircle size={19} />
          {tab === "pending" ? t({ ru: "Всё рассмотрено.", uz: "Hammasi ko'rib chiqildi." }) : t({ ru: "Пока ничего не рассматривали.", uz: "Hali hech narsa ko'rib chiqilmagan." })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
          <Column title={t({ ru: "Материалы учителей", uz: "O'qituvchilar materiallari" })} hint={t({ ru: "Файлы для электронной полки: конспекты, рабочие листы. Проверьте авторские права — сканы изданных учебников не публикуем.", uz: "Elektron javon uchun fayllar: konspektlar, ish varaqlari. Mualliflik huquqini tekshiring — nashr qilingan darsliklar skanlari joylanmaydi." })} items={uploads} flash={flash} />
          <Column title={t({ ru: "Заявки учеников", uz: "O'quvchilar takliflari" })} hint={t({ ru: "Что купить в фонд. Одобренная заявка попадает в план закупки; ученик видит ваш ответ.", uz: "Fondga nima sotib olish kerak. Ma'qullangan taklif xarid rejasiga tushadi; o'quvchi javobingizni ko'radi." })} items={suggests} flash={flash} />
        </div>
      )}
    </>
  );
}

function Column({ title, hint, items, flash }: { title: string; hint: string; items: Suggestion[]; flash: (m: string, tone?: "good" | "bad" | "warn") => void }) {
  return (
    <section className="min-w-0">
      <h2 className="text-[17px] font-bold">
        {title} <span className="text-[14px] font-semibold text-muted">{items.length}</span>
      </h2>
      <p className="mb-3 text-[13px] text-muted">{hint}</p>
      <div className="flex flex-col gap-3">
        {items.map((s) => (
          <Item key={s.id} s={s} flash={flash} />
        ))}
      </div>
    </section>
  );
}

function Item({ s, flash }: { s: Suggestion; flash: (m: string, tone?: "good" | "bad" | "warn") => void }) {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const [comment, setComment] = useState("");
  const [tried, setTried] = useState(false);
  const from = s.classId ? lib.seed.classes.find((c) => c.id === s.classId) : undefined;
  const same = lib.suggestions.filter((x) => x.id !== s.id && x.kind === "suggest" && fold(x.title) === fold(s.title)).length;
  const inFund = s.kind === "suggest" ? lib.editions.find((e) => fold(e.title) === fold(s.title)) : undefined;

  const decide = (status: "approved" | "rejected") => {
    setTried(true);
    if (status === "rejected" && comment.trim().length < 5) return;
    lib.act.decide(s.id, status, comment);
    flash(
      status === "approved"
        ? s.kind === "upload"
          ? t({ ru: "Материал опубликован в каталоге", uz: "Material katalogda e'lon qilindi" })
          : t({ ru: "Заявка одобрена — ученик увидит ответ", uz: "Taklif ma'qullandi — o'quvchi javobni ko'radi" })
        : t({ ru: "Отклонено, комментарий отправлен", uz: "Rad etildi, izoh yuborildi" }),
      status === "approved" ? "good" : "warn",
    );
  };

  return (
    <article className="card card-pad">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15.5px] font-bold leading-snug">{s.title}</h3>
          <div className="mt-0.5 text-[12.5px] text-muted">
            {s.author ? `${s.author} · ` : ""}
            {s.fromName}
            {s.fromRole === "teacher" ? t({ ru: ", учитель", uz: ", o'qituvchi" }) : from ? `, ${t(from.name)}` : ""} · {fmtDay(lang, s.created, true)}
          </div>
        </div>
        {s.status !== "pending" && (
          <span className={`chip flex-none ${s.status === "approved" ? "bg-good-soft text-good" : "bg-bad-soft text-bad"}`}>{s.status === "approved" ? t({ ru: "Одобрено", uz: "Ma'qullandi" }) : t({ ru: "Отклонено", uz: "Rad etildi" })}</span>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px]">
        {s.fileName && (
          <span className="chip bg-surface-2 font-mono text-ink-2">
            <I.FileText size={13} />
            {s.fileName}
          </span>
        )}
        {s.lang && <span className="chip bg-surface-2 text-ink-2">{t(LANG_LABEL[s.lang])}</span>}
        {s.subjectId && <SubjectChip id={s.subjectId} />}
        {same > 0 && <span className="chip bg-pri-soft text-pri-text">{t({ ru: `ещё просили: ${same}`, uz: `yana so'raganlar: ${same}` })}</span>}
        {inFund && (
          <Link href={deskHref(base, `/books/${inFund.id}`)} className="chip bg-warn-soft text-warn">
            {t({ ru: "уже есть в фонде", uz: "fondda bor" })}
          </Link>
        )}
      </div>
      {s.note && <p className="mt-2 text-[14px] text-ink-2">{s.note}</p>}
      {s.link && (
        <a href={s.link} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 inline-flex items-center gap-1 break-all text-[13px] font-semibold text-pri-text underline">
          <I.External size={13} />
          {s.link.replace(/^https?:\/\//, "").slice(0, 60)}
        </a>
      )}

      {s.status === "pending" ? (
        <div className="mt-3 border-t border-line pt-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-bold">{t({ ru: "Комментарий автору", uz: "Muallifga izoh" })}</span>
            <textarea className="field" rows={2} value={comment} onChange={(e) => setComment(e.target.value.slice(0, 400))} placeholder={s.kind === "upload" ? t({ ru: "Например: опубликовал в подборке «Материалы школы»", uz: "Masalan: «Maktab materiallari» to'plamida e'lon qildim" }) : t({ ru: "Например: закажем в январе", uz: "Masalan: yanvarda buyurtma qilamiz" })} />
          </label>
          {tried && comment.trim().length < 5 && <p className="mt-1 text-[13px] font-semibold text-bad">{t({ ru: "При отказе объясните причину — автор её увидит", uz: "Rad etsangiz, sababini tushuntiring — muallif uni ko'radi" })}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn btn-pri" onClick={() => decide("approved")} disabled={!lib.ready}>
              <I.Check size={16} />
              {s.kind === "upload" ? t({ ru: "Опубликовать", uz: "E'lon qilish" }) : t({ ru: "Одобрить", uz: "Ma'qullash" })}
            </button>
            <button type="button" className="btn btn-sec" onClick={() => decide("rejected")} disabled={!lib.ready}>
              {t({ ru: "Отклонить", uz: "Rad etish" })}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 border-t border-line pt-3 text-[13.5px]">
          {s.comment && (
            <p>
              <span className="font-bold">{t({ ru: "Ответ", uz: "Javob" })}:</span> {s.comment}
            </p>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
            {s.decided && <span>{fmtDay(lang, s.decided, true)}</span>}
            {s.editionId && lib.edition(s.editionId) && (
              <Link href={deskHref(base, `/books/${s.editionId}`)} className="font-semibold text-pri-text underline">
                {t({ ru: "Открыть в фонде", uz: "Fondda ochish" })}
              </Link>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
