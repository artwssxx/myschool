import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/icons";
import { Card, CardHead, PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { plural, tr, type L } from "@/lib/i18n";
import { classRating, RATING_RULES, type RatingKey } from "@/lib/student/rating";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Рейтинг", uz: "Reyting" }) };
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");

export default async function RatingPage({ params }: { params: SchoolParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("rating")) notFound();
  const t = (x: L) => tr(lang, x);
  const app = `${base}/app`;
  const rows = classRating(data, school.slug, { myClubs: data.clubs.filter((c) => c.joined).length });
  const me = rows.find((r) => r.student.id === data.me.id);
  const rule = (k: RatingKey) => RATING_RULES.find((r) => r.key === k)!;
  const total = rows.length;
  const ahead = me ? rows.filter((r) => r.score.total > me.score.total).sort((a, b) => a.score.total - b.score.total)[0] : undefined;
  const gap = me && ahead ? ahead.score.total - me.score.total : 0;
  const openWorkOffs = me?.counts.workoff ?? 0;

  // Что поможет подняться: конкретные действия по своим цифрам.
  const tips: { icon: (p: { size?: number }) => React.ReactNode; text: string; href?: string }[] = [];
  if (openWorkOffs > 0 && school.modules.includes("workoffs"))
    tips.push({
      icon: I.Repeat,
      text: t({
        ru: `Сдайте ${openWorkOffs} ${plural(openWorkOffs, "отработку", "отработки", "отработок")} — вернёте ${openWorkOffs * 5} ${plural(openWorkOffs * 5, "балл", "балла", "баллов")}.`,
        uz: `${openWorkOffs} ta qayta topshirishni topshiring — ${openWorkOffs * 5} ball qaytadi.`,
      }),
      href: `${app}/workoffs`,
    });
  if (me && me.counts.absent > 0 && school.modules.includes("excuses"))
    tips.push({
      icon: I.FileText,
      text: t({
        ru: "Пропуск по болезни или олимпиаде — принесите справку, тогда он не считается пропуском без причины.",
        uz: "Kasallik yoki olimpiada tufayli qoldirilgan dars uchun ma'lumotnoma olib keling — u sababsiz hisoblanmaydi.",
      }),
      href: `${app}/excuses`,
    });
  if (school.modules.includes("clubs"))
    tips.push({ icon: I.Users, text: t({ ru: "Запишитесь в кружок: +10 баллов за каждый.", uz: "To'garakka yoziling: har biri uchun +10 ball." }), href: `${app}/clubs` });
  if (school.modules.includes("marks"))
    tips.push({ icon: I.Target, text: t({ ru: "Посмотрите, сколько пятёрок нужно до цели по каждому предмету.", uz: "Har bir fan bo'yicha maqsadgacha nechta «5» kerakligini ko'ring." }), href: `${app}/marks/plan` });

  return (
    <>
      <PageTitle>{t({ ru: "Рейтинг", uz: "Reyting" })}</PageTitle>
      <p className="-mt-2 mb-5 text-[14px] text-muted">
        {t({ ru: `Учебный год · класс ${t(data.classGroup.name)}`, uz: `O'quv yili · ${t(data.classGroup.name)} sinfi` })}
      </p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          {me && (
            <section className="card overflow-hidden">
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4 bg-pri-soft px-5 py-5 text-pri-text sm:px-6">
                <div>
                  <div className="text-[13px] font-bold uppercase tracking-wide opacity-80">{t({ ru: "Моё место", uz: "Mening o'rnim" })}</div>
                  <div className="h-display text-[44px] leading-none">
                    {me.place}
                    <span className="text-[18px] font-bold opacity-70"> {t({ ru: `из ${total}`, uz: `/ ${total}` })}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[13px] font-bold uppercase tracking-wide opacity-80">{t({ ru: "Баллы", uz: "Ballar" })}</div>
                  <div className="h-display text-[44px] leading-none tabular-nums">{me.score.total}</div>
                </div>
                {ahead && (
                  <p className="min-w-[200px] flex-1 text-[14px] font-semibold">
                    {t({
                      ru: `До ${ahead.place}-го места — ${gap} ${plural(gap, "балл", "балла", "баллов")}.`,
                      uz: `${ahead.place}-o'ringacha — ${gap} ball.`,
                    })}
                  </p>
                )}
                {!ahead && <p className="min-w-[200px] flex-1 text-[14px] font-semibold">{t({ ru: "Вы на первом месте в классе.", uz: "Siz sinfda birinchi o'rindasiz." })}</p>}
              </div>
              <div className="card-pad">
                <h2 className="mb-2 text-[15px] font-bold text-ink">{t({ ru: "Из чего складываются баллы", uz: "Ballar nimadan iborat" })}</h2>
                <ul className="flex flex-col divide-y divide-line">
                  {me.score.parts
                    .filter((p) => p.key === "base" || p.count > 0)
                    .map((p) => (
                      <li key={p.key} className="flex items-center gap-3 py-2.5 text-[14px]">
                        <span className="min-w-0 flex-1 text-ink-2">
                          {t(rule(p.key).label)}
                          {p.key !== "base" && <span className="text-muted"> × {p.count}</span>}
                        </span>
                        <span className={`flex-none font-extrabold tabular-nums ${p.key === "base" ? "text-ink" : p.points > 0 ? "text-good" : p.points < 0 ? "text-bad" : "text-muted"}`}>{p.key === "base" ? p.points : signed(p.points)}</span>
                      </li>
                    ))}
                  <li className="flex items-center gap-3 py-2.5 text-[15px]">
                    <span className="flex-1 font-bold text-ink">{t({ ru: "Итого", uz: "Jami" })}</span>
                    <span className="font-extrabold tabular-nums text-ink">{me.score.total}</span>
                  </li>
                </ul>
              </div>
            </section>
          )}

          {tips.length > 0 && (
            <Card>
              <CardHead icon={I.Sparkles} title={t({ ru: "Как подняться", uz: "Qanday ko'tarilish mumkin" })} />
              <ul className="flex flex-col gap-2">
                {tips.map((x, i) => {
                  const Icon = x.icon;
                  const inner = (
                    <>
                      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-chip bg-pri-soft text-pri-text">
                        <Icon size={17} />
                      </span>
                      <span className="min-w-0 flex-1 text-[14px] text-ink-2">{x.text}</span>
                      {x.href && <I.ChevronRight size={16} />}
                    </>
                  );
                  return (
                    <li key={i}>
                      {x.href ? (
                        <Link href={x.href} className="flex min-h-11 items-center gap-3 rounded-field px-1 py-1 text-muted hover:bg-surface-2">
                          {inner}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3">{inner}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          <Card>
            <CardHead icon={I.Info} title={t({ ru: "Правила", uz: "Qoidalar" })} />
            <ul className="flex flex-col divide-y divide-line">
              {RATING_RULES.map((r) => (
                <li key={r.key} className="flex items-start gap-3 py-2.5">
                  <span className={`w-12 flex-none text-right text-[15px] font-extrabold tabular-nums ${r.key === "base" ? "text-ink" : r.points > 0 ? "text-good" : "text-bad"}`}>
                    {r.key === "base" ? r.points : signed(r.points)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold text-ink">{t(r.label)}</span>
                    <span className="block text-[13px] text-muted">{t(r.hint)}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[13px] text-muted">
              {t({
                ru: "Рейтинг считается за весь учебный год и обновляется после каждой оценки. Баллы одноклассников видят только они сами.",
                uz: "Reyting butun o'quv yili uchun hisoblanadi va har bir bahodan keyin yangilanadi. Sinfdoshlarning ballarini faqat o'zlari ko'radi.",
              })}
            </p>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHead icon={I.Trophy} title={t({ ru: "Места в классе", uz: "Sinfdagi o'rinlar" })} />
          <ol className="flex flex-col gap-0.5">
            {rows.map((r) => {
              const mine = r.student.id === data.me.id;
              return (
                <li key={r.student.id} className={`flex min-h-10 items-center gap-3 rounded-field px-2.5 py-1.5 text-[14px] ${mine ? "bg-pri-soft font-bold text-pri-text" : "text-ink-2"}`}>
                  <span className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-[13px] font-extrabold tabular-nums ${r.place <= 3 ? "bg-acc-soft text-acc-text" : "bg-surface-2 text-muted"}`}>{r.place}</span>
                  <span className="min-w-0 flex-1 truncate">
                    {r.student.lastName} {r.student.firstName}
                  </span>
                  {mine && <span className="flex-none tabular-nums">{r.score.total}</span>}
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
    </>
  );
}
