import Link from "next/link";
import { I } from "@/components/icons";
import { Card, Empty, MarkBadge, SubjectDot, SubjectIcon } from "@/components/ui";
import { fmtAvg, subjectById, teacherName } from "@/lib/data";
import type { Mark, Quarter, SchoolData } from "@/lib/data/types";
import { fmtDay, fmtDayLong, plural, tr, type Lang } from "@/lib/i18n";
import { MARK_KIND, quarterState, type ClassRank, type GradeBookRow, type SubjectSummary, type Trend } from "@/lib/marks";

// Вкладки страницы «Оценки». Серверные компоненты: данные приходят готовыми из lib/marks.

function markTitle(lang: Lang, m: Mark): string {
  return [fmtDay(lang, m.date), tr(lang, MARK_KIND[m.kind]), m.topic ? tr(lang, m.topic) : ""].filter(Boolean).join(" · ");
}

/** Ряд оценок; контрольные обведены. */
function MarkRow({ lang, marks }: { lang: Lang; marks: Mark[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={tr(lang, { ru: "Оценки", uz: "Baholar" })}>
      {marks.map((m) => (
        <li key={m.id} title={markTitle(lang, m)}>
          <MarkBadge value={m.value} size="sm" control={m.kind === "control"} />
          <span className="sr-only">{markTitle(lang, m)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Изменение среднего к прошлой четверти: иконка, знак и число. */
export function MarksTrend({ lang, trend }: { lang: Lang; trend: Trend | null }) {
  if (!trend) return <span className="text-[13px] text-muted">—</span>;
  const tone = trend.dir === "up" ? "text-good" : trend.dir === "down" ? "text-bad" : "text-muted";
  const rot = trend.dir === "up" ? "-rotate-45" : trend.dir === "down" ? "rotate-45" : "";
  const sign = trend.delta > 0 ? "+" : trend.delta < 0 ? "−" : "";
  const label =
    trend.dir === "flat"
      ? tr(lang, { ru: "без изменений к прошлой четверти", uz: "o'tgan chorakka nisbatan o'zgarishsiz" })
      : tr(lang, { ru: `${sign}${fmtAvg(Math.abs(trend.delta))} к прошлой четверти`, uz: `o'tgan chorakka nisbatan ${sign}${fmtAvg(Math.abs(trend.delta))}` });
  return (
    <span className={`inline-flex items-center gap-0.5 text-[13px] font-bold tabular-nums ${tone}`} title={label}>
      <I.ArrowRight size={15} className={rot} />
      {trend.delta === 0 ? "0" : `${sign}${fmtAvg(Math.abs(trend.delta))}`}
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Выбор четверти: будущие недоступны. */
export function MarksQuarterPicker({
  lang,
  quarters,
  today,
  current,
  href,
}: {
  lang: Lang;
  quarters: Quarter[];
  today: string;
  current: number;
  href: (q: number) => string;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      <span className="text-[13px] font-bold text-muted">{tr(lang, { ru: "Четверть", uz: "Chorak" })}</span>
      <div className="inline-flex rounded-btn border border-line-2 p-0.5">
        {quarters.map((q) => {
          const future = quarterState(q, today) === "future";
          const on = q.n === current;
          const cls = `inline-flex min-h-10 min-w-10 items-center justify-center rounded-btn px-3 text-[14px] font-extrabold tabular-nums`;
          if (future)
            return (
              <span
                key={q.n}
                className={`${cls} text-muted opacity-50`}
                aria-disabled="true"
                title={tr(lang, { ru: "Ещё не началась", uz: "Hali boshlanmagan" })}
              >
                {q.n}
              </span>
            );
          return (
            <Link
              key={q.n}
              href={href(q.n)}
              aria-current={on ? "page" : undefined}
              className={`${cls} ${on ? "bg-ink text-surface" : "text-ink-2 hover:bg-surface-2"}`}
            >
              {q.n}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

/** «По предметам»: оценки четверти, средний, прогноз/итог, динамика. */
export function MarksBySubject({
  lang,
  data,
  rows,
  quarterLive,
  planHref,
}: {
  lang: Lang;
  data: SchoolData;
  rows: SubjectSummary[];
  quarterLive: boolean;
  /** Ссылка на планировщик по предмету: «До 5: ещё 2 пятёрки» становится ссылкой. */
  planHref?: (subjectId: string) => string;
}) {
  const withMarks = rows.filter((r) => r.marks.length);
  // В первой четверти сравнивать не с чем — колонку динамики не показываем.
  const hasTrend = rows.some((r) => r.trend);
  const without = rows.filter((r) => !r.marks.length);
  return (
    <Card className="!py-1">
      <ul className="divide-y divide-line">
        {withMarks.map((r) => (
          <li key={r.subject.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 py-4 md:flex md:gap-5">
            <div className="flex min-w-0 items-center gap-3 md:w-[240px] md:flex-none">
              <SubjectIcon subject={r.subject} size={38} />
              <div className="min-w-0">
                <div className="truncate text-[15px] font-bold">{tr(lang, r.subject.name)}</div>
                <div className="truncate text-[13px] text-muted">{teacherName(data, r.subject.teacherId)}</div>
              </div>
            </div>
            <div className="flex items-center gap-3 md:order-last md:flex-none md:gap-5">
              {hasTrend && (
                <div className="hidden w-[64px] md:block">
                  <MarksTrend lang={lang} trend={r.trend} />
                </div>
              )}
              <div className="text-right md:w-[64px]">
                <div className="text-[18px] font-extrabold tabular-nums">{fmtAvg(r.avg)}</div>
                <div className="text-[11.5px] font-semibold text-muted">{tr(lang, { ru: "средний", uz: "o'rtacha" })}</div>
              </div>
              <div className="flex flex-col items-end md:w-[64px]">
                {r.grade != null && <MarkBadge value={r.grade} />}
                <div className="mt-0.5 text-[11.5px] font-semibold text-muted">
                  {quarterLive ? tr(lang, { ru: "прогноз", uz: "prognoz" }) : tr(lang, { ru: "итог", uz: "yakuniy" })}
                </div>
              </div>
            </div>
            <div className="col-span-2 min-w-0 md:flex-1">
              <div className="flex items-start justify-between gap-3">
                <MarkRow lang={lang} marks={r.marks} />
                {r.trend && (
                  <span className="flex-none pt-1 md:hidden">
                    <MarksTrend lang={lang} trend={r.trend} />
                  </span>
                )}
              </div>
              {quarterLive && r.toNext != null && r.toNext <= 5 && r.grade != null && (() => {
                const text = tr(lang, {
                  ru: `До «${r.grade + 1}»: ещё ${r.toNext} ${plural(r.toNext, "пятёрка", "пятёрки", "пятёрок")}`,
                  uz: `«${r.grade + 1}» uchun yana ${r.toNext} ta «5» kerak`,
                });
                return planHref ? (
                  <Link href={planHref(r.subject.id)} className="mt-1 inline-flex min-h-8 items-center gap-1 text-[12.5px] font-semibold text-pri-text hover:underline">
                    {text}
                    <I.ChevronRight size={13} />
                  </Link>
                ) : (
                  <div className="mt-2 text-[12.5px] font-semibold text-pri-text">{text}</div>
                );
              })()}
            </div>
          </li>
        ))}
        {without.length > 0 && (
          <li className="py-4 text-[14px] text-muted">
            <span className="font-semibold text-ink-2">{tr(lang, { ru: "Пока без оценок: ", uz: "Hozircha baho yo'q: " })}</span>
            {without.map((r) => tr(lang, r.subject.name)).join(", ")}
          </li>
        )}
      </ul>
      {!withMarks.length && (
        <div className="py-4">
          <Empty icon={I.Chart}>{tr(lang, { ru: "В этой четверти оценок пока нет.", uz: "Bu chorakda hali baholar yo'q." })}</Empty>
        </div>
      )}
    </Card>
  );
}

/** Подпись под списком: как читать оценки. */
export function MarksLegend({ lang }: { lang: Lang }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-muted">
      <span className="inline-flex items-center gap-2">
        <MarkBadge value={4} size="sm" control />
        {tr(lang, { ru: "контрольная — весит вдвое", uz: "nazorat ishi — ikki barobar og'ir" })}
      </span>
      <span>
        {tr(lang, { ru: "Четвертная: 4,5 и выше — «5», 3,5 — «4», 2,5 — «3»", uz: "Chorak bahosi: 4,5 va undan yuqori — «5», 3,5 — «4», 2,5 — «3»" })}
      </span>
    </div>
  );
}

/** «По дням»: новые дни сверху. */
export function MarksByDay({ lang, data, days }: { lang: Lang; data: SchoolData; days: { date: string; marks: Mark[] }[] }) {
  if (!days.length)
    return (
      <Card>
        <Empty icon={I.Chart}>{tr(lang, { ru: "В этой четверти оценок пока нет.", uz: "Bu chorakda hali baholar yo'q." })}</Empty>
      </Card>
    );
  return (
    <div className="flex flex-col gap-4">
      {days.map((d) => (
        <Card key={d.date} className="!py-3">
          <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2.5 pt-1">
            <h2 className="text-[15px] font-bold first-letter:uppercase">{fmtDayLong(lang, d.date)}</h2>
            <span className="text-[13px] text-muted">
              {d.marks.length} {lang === "ru" ? plural(d.marks.length, "оценка", "оценки", "оценок") : "ta baho"}
            </span>
          </div>
          <ul className="divide-y divide-line">
            {d.marks.map((m) => {
              const subj = subjectById(data, m.subjectId);
              return (
                <li key={m.id} className="flex items-center gap-3 py-2.5">
                  <MarkBadge value={m.value} control={m.kind === "control"} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-semibold">
                      <SubjectDot subject={subj} label={tr(lang, subj.name)} />
                    </div>
                    {m.topic && <div className="truncate pl-[18px] text-[13px] text-muted">{tr(lang, m.topic)}</div>}
                  </div>
                  <span className={`chip flex-none ${m.kind === "control" ? "bg-acc-soft text-acc-text" : "bg-surface-2 text-ink-2"}`}>
                    {tr(lang, MARK_KIND[m.kind])}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
    </div>
  );
}

/** «Табель»: предметы × четверти + год. Таблица прокручивается по горизонтали на телефоне. */
export function MarksGradeBook({ lang, data, rows, quarterAvgs }: { lang: Lang; data: SchoolData; rows: GradeBookRow[]; quarterAvgs: (number | null)[] }) {
  const states = data.quarters.map((q) => quarterState(q, data.today));
  const yearOpen = states.some((s) => s !== "past");
  const yearAvg = (() => {
    const v = quarterAvgs.filter((x): x is number => x != null);
    return v.length ? Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 100) / 100 : null;
  })();
  const th = "px-3 py-3 text-center text-[12.5px] font-bold text-muted";
  const sticky = "sticky left-0 z-[1] bg-surface";
  return (
    <>
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-[14px]">
            <caption className="sr-only">{tr(lang, { ru: "Табель: четвертные и годовые оценки", uz: "Tabel: chorak va yillik baholar" })}</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className={`${sticky} px-4 py-3 text-left text-[12.5px] font-bold text-muted`}>
                  {tr(lang, { ru: "Предмет", uz: "Fan" })}
                </th>
                {data.quarters.map((q, i) => (
                  <th key={q.n} scope="col" className={th}>
                    <div className="whitespace-nowrap">{tr(lang, { ru: `${q.n} четв.`, uz: `${q.n}-chorak` })}</div>
                    {states[i] === "current" && <div className="text-[11px] font-semibold text-pri-text">{tr(lang, { ru: "прогноз", uz: "prognoz" })}</div>}
                  </th>
                ))}
                <th scope="col" className={`${th} bg-surface-2`}>
                  <div>{tr(lang, { ru: "Год", uz: "Yil" })}</div>
                  {yearOpen && <div className="text-[11px] font-semibold text-pri-text">{tr(lang, { ru: "прогноз", uz: "prognoz" })}</div>}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.subject.id} className="border-b border-line last:border-0">
                  <th scope="row" className={`${sticky} max-w-[190px] px-4 py-2.5 text-left font-semibold`}>
                    <SubjectDot subject={r.subject} label={tr(lang, r.subject.name)} />
                  </th>
                  {r.quarters.map((g, i) => (
                    <td key={i} className="px-3 py-2 text-center">
                      {g != null ? <MarkBadge value={g} size="sm" /> : <span className="text-muted">—</span>}
                    </td>
                  ))}
                  <td className="bg-surface-2 px-3 py-2 text-center">
                    {r.year != null ? <MarkBadge value={r.year} size="sm" /> : <span className="text-muted">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-line-2">
                <th scope="row" className={`${sticky} px-4 py-3 text-left text-[13px] font-bold text-ink-2`}>
                  {tr(lang, { ru: "Средний балл", uz: "O'rtacha ball" })}
                </th>
                {quarterAvgs.map((v, i) => (
                  <td key={i} className="px-3 py-3 text-center text-[14px] font-extrabold tabular-nums">
                    {v != null ? fmtAvg(v) : <span className="font-normal text-muted">—</span>}
                  </td>
                ))}
                <td className="bg-surface-2 px-3 py-3 text-center text-[14px] font-extrabold tabular-nums">{fmtAvg(yearAvg)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      <p className="mt-3 text-[12.5px] text-muted">
        {tr(lang, {
          ru: "Четвертная считается по среднему баллу, годовая — по четвертным. Пока четверть или год идут, это прогноз.",
          uz: "Chorak bahosi o'rtacha ball bo'yicha, yillik baho esa chorak baholari bo'yicha hisoblanadi. Chorak yoki yil tugamaguncha bu prognoz.",
        })}
      </p>
    </>
  );
}

/** «Рейтинг класса»: своё место и обезличенное распределение. Имён и баллов одноклассников нет. */
export function MarksRank({
  lang,
  rank,
  quarter,
  subjects,
}: {
  lang: Lang;
  rank: ClassRank;
  quarter: number;
  subjects: { id: string; name: string; mine: number | null; cls: number | null }[];
}) {
  if (rank.myAvg == null)
    return (
      <Card>
        <Empty icon={I.Chart}>
          {tr(lang, { ru: "Рейтинг появится, когда в четверти будут оценки.", uz: "Chorakda baholar paydo bo'lgach, reyting ko'rinadi." })}
        </Empty>
      </Card>
    );
  const max = Math.max(1, ...rank.bins.map((b) => b.count));
  const pct = Math.round(rank.belowShare * 100);
  const diff = rank.classAvg != null ? Math.round((rank.myAvg - rank.classAvg) * 100) / 100 : null;
  const pos = (v: number) => `${((Math.min(5, Math.max(2, v)) - 2) / 3) * 100}%`;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <Card>
        <div className="flex items-center gap-2 text-[14px] font-bold text-ink-2">
          <span className="text-muted">
            <I.Trophy size={17} />
          </span>
          {tr(lang, { ru: `Место в классе · ${quarter} четверть`, uz: `Sinfdagi o'rin · ${quarter}-chorak` })}
        </div>
        <div className="mt-4 flex items-end gap-3">
          <div className="h-display text-[64px] leading-none tabular-nums text-pri-text">{rank.place}</div>
          <div className="pb-1.5 text-[15px] font-semibold text-ink-2">{tr(lang, { ru: `из ${rank.total}`, uz: `${rank.total} o'quvchidan` })}</div>
        </div>
        <p className="mt-3 text-[15px] text-ink-2">
          {pct > 0
            ? tr(lang, { ru: `Ваш средний балл выше, чем у ${pct}% одноклассников.`, uz: `O'rtacha ballingiz sinfdoshlaringizning ${pct} foizidan yuqori.` })
            : tr(lang, {
                ru: "Есть куда расти — посмотрите слабые предметы на вкладке «По предметам».",
                uz: "O'sish uchun imkoniyat bor — «Fanlar bo'yicha» bo'limida zaif fanlarni ko'ring.",
              })}
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-btn bg-surface-2 px-3 py-2.5">
            <dt className="text-[12px] font-semibold text-muted">{tr(lang, { ru: "Ваш средний", uz: "Sizning o'rtachangiz" })}</dt>
            <dd className="text-[20px] font-extrabold tabular-nums">{fmtAvg(rank.myAvg)}</dd>
          </div>
          <div className="rounded-btn bg-surface-2 px-3 py-2.5">
            <dt className="text-[12px] font-semibold text-muted">{tr(lang, { ru: "Средний по классу", uz: "Sinf bo'yicha o'rtacha" })}</dt>
            <dd className="flex items-baseline gap-2 text-[20px] font-extrabold tabular-nums">
              {fmtAvg(rank.classAvg)}
              {diff != null && diff !== 0 && (
                <span className={`text-[13px] font-bold ${diff > 0 ? "text-good" : "text-bad"}`}>
                  {tr(lang, { ru: diff > 0 ? `вы +${fmtAvg(diff)}` : `вы −${fmtAvg(-diff)}`, uz: diff > 0 ? `siz +${fmtAvg(diff)}` : `siz −${fmtAvg(-diff)}` })}
                </span>
              )}
            </dd>
          </div>
        </dl>
        <p className="mt-5 flex gap-2 text-[12.5px] leading-snug text-muted">
          <span className="mt-px flex-none">
            <I.Lock size={15} />
          </span>
          {tr(lang, {
            ru: "Рейтинг обезличен: вы видите только своё место, имена и оценки одноклассников не показываются.",
            uz: "Reyting anonim: siz faqat o'z o'rningizni ko'rasiz, sinfdoshlarning ismlari va baholari ko'rsatilmaydi.",
          })}
        </p>
      </Card>

      <Card>
        <div className="text-[14px] font-bold text-ink-2">{tr(lang, { ru: "Средние баллы в классе", uz: "Sinfdagi o'rtacha ballar" })}</div>
        <div className="mt-1 text-[12.5px] text-muted">{tr(lang, { ru: "Сколько учеников в каждом интервале", uz: "Har bir oraliqda nechta o'quvchi" })}</div>
        <div
          className="mt-6 flex h-[180px] items-end gap-[2px] border-b border-line-2"
          role="img"
          aria-label={tr(lang, { ru: "Распределение средних баллов класса", uz: "Sinf o'rtacha ballari taqsimoti" })}
        >
          {rank.bins.map((b) => {
            const label = `${fmtAvg(b.from)}–${fmtAvg(b.to)}: ${b.count}`;
            return (
              <div key={b.from} className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={label}>
                {b.mine && (
                  <span className="mb-1 rounded-chip bg-pri px-1.5 py-0.5 text-[11px] font-extrabold leading-none text-pri-ink">
                    {tr(lang, { ru: "Вы", uz: "Siz" })}
                  </span>
                )}
                <div
                  className={`w-full max-w-[56px] rounded-t-sm ${b.mine ? "bg-pri" : "bg-pri-soft-2 group-hover:bg-line-2"}`}
                  style={{ height: b.count ? `${Math.max(4, (b.count / max) * 132)}px` : "2px" }}
                />
              </div>
            );
          })}
        </div>
        <div className="relative mt-1.5 flex gap-[2px] text-[11px] tabular-nums text-muted" aria-hidden="true">
          {rank.bins.map((b) => (
            <div key={b.from} className="min-w-0 flex-1">
              {Math.round(b.from * 100) % 50 === 0 ? fmtAvg(b.from).replace(/0$/, "") : ""}
            </div>
          ))}
        </div>
        {(() => {
          const b = rank.bins.find((x) => x.mine);
          if (!b) return null;
          const others = b.count - 1;
          return (
            <p className="mt-4 text-[13px] text-ink-2">
              {tr(lang, {
                ru: `Ваш интервал ${fmtAvg(b.from)}–${fmtAvg(b.to)}: ${others ? `вы и ещё ${others} ${plural(others, "ученик", "ученика", "учеников")}` : "только вы"}.`,
                uz: `Sizning oralig'ingiz ${fmtAvg(b.from)}–${fmtAvg(b.to)}: ${others ? `siz va yana ${others} nafar o'quvchi` : "faqat siz"}.`,
              })}
            </p>
          );
        })()}
        <div className="sr-only">
          <table>
            <caption>{tr(lang, { ru: "Число учеников по интервалам среднего балла", uz: "O'rtacha ball oraliqlari bo'yicha o'quvchilar soni" })}</caption>
            <tbody>
              {rank.bins.map((b) => (
                <tr key={b.from}>
                  <th scope="row">{`${fmtAvg(b.from)}–${fmtAvg(b.to)}`}</th>
                  <td>{b.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[14px] font-bold text-ink-2">{tr(lang, { ru: "Вы и класс по предметам", uz: "Fanlar bo'yicha siz va sinf" })}</div>
          <div className="flex items-center gap-4 text-[12.5px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-pri ring-2 ring-surface" />
              {tr(lang, { ru: "вы", uz: "siz" })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-[3px] rounded-full bg-muted" />
              {tr(lang, { ru: "средний по классу", uz: "sinf o'rtachasi" })}
            </span>
          </div>
        </div>
        <ul className="mt-3 divide-y divide-line">
          {subjects.map((s) => (
            <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 py-2.5 sm:grid-cols-[200px_minmax(0,1fr)_96px]">
              <div className="min-w-0 truncate text-[14px] font-semibold">{s.name}</div>
              <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-1 sm:col-start-2">
                <div className="relative h-5">
                  <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-surface-2" />
                  {s.cls != null && (
                    <div className="absolute top-1/2 h-4 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-muted" style={{ left: pos(s.cls) }} />
                  )}
                  {s.mine != null && (
                    <div
                      className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pri ring-2 ring-surface"
                      style={{ left: pos(s.mine) }}
                    />
                  )}
                </div>
              </div>
              <div className="text-right text-[13px] tabular-nums text-muted">
                <span className="font-extrabold text-ink">{fmtAvg(s.mine)}</span> / {fmtAvg(s.cls)}
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-1 hidden justify-between pl-[216px] pr-[112px] text-[11px] tabular-nums text-muted sm:flex" aria-hidden="true">
          <span>2</span>
          <span>3</span>
          <span>4</span>
          <span>5</span>
        </div>
      </Card>
    </div>
  );
}

/** Сводка над списком предметов. */
export function MarksSummary({
  lang,
  avg,
  prevTrend,
  count,
  controls,
  rank,
  rankHref,
}: {
  lang: Lang;
  avg: number | null;
  prevTrend: Trend | null;
  count: number;
  controls: number;
  rank: ClassRank;
  rankHref: string;
}) {
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="card card-pad !py-4">
        <div className="text-[12.5px] font-semibold text-muted">{tr(lang, { ru: "Средний балл", uz: "O'rtacha ball" })}</div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="h-display text-[28px] tabular-nums">{fmtAvg(avg)}</span>
          {prevTrend && <MarksTrend lang={lang} trend={prevTrend} />}
        </div>
      </div>
      <div className="card card-pad !py-4">
        <div className="text-[12.5px] font-semibold text-muted">{tr(lang, { ru: "Оценок", uz: "Baholar" })}</div>
        <div className="mt-1 h-display text-[28px] tabular-nums">{count}</div>
      </div>
      <div className="card card-pad !py-4">
        <div className="text-[12.5px] font-semibold text-muted">{tr(lang, { ru: "Контрольных", uz: "Nazorat ishlari" })}</div>
        <div className="mt-1 h-display text-[28px] tabular-nums">{controls}</div>
      </div>
      <Link href={rankHref} className="card card-pad group !py-4 hover:bg-surface-2">
        <div className="flex items-center justify-between text-[12.5px] font-semibold text-muted">
          {tr(lang, { ru: "Место в классе", uz: "Sinfdagi o'rin" })}
          <I.ChevronRight size={15} />
        </div>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="h-display text-[28px] tabular-nums">{rank.myAvg != null ? rank.place : "—"}</span>
          {rank.myAvg != null && <span className="text-[13px] font-semibold text-muted">{tr(lang, { ru: `из ${rank.total}`, uz: `/ ${rank.total}` })}</span>}
        </div>
      </Link>
    </div>
  );
}
