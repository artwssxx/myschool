import type { Metadata } from "next";
import Link from "next/link";
import QrCode from "@/components/QrCode";
import { I } from "@/components/icons";
import ImportedStudent from "@/components/admin/ImportedStudent";
import StudentAccount from "@/components/admin/StudentAccount";
import { Avatar, Badge, EmptyRow, TD, TDN, TH, TableWrap, Tile } from "@/components/admin/ui";
import { CardHead, LinkTabs, MarkBadge } from "@/components/ui";
import { studentSubjects } from "@/lib/admin/academics";
import { attendanceFor } from "@/lib/admin/attendance";
import { adminCtx } from "@/lib/admin/ctx";
import { fmtDayWd, num, one, pct, type SearchParams } from "@/lib/admin/format";
import { EXCUSE_STATUS, EXCUSE_TYPE, roomLabel } from "@/lib/admin/labels";
import { RISK, RISK_LABEL } from "@/lib/admin/school";
import { schoolExcuses, schoolWorkOffs } from "@/lib/admin/seed";
import { PRODUCT, telegramStartLink } from "@/lib/brand";
import { getLang } from "@/lib/ctx";
import { fmtDay, tr, WEEKDAYS, type L } from "@/lib/i18n";

type Params = Promise<{ school: string; id: string }>;

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Ученик", uz: "O'quvchi" }) };
}

const TABS = ["overview", "timetable", "grades", "attendance", "account"] as const;
type Tab = (typeof TABS)[number];

const ATT: Record<"absent" | "excused" | "late", { label: L; tone: "bad" | "muted" | "warn" }> = {
  absent: { label: { ru: "Пропуск", uz: "Qoldirgan" }, tone: "bad" },
  excused: { label: { ru: "По справке", uz: "Ariza bilan" }, tone: "muted" },
  late: { label: { ru: "Опоздание", uz: "Kechikkan" }, tone: "warn" },
};

