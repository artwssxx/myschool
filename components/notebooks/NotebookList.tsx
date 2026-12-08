"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/flashcards/Dialogs";
import Sheet from "@/components/flashcards/Sheet";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { PageTitle, SubjectIcon } from "@/components/ui";
import type { Subject } from "@/lib/data/helpers";
import { demoId, useDemoState } from "@/lib/demo-store";
import { fmtDay, plural } from "@/lib/i18n";
import { NB_KEYS, type NbSource, type Notebook } from "@/lib/notebooks/types";

export function sourcesLabel(lang: "ru" | "uz", n: number): string {
  return lang === "ru" ? `${n} ${plural(n, "источник", "источника", "источников")}` : `${n} ta manba`;
}

/** Список тетрадей: по предметам (собирает школа) и свои. */
export default function NotebookList({ auto, subjects, today }: { auto: Notebook[]; subjects: Subject[]; today: string }) {
  const t = useT();
  const { lang, base } = useSchool();
  const router = useRouter();
  const [own, setOwn, ready] = useDemoState<Notebook[]>(NB_KEYS.notebooks, []);
  const [extra] = useDemoState<Record<string, NbSource[]>>(NB_KEYS.sources, {});
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const path = `${base}/app/notebooks`;
  const subjectOf = (id?: string) => subjects.find((s) => s.id === id);

  const create = () => {
    const nb: Notebook = { id: demoId("nb"), title: title.trim() || t({ ru: "Новая тетрадь", uz: "Yangi daftar" }), subjectId: subjectId || undefined, auto: false, sources: [], createdAt: today };
    setOwn((list) => [nb, ...list]);
    setOpen(false);
    router.push(`${path}/${nb.id}?tab=sources`);
  };

  const tile = (nb: Notebook) => {
    const s = subjectOf(nb.subjectId);
    const n = nb.sources.length + (extra[nb.id]?.length ?? 0);
    const last = nb.sources.filter((x) => x.kind === "lesson").map((x) => x.date ?? "").sort().pop();
    return (
      <li key={nb.id}>
        <Link href={`${path}/${nb.id}`} className="card flex h-full items-center gap-3 p-4 transition-colors hover:bg-surface-2">
          {s ? (
            <SubjectIcon subject={s} size={40} />
          ) : (
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-chip bg-pri-soft text-pri-text">
              <I.Notebook size={20} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15.5px] font-bold text-ink">{nb.title}</div>
            <div className="mt-0.5 text-[13px] text-muted">
              {sourcesLabel(lang, n)}
              {last && ` · ${t({ ru: "урок", uz: "dars" })} ${fmtDay(lang, last, true)}`}
            </div>
          </div>
          <span className="flex-none text-muted">
            <I.ChevronRight size={18} />
          </span>
        </Link>
      </li>
    );
  };

  return (
    <>
      <PageTitle
        actions={
          <button type="button" className="btn btn-pri" onClick={() => setOpen(true)}>
            <I.Plus size={18} />
            {t({ ru: "Новая тетрадь", uz: "Yangi daftar" })}
          </button>
        }
      >
        {t({ ru: "Конспекты", uz: "Konspektlar" })}
      </PageTitle>
      <p className="-mt-2 mb-5 max-w-[70ch] text-[14.5px] text-ink-2">
        {t({
          ru: "Задавайте вопросы по материалам уроков и своим заметкам, делайте краткий конспект, тест, карточки и план ответа. Ответы — только по источникам, со ссылками на них.",
          uz: "Dars materiallari va o'z yozuvlaringiz bo'yicha savol bering, qisqa konspekt, test, kartochkalar va javob rejasini tuzing. Javoblar faqat manbalar asosida, havolalar bilan.",
        })}
      </p>

      <section className="mb-7">
        <h2 className="mb-2 px-1 text-[16px] font-bold text-ink">{t({ ru: "Мои тетради", uz: "Mening daftarlarim" })}</h2>
        {own.length ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{own.map(tile)}</ul>
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="card flex w-full items-center gap-3 border-dashed p-4 text-left text-[14.5px] text-muted hover:bg-surface-2" disabled={!ready}>
            <I.Plus size={20} />
            {t({ ru: "Создайте тетрадь для своей темы: добавьте заметки, ссылки и уроки разных предметов.", uz: "O'z mavzungiz uchun daftar yarating: yozuvlar, havolalar va turli fanlar darslarini qo'shing." })}
          </button>
        )}
      </section>

      <section>
        <h2 className="mb-2 px-1 text-[16px] font-bold text-ink">{t({ ru: "По предметам", uz: "Fanlar bo'yicha" })}</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{auto.map(tile)}</ul>
        <p className="mt-3 px-1 text-[12.5px] text-muted">
          {t({ ru: "Тетради предметов собираются сами: материалы пройденных уроков, домашние задания и ближайшие контрольные.", uz: "Fan daftarlari o'zi yig'iladi: o'tilgan darslar materiallari, uy vazifalari va yaqin nazorat ishlari." })}
        </p>
      </section>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t({ ru: "Новая тетрадь", uz: "Yangi daftar" })}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
            <button type="button" className="btn btn-pri" onClick={create}>
              {t({ ru: "Создать", uz: "Yaratish" })}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label={t({ ru: "Название", uz: "Nomi" })}>
            <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder={t({ ru: "Например: подготовка к олимпиаде", uz: "Masalan: olimpiadaga tayyorgarlik" })} />
          </Field>
          <Field label={t({ ru: "Предмет (необязательно)", uz: "Fan (ixtiyoriy)" })}>
            <select className="field" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">{t({ ru: "Без предмета", uz: "Fansiz" })}</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {t(s.name)}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Sheet>
    </>
  );
}
