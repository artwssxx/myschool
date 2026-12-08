"use client";

import Link from "next/link";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { MarkBadge } from "@/components/ui";
import { useDemoState } from "@/lib/demo-store";
import { fmtAvg } from "@/lib/data/helpers";
import type { WorkOff } from "@/lib/data/helpers";
import type { L } from "@/lib/i18n";
import { flagsOf, type Contact, type StudentFlag, type StudentStat } from "@/lib/staff/classroom";
import { fullName } from "@/lib/staff/format";
import { Pill } from "./bits";
import { STAFF_KEYS, useWorkOffs } from "./store";

// Ученики класса классного руководителя: флаги, староста (свой демо-ключ staff.class.head),
// Telegram, карточка ученика с контактами родителя.

type Row = StudentStat & { telegram: boolean };

const FLAG: Record<StudentFlag, { label: L; tone: "bad" | "warn" | "acc" }> = {
  absences: { label: { ru: "много пропусков", uz: "ko'p qoldirgan" }, tone: "bad" },
  drop: { label: { ru: "средний падает", uz: "o'rtacha pasaymoqda" }, tone: "warn" },
  workoffs: { label: { ru: "отработки", uz: "qayta topshirish" }, tone: "acc" },
};

export default function ClassRoster({
  stats,
  defaultHeadId,
  workOffsSeed,
  contacts,
  selected,
  isMine,
}: {
  stats: Row[];
  defaultHeadId: string | null;
  workOffsSeed: WorkOff[];
  contacts: Record<string, { parent: Contact; phone: string; parentId?: string }>;
  selected: string | null;
  isMine: boolean;
}) {
  const { base } = useSchool();
  const t = useT();
  const wo = useWorkOffs(workOffsSeed);
  const [storedHead, setHead] = useDemoState<string | null>(STAFF_KEYS.head, null);
  const head = storedHead && stats.some((s) => s.student.id === storedHead) ? storedHead : defaultHeadId;
  const rows = stats.map((s) => ({ ...s, flags: flagsOf(s, wo.items), openWo: wo.items.filter((w) => w.studentId === s.student.id && w.status === "open").length }));
  const flagged = rows.filter((r) => r.flags.length);
  const sel = rows.find((r) => r.student.id === selected);
  const link = (id: string | null) => `${base}/staff/class${id ? `?student=${encodeURIComponent(id)}` : ""}`;

  const flagText = (r: (typeof rows)[number], f: StudentFlag) =>
    f === "absences"
      ? `${t(FLAG[f].label)}: ${r.absences30}`
      : f === "drop"
        ? `${t(FLAG[f].label)}: ${t({ ru: `было ${fmtAvg(r.avgBefore)}, стало ${fmtAvg(r.avgRecent)}`, uz: `${fmtAvg(r.avgBefore)} edi, ${fmtAvg(r.avgRecent)} bo'ldi` })}`
        : `${t(FLAG[f].label)}: ${r.openWo}`;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      <div className={`grid gap-3 ${sel ? "max-lg:order-2" : ""}`}>
        {flagged.length > 0 && (
          <p className="flex items-start gap-2 rounded-btn bg-warn-soft px-3 py-2 text-[14px] font-semibold text-warn">
            <span className="mt-px flex-none">
              <I.Alert size={17} />
            </span>
            {t({ ru: `Требуют внимания: ${flagged.length}. Они наверху списка.`, uz: `E'tibor talab qiladi: ${flagged.length}. Ular ro'yxat boshida.` })}
          </p>
        )}
        <ul className="card divide-y divide-line overflow-hidden">
          {[...flagged, ...rows.filter((r) => !r.flags.length)].map((r) => {
            const on = sel?.student.id === r.student.id;
            return (
              <li key={r.student.id}>
                <Link href={link(on ? null : r.student.id)} scroll={false} aria-current={on ? "true" : undefined} className={`flex min-h-14 items-center gap-3 px-4 py-2.5 sm:px-5 ${on ? "bg-pri-soft" : "hover:bg-surface-2"}`}>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-bold">{fullName(r.student)}</span>
                      {head === r.student.id && (
                        <span className="flex-none text-acc-text" title={t({ ru: "Староста", uz: "Sinf sardori" })}>
                          <I.Star size={15} />
                        </span>
                      )}
                      <span className={`flex-none ${r.telegram ? "text-pri-text" : "text-muted opacity-40"}`} title={r.telegram ? t({ ru: "Telegram подключён", uz: "Telegram ulangan" }) : t({ ru: "Telegram не подключён", uz: "Telegram ulanmagan" })}>
                        <I.Telegram size={15} />
                      </span>
                    </span>
                    {r.flags.length > 0 && (
                      <span className="mt-1 flex flex-wrap gap-1">
                        {r.flags.map((f) => (
                          <Pill key={f} tone={FLAG[f].tone}>
                            {flagText(r, f)}
                          </Pill>
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="flex-none text-right">
                    <span className="block text-[15px] font-extrabold tabular-nums">{fmtAvg(r.avg)}</span>
                    <span className="block text-[12px] text-muted">{t({ ru: `пропусков: ${r.absences30}`, uz: `qoldirgan: ${r.absences30}` })}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="text-[12.5px] text-muted">
          {t({
            ru: "Флаги: за 30 дней пропущено 12 уроков и больше (или 10% уроков); средний за 3 недели ниже прежнего на 0,5; есть открытые отработки.",
            uz: "Belgilar: 30 kunda 12 va undan ko'p dars qoldirilgan (yoki darslarning 10%); 3 haftalik o'rtacha avvalgidan 0,5 ga past; ochiq qayta topshirishlar bor.",
          })}
        </p>
      </div>

      {sel ? (
        <aside className="card overflow-hidden max-lg:order-1 lg:sticky lg:top-4" aria-label={fullName(sel.student)}>
          <div className="flex items-start justify-between gap-3 border-b border-line p-4">
            <div className="min-w-0">
              <h2 className="text-[18px] font-bold [overflow-wrap:anywhere]">{fullName(sel.student)}</h2>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {head === sel.student.id && <Pill tone="acc" icon={I.Star}>{t({ ru: "Староста", uz: "Sinf sardori" })}</Pill>}
                <Pill tone={sel.telegram ? "pri" : "muted"} icon={I.Telegram}>
                  {sel.telegram ? t({ ru: "Telegram подключён", uz: "Telegram ulangan" }) : t({ ru: "без Telegram", uz: "Telegramsiz" })}
                </Pill>
              </div>
            </div>
            <Link href={link(null)} scroll={false} className="flex h-10 w-10 flex-none items-center justify-center rounded-btn text-muted hover:bg-surface-2" aria-label={t({ ru: "Закрыть", uz: "Yopish" })}>
              <I.Close size={18} />
            </Link>
          </div>
          <div className="grid gap-3 p-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-btn bg-surface-2 px-2 py-2 text-center">
                <div className="h-display text-[20px] tabular-nums">{fmtAvg(sel.avg)}</div>
                <div className="text-[11.5px] font-semibold text-muted">{t({ ru: "средний", uz: "o'rtacha" })}</div>
              </div>
              <div className="rounded-btn bg-surface-2 px-2 py-2 text-center">
                <div className="flex h-[30px] items-center justify-center">{sel.grade ? <MarkBadge value={sel.grade} size="sm" /> : "—"}</div>
                <div className="text-[11.5px] font-semibold text-muted">{t({ ru: "прогноз", uz: "prognoz" })}</div>
              </div>
              <div className="rounded-btn bg-surface-2 px-2 py-2 text-center">
                <div className={`h-display text-[20px] tabular-nums ${sel.flags.includes("absences") ? "text-bad" : ""}`}>{sel.absences30}</div>
                <div className="text-[11.5px] font-semibold text-muted">{t({ ru: "пропусков", uz: "qoldirgan" })}</div>
              </div>
            </div>
            <p className="text-[13px] text-muted">
              {t({ ru: `За 30 дней: по уважительной ${sel.excused30}, опозданий ${sel.late30}.`, uz: `30 kunda: sababli ${sel.excused30}, kechikish ${sel.late30}.` })}
            </p>
            {sel.flags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {sel.flags.map((f) => (
                  <Pill key={f} tone={FLAG[f].tone}>
                    {flagText(sel, f)}
                  </Pill>
                ))}
              </div>
            )}

            <div className="rounded-btn border border-line p-3">
              <div className="text-[12px] font-bold uppercase tracking-wider text-muted">{t(contacts[sel.student.id].parent.relation)}</div>
              <div className="text-[15px] font-bold">{contacts[sel.student.id].parent.name}</div>
              <a href={`tel:${contacts[sel.student.id].parent.phone.replace(/\s/g, "")}`} className="mt-1 inline-flex min-h-10 items-center gap-2 font-semibold text-pri-text hover:underline">
                <I.Phone size={16} />
                {contacts[sel.student.id].parent.phone}
              </a>
              <div className="text-[12.5px] text-muted">{contacts[sel.student.id].parent.telegram ? t({ ru: "Родитель подключил Telegram", uz: "Ota-ona Telegramni ulagan" }) : t({ ru: "Родитель без Telegram — звоните", uz: "Ota-ona Telegramsiz — qo'ng'iroq qiling" })}</div>
            </div>
            <div className="text-[13.5px]">
              <span className="text-muted">{t({ ru: "Телефон ученика", uz: "O'quvchi telefoni" })}: </span>
              <a href={`tel:${contacts[sel.student.id].phone.replace(/\s/g, "")}`} className="font-semibold hover:underline">
                {contacts[sel.student.id].phone}
              </a>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link href={`${base}/staff/students/${encodeURIComponent(sel.student.id)}`} className="btn btn-sec">
                <I.User size={17} />
                {t({ ru: "Карточка", uz: "Kartochka" })}
              </Link>
              <Link href={`${base}/staff/messages?compose=1&to=${encodeURIComponent(contacts[sel.student.id].parentId ?? sel.student.id)}`} className="btn btn-sec">
                <I.Mail size={17} />
                {contacts[sel.student.id].parentId ? t({ ru: "Написать родителю", uz: "Ota-onaga yozish" }) : t({ ru: "Написать", uz: "Yozish" })}
              </Link>
              <Link href={`${base}/staff/class/excuses?release=${encodeURIComponent(sel.student.id)}`} className="btn btn-ghost">
                <I.FileText size={17} />
                {t({ ru: "Освободить", uz: "Ozod qilish" })}
              </Link>
              {isMine && head !== sel.student.id && (
                <button type="button" className="btn btn-ghost" onClick={() => setHead(sel.student.id)}>
                  <I.Star size={17} />
                  {t({ ru: "Назначить старостой", uz: "Sinf sardori qilish" })}
                </button>
              )}
            </div>
          </div>
        </aside>
      ) : (
        <div className="card card-pad hidden text-[14px] text-muted lg:block">
          <div className="mb-1 text-[15px] font-bold text-ink">{t({ ru: "Карточка ученика", uz: "O'quvchi kartochkasi" })}</div>
          {t({ ru: "Выберите ученика: оценки, пропуски, контакты родителя, староста.", uz: "O'quvchini tanlang: baholar, qoldirishlar, ota-ona kontaktlari, sinf sardori." })}
          {head && (
            <p className="mt-3 flex items-center gap-2 text-ink-2">
              <span className="text-acc-text">
                <I.Star size={16} />
              </span>
              {t({ ru: "Староста", uz: "Sinf sardori" })}: <b>{fullName(stats.find((s) => s.student.id === head)!.student)}</b>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