export default async function AdminStudent({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { school, lang, data, sch, ad, root } = await adminCtx(params);
  const { id } = await params;
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const classes = ad.classes.map((c) => ({ id: c.id, name: c.name, grade: c.grade }));
  const st = ad.students.find((s) => s.id === id);

  if (!st) {
    // Ученик мог появиться через импорт — он есть только в демо-правках браузера.
    return <ImportedStudent id={id} classes={classes} root={root} />;
  }

  const tab: Tab = (TABS as readonly string[]).includes(one(sp.tab) ?? "") ? (one(sp.tab) as Tab) : "overview";
  const cls = ad.classes.find((c) => c.id === st.classId)!;
  const hr = data.staff.find((s) => s.id === cls.homeroomTeacherId);
  const subj = (sid: string) => data.subjects.find((s) => s.id === sid)!;
  const staffName = (tid: string) => data.staff.find((s) => s.id === tid)?.name ?? t({ ru: "нет учителя", uz: "o'qituvchi yo'q" });
  const path = `${root}/students/${st.id}`;
  const name = `${st.lastName} ${st.firstName}`;

  const tabs = (
    <LinkTabs
      items={[
        { href: path, label: t({ ru: "Обзор", uz: "Umumiy" }), on: tab === "overview" },
        { href: `${path}?tab=timetable`, label: t({ ru: "Расписание", uz: "Jadval" }), on: tab === "timetable" },
        { href: `${path}?tab=grades`, label: t({ ru: "Оценки", uz: "Baholar" }), on: tab === "grades" },
        { href: `${path}?tab=attendance`, label: t({ ru: "Посещаемость", uz: "Davomat" }), on: tab === "attendance" },
        { href: `${path}?tab=account`, label: t({ ru: "Аккаунт", uz: "Akkaunt" }), on: tab === "account" },
      ]}
    />
  );

  let body: React.ReactNode = null;

  if (tab === "overview") {
    const excuses = [...data.excuses, ...schoolExcuses(sch.slug, data, ad)].filter((e) => e.studentId === st.id).sort((a, b) => b.from.localeCompare(a.from));
    const workOffs = [...data.workOffs, ...schoolWorkOffs(sch.slug, data, ad)].filter((w) => w.studentId === st.id);
    body = (
      <>
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile icon={I.Chart} tone={st.avg != null && st.avg < RISK.avg ? "bad" : "pri"} value={num(st.avg)} label={t({ ru: "Средний балл", uz: "O'rtacha baho" })} hint={t({ ru: `${ad.quarter.n}-я четверть`, uz: `${ad.quarter.n}-chorak` })} />
          <Tile icon={I.CheckCircle} tone={st.attendance < RISK.attendance ? "bad" : "good"} value={pct(st.attendance)} label={t({ ru: "Посещаемость", uz: "Davomat" })} hint={t({ ru: `${st.absences} из ${st.lessons} уроков пропущено`, uz: `${st.lessons} tadan ${st.absences} ta dars qoldirilgan` })} />
          <Tile icon={I.Alert} tone={st.unexcused >= RISK.unexcused ? "bad" : "muted"} value={st.unexcused} label={t({ ru: "Без уважительной причины", uz: "Sababsiz" })} hint={t({ ru: "уроков в четверти", uz: "chorakdagi darslar" })} />
          <Tile icon={I.Target} tone={st.twos >= RISK.twos ? "bad" : "muted"} value={st.twos} label={t({ ru: "Двоек", uz: "Ikkilar" })} hint={t({ ru: "в четверти", uz: "chorakda" })} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card card-pad">
            <CardHead icon={I.User} title={t({ ru: "Профиль", uz: "Profil" })} />
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[14.5px]">
              <dt className="text-muted">{t({ ru: "Класс", uz: "Sinf" })}</dt>
              <dd className="m-0 font-semibold">
                <Link href={`${root}/classes?open=${cls.id}`} className="hover:underline">
                  {t(cls.name)}
                </Link>
              </dd>
              <dt className="text-muted">{t({ ru: "Классный руководитель", uz: "Sinf rahbari" })}</dt>
              <dd className="m-0">{hr?.name ?? "—"}</dd>
              <dt className="text-muted">{t({ ru: "Логин", uz: "Login" })}</dt>
              <dd className="m-0 font-mono">{st.login}</dd>
              <dt className="text-muted">{t({ ru: "Телефон родителя", uz: "Ota-ona telefoni" })}</dt>
              <dd className="m-0 tabular-nums">{st.parentPhone}</dd>
              <dt className="text-muted">Telegram</dt>
              <dd className="m-0">{st.telegram ? <Badge tone="good">{t({ ru: "привязан", uz: "ulangan" })}</Badge> : <Badge>{t({ ru: "не привязан", uz: "ulanmagan" })}</Badge>}</dd>
            </dl>
            {st.risk.length > 0 && (
              <div className="mt-4 rounded-field bg-bad-soft px-3.5 py-3 text-[14px] text-bad">
                <div className="mb-1 font-bold">{t({ ru: "В зоне риска", uz: "Xavf guruhida" })}</div>
                {st.risk.map((r) => t(RISK_LABEL[r])).join(" · ")}
              </div>
            )}
            {!st.detailed && <p className="mt-3 text-[12.5px] text-muted">{t({ ru: "Демо: подробный журнал есть только у класса демо-ученика, здесь — сводные цифры.", uz: "Demo: batafsil jurnal faqat demo-o'quvchi sinfida bor, bu yerda — umumiy raqamlar." })}</p>}
          </section>
          <section className="card card-pad">
            <CardHead icon={I.FileText} title={t({ ru: "Справки", uz: "Arizalar" })} href={`${root}/excuses?q=${encodeURIComponent(st.lastName)}`} more={t({ ru: "Все", uz: "Barchasi" })} />
            {excuses.length ? (
              <ul className="m-0 grid grid-cols-1 list-none gap-2 p-0">
                {excuses.slice(0, 5).map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center gap-2 text-[14px]">
                    <span className="min-w-[7.5rem] font-semibold tabular-nums">{e.from === e.to ? fmtDay(lang, e.from) : `${fmtDay(lang, e.from, true)} – ${fmtDay(lang, e.to, true)}`}</span>
                    <span className="min-w-0 flex-1 truncate text-ink-2">{t(EXCUSE_TYPE[e.type])}</span>
                    <Badge tone={e.status === "approved" ? "good" : e.status === "pending" ? "warn" : "muted"}>{t(EXCUSE_STATUS[e.status])}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyRow icon={I.FileText}>{t({ ru: "Справок нет.", uz: "Arizalar yo'q." })}</EmptyRow>
            )}
            <div className="mt-5">
              <CardHead icon={I.Repeat} title={t({ ru: "Отработки", uz: "Qayta topshirishlar" })} />
              {workOffs.length ? (
                <ul className="m-0 grid grid-cols-1 list-none gap-2 p-0">
                  {workOffs.slice(0, 5).map((w) => (
                    <li key={w.id} className="flex flex-wrap items-center gap-2 text-[14px]">
                      <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: subj(w.subjectId).color }} aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{t(subj(w.subjectId).name)}</span>
                      <span className="text-[13px] text-muted">{t({ ru: "до", uz: "muddat" })} {fmtDay(lang, w.due, true)}</span>
                      <Badge tone={w.status === "done" ? "good" : w.due < data.today ? "bad" : "warn"}>{w.status === "done" ? t({ ru: "Сдана", uz: "Topshirildi" }) : w.due < data.today ? t({ ru: "Просрочена", uz: "Muddati o'tgan" }) : t({ ru: "Открыта", uz: "Ochiq" })}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyRow>{t({ ru: "Отработок нет.", uz: "Qayta topshirishlar yo'q." })}</EmptyRow>
              )}
            </div>
          </section>
        </div>
      </>
    );
  }

  if (tab === "timetable") {
    const lessons = ad.tt.lessons.filter((l) => l.classId === st.classId);
    body = (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: school.weekDays }, (_, wd) => (
          <section key={wd} className="card card-pad">
            <h3 className="mb-2 text-[15px] font-bold">{WEEKDAYS[lang][wd]}</h3>
            <ul className="m-0 grid grid-cols-1 list-none gap-1.5 p-0">
              {lessons
                .filter((l) => l.weekday === wd)
                .sort((a, b) => a.period - b.period)
                .map((l) => (
                  <li key={l.period} className="grid grid-cols-[1.4rem_1fr] gap-x-2 text-[14px]">
                    <span className="font-extrabold tabular-nums">{l.period}</span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: subj(l.subjectId).color }} aria-hidden="true" />
                        <span className="truncate font-semibold">{t(subj(l.subjectId).name)}</span>
                      </span>
                      <span className="block truncate text-[12.5px] text-muted">
                        {l.start}–{l.end} · {t(roomLabel(l.room))} · {staffName(l.teacherId)}
                      </span>
                    </span>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    );
  }

  if (tab === "grades") {
    const rows = studentSubjects(sch.slug, data, ad, st);
    body = (
      <section className="card">
        <TableWrap>
          <thead>
            <tr>
              <th className={TH}>{t({ ru: "Предмет", uz: "Fan" })}</th>
              <th className={`${TH} text-right`}>{t({ ru: "Оценок", uz: "Baholar" })}</th>
              <th className={`${TH} text-right`}>{t({ ru: "Двоек", uz: "Ikkilar" })}</th>
              <th className={`${TH} text-right`}>{t({ ru: "Средний", uz: "O'rtacha" })}</th>
              <th className={TH}>{t({ ru: "За четверть", uz: "Chorak" })}</th>
              {st.detailed && <th className={TH}>{t({ ru: "Последние", uz: "Oxirgilari" })}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.subjectId}>
                <td className={TD}>
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: subj(r.subjectId).color }} aria-hidden="true" />
                    {t(subj(r.subjectId).name)}
                  </span>
                </td>
                <td className={TDN}>{r.marks}</td>
                <td className={`${TDN} ${r.twos ? "text-bad" : ""}`}>{r.twos}</td>
                <td className={`${TDN} font-bold`}>{num(r.avg)}</td>
                <td className={TD}>{r.grade ? <MarkBadge value={r.grade} size="sm" /> : "—"}</td>
                {st.detailed && (
                  <td className={TD}>
                    <span className="flex gap-1">
                      {r.recent.slice(0, 6).map((m) => (
                        <MarkBadge key={m.id} value={m.value} size="sm" control={m.kind === "control"} />
                      ))}
                    </span>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </section>
    );
  }

  if (tab === "attendance") {
    const p = attendanceFor(data, sch, ad, ad.quarter.start, ad.quarter.end, { classId: st.classId });
    const mine = p.records.filter((r) => r.studentId === st.id).sort((a, b) => b.date.localeCompare(a.date) || a.period - b.period);
    const lessons = p.lessons.length;
    const count = (s: "absent" | "excused" | "late") => mine.filter((r) => r.status === s).length;
    const rate = lessons ? Math.round((1 - (count("absent") + count("excused")) / lessons) * 1000) / 10 : 100;
    body = (
      <>
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile icon={I.CheckCircle} tone={rate < RISK.attendance ? "bad" : "good"} value={pct(rate)} label={t({ ru: "Посещаемость", uz: "Davomat" })} hint={t({ ru: `${lessons} отмеченных уроков`, uz: `${lessons} ta belgilangan dars` })} />
          <Tile icon={I.Alert} tone="bad" value={count("absent")} label={t(ATT.absent.label)} />
          <Tile icon={I.FileText} value={count("excused")} label={t(ATT.excused.label)} />
          <Tile icon={I.Clock} tone="warn" value={count("late")} label={t(ATT.late.label)} />
        </div>
        <section className="card">
          {mine.length ? (
            <TableWrap>
              <thead>
                <tr>
                  <th className={TH}>{t({ ru: "Дата", uz: "Sana" })}</th>
                  <th className={TH}>{t({ ru: "Урок", uz: "Dars" })}</th>
                  <th className={TH}>{t({ ru: "Предмет", uz: "Fan" })}</th>
                  <th className={TH}>{t({ ru: "Отметка", uz: "Belgi" })}</th>
                </tr>
              </thead>
              <tbody>
                {mine.slice(0, 80).map((r) => (
                  <tr key={`${r.date}:${r.period}`}>
                    <td className={`${TD} whitespace-nowrap`}>{fmtDayWd(lang, r.date)}</td>
                    <td className={`${TD} tabular-nums`}>{r.period}</td>
                    <td className={`${TD} whitespace-nowrap`}>{t(subj(r.subjectId).name)}</td>
                    <td className={TD}>
                      <Badge tone={ATT[r.status].tone}>{t(ATT[r.status].label)}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          ) : (
            <div className="card-pad">
              <EmptyRow>{t({ ru: "В этой четверти пропусков и опозданий нет.", uz: "Bu chorakda qoldirish va kechikishlar yo'q." })}</EmptyRow>
            </div>
          )}
        </section>
      </>
    );
  }

  if (tab === "account") {
    const invite = telegramStartLink(`s_${school.slug}_st_${st.id}`) ?? `https://${school.slug}.${PRODUCT.rootDomain}/login?invite=${st.id}`;
    body = (
      <StudentAccount
        st={{ id: st.id, firstName: st.firstName, lastName: st.lastName, classId: st.classId, login: st.login, telegram: st.telegram }}
        classes={classes}
        invite={invite}
        qr={<QrCode value={invite} size={148} label={t({ ru: "QR-код привязки Telegram", uz: "Telegramni ulash QR-kodi" })} />}
        root={root}
      />
    );
  }

  return (
    <>
      <Link href={`${root}/students`} className="mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ChevronLeft size={17} />
        {t({ ru: "Ученики", uz: "O'quvchilar" })}
      </Link>
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <Avatar name={name} size={56} />
        <div className="min-w-0 flex-1">
          <h1 className="h-display text-[26px] sm:text-[32px]">{name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[14.5px] text-muted">
            <span className="font-semibold text-ink-2">{t(cls.name)}</span>
            <span>·</span>
            <span>{st.login}</span>
            {st.risk.length > 0 && <Badge tone="bad">{t({ ru: "Зона риска", uz: "Xavf guruhi" })}</Badge>}
          </div>
        </div>
      </div>
      {tabs}
      {body}
    </>
  );
}
