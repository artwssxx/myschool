import Link from "next/link";
import { I } from "@/components/icons";
import Logo from "@/components/school/Logo";
import { tr, type Lang } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";
import { FOR_TEACHERS, gradesLabel, KIND, loginLabel, Ornament, PatternLayer, schoolStats, SOFT_TONES } from "./parts";

// Обложка и ключевые цифры. Одна разметка, три характера:
// classic — по центру, засечки и орнамент; modern — крупный шрифт слева на сетке; playful — цветные скруглённые блоки.

export default function Hero({ school, lang, base }: { school: SchoolConfig; lang: Lang; base: string }) {
  const v = school.theme.style;
  const t = (s: { ru: string; uz: string }) => tr(lang, s);
  const facts = [t(KIND[school.kind]), t(gradesLabel(school.grades)), t({ ru: `с ${school.founded} года`, uz: `${school.founded}-yildan` })];

  const ctas = (
    <div className={`flex flex-wrap gap-3 ${v === "classic" ? "justify-center" : ""}`}>
      <Link href={`${base}/login`} className="btn btn-pri">
        {t(loginLabel(school))}
        <I.ArrowRight size={18} />
      </Link>
      <Link href={`${base}/login?as=teacher`} className="btn btn-sec">
        <I.Table size={18} />
        {t(FOR_TEACHERS)}
      </Link>
    </div>
  );

  if (v === "classic") {
    return (
      <section id="about" className="relative scroll-mt-20 overflow-hidden border-b border-line bg-surface">
        <PatternLayer pattern={school.theme.pattern} className="opacity-[.12]" fade="radial-gradient(ellipse at center, transparent 20%, black 80%)" />
        <div className="relative mx-auto max-w-3xl px-5 py-14 text-center sm:py-24">
          <Logo school={school} size={76} className="mx-auto" />
          <div className="mt-6 text-[12px] font-bold uppercase tracking-[.2em] text-acc-text">{facts.join(" · ")}</div>
          <h1 className="h-display mt-4 text-[38px] sm:text-[60px]">{t(school.name)}</h1>
          <Ornament className="mt-6" wide />
          <p className="mt-6 font-head text-[20px] leading-snug text-ink-2 sm:text-[24px]">{t(school.motto)}</p>
          <p className="mx-auto mt-4 max-w-2xl text-[16px] leading-relaxed text-muted">{t(school.about)}</p>
          <div className="mt-8">{ctas}</div>
        </div>
      </section>
    );
  }

  if (v === "modern") {
    return (
      <section id="about" className="relative scroll-mt-20 overflow-hidden">
        <PatternLayer pattern={school.theme.pattern} fade="radial-gradient(ellipse 70% 80% at 80% 10%, black 20%, transparent 75%)" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-48 h-[520px] w-[520px] rounded-full opacity-20 blur-3xl" style={{ background: "var(--grad)" }} />
        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-14 sm:px-6 sm:pb-20 sm:pt-24">
          <div className="flex flex-wrap items-center gap-2">
            <Logo school={school} size={30} />
            {facts.map((f, i) => (
              <span key={i} className={`chip ${i === 0 ? "bg-pri text-pri-ink" : "border border-line-2 text-ink-2"}`}>
                {f}
              </span>
            ))}
          </div>
          <h1 className="h-display mt-7 max-w-5xl text-[42px] leading-[1.02] sm:text-[80px]">{t(school.name)}</h1>
          <p className="mt-6 max-w-3xl font-head text-[21px] font-bold leading-snug text-pri-text sm:text-[30px]">{t(school.motto)}</p>
          <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-muted sm:text-[17px]">{t(school.about)}</p>
          <div className="mt-9">{ctas}</div>
        </div>
      </section>
    );
  }

  return (
    <section id="about" className="scroll-mt-20 px-3 pt-3 sm:px-6 sm:pt-6">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-card bg-pri-soft px-6 py-12 sm:px-12 sm:py-16">
        <PatternLayer pattern={school.theme.pattern} className="opacity-60" />
        <div aria-hidden="true" className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-acc-soft" />
        <div aria-hidden="true" className="absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-warn-soft" />
        <div className="relative grid items-center gap-10 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <div className="flex flex-wrap gap-2">
              {facts.map((f, i) => (
                <span key={i} className={`chip bg-surface ${i === 0 ? "text-pri-text" : "text-ink-2"}`}>
                  {f}
                </span>
              ))}
            </div>
            <h1 className="h-display mt-5 text-[40px] sm:text-[60px]">{t(school.name)}</h1>
            <p className="mt-4 font-head text-[22px] font-extrabold leading-snug text-pri-text sm:text-[28px]">{t(school.motto)}</p>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-ink-2">{t(school.about)}</p>
            <div className="mt-8">{ctas}</div>
          </div>
          <div className="hidden justify-center lg:flex">
            <div className="card flex h-72 w-72 items-center justify-center rounded-full">
              <Logo school={school} size={168} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Ключевые цифры школы. */
export function Stats({ school, lang }: { school: SchoolConfig; lang: Lang }) {
  const v = school.theme.style;
  const items = schoolStats(school, lang);
  const cols = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4", 5: "sm:grid-cols-5" }[items.length] ?? "sm:grid-cols-3";
  const span = (i: number) => (i === items.length - 1 && items.length % 2 === 1 ? "col-span-2 sm:col-span-1" : "");
  const label = tr(lang, { ru: "Школа в цифрах", uz: "Maktab raqamlarda" });

  if (v === "classic") {
    return (
      <section aria-label={label} className="border-b border-line bg-bg">
        <div className={`mx-auto grid max-w-5xl grid-cols-2 px-4 ${cols}`}>
          {items.map((s, i) => (
            <div key={i} className={`px-3 py-7 text-center sm:border-l sm:border-line sm:first:border-l-0 ${span(i)}`}>
              <div className="h-display text-[36px] tabular-nums text-pri-text sm:text-[42px]">{s.value}</div>
              <div className="mx-auto mt-1 max-w-[20ch] text-[12px] font-semibold uppercase leading-snug tracking-[.12em] text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </section>
    );
  }
  if (v === "modern") {
    return (
      <section aria-label={label} className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className={`grid grid-cols-2 gap-x-6 gap-y-8 ${cols}`}>
          {items.map((s, i) => (
            <div key={i} className={`border-t border-line-2 pt-4 ${span(i)}`}>
              <div className="h-display text-[40px] tabular-nums sm:text-[52px]">{s.value}</div>
              <div className="mt-1 max-w-[20ch] text-[14px] leading-snug text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section aria-label={label} className="px-3 pt-3 sm:px-6 sm:pt-4">
      <div className={`mx-auto grid max-w-6xl grid-cols-2 gap-3 ${cols}`}>
        {items.map((s, i) => (
          <div key={i} className={`rounded-card px-5 py-6 ${SOFT_TONES[i % SOFT_TONES.length]} ${span(i)}`}>
            <div className="h-display text-[38px] tabular-nums">{s.value}</div>
            <div className="mt-1 text-[14px] font-bold leading-snug text-ink-2">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
