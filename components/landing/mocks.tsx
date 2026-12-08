import { I } from "@/components/icons";
import { MarkBadge } from "@/components/ui";
import { tr, type L, type Lang } from "@/lib/i18n";
import type { ModuleKey } from "@/lib/schools/types";
import { Mark, Themed } from "./kit";
import type { PreviewLesson, PreviewSchool } from "./preview-data";

// Макеты кабинета на реальных демо-данных. Всё внутри — токены темы школы, поэтому
// один и тот же макет выглядит «родным» в любой теме (так же, как настоящий кабинет).

type Icon = (p: { size?: number }) => React.ReactNode;

const NAV: { key: ModuleKey; label: L; icon: Icon }[] = [
  { key: "today", label: { ru: "Главная", uz: "Bosh sahifa" }, icon: I.Home },
  { key: "timetable", label: { ru: "Расписание", uz: "Dars jadvali" }, icon: I.Calendar },
  { key: "marks", label: { ru: "Оценки", uz: "Baholar" }, icon: I.Chart },
  { key: "homework", label: { ru: "Домашние задания", uz: "Uy vazifalari" }, icon: I.Pencil },
  { key: "attendance", label: { ru: "Посещаемость", uz: "Davomat" }, icon: I.CheckCircle },
  { key: "assistant", label: { ru: "ИИ-помощник", uz: "AI yordamchi" }, icon: I.Sparkles },
  { key: "library", label: { ru: "Библиотека", uz: "Kutubxona" }, icon: I.Library },
  { key: "news", label: { ru: "Новости", uz: "Yangiliklar" }, icon: I.News },
  { key: "admission", label: { ru: "Поступление в вуз", uz: "Oliygohga kirish" }, icon: I.Cap },
];

