"use client";

import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay } from "@/lib/i18n";
import { BOOK_LANGS, LANG_LABEL } from "@/lib/library/labels";
import { fold } from "@/lib/library/search";
import type { BookLang } from "@/lib/library/types";
import { useFlash } from "../bits";
import { useLib } from "../LibraryProvider";
import { bookHref } from "./BookTile";

// «Предложить книгу»: ученик просит библиотеку купить книгу; решение и комментарий библиотекаря видны здесь же.

export function SuggestBook({ initialTitle }: { initialTitle: string }) {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const [flashNode, flash] = useFlash();
  const me = lib.seed.me;
  const [title, setTitle] = useState(initialTitle);
  const [author, setAuthor] = useState("");
  const [bookLang, setBookLang] = useState<BookLang | "">("");
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [tried, setTried] = useState(false);

  const mine = lib.suggestions.filter((s) => s.fromId === me.readerId).sort((a, b) => b.created.localeCompare(a.created));
  const tf = fold(title);
  const existing = tf.length >= 4 ? lib.visible.filter((e) => fold(e.title).includes(tf) || (tf.length >= 6 && tf.includes(fold(e.title)))).slice(0, 3) : [];
  const titleOk = title.trim().length >= 2;
  const linkOk = !link.trim() || /^https?:\/\/\S+\.\S+/.test(link.trim());
  const pendingCount = mine.filter((s) => s.status === "pending").length;
  const limit = pendingCount >= 5;

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    setTried(true);
    if (!titleOk || !linkOk || limit) return;
    lib.act.suggest({
      kind: "suggest",
      fromId: me.readerId,
      fromName: me.name,
      fromRole: "student",
      classId: me.classId,
      title: title.trim(),
      author: author.trim() || undefined,
      note: note.trim(),
      link: link.trim() || undefined,
      lang: bookLang || undefined,
    });
    setTitle("");
    setAuthor("");
    setNote("");
    setLink("");
    setBookLang("");
    setTried(false);
    flash(t({ ru: "Предложение отправлено библиотекарю", uz: "Taklif kutubxonachiga yuborildi" }));
  };

  const statusChip = (s: (typeof mine)[number]) =>
    s.status === "approved" ? (
      <span className="chip bg-good-soft text-good">{t({ ru: "Одобрено", uz: "Ma'qullandi" })}</span>
    ) : s.status === "rejected" ? (
      <span className="chip bg-bad-soft text-bad">{t({ ru: "Отклонено", uz: "Rad etildi" })}</span>
    ) : (
      <span className="chip bg-warn-soft text-warn">{t({ ru: "На рассмотрении", uz: "Ko'rib chiqilmoqda" })}</span>
    );

  return (
    <>
      {flashNode}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <form onSubmit={submit} className="card card-pad flex flex-col gap-4" noValidate>
          <div>
            <h2 className="text-[18px] font-bold">{t({ ru: "Какой книги не хватает?", uz: "Qaysi kitob yetishmayapti?" })}</h2>
            <p className="mt-1 text-[14px] text-muted">
              {t({ ru: "Библиотекарь рассмотрит предложение и ответит здесь. Чаще всего покупают книги, которые просят несколько учеников или советуют учителя.", uz: "Kutubxonachi taklifni ko'rib chiqib, shu yerda javob beradi. Ko'pincha bir nechta o'quvchi so'ragan yoki o'qituvchilar tavsiya qilgan kitoblar sotib olinadi." })}
            </p>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13.5px] font-bold">{t({ ru: "Название", uz: "Nomi" })} *</span>
            <input className="field" value={title} onChange={(e) => setTitle(e.target.value.slice(0, 160))} aria-invalid={tried && !titleOk} required />
            {tried && !titleOk && <span className="text-[13px] font-semibold text-bad">{t({ ru: "Напишите название книги", uz: "Kitob nomini yozing" })}</span>}
          </label>
          {existing.length > 0 && (
            <div className="rounded-btn bg-pri-soft p-3 text-[13.5px] text-pri-text">
              <div className="mb-1 font-bold">{t({ ru: "Похожее уже есть в библиотеке:", uz: "Kutubxonada shunga o'xshash bor:" })}</div>
              <ul className="flex flex-col gap-1">
                {existing.map((e) => (
                  <li key={e.id}>
                    <Link href={bookHref(base, e.id)} className="underline">
                      {e.title}
                    </Link>
                    {e.authors.length ? `, ${e.authors.join(", ")}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-[13.5px] font-bold">{t({ ru: "Автор", uz: "Muallif" })}</span>
              <input className="field" value={author} onChange={(e) => setAuthor(e.target.value.slice(0, 120))} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13.5px] font-bold">{t({ ru: "Язык", uz: "Til" })}</span>
              <select className="field" value={bookLang} onChange={(e) => setBookLang(e.target.value as BookLang | "")}>
                <option value="">{t({ ru: "Не важно", uz: "Farqi yo'q" })}</option>
                {BOOK_LANGS.map((l) => (
                  <option key={l} value={l}>
                    {t(LANG_LABEL[l])}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13.5px] font-bold">{t({ ru: "Почему стоит купить", uz: "Nega sotib olish kerak" })}</span>
            <textarea
              className="field"
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 600))}
              placeholder={t({ ru: "Например: нужна для подготовки к олимпиаде, советовал учитель, её читает весь класс", uz: "Masalan: olimpiadaga tayyorlanish uchun kerak, o'qituvchi tavsiya qildi, butun sinf o'qiyapti" })}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13.5px] font-bold">{t({ ru: "Ссылка на книгу (необязательно)", uz: "Kitobga havola (ixtiyoriy)" })}</span>
            <input className="field" type="url" inputMode="url" value={link} onChange={(e) => setLink(e.target.value.slice(0, 300))} placeholder="https://" aria-invalid={tried && !linkOk} />
            {tried && !linkOk && <span className="text-[13px] font-semibold text-bad">{t({ ru: "Ссылка должна начинаться с https://", uz: "Havola https:// bilan boshlanishi kerak" })}</span>}
          </label>
          {limit && <p className="text-[13.5px] font-semibold text-warn">{t({ ru: "У вас уже 5 предложений на рассмотрении — дождитесь ответа.", uz: "Sizda ko'rib chiqilayotgan 5 ta taklif bor — javobni kuting." })}</p>}
          <div>
            <button type="submit" className="btn btn-pri" disabled={!lib.ready || limit}>
              <I.Send size={16} />
              {t({ ru: "Отправить библиотекарю", uz: "Kutubxonachiga yuborish" })}
            </button>
          </div>
        </form>

        <section className="card card-pad" aria-labelledby="my-sg">
          <h2 id="my-sg" className="mb-2 text-[16px] font-bold">
            {t({ ru: "Мои предложения", uz: "Mening takliflarim" })}
          </h2>
          {mine.length ? (
            <ul>
              {mine.map((s) => (
                <li key={s.id} className="border-t border-line py-3 first:border-0 first:pt-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[15px] font-bold leading-snug">{s.title}</div>
                      <div className="text-[12.5px] text-muted">
                        {s.author ? `${s.author} · ` : ""}
                        {fmtDay(lang, s.created)}
                      </div>
                    </div>
                    <div className="flex-none">{statusChip(s)}</div>
                  </div>
                  {s.note && <p className="mt-1 text-[13.5px] text-ink-2">{s.note}</p>}
                  {s.comment && (
                    <div className="mt-2 rounded-btn bg-surface-2 px-3 py-2 text-[13.5px]">
                      <span className="font-bold">{t({ ru: "Библиотекарь", uz: "Kutubxonachi" })}:</span> {s.comment}
                    </div>
                  )}
                  {s.status === "approved" && s.editionId && lib.edition(s.editionId) && (
                    <Link href={bookHref(base, s.editionId)} className="mt-2 inline-flex items-center gap-1 text-[13.5px] font-semibold text-pri-text underline">
                      {t({ ru: "Открыть в каталоге", uz: "Katalogda ochish" })}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14.5px] text-muted">{t({ ru: "Вы ещё ничего не предлагали.", uz: "Siz hali hech narsa taklif qilmagansiz." })}</p>
          )}
        </section>
      </div>
    </>
  );
}
