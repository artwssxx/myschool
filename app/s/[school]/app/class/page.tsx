import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import CopyButton from "@/components/student/CopyButton";
import { fmtPct, quarterLabel } from "@/components/student/format";
import { Card, CardHead, PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { fmtAvg, subjectById } from "@/lib/data";
import { plural, tr, type L } from "@/lib/i18n";
import { byName, classHead, parallelPlaces, topByAttendance, topByMarks, type PlaceRow } from "@/lib/student/classmates";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Мой класс", uz: "Mening sinfim" }) };
}

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

export default async function ClassPage({ params }: { params: SchoolParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("class")) notFound();
  const t = (x: L) => tr(lang, x);
  const app = `${base}/app`;
  const cls = data.classGroup;
  const qn = data.currentQuarter;
  const q = data.quarters.find((x) => x.n === qn);
  const curator = data.staff.find((s) => s.id === cls.homeroomTeacherId);
  const head = classHead(cls.id, cls.students);
  const students = byName(cls.students);
  const qMarks = data.marks.filter((m) => m.quarter === qn);
  const qAtt = q ? data.attendance.filter((a) => a.date >= q.start && a.date <= q.end) : data.attendance;
  const byMarks = topByMarks(cls.students, qMarks);
  const byAtt = topByAttendance(cls.students, qAtt);
  const parallel = parallelPlaces(data.classes, cls.id);
  const mineParallel = parallel.find((p) => p.mine);
  const myName = (s: { id: string }) => s.id === data.me.id;
  const curatorSubjects = curator ? curator.subjectIds.map((id) => t(subjectById(data, id).name)).join(", ") : "";

  const classmates = (
    <Card>
      <CardHead icon={I.Users} title={t({ ru: "Одноклассники", uz: "Sinfdoshlar" })} />
      <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
        {students.map((s, i) => (
          <li key={s.id} className="flex min-h-11 items-center gap-3 border-b border-line py-2 last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0">
            <span className="w-6 flex-none text-right text-[13px] tabular-nums text-muted">{i + 1}</span>
            <span className={`min-w-0 flex-1 truncate text-[14.5px] ${myName(s) ? "font-extrabold text-ink" : "text-ink-2"}`}>
              {s.lastName} {s.firstName}
            </span>
            {head?.id === s.id && <span className="chip flex-none bg-acc-soft text-acc-text">{t({ ru: "староста", uz: "sinf sardori" })}</span>}
            {myName(s) && <span className="chip flex-none bg-pri-soft text-pri-text">{t({ ru: "вы", uz: "siz" })}</span>}
          </li>
        ))}
      </ul>
    </Card>
  );

  return (
    <>
      <PageTitle>
        {t({ ru: "Мой класс", uz: "Mening sinfim" })} <span className="text-muted">{t(cls.name)}</span>
      </PageTitle>
      <p className="-mt-2 mb-5 text-[14px] text-muted">
        {t({ ru: `${cls.students.length} ${plural(cls.students.length, "ученик", "ученика", "учеников")}`, uz: `${cls.students.length} nafar o'quvchi` })} · {quarterLabel(lang, qn)}
      </p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          {curator && (
            <Card>
              <CardHead icon={I.User} title={t({ ru: "Классный руководитель", uz: "Sinf rahbari" })} />
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-pri-soft text-[18px] font-extrabold text-pri-text" aria-hidden="true">
                  {initials(curator.name)}
                </span>
                <div className="min-w-0">
                  <div className="text-[18px] font-extrabold text-ink [overflow-wrap:anywhere]">{curator.name}</div>
                  {curatorSubjects && <div className="text-[14px] text-muted">{curatorSubjects}</div>}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a href={`tel:${curator.phone.replace(/\s/g, "")}`} className="btn btn-pri">
                  <I.Phone size={16} />
                  {t({ ru: "Позвонить", uz: "Qo'ng'iroq qilish" })}
                </a>
                {school.modules.includes("messages") && (
                  <Link href={`${app}/messages?compose=1&to=${curator.id}`} className="btn btn-sec">
                    <I.Mail size={16} />
                    {t({ ru: "Написать", uz: "Yozish" })}
                  </Link>
                )}
                <CopyButton value={curator.phone} label={{ ru: "Копировать номер", uz: "Raqamni nusxalash" }} />
              </div>
              <dl className="mt-4 grid grid-cols-1 gap-2 text-[14px] sm:grid-cols-2">
                <div className="flex justify-between gap-2 rounded-field bg-surface-2 px-3 py-2.5">
                  <dt className="text-muted">{t({ ru: "Телефон", uz: "Telefon" })}</dt>
                  <dd className="font-bold tabular-nums text-ink">{curator.phone}</dd>
                </div>
                <div className="flex justify-between gap-2 rounded-field bg-surface-2 px-3 py-2.5">
                  <dt className="text-muted">Telegram</dt>
                  <dd className="font-bold text-ink">{curator.telegram ? t({ ru: "на связи", uz: "aloqada" }) : t({ ru: "не подключён", uz: "ulanmagan" })}</dd>
                </div>
              </dl>
              {school.modules.includes("excuses") && (
                <Link href={`${app}/excuses`} className="mt-3 inline-flex min-h-10 items-center gap-1 text-[14px] font-bold text-pri-text hover:underline">
                  {t({ ru: "Справки и объяснительные — классному руководителю", uz: "Ma'lumotnomalar va tushuntirishlar — sinf rahbariga" })}
                  <I.ChevronRight size={15} />
                </Link>
              )}
            </Card>
          )}

          <div className="hidden lg:block">{classmates}</div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {head && (
            <Card>
              <CardHead icon={I.Star} title={t({ ru: "Староста", uz: "Sinf sardori" })} />
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-acc-soft text-[15px] font-extrabold text-acc-text" aria-hidden="true">
                  {head.firstName[0]}
                  {head.lastName[0]}
                </span>
                <div className="min-w-0">
                  <div className="text-[15px] font-bold text-ink">{head.lastName} {head.firstName}{myName(head) && ` (${t({ ru: "вы", uz: "siz" })})`}</div>
                  <div className="text-[13px] text-muted">{t({ ru: "Объявления класса, дежурства, сбор документов", uz: "Sinf e'lonlari, navbatchilik, hujjatlarni yig'ish" })}</div>
                </div>
              </div>
            </Card>
          )}

          <TopCard
            title={t({ ru: "Лучшие по оценкам", uz: "Baholar bo'yicha eng yaxshilar" })}
            icon={I.Trophy}
            rows={byMarks}
            me={data.me.id}
            lang={lang}
            note={t({ ru: "Места по среднему баллу за четверть. Баллы одноклассников не показываем.", uz: "Chorak o'rtacha bali bo'yicha o'rinlar. Sinfdoshlarning ballari ko'rsatilmaydi." })}
          />
          <TopCard
            title={t({ ru: "Лучшие по посещаемости", uz: "Davomat bo'yicha eng yaxshilar" })}
            icon={I.CheckCircle}
            rows={byAtt}
            me={data.me.id}
            lang={lang}
            note={t({ ru: "Меньше пропущенных уроков за четверть — выше место.", uz: "Chorakda kamroq qoldirilgan dars — yuqoriroq o'rin." })}
          />

          {mineParallel && parallel.length > 1 && (
            <Card>
              <CardHead icon={I.Chart} title={t({ ru: "Класс в параллели", uz: "Sinf parallelda" })} />
              <p className="mb-3 text-[14px] text-ink-2">
                {t({
                  ru: `${t(cls.name)} — ${mineParallel.place}-е место из ${parallel.length} по среднему баллу.`,
                  uz: `${t(cls.name)} — o'rtacha ball bo'yicha ${parallel.length} tadan ${mineParallel.place}-o'rin.`,
                })}
              </p>
              <ul className="flex flex-col gap-1.5">
                {parallel.map((p) => (
                  <li key={p.cls.id} className={`flex items-center gap-3 rounded-field px-3 py-2 text-[14px] ${p.mine ? "bg-pri-soft text-pri-text" : "bg-surface-2 text-ink-2"}`}>
                    <span className="w-6 flex-none font-bold tabular-nums">{p.place}</span>
                    <span className="flex-1 font-semibold">{t(p.cls.name)}</span>
                    <span className="tabular-nums">{fmtAvg(p.cls.avg)}</span>
                    <span className="w-14 text-right tabular-nums text-muted">{fmtPct(p.cls.attendance / 100)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[12.5px] text-muted">{t({ ru: "Средний балл класса и посещаемость за четверть", uz: "Sinfning o'rtacha bali va chorakdagi davomat" })}</p>
            </Card>
          )}
          <div className="lg:hidden">{classmates}</div>
        </div>
      </div>
    </>
  );
}

function TopCard({ title, icon, rows, me, lang, note }: { title: string; icon: (p: { size?: number }) => React.ReactNode; rows: PlaceRow[]; me: string; lang: "ru" | "uz"; note: string }) {
  const top = rows.filter((r) => r.place <= 5).slice(0, 7);
  const mine = rows.find((r) => r.student.id === me);
  const showMine = mine && !top.some((r) => r.student.id === me);
  const row = (r: PlaceRow) => (
    <li key={r.student.id} className={`flex min-h-10 items-center gap-3 rounded-field px-3 py-1.5 text-[14px] ${r.student.id === me ? "bg-pri-soft font-bold text-pri-text" : "text-ink-2"}`}>
      <span className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-[13px] font-extrabold tabular-nums ${r.place <= 3 ? "bg-acc-soft text-acc-text" : "bg-surface-2 text-muted"}`}>{r.place}</span>
      <span className="min-w-0 flex-1 truncate">
        {r.student.lastName} {r.student.firstName}
      </span>
      {r.student.id === me && <span className="text-[12.5px]">{tr(lang, { ru: "вы", uz: "siz" })}</span>}
    </li>
  );
  return (
    <Card>
      <CardHead icon={icon} title={title} />
      <ul className="flex flex-col gap-0.5">{top.map(row)}</ul>
      {showMine && mine && (
        <>
          <div className="my-1 pl-6 text-[13px] text-muted" aria-hidden="true">···</div>
          <ul>{row(mine)}</ul>
        </>
      )}
      <p className="mt-2 text-[12.5px] text-muted">{note}</p>
    </Card>
  );
}
