"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { fmtDay } from "@/lib/i18n";
import { isOpen, overdueDays } from "@/lib/library/logic";
import type { Loan } from "@/lib/library/types";
import { replaceQuery, useFlash } from "../bits";
import { useLib } from "../LibraryProvider";
import { deskHref, ReaderLink } from "./common";
import { Select } from "./Fund";

// Должники: просроченные книги по классам. Напомнить ученику в Telegram (или через классного руководителя,
// если Telegram не подключён), принять книгу, отметить утерянной. В демо напоминание — только отметка.

export function Debtors({ initClass, initMin }: { initClass: string; initMin: number }) {
  const { base, lang } = useSchool();
  const t = useT();
  const lib = useLib();
  const [flashNode, flash] = useFlash();
  const [cls, setCls] = useState(initClass);
  const [min, setMin] = useState(initMin);
  const [lostFor, setLostFor] = useState<string | null>(null);

  const late = useMemo(
    () =>
      lib.loans
        .filter((l) => isOpen(l) && overdueDays(l, lib.today) >= Math.max(1, min))
        .filter((l) => !cls || lib.reader(l.readerId)?.classId === cls)
        .sort((a, b) => a.due.localeCompare(b.due)),
    [lib, cls, min],
  );
  const groups = useMemo(() => {
    const m = new Map<string, Loan[]>();
    for (const l of late) {
      const c = lib.reader(l.readerId)?.classId ?? "?";
      m.set(c, [...(m.get(c) ?? []), l]);
    }
    const order = new Map(lib.seed.classes.map((c, i) => [c.id, i]));
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length || (order.get(a[0]) ?? 0) - (order.get(b[0]) ?? 0));
  }, [late, lib]);

  const allOverdue = lib.loans.filter((l) => isOpen(l) && overdueDays(l, lib.today) > 0);
  const readers = new Set(late.map((l) => l.readerId)).size;
  const notReminded = late.filter((l) => l.reminded !== lib.today);

  const remind = (l: Loan) => {
    const r = lib.reader(l.readerId);
    const via = r?.telegram ? "telegram" : "curator";
    lib.act.remind(l.id, via);
    return via;
  };
  const remindMany = (list: Loan[]) => {
    let tg = 0;
    let cur = 0;
    for (const l of list) (remind(l) === "telegram" ? tg++ : cur++);
    flash(t({ ru: `Напоминания: в Telegram ${tg}, через классных руководителей ${cur}`, uz: `Eslatmalar: Telegramda ${tg}, sinf rahbarlari orqali ${cur}` }));
  };

  return (
    <>
      {flashNode}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Select
            label={t({ ru: "Класс", uz: "Sinf" })}
            value={cls}
            onChange={(v) => {
              setCls(v);
              replaceQuery({ class: v });
            }}
            options={[["", t({ ru: "Все классы", uz: "Barcha sinflar" })], ...lib.seed.classes.map((c) => [c.id, t(c.name)] as [string, string])]}
          />
          <Select
            label={t({ ru: "Просрочка", uz: "Kechikish" })}
            value={String(min)}
            onChange={(v) => {
              setMin(Number(v));
              replaceQuery({ min: v === "1" ? "" : v });
            }}
            options={[
              ["1", t({ ru: "Любая просрочка", uz: "Har qanday kechikish" })],
              ["7", t({ ru: "Больше недели", uz: "Bir haftadan ko'p" })],
              ["30", t({ ru: "Больше месяца", uz: "Bir oydan ko'p" })],
            ]}
          />
        </div>
        <div className="text-[13.5px] text-muted sm:flex-1">
          {t({ ru: `Книг: ${late.length} у ${readers} читателей · всего просрочено ${allOverdue.length}`, uz: `Kitoblar: ${late.length}, ${readers} kitobxonda · jami kechikkan ${allOverdue.length}` })}
        </div>
        <button type="button" className="btn btn-pri" disabled={!notReminded.length || !lib.ready} onClick={() => remindMany(notReminded)}>
          <I.Send size={16} />
          {t({ ru: `Напомнить всем (${notReminded.length})`, uz: `Hammaga eslatish (${notReminded.length})` })}
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="card card-pad flex items-center gap-2 text-[15px] text-good">
          <I.CheckCircle size={19} />
          {t({ ru: "Должников нет.", uz: "Qarzdorlar yo'q." })}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map(([classId, list]) => {
            const c = lib.seed.classes.find((x) => x.id === classId);
            const pending = list.filter((l) => l.reminded !== lib.today);
            return (
              <section key={classId} className="card card-pad min-w-0" aria-labelledby={`cl-${classId}`}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 id={`cl-${classId}`} className="text-[17px] font-bold">
                      {c ? t(c.name) : classId} <span className="text-[14px] font-semibold text-muted">{list.length}</span>
                    </h2>
                    {c?.curator && <div className="text-[12.5px] text-muted">{t({ ru: `Классный руководитель: ${c.curator}`, uz: `Sinf rahbari: ${c.curator}` })}</div>}
                  </div>
                  <button type="button" className="btn btn-sec !min-h-10 !px-3 text-[13.5px]" disabled={!pending.length} onClick={() => remindMany(pending)}>
                    <I.Send size={15} />
                    {t({ ru: "Напомнить классу", uz: "Sinfga eslatish" })}
                  </button>
                </div>
                <ul>
                  {list.map((l) => {
                    const e = lib.edition(l.editionId);
                    const r = lib.reader(l.readerId);
                    const d = overdueDays(l, lib.today);
                    const sentToday = l.reminded === lib.today;
                    return (
                      <li key={l.id} className="flex flex-col gap-2 border-t border-line py-3 first:border-0 sm:flex-row sm:items-center">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14.5px]">
                            <ReaderLink reader={r} />
                            <span className={`chip bg-bad-soft text-bad ${d > 30 ? "ring-1 ring-bad" : ""}`}>{t({ ru: `${d} дн.`, uz: `${d} kun` })}</span>
                          </div>
                          <div className="mt-0.5 truncate text-[13px] text-ink-2">
                            <Link href={deskHref(base, `/books/${l.editionId}`)} className="hover:underline">
                              {e?.title}
                            </Link>{" "}
                            · <span className="font-mono">{l.copyId}</span> · {t({ ru: `срок был ${fmtDay(lang, l.due, true)}`, uz: `muddat ${fmtDay(lang, l.due, true)} edi` })}
                          </div>
                          {l.reminded && (
                            <div className="mt-0.5 flex items-center gap-1 text-[12.5px] text-good">
                              <I.Check size={13} />
                              {l.remindedVia === "curator"
                                ? t({ ru: `Напоминание через классного руководителя, ${fmtDay(lang, l.reminded, true)}`, uz: `Sinf rahbari orqali eslatildi, ${fmtDay(lang, l.reminded, true)}` })
                                : t({ ru: `Напоминание отправлено в Telegram, ${fmtDay(lang, l.reminded, true)}`, uz: `Telegramga eslatma yuborildi, ${fmtDay(lang, l.reminded, true)}` })}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5 sm:flex-none">
                          <button
                            type="button"
                            className="btn btn-sec !min-h-10 !px-3 text-[13px]"
                            disabled={sentToday}
                            onClick={() => {
                              const via = remind(l);
                              flash(via === "telegram" ? t({ ru: `Напоминание отправлено в Telegram: ${r?.name}`, uz: `Telegramga eslatma yuborildi: ${r?.name}` }) : t({ ru: `У ${r?.name} нет Telegram — передали классному руководителю`, uz: `${r?.name}da Telegram yo'q — sinf rahbariga yuborildi` }));
                            }}
                          >
                            {r?.telegram ? <I.Telegram size={15} /> : <I.Users size={15} />}
                            {sentToday ? t({ ru: "Отправлено", uz: "Yuborildi" }) : r?.telegram ? t({ ru: "Напомнить", uz: "Eslatish" }) : t({ ru: "Через кл. рук.", uz: "Sinf rahbari orqali" })}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost !min-h-10 !px-3 text-[13px]"
                            onClick={() => {
                              lib.act.returnLoan(l.id);
                              flash(t({ ru: `Принято: ${e?.title}`, uz: `Qabul qilindi: ${e?.title}` }));
                            }}
                          >
                            {t({ ru: "Принять", uz: "Qabul qilish" })}
                          </button>
                          {lostFor === l.id ? (
                            <button
                              type="button"
                              className="btn btn-ghost !min-h-10 !px-3 text-[13px] text-bad"
                              onClick={() => {
                                lib.act.markLost(l.id);
                                setLostFor(null);
                                flash(t({ ru: "Отмечено как утерянная", uz: "Yo'qolgan deb belgilandi" }), "warn");
                              }}
                            >
                              {t({ ru: "Точно утеряна?", uz: "Rostdan yo'qolganmi?" })}
                            </button>
                          ) : (
                            <button type="button" className="btn btn-ghost !min-h-10 !px-3 text-[13px]" onClick={() => setLostFor(l.id)}>
                              {t({ ru: "Утеряна", uz: "Yo'qolgan" })}
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      <p className="mt-5 text-[12.5px] text-muted">
        {t({
          ru: "Демо: напоминания не уходят в Telegram — только отмечаются. В рабочей версии бот пишет ученику (и родителю), а без Telegram — уведомление классному руководителю.",
          uz: "Demo: eslatmalar Telegramga yuborilmaydi — faqat belgilanadi. Ishchi versiyada bot o'quvchiga (va ota-onaga) yozadi, Telegram bo'lmasa — sinf rahbariga bildirishnoma.",
        })}
      </p>
    </>
  );
}