function SubjectChip({ icon, color, size = 30 }: { icon: PreviewLesson["icon"]; color: string; size?: number }) {
  const Ico = I[icon];
  return (
    <span
      className="inline-flex flex-none items-center justify-center rounded-chip"
      style={{ width: size, height: size, background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}
      aria-hidden="true"
    >
      <Ico size={Math.round(size * 0.52)} />
    </span>
  );
}

const hello = (lang: Lang, name: string) => tr(lang, { ru: `Привет, ${name}`, uz: `Salom, ${name}` });

/* ------------------------------------------------------------------ */
/* Телефон: экран «Сегодня»                                            */
/* ------------------------------------------------------------------ */

export function PhoneMock({ p, lang, className = "" }: { p: PreviewSchool; lang: Lang; className?: string }) {
  const t = (s: L) => tr(lang, s);
  const [first, ...rest] = p.lessons;
  return (
    <div className={`w-[250px] rounded-[44px] bg-ink p-[7px] shadow-[0_40px_70px_-30px_color-mix(in_srgb,var(--text)_60%,transparent)] ${className}`}>
      <Themed theme={p.theme} className="relative flex h-[510px] flex-col overflow-hidden rounded-[37px]">
        <div className="flex items-center justify-between px-6 pt-3 text-[11px] font-bold tabular-nums" aria-hidden="true">
          <span>08:12</span>
          <span className="flex items-end gap-[2px]">
            <span className="h-[5px] w-[3px] rounded-[1px] bg-ink" />
            <span className="h-[7px] w-[3px] rounded-[1px] bg-ink" />
            <span className="h-[9px] w-[3px] rounded-[1px] bg-ink" />
            <span className="ml-1 h-[9px] w-[18px] rounded-[3px] border border-ink/70 p-[1px]">
              <span className="block h-full w-3/4 rounded-[1px] bg-ink" />
            </span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 px-4 pt-4">
          <div className="flex min-w-0 items-center gap-2">
            <Mark theme={p.theme} size={26} />
            <span className="truncate text-[13px] font-extrabold">{p.appName}</span>
          </div>
          <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-pri text-[10.5px] font-extrabold text-pri-ink">{p.student.initials}</span>
        </div>

        <div className="px-4 pt-4">
          <div className="h-display text-[21px]">{hello(lang, p.student.first)}</div>
          {p.todayOff ? (
            <div className="mt-1.5 inline-flex max-w-full items-center gap-1 rounded-chip bg-acc-soft px-2 py-0.5 text-[10.5px] font-bold text-acc-text">
              <I.Star size={11} />
              <span className="truncate">
                {t({ ru: "Сегодня", uz: "Bugun" })}: {p.todayOff}
              </span>
            </div>
          ) : (
            <div className="mt-1 text-[11.5px] text-muted">{p.dayDate}</div>
          )}
        </div>

        {first && (
          <div className="mx-4 mt-3 rounded-card bg-pri p-3 text-pri-ink">
            <div className="flex items-center gap-1 text-[10.5px] font-bold opacity-80">
              <I.Clock size={11} />
              {p.dayTitle} · {first.start}–{first.end}
            </div>
            <div className="mt-1 truncate text-[15px] font-extrabold leading-tight">{first.subject}</div>
            <div className="mt-0.5 truncate text-[10.5px] opacity-80">
              {t({ ru: "Каб.", uz: "Xona" })} {first.room} · {first.teacher}
            </div>
          </div>
        )}

        <ul className="mt-2 px-4">
          {rest.slice(0, 3).map((l) => (
            <li key={l.period} className="flex items-center gap-2.5 border-b border-line py-[7px] last:border-0">
              <span className="w-9 flex-none text-[10.5px] font-semibold tabular-nums text-muted">{l.start}</span>
              <span className="h-2 w-2 flex-none rounded-full" style={{ background: l.color }} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-[12px] font-semibold">{l.subject}</span>
              <span className="flex-none text-[10px] text-muted">{l.room}</span>
            </li>
          ))}
        </ul>

        <div className="card mx-4 mt-1.5 p-2.5">
          <div className="text-[10.5px] font-bold text-muted">{t({ ru: "Последние оценки", uz: "Oxirgi baholar" })}</div>
          <div className="mt-1.5 flex gap-1.5">
            {p.recent.slice(0, 5).map((m, i) => (
              <MarkBadge key={i} value={m.v} size="sm" control={m.control} />
            ))}
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 flex border-t border-line bg-surface px-2 pb-3 pt-1.5" aria-hidden="true">
          {[I.Home, I.Calendar, I.Chart, I.Pencil].map((Ico, i) => (
            <span key={i} className={`flex flex-1 justify-center py-1 ${i === 0 ? "text-pri-text" : "text-muted"}`}>
              <Ico size={19} />
            </span>
          ))}
        </div>
      </Themed>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Компьютер: кабинет ученика с меню                                  */
/* ------------------------------------------------------------------ */

export function CabinetMock({ p, lang, scheme }: { p: PreviewSchool; lang: Lang; scheme?: "light" | "dark" }) {
  const t = (s: L) => tr(lang, s);
  const nav = NAV.filter((n) => p.modules.includes(n.key));
  return (
    <Themed theme={p.theme} scheme={scheme} className="@container relative flex h-[680px] overflow-hidden transition-[background-color,color] duration-300">
      {/* Боковое меню (как в настоящем кабинете — переменные --side-*) */}
      <aside
        className="hidden w-[208px] flex-none flex-col gap-4 px-2.5 py-4 transition-[background-color,color] duration-300 @3xl:flex"
        style={{ background: "var(--side-bg)", color: "var(--side-text)", borderRight: "var(--side-border)" }}
      >
        <div className="flex items-center gap-2 px-1.5">
          <Mark theme={p.theme} size={30} />
          <div className="min-w-0">
            <div className="truncate text-[14px] font-extrabold leading-tight">{p.appName}</div>
            <div className="truncate text-[11px]" style={{ color: "var(--side-muted)" }}>
              {t({ ru: "Кабинет ученика", uz: "O'quvchi kabineti" })}
            </div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5" aria-hidden="true">
          {nav.map((n, i) => (
            <span
              key={n.key}
              className="flex min-h-[34px] items-center gap-2.5 rounded-btn px-2.5 text-[12.5px] font-semibold"
              style={i === 0 ? { background: "var(--side-active-bg)", color: "var(--side-active-text)" } : { color: "var(--side-text)" }}
            >
              <n.icon size={16} />
              <span className="truncate">{t(n.label)}</span>
            </span>
          ))}
        </nav>
        <div className="flex items-center gap-2 px-1.5">
          <span
            className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-[11px] font-extrabold"
            style={{ background: "var(--side-active-bg)", color: "var(--side-active-text)" }}
          >
            {p.student.initials}
          </span>
          <div className="min-w-0">
            <div className="truncate text-[12px] font-bold">{p.student.full}</div>
            <div className="truncate text-[11px]" style={{ color: "var(--side-muted)" }}>
              {p.student.className} {t({ ru: "класс", uz: "sinf" })}
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 flex-none items-center justify-between gap-3 border-b border-line px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="@3xl:hidden">
              <Mark theme={p.theme} size={24} />
            </span>
            <span className="truncate text-[13px] font-bold text-ink-2">
              <span className="@3xl:hidden">{p.appName} · </span>
              {t({ ru: "Главная", uz: "Bosh sahifa" })}
            </span>
          </div>
          <div className="flex flex-none items-center gap-2" aria-hidden="true">
            <span className="hidden rounded-btn border border-line-2 px-2 py-0.5 text-[10.5px] font-extrabold uppercase text-muted @md:inline">
              {lang === "ru" ? "Рус" : "O'zb"}
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-btn border border-line-2 text-ink-2">
              <I.Bell size={14} />
            </span>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden p-4 @xl:p-5">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <div className="h-display text-[23px] @xl:text-[27px]">{hello(lang, p.student.first)}</div>
            {p.todayOff && (
              <span className="chip bg-acc-soft text-acc-text">
                <I.Star size={12} />
                {t({ ru: "Сегодня", uz: "Bugun" })}: {p.todayOff}
              </span>
            )}
          </div>

          <div className="mt-4 grid items-start gap-3 @2xl:grid-cols-[1.2fr_1fr]">
            <div className="flex min-w-0 flex-col gap-3">
              <section className="card p-3.5">
                <CardTitle icon={I.Calendar}>
                  {p.dayTitle}
                  {p.dayTitle !== p.dayDate && <span className="font-semibold text-muted"> · {p.dayDate}</span>}
                </CardTitle>
                <ul>
                  {p.lessons.slice(0, 5).map((l, i) => (
                    <li key={l.period} className={`flex items-center gap-2.5 py-[7px] ${i ? "border-t border-line" : ""}`}>
                      <span className="w-10 flex-none text-[11.5px] font-semibold tabular-nums text-muted">{l.start}</span>
                      <SubjectChip icon={l.icon} color={l.color} size={28} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-bold">{l.subject}</span>
                        <span className="block truncate text-[11px] text-muted">{l.teacher}</span>
                      </span>
                      <span className="chip flex-none bg-surface-2 text-ink-2">{l.room}</span>
                    </li>
                  ))}
                </ul>
              </section>
              {p.homework.length > 0 && (
                <section className="card p-3.5">
                  <CardTitle icon={I.Pencil}>{t({ ru: "Домашние задания", uz: "Uy vazifalari" })}</CardTitle>
                  <ul>
                    {p.homework.slice(0, 3).map((h, i) => (
                      <li key={i} className={`flex items-start gap-2.5 py-[7px] ${i ? "border-t border-line" : ""}`}>
                        <span className="mt-[5px] h-3.5 w-3.5 flex-none rounded-[4px] border-2 border-line-2" aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-bold">{h.text}</span>
                          <span className="flex items-center gap-1.5 text-[11px] text-muted">
                            <span className="h-1.5 w-1.5 flex-none rounded-full" style={{ background: h.color }} aria-hidden="true" />
                            <span className="truncate">{h.subject}</span>
                          </span>
                        </span>
                        <span className="flex-none text-[11px] font-bold text-acc-text">{h.due}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-3">
              <section className="card grid grid-cols-3 gap-2 p-3.5">
                <MiniStat value={p.overallAvg} label={t({ ru: "Ср. балл", uz: "O'rt. baho" })} tone="pri" />
                <MiniStat value={`${p.quarter}`} label={t({ ru: "Четверть", uz: "Chorak" })} />
                <MiniStat value={`${p.homeworkOpen}`} label={t({ ru: "Задания", uz: "Vazifalar" })} />
              </section>
              <section className="card p-3.5">
                <CardTitle icon={I.Chart}>{t({ ru: `Оценки · ${p.quarter} четверть`, uz: `Baholar · ${p.quarter}-chorak` })}</CardTitle>
                <ul>
                  {p.subjects.slice(0, 3).map((s) => (
                    <li key={s.subject} className="flex items-center gap-2 py-[5px]">
                      <span className="h-2 w-2 flex-none rounded-full" style={{ background: s.color }} aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold">{s.short}</span>
                      <span className="hidden gap-1 @md:flex">
                        {s.marks.slice(-3).map((m, i) => (
                          <MarkBadge key={i} value={m.v} size="sm" control={m.control} />
                        ))}
                      </span>
                      <span className="w-9 flex-none text-right text-[12.5px] font-extrabold tabular-nums">{s.avg}</span>
                    </li>
                  ))}
                </ul>
              </section>
              {p.control && (
                <section className="flex items-center gap-2.5 rounded-card bg-acc-soft p-3 text-acc-text">
                  <I.Alert size={17} />
                  <div className="min-w-0 text-[12px] leading-snug">
                    <div className="font-extrabold">
                      {t({ ru: "Контрольная работа", uz: "Nazorat ishi" })} · {p.control.when}
                    </div>
                    <div className="truncate opacity-90">{p.control.title}</div>
                  </div>
                </section>
              )}
              {p.news.length > 0 && (
                <section className="card p-3.5">
                  <CardTitle icon={I.News}>{t({ ru: "Новости школы", uz: "Maktab yangiliklari" })}</CardTitle>
                  <ul>
                    {p.news.map((n, i) => (
                      <li key={i} className={`py-[6px] ${i ? "border-t border-line" : ""}`}>
                        <div className="line-clamp-2 text-[12.5px] font-bold leading-snug">{n.title}</div>
                        <div className="mt-0.5 text-[11px] text-muted">{n.date}</div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        </div>
      </div>
      {/* На узком экране макет обрезается снизу — плавно, а не по краю карточки. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 @3xl:hidden" style={{ background: "linear-gradient(transparent, var(--bg))" }} aria-hidden="true" />
    </Themed>
  );
}

function CardTitle({ icon: Ico, children }: { icon: Icon; children: React.ReactNode }) {
  return (
    <div className="mb-1.5 flex min-w-0 items-center gap-1.5 text-[12.5px] font-bold text-ink-2">
      <span className="flex-none text-muted">
        <Ico size={15} />
      </span>
      <span className="truncate">{children}</span>
    </div>
  );
}

function MiniStat({ value, label, tone = "ink" }: { value: string; label: string; tone?: "ink" | "pri" }) {
  return (
    <div className="min-w-0">
      <div className={`h-display text-[20px] tabular-nums ${tone === "pri" ? "text-pri-text" : ""}`}>{value}</div>
      <div className="truncate text-[10.5px] font-semibold text-muted">{label}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Раздел «Поступление» на платформе UniHelper, в стиле школы          */
/* ------------------------------------------------------------------ */

export function AdmissionMock({ p, lang }: { p: PreviewSchool; lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  const steps: { month: L; title: L; state: "done" | "now" | "next" }[] = [
    { month: { ru: "Сентябрь", uz: "Sentabr" }, title: { ru: "Список вузов и грантов", uz: "Universitet va grantlar ro'yxati" }, state: "done" },
    { month: { ru: "Ноябрь", uz: "Noyabr" }, title: { ru: "Пробный SAT", uz: "SAT sinov imtihoni" }, state: "done" },
    { month: { ru: "Декабрь", uz: "Dekabr" }, title: { ru: "Эссе — на проверке", uz: "Esse — tekshiruvda" }, state: "now" },
    { month: { ru: "Январь", uz: "Yanvar" }, title: { ru: "Подача заявлений", uz: "Hujjat topshirish" }, state: "next" },
  ];
  return (
    <Themed theme={p.theme} className="@container overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3" style={{ background: "var(--side-bg)", color: "var(--side-text)" }}>
        <div className="flex min-w-0 items-center gap-2.5">
          <Mark theme={p.theme} size={30} />
          <div className="min-w-0">
            <div className="truncate text-[14px] font-extrabold leading-tight">{p.appName}</div>
            <div className="truncate text-[11.5px]" style={{ color: "var(--side-muted)" }}>
              {t({ ru: "Поступление в вуз", uz: "Oliygohga kirish" })}
            </div>
          </div>
        </div>
        <span
          className="flex-none rounded-chip px-2 py-1 text-[10.5px] font-bold"
          style={{ background: "color-mix(in srgb, var(--side-text) 12%, transparent)", color: "var(--side-text)" }}
        >
          {t({ ru: "на платформе UniHelper", uz: "UniHelper platformasida" })}
        </span>
      </div>

      <div className="p-4 @lg:p-5">
        <div className="h-display text-[22px] @lg:text-[26px]">{t({ ru: "Твой план поступления", uz: "Sening kirish rejang" })}</div>
        <div className="mt-1 text-[12.5px] text-muted">
          {p.student.full} · {p.student.className} {t({ ru: "класс", uz: "sinf" })}
        </div>

        <div className="mt-4 grid gap-3 @lg:grid-cols-[1.35fr_1fr]">
          <section className="card p-4">
            <ol className="relative">
              {steps.map((s, i) => (
                <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < steps.length - 1 && <span className="absolute left-[11px] top-6 h-[calc(100%-20px)] w-px bg-line-2" aria-hidden="true" />}
                  <span
                    className={`relative z-10 flex h-6 w-6 flex-none items-center justify-center rounded-full ${
                      s.state === "done" ? "bg-good-soft text-good" : s.state === "now" ? "bg-pri text-pri-ink" : "border border-line-2 bg-surface text-muted"
                    }`}
                  >
                    {s.state === "done" ? <I.Check size={13} /> : s.state === "now" ? <I.Pencil size={12} /> : <I.Dot size={12} />}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-muted">{t(s.month)}</div>
                    <div className={`text-[13.5px] font-bold ${s.state === "next" ? "text-ink-2" : ""}`}>{t(s.title)}</div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <div className="grid gap-3 @md:grid-cols-2 @lg:grid-cols-1">
            <section className="card p-4">
              <div className="text-[12px] font-bold text-muted">{t({ ru: "Пробный IELTS", uz: "IELTS sinovi" })}</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="h-display text-[30px] text-pri-text">6.5</span>
                <span className="text-[12px] text-muted">{t({ ru: "цель — 7.0", uz: "maqsad — 7.0" })}</span>
              </div>
            </section>
            <section className="card p-4">
              <div className="text-[12px] font-bold text-muted">{t({ ru: "Подобрано для тебя", uz: "Sen uchun tanlangan" })}</div>
              <div className="mt-1 text-[14px] font-bold">{t({ ru: "8 вузов · 3 гранта", uz: "8 ta universitet · 3 ta grant" })}</div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full w-3/5 rounded-full bg-acc" />
              </div>
            </section>
          </div>
        </div>
      </div>
    </Themed>
  );
}
