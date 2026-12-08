"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { todayTashkent, type Notification } from "@/lib/data/helpers";
import { DEMO_KEYS, useDemoState } from "@/lib/demo-store";
import { fmtDay, WEEKDAYS_SHORT, weekdayIndex } from "@/lib/i18n";
import { byDay, filterNotifications, groupsPresent, isRead, markRead, NOTIF_GROUPS, unreadCount, type NotifGroup, type ReadMap } from "@/lib/student/notifications";
import { KIND_ICON, KIND_LABEL, KIND_TONE } from "./kinds";

const EMPTY: ReadMap = {};

// Страница уведомлений для любой роли: фильтры (все / непрочитанные, виды) в адресе (?show=unread&kind=marks),
// «прочитать» одно или все (DEMO_KEYS.notificationsRead), переход по ссылке уведомления (hrefBase + n.href).
export default function NotificationsView({ items, hrefBase }: { items: Notification[]; hrefBase: string }) {
  const t = useT();
  const { lang } = useSchool();
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [read, setRead] = useDemoState<ReadMap>(DEMO_KEYS.notificationsRead, EMPTY);
  const today = todayTashkent();

  const unreadOnly = sp.get("show") === "unread";
  const present = groupsPresent(items);
  const kindRaw = sp.get("kind") as NotifGroup | null;
  const group = kindRaw && present.includes(kindRaw) ? kindRaw : null;
  const list = filterNotifications(items, read, { unread: unreadOnly, group });
  const unread = unreadCount(items, read);

  const href = (q: { show?: string | null; kind?: string | null }) => {
    const u = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(q)) {
      if (v) u.set(k, v);
      else u.delete(k);
    }
    const s = u.toString();
    return s ? `${path}?${s}` : path;
  };

  const open = (n: Notification) => {
    setRead((r) => markRead(r, [n.id]));
    if (n.href) router.push(`${hrefBase}${n.href}`);
  };

  const dayTitle = (d: string) => {
    if (d === today) return t({ ru: "Сегодня", uz: "Bugun" });
    const diff = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${d}T00:00:00Z`)) / 86_400_000);
    if (diff === 1) return t({ ru: "Вчера", uz: "Kecha" });
    return `${WEEKDAYS_SHORT[lang][weekdayIndex(d)]}, ${fmtDay(lang, d)}`;
  };

  const chip = (on: boolean) => `inline-flex min-h-10 flex-none items-center gap-1.5 rounded-btn border px-3.5 text-[14px] font-bold ${on ? "border-transparent bg-ink text-surface" : "border-line-2 bg-surface text-ink-2 hover:bg-surface-2"}`;

  return (
    <div className="max-w-[820px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="tabs-row" role="group" aria-label={t({ ru: "Показать", uz: "Ko'rsatish" })}>
          <Link href={href({ show: null })} scroll={false} aria-current={!unreadOnly ? "page" : undefined} className="tab">
            {t({ ru: "Все", uz: "Barchasi" })}
          </Link>
          <Link href={href({ show: "unread" })} scroll={false} aria-current={unreadOnly ? "page" : undefined} className="tab">
            {t({ ru: "Непрочитанные", uz: "O'qilmagan" })}
            {unread > 0 && <span className="ml-1.5 tabular-nums">{unread}</span>}
          </Link>
        </div>
        <button type="button" disabled={!unread} onClick={() => setRead((r) => markRead(r, items.map((n) => n.id)))} className="btn btn-sec disabled:opacity-50">
          <I.Check size={16} />
          {t({ ru: "Прочитать все", uz: "Barchasini o'qilgan deb belgilash" })}
        </button>
      </div>

      {present.length > 1 && (
        <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={t({ ru: "Вид уведомлений", uz: "Bildirishnoma turi" })}>
          <Link href={href({ kind: null })} scroll={false} className={chip(!group)} aria-current={!group ? "true" : undefined}>
            <I.Filter size={15} />
            {t({ ru: "Любые", uz: "Hammasi" })}
          </Link>
          {NOTIF_GROUPS.filter((g) => present.includes(g.key)).map((g) => (
            <Link key={g.key} href={href({ kind: g.key })} scroll={false} className={chip(group === g.key)} aria-current={group === g.key ? "true" : undefined}>
              {t(g.label)}
            </Link>
          ))}
        </div>
      )}

      {list.length ? (
        <div className="flex flex-col gap-5">
          {byDay(list).map(([date, ns]) => (
            <section key={date}>
              <h2 className="mb-2 px-1 text-[13px] font-bold uppercase tracking-wider text-muted">{dayTitle(date)}</h2>
              <ul className="card divide-y divide-line overflow-hidden">
                {ns.map((n) => {
                  const Icon = KIND_ICON[n.kind];
                  const unreadItem = !isRead(n, read);
                  return (
                    <li key={n.id} className={`flex items-start gap-3 px-4 py-3.5 sm:px-5 ${unreadItem ? "bg-pri-soft/40" : ""}`}>
                      <span className={`mt-0.5 flex h-10 w-10 flex-none items-center justify-center rounded-chip ${KIND_TONE[n.kind]}`}>
                        <Icon size={18} />
                      </span>
                      <button type="button" onClick={() => open(n)} className="min-w-0 flex-1 text-left">
                        <span className="flex flex-wrap items-center gap-x-2 text-[12px] font-semibold text-muted">
                          <span>{t(KIND_LABEL[n.kind])}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{n.time}</span>
                        </span>
                        <span className={`mt-0.5 block text-[15px] leading-snug text-ink ${unreadItem ? "font-bold" : "font-semibold"}`}>{t(n.title)}</span>
                        <span className="mt-0.5 block text-[14px] text-ink-2">{t(n.body)}</span>
                        {n.href && (
                          <span className="mt-1 inline-flex items-center gap-0.5 text-[13px] font-bold text-pri-text">
                            {t({ ru: "Открыть", uz: "Ochish" })}
                            <I.ChevronRight size={14} />
                          </span>
                        )}
                      </button>
                      {unreadItem ? (
                        <button
                          type="button"
                          onClick={() => setRead((r) => markRead(r, [n.id]))}
                          className="flex h-10 w-10 flex-none items-center justify-center rounded-btn text-pri-text hover:bg-surface-2"
                          aria-label={t({ ru: "Отметить прочитанным", uz: "O'qilgan deb belgilash" })}
                          title={t({ ru: "Отметить прочитанным", uz: "O'qilgan deb belgilash" })}
                        >
                          <span className="h-2.5 w-2.5 rounded-full bg-pri" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="flex h-10 w-10 flex-none items-center justify-center text-muted" aria-label={t({ ru: "Прочитано", uz: "O'qilgan" })}>
                          <I.Check size={16} />
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <section className="card card-pad">
          <div className="flex flex-col items-start gap-2 py-2 text-[15px] text-muted">
            <I.Bell size={22} />
            {unreadOnly ? t({ ru: "Все уведомления прочитаны", uz: "Barcha bildirishnomalar o'qilgan" }) : t({ ru: "Уведомлений пока нет", uz: "Hozircha bildirishnomalar yo'q" })}
            {(unreadOnly || group) && (
              <Link href={href({ show: null, kind: null })} scroll={false} className="font-semibold text-pri-text hover:underline">
                {t({ ru: "Показать все", uz: "Hammasini ko'rsatish" })}
              </Link>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
