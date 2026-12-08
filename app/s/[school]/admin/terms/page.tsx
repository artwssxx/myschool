import type { Metadata } from "next";
import { I } from "@/components/icons";
import { BellsEditor, MovedDays } from "@/components/admin/TermsEditor";
import { Badge, TD, TDN, TH, TableWrap } from "@/components/admin/ui";
import { CardHead, PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { daysBetween, fmtDayWd, fmtRange } from "@/lib/admin/format";
import { schoolDaysIn } from "@/lib/admin/school";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { addDays, HOLIDAYS } from "@/lib/data";
import { tr, type L } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Четверти и звонки", uz: "Choraklar va qo'ng'iroqlar" }) };
}

export default async function AdminTerms({ params }: { params: SchoolParams }) {
  const { lang, data, school } = await adminCtx(params);
  const t = (s: L) => tr(lang, s);
  const qs = [...data.quarters].sort((a, b) => a.n - b.n);
  const first = qs[0].start;
  const last = qs[qs.length - 1].end;
  const total = schoolDaysIn(first, last, school.weekDays).length;
  const passed = schoolDaysIn(first, addDays(data.today, -1), school.weekDays).length;
  const breaks = qs.slice(1).map((q, i) => ({ n: i + 1, from: addDays(qs[i].end, 1), to: addDays(q.start, -1) }));
  const holidays = Object.entries(HOLIDAYS).filter(([d]) => d >= first && d <= last).sort(([a], [b]) => a.localeCompare(b));
  return (
    <>
      <PageTitle>{t({ ru: "Четверти и звонки", uz: "Choraklar va qo'ng'iroqlar" })}</PageTitle>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="grid min-w-0 content-start gap-4">
          <section className="card min-w-0 overflow-hidden">
            <div className="card-pad pb-2">
              <CardHead icon={I.Calendar} title={t({ ru: `Учебный год ${first.slice(0, 4)}/${last.slice(2, 4)}`, uz: `${first.slice(0, 4)}/${last.slice(2, 4)} o'quv yili` })} />
              <p className="m-0 text-[14px] text-ink-2">
                {fmtRange(lang, first, last)} · {t({ ru: `учебных дней ${total}, прошло ${passed}`, uz: `o'quv kunlari ${total}, o'tdi ${passed}` })} · {t({ ru: `${school.weekDays}-дневная неделя`, uz: `${school.weekDays} kunlik hafta` })}
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={t({ ru: `Пройдено ${Math.round((passed / total) * 100)}% года`, uz: `Yilning ${Math.round((passed / total) * 100)}% o'tdi` })}>
                <div className="h-full rounded-full bg-pri" style={{ width: `${(passed / total) * 100}%` }} />
              </div>
            </div>
            <TableWrap>
              <thead>
                <tr>
                  <th className={TH}>{t({ ru: "Четверть", uz: "Chorak" })}</th>
                  <th className={TH}>{t({ ru: "Даты", uz: "Sanalar" })}</th>
                  <th className={`${TH} text-right`}>{t({ ru: "Учебных дней", uz: "O'quv kunlari" })}</th>
                  <th className={TH} />
                </tr>
              </thead>
              <tbody>
                {qs.map((q) => {
                  const cur = data.today >= q.start && data.today <= q.end;
                  const done = data.today > q.end;
                  return (
                    <tr key={q.n} className={cur ? "bg-pri-soft" : ""}>
                      <td className={`${TD} font-bold`}>{t({ ru: `${q.n}-я`, uz: `${q.n}-chorak` })}</td>
                      <td className={`${TD} whitespace-nowrap`}>{fmtRange(lang, q.start, q.end)}</td>
                      <td className={TDN}>{schoolDaysIn(q.start, q.end, school.weekDays).length}</td>
                      <td className={TD}>{cur ? <Badge tone="pri">{t({ ru: `идёт · ещё ${daysBetween(data.today, q.end)} дн.`, uz: `davom etmoqda · ${daysBetween(data.today, q.end)} kun` })}</Badge> : done ? <Badge>{t({ ru: "завершена", uz: "tugagan" })}</Badge> : null}</td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
          </section>
          <section className="card card-pad min-w-0">
            <CardHead icon={I.Sun} title={t({ ru: "Каникулы и праздники", uz: "Ta'tillar va bayramlar" })} />
            <ul className="m-0 grid grid-cols-1 list-none gap-1.5 p-0 text-[14px]">
              {breaks.map((b) => (
                <li key={`b${b.n}`} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-field bg-surface-2 px-3 py-2">
                  <span className="min-w-[9.5rem] font-semibold">{fmtRange(lang, b.from, b.to)}</span>
                  <span className="text-ink-2">{t({ ru: `Каникулы после ${b.n}-й четверти`, uz: `${b.n}-chorakdan keyingi ta'til` })}</span>
                </li>
              ))}
              {holidays.map(([d, name]) => (
                <li key={d} className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-field px-3 py-2 ${d === data.today ? "bg-acc-soft" : ""}`}>
                  <span className="min-w-[9.5rem] font-semibold">{fmtDayWd(lang, d)}</span>
                  <span className="text-ink-2">{t(name)}</span>
                  {d === data.today && <Badge tone="acc">{t({ ru: "сегодня", uz: "bugun" })}</Badge>}
                </li>
              ))}
            </ul>
            <p className="mb-0 mt-3 text-[12.5px] text-muted">{t({ ru: "Четверти и праздники задаются календарём Минпросвещения (общий для всех школ) — здесь только просмотр.", uz: "Choraklar va bayramlar Maktabgacha va maktab ta'limi vazirligi taqvimi bo'yicha (barcha maktablar uchun umumiy) — bu yerda faqat ko'rish." })}</p>
          </section>
        </div>
        <div className="grid min-w-0 content-start gap-4">
          <BellsEditor bells={data.bells} />
          <MovedDays weekDays={school.weekDays} today={data.today} />
        </div>
      </div>
    </>
  );
}
