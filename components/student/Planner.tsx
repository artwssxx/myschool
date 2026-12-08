"use client";

import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import { MarkBadge } from "@/components/ui";
import { fmtAvg } from "@/lib/data/helpers";
import { plural } from "@/lib/i18n";
import { planSubject, type PlanMark, type TargetPlan, type TryMark } from "@/lib/student/planner";

/**
 * Планировщик оценок по предмету: средний, прогноз четвертной, цели «5/4/3» и пробные оценки «а если».
 * Пробные оценки живут только в памяти страницы — ничего не сохраняется.
 */
export default function Planner({ marks, slots, controlAhead, controlLabel }: { marks: PlanMark[]; slots: number; controlAhead: boolean; controlLabel?: string }) {
  const t = useT();
  const [tries, setTries] = useState<TryMark[]>([]);
  const [asControl, setAsControl] = useState(false);
  const plan = useMemo(() => planSubject(marks, tries, { slots, controlAhead }), [marks, tries, slots, controlAhead]);
  const left = Math.max(0, slots - tries.length);
  const add = (value: TryMark["value"]) => {
    if (left <= 0) return;
    setTries((x) => [...x, { id: `t${Date.now()}${x.length}`, value, kind: asControl ? "control" : "lesson" }]);
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="card card-pad">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Big label={t({ ru: "Средний сейчас", uz: "Hozirgi o'rtacha" })} value={fmtAvg(plan.realAvg)} />
          <Big label={t({ ru: "Прогноз четвертной", uz: "Chorak prognozi" })} value={plan.realPredicted ?? "—"} badge={plan.realPredicted} />
          <Big label={t({ ru: "Оценок в четверти", uz: "Chorakdagi baholar" })} value={String(marks.length)} />
          <Big label={t({ ru: "Осталось уроков", uz: "Qolgan darslar" })} value={String(slots)} />
        </div>
        {tries.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-field bg-pri-soft px-4 py-3 text-[14px] text-pri-text">
            <I.Sparkles size={16} />
            <span>
              {t({ ru: "С пробными оценками: средний", uz: "Sinov baholari bilan: o'rtacha" })} <b>{fmtAvg(plan.avg)}</b>, {t({ ru: "четвертная", uz: "chorak" })} <b>{plan.predicted ?? "—"}</b>
            </span>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {plan.targets.map((p) => (
          <TargetCard key={p.target} plan={p} slots={left} controlLabel={controlLabel} />
        ))}
      </div>

      <section className="card card-pad">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold text-ink">{t({ ru: "А если…", uz: "Agar…" })}</h2>
          {tries.length > 0 && (
            <button type="button" onClick={() => setTries([])} className="btn btn-ghost min-h-10 px-3">
              <I.Repeat size={16} />
              {t({ ru: "Сбросить", uz: "Tozalash" })}
            </button>
          )}
        </div>
        <p className="mb-4 text-[14px] text-muted">
          {t({
            ru: "Добавьте оценки, которые можете получить, — пересчитаем средний и цели. Пробные оценки нигде не сохраняются.",
            uz: "Olishingiz mumkin bo'lgan baholarni qo'shing — o'rtacha va maqsadlar qayta hisoblanadi. Sinov baholari hech qayerda saqlanmaydi.",
          })}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {([5, 4, 3, 2] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => add(v)}
              disabled={left <= 0}
              className="btn btn-sec min-h-11 min-w-11 px-3 disabled:opacity-50"
              aria-label={t({ ru: `Добавить оценку ${v}`, uz: `${v} bahosini qo'shish` })}
            >
              <I.Plus size={15} />
              <span className="text-[16px] font-extrabold tabular-nums">{v}</span>
            </button>
          ))}
          <label className="ml-1 inline-flex min-h-11 cursor-pointer items-center gap-2 text-[14px] font-semibold text-ink-2">
            <input type="checkbox" checked={asControl} onChange={(e) => setAsControl(e.target.checked)} className="h-5 w-5 accent-[var(--pri)]" />
            {t({ ru: "за контрольную (вес ×2)", uz: "nazorat ishi uchun (vazn ×2)" })}
          </label>
        </div>
        {left <= 0 && slots > 0 && (
          <p className="mt-3 text-[13px] font-semibold text-warn">{t({ ru: "Больше уроков в этой четверти не осталось.", uz: "Bu chorakda boshqa dars qolmadi." })}</p>
        )}
        {tries.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label={t({ ru: "Пробные оценки", uz: "Sinov baholari" })}>
            {tries.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => setTries((all) => all.filter((y) => y.id !== x.id))}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-chip border border-dashed border-line bg-surface-2 py-1 pl-1.5 pr-2.5 text-[13px] font-semibold text-ink-2 hover:bg-surface"
                  aria-label={t({ ru: `Убрать пробную оценку ${x.value}`, uz: `${x.value} sinov bahosini olib tashlash` })}
                >
                  <MarkBadge value={x.value} size="sm" control={x.kind === "control"} />
                  <I.Close size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Big({ label, value, badge }: { label: string; value: string | number; badge?: number | null }) {
  return (
    <div className="min-w-0">
      {badge != null ? <MarkBadge value={badge} /> : <div className="text-[26px] font-extrabold leading-9 tabular-nums text-ink">{value}</div>}
      <div className="mt-1 text-[12.5px] font-semibold text-muted">{label}</div>
    </div>
  );
}

function TargetCard({ plan, slots, controlLabel }: { plan: TargetPlan; slots: number; controlLabel?: string }) {
  const t = useT();
  const tone = plan.status === "secured" ? "good" : plan.status === "needs" ? "pri" : "muted";
  const ring = tone === "good" ? "ring-good/40" : tone === "pri" ? "ring-pri/40" : "ring-line";
  const head = tone === "good" ? "bg-good-soft text-good" : tone === "pri" ? "bg-pri-soft text-pri-text" : "bg-surface-2 text-muted";
  let title: string;
  let text: string;
  if (plan.status === "secured") {
    title = t({ ru: "Уже получается", uz: "Allaqachon chiqyapti" });
    const m = plan.margin ?? 0;
    text = m > 0
      ? t({
          ru: `Средний не ниже ${fmtAvg(plan.threshold)}. Даже ${m} ${plural(m, "оценка", "оценки", "оценок")} «${plan.target - 1}» его не опустят.`,
          uz: `O'rtacha ${fmtAvg(plan.threshold)} dan past emas. Hatto ${m} ta «${plan.target - 1}» ham uni tushirmaydi.`,
        })
      : t({
          ru: `Средний не ниже ${fmtAvg(plan.threshold)}, но запаса нет: одна «${plan.target - 1}» опустит прогноз.`,
          uz: `O'rtacha ${fmtAvg(plan.threshold)} dan past emas, lekin zaxira yo'q: bitta «${plan.target - 1}» prognozni tushiradi.`,
        });
  } else if (plan.status === "needs") {
    const n = plan.fives ?? 0;
    title = t({ ru: `Нужно ${n} ${plural(n, "пятёрка", "пятёрки", "пятёрок")}`, uz: `${n} ta «5» kerak` });
    text = t({
      ru: `Подряд, без оценок ниже. Уроков осталось: ${slots}.`,
      uz: `Ketma-ket, pastroq bahosiz. Qolgan darslar: ${slots}.`,
    });
    if (plan.fivesWithControl != null) {
      const k = plan.fivesWithControl;
      text += " " + t({
        ru: `Если ${controlLabel ?? "контрольную"} написать на «5» — хватит ещё ${k} ${plural(k, "пятёрки", "пятёрок", "пятёрок")}.`,
        uz: `Agar ${controlLabel ?? "nazorat ishi"} «5» ga yozilsa — yana ${k} ta «5» yetarli.`,
      });
    }
  } else if (plan.status === "unreachable") {
    title = t({ ru: "В этой четверти не успеть", uz: "Bu chorakda ulgurib bo'lmaydi" });
    text = t({
      ru: `Даже пятёрки на всех оставшихся уроках (${slots}) не поднимут средний до ${fmtAvg(plan.threshold)}.`,
      uz: `Qolgan barcha darslarda (${slots}) «5» olinsa ham, o'rtacha ${fmtAvg(plan.threshold)} ga yetmaydi.`,
    });
  } else {
    title = t({ ru: "Пока нет оценок", uz: "Hali baholar yo'q" });
    text = t({ ru: "Цель посчитаем после первой оценки.", uz: "Maqsad birinchi bahodan keyin hisoblanadi." });
  }
  return (
    <section className={`card flex flex-col overflow-hidden ring-1 ${ring}`}>
      <div className={`flex items-center gap-2 px-4 py-2.5 text-[13px] font-bold ${head}`}>
        {plan.status === "secured" ? <I.Check size={16} /> : plan.status === "needs" ? <I.Target size={16} /> : <I.Info size={16} />}
        {t({ ru: `Цель «${plan.target}»`, uz: `«${plan.target}» maqsadi` })}
        <span className="ml-auto font-semibold opacity-80">{t({ ru: `от ${fmtAvg(plan.threshold)}`, uz: `${fmtAvg(plan.threshold)} dan` })}</span>
      </div>
      <div className="flex-1 px-4 py-3.5">
        <div className="text-[17px] font-extrabold text-ink">{title}</div>
        <p className="mt-1 text-[14px] text-ink-2">{text}</p>
      </div>
    </section>
  );
}
