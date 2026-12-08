import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { I } from "@/components/icons";
import StaffActions from "@/components/admin/StaffActions";
import { Badge, EmptyRow, Meter, Tile } from "@/components/admin/ui";
import { CardHead } from "@/components/ui";
import { attendanceFor, lastSchoolDays } from "@/lib/admin/attendance";
import { adminCtx } from "@/lib/admin/ctx";
import { dirOf } from "@/lib/admin/dir";
import { fmtDayWd } from "@/lib/admin/format";
import { roomLabel } from "@/lib/admin/labels";
import { getLang } from "@/lib/ctx";
import { tr, WEEKDAYS_SHORT, type L } from "@/lib/i18n";

type Params = Promise<{ school: string; id: string }>;

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Сотрудник", uz: "Xodim" }) };
}

export default async function AdminStaffCard({ params }: { params: Params }) {
  const { school, lang, data, sch, ad, root } = await adminCtx(params);
  const { id } = await params;
  const t = (s: L) => tr(lang, s);
  const s = data.staff.find((x) => x.id === id) ?? null;
  const dir = dirOf(data, ad);
  const back = (
    <Link href={`${root}/staff`} className="mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
      <I.ChevronLeft size={17} />
      {t({ ru: "Сотрудники", uz: "Xodimlar" })}
    </Link>
  );
  if (!s) {
    return (
      <>
        {back}
        <StaffActions id={decodeURIComponent(id)} base={null} dir={dir} root={root} weekly={0} fallback />
      </>
    );
  }

  const st = ad.staff[s.id];
  const lessons = ad.tt.lessons.filter((l) => l.teacherId === s.id);
  const cap = school.weekDays * data.bells.length;
  const days = lastSchoolDays(data.today, school.weekDays, 10);
  const missing = days.length ? attendanceFor(data, sch, ad, days[0], days[days.length - 1]).missing.filter((m) => m.teacherId === s.id) : [];
  const cname = (cid: string) => t(dir.classes[cid]?.name ?? { ru: cid, uz: cid });
  const subjectsByClass = st.classIds.map((cid) => ({ cid, subjects: [...new Set(lessons.filter((l) => l.classId === cid).map((l) => l.subjectId))], hours: lessons.filter((l) => l.classId === cid).length }));

  return (
    <>
      {back}
      <StaffActions id={s.id} base={s} dir={dir} root={root} weekly={lessons.length} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={I.Clock} tone="pri" value={st.hours} label={t({ ru: "Часов в неделю", uz: "Haftalik soat" })} hint={<Meter value={(st.hours / cap) * 100} tone={st.hours > cap * 0.8 ? "warn" : "pri"} label={`${st.hours}/${cap}`} />} />
        <Tile icon={I.Layers} value={st.classIds.length} label={t({ ru: "Классов", uz: "Sinflar" })} />
        <Tile icon={I.Users} value={st.curatorOf.length} label={t({ ru: "Классное руководство", uz: "Sinf rahbarligi" })} hint={st.curatorOf.map(cname).join(", ") || undefined} />
        <Tile icon={I.Alert} tone={missing.length ? "warn" : "good"} value={missing.length} label={t({ ru: "Не отмечена посещаемость", uz: "Davomat belgilanmagan" })} hint={t({ ru: "за 2 недели", uz: "2 haftada" })} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="card card-pad min-w-0">
          <CardHead icon={I.Calendar} title={t({ ru: "Расписание недели", uz: "Haftalik jadval" })} href={`${root}/timetable?view=teacher&id=${s.id}`} more={t({ ru: "Открыть", uz: "Ochish" })} />
          {lessons.length ? (
            <div className="overflow-x-auto">
              <div className="grid min-w-[520px] gap-1 text-[12.5px]" style={{ gridTemplateColumns: `2rem repeat(${school.weekDays}, minmax(0, 1fr))` }}>
                <span />
                {Array.from({ length: school.weekDays }, (_, wd) => (
                  <span key={wd} className="pb-1 text-center font-bold uppercase text-muted">
                    {WEEKDAYS_SHORT[lang][wd]}
                  </span>
                ))}
                {data.bells.map((b) => (
                  <Fragment key={b.period}>
                    <span className="flex items-center justify-center font-extrabold text-ink">{b.period}</span>
                    {Array.from({ length: school.weekDays }, (_, wd) => {
                      const l = lessons.find((x) => x.weekday === wd && x.period === b.period);
                      const subj = l ? dir.subjects[l.subjectId] : null;
                      return l && subj ? (
                        <span key={wd} className="min-w-0 rounded-[6px] bg-surface-2 px-1.5 py-1 leading-tight" style={{ boxShadow: `inset 3px 0 0 ${subj.color}` }} title={`${cname(l.classId)} · ${t(subj.name)} · ${t(roomLabel(l.room))}`}>
                          <span className="block truncate font-bold text-ink">{cname(l.classId)}</span>
                          <span className="block truncate text-muted">{t(subj.short)}</span>
                        </span>
                      ) : (
                        <span key={wd} className="rounded-[6px] border border-dashed border-line" />
                      );
                    })}
                  </Fragment>
                ))}
              </div>
            </div>
          ) : (
            <EmptyRow icon={I.Calendar}>{t({ ru: "Уроков по расписанию нет.", uz: "Jadval bo'yicha darslar yo'q." })}</EmptyRow>
          )}
        </section>

        <div className="grid min-w-0 content-start gap-4">
          <section className="card card-pad">
            <CardHead icon={I.Layers} title={t({ ru: "Классы и предметы", uz: "Sinflar va fanlar" })} />
            {subjectsByClass.length ? (
              <ul className="m-0 grid grid-cols-1 list-none gap-1.5 p-0">
                {subjectsByClass.map((c) => (
                  <li key={c.cid} className="flex items-center gap-3 text-[14px]">
                    <span className="min-w-[3.2rem] font-bold">{cname(c.cid)}</span>
                    <span className="min-w-0 flex-1 truncate text-ink-2">{c.subjects.map((x) => t(dir.subjects[x].name)).join(", ")}</span>
                    <span className="text-[13px] tabular-nums text-muted">{t({ ru: `${c.hours} ч`, uz: `${c.hours} soat` })}</span>
                    {st.curatorOf.includes(c.cid) && <Badge tone="pri">{t({ ru: "кл. рук.", uz: "sinf rah." })}</Badge>}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyRow>{t({ ru: "Уроков не ведёт.", uz: "Dars o'tmaydi." })}</EmptyRow>
            )}
          </section>
          <section className="card card-pad">
            <CardHead icon={I.Alert} title={t({ ru: "Уроки без отметки посещаемости", uz: "Davomat belgilanmagan darslar" })} />
            {missing.length ? (
              <ul className="m-0 grid grid-cols-1 list-none gap-1.5 p-0">
                {missing.slice(0, 8).map((m) => (
                  <li key={`${m.date}:${m.period}:${m.classId}`} className="flex items-center gap-3 text-[14px]">
                    <span className="min-w-[6.5rem] text-muted">{fmtDayWd(lang, m.date, true)}</span>
                    <span className="font-bold">{cname(m.classId)}</span>
                    <span className="min-w-0 flex-1 truncate">
                      {m.period}-{t({ ru: "й урок", uz: "dars" })} · {t(dir.subjects[m.subjectId].name)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyRow>{t({ ru: "Все уроки отмечены.", uz: "Barcha darslar belgilangan." })}</EmptyRow>
            )}
          </section>
          <section className="card card-pad">
            <CardHead icon={I.Phone} title={t({ ru: "Контакты", uz: "Aloqa" })} />
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[14px]">
              <dt className="text-muted">{t({ ru: "Телефон", uz: "Telefon" })}</dt>
              <dd className="m-0 tabular-nums">{s.phone}</dd>
              <dt className="text-muted">Email</dt>
              <dd className="m-0 break-all">{st.email}</dd>
              <dt className="text-muted">{t({ ru: "Логин", uz: "Login" })}</dt>
              <dd className="m-0 font-mono">{st.login}</dd>
              <dt className="text-muted">Telegram</dt>
              <dd className="m-0">{s.telegram ? <Badge tone="good">{t({ ru: "привязан", uz: "ulangan" })}</Badge> : <Badge>{t({ ru: "не привязан", uz: "ulanmagan" })}</Badge>}</dd>
              <dt className="text-muted">{t({ ru: "Последний вход", uz: "Oxirgi kirish" })}</dt>
              <dd className="m-0">{fmtDayWd(lang, st.lastLogin)}</dd>
            </dl>
          </section>
        </div>
      </div>
    </>
  );
}
