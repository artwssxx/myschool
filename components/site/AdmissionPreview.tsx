import Logo from "@/components/school/Logo";
import { tr, type L, type Lang } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";

// Превью кабинета поступления UniHelper в цветах школы. Только пример: цифры и вузы вымышлены.
// Правило UniHelper: никаких процентов «шансов» — сила профиля «из 100» и метки соответствия.

const SCORE = 62;

const AXES: { label: L; value: number | null }[] = [
  { label: { ru: "Учёба", uz: "O'qish" }, value: 78 },
  { label: { ru: "Тесты", uz: "Testlar" }, value: 45 },
  { label: { ru: "Активности", uz: "Faolliklar" }, value: 60 },
  { label: { ru: "Эссе", uz: "Esse" }, value: null },
];

type Fit = "realistic" | "ambitious";
const FIT: Record<Fit, { label: L; tone: string }> = {
  realistic: { label: { ru: "Реалистично", uz: "Realistik" }, tone: "bg-pri-soft text-pri-text" },
  ambitious: { label: { ru: "Амбициозно", uz: "Ambitsioz" }, tone: "bg-warn-soft text-warn" },
};

const UNIS: { name: string; meta: L; fit: Fit }[] = [
  { name: "Inha University in Tashkent", meta: { ru: "Ташкент · бакалавриат", uz: "Toshkent · bakalavriat" }, fit: "realistic" },
  { name: "Constructor University", meta: { ru: "Германия · стипендия", uz: "Germaniya · stipendiya" }, fit: "realistic" },
  { name: "KAIST", meta: { ru: "Южная Корея · полный грант", uz: "Janubiy Koreya · to'liq grant" }, fit: "ambitious" },
];

export default function AdmissionPreview({ school, lang }: { school: SchoolConfig; lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  return (
    <figure className="card overflow-hidden" aria-label={t({ ru: "Пример кабинета поступления", uz: "Qabul kabineti namunasi" })}>
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-2 px-4 py-2.5">
        <span className="flex min-w-0 items-center gap-2 text-[13px] font-bold text-ink-2">
          <Logo school={school} size={20} />
          <span className="truncate">{school.shortName} · UniHelper</span>
        </span>
        <span className="chip bg-acc-soft text-acc-text">{t({ ru: "Пример", uz: "Namuna" })}</span>
      </div>
      <div className="grid gap-4 p-4 sm:p-5">
        <div className="flex items-center gap-5">
          <div
            className="relative h-[104px] w-[104px] flex-none rounded-full"
            style={{ background: `conic-gradient(var(--pri) ${SCORE * 3.6}deg, color-mix(in srgb, var(--pri) 14%, transparent) 0deg)` }}
            role="img"
            aria-label={t({ ru: `Сила профиля ${SCORE} из 100`, uz: `Profil kuchi 100 dan ${SCORE}` })}
          >
            <div className="absolute inset-[9px] flex flex-col items-center justify-center rounded-full bg-surface">
              <span className="h-display text-[30px] leading-none tabular-nums">{SCORE}</span>
              <span className="mt-1 text-[11px] font-semibold text-muted">{t({ ru: "из 100", uz: "100 dan" })}</span>
            </div>
          </div>
          <div className="grid min-w-0 flex-1 gap-2">
            <div className="text-[13px] font-bold text-ink-2">{t({ ru: "Сила профиля", uz: "Profil kuchi" })}</div>
            {AXES.map((a) => (
              <div key={a.label.ru}>
                <div className="flex justify-between gap-2 text-[12px] font-semibold">
                  <span className="truncate">{t(a.label)}</span>
                  <span className="text-muted tabular-nums">{a.value ?? t({ ru: "не оценено", uz: "baholanmagan" })}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-surface-2">
                  <div className="h-1.5 rounded-full bg-pri" style={{ width: `${Math.max(4, a.value ?? 0)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="text-[12px] text-muted">{t({ ru: "Это сила профиля, а не шанс поступления.", uz: "Bu profil kuchi, qabul qilinish ehtimoli emas." })}</p>
        <ul className="grid gap-2">
          {UNIS.map((u) => (
            <li key={u.name} className="flex items-center justify-between gap-3 rounded-btn border border-line px-3 py-2.5">
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-bold">{u.name}</span>
                <span className="block truncate text-[12px] text-muted">{t(u.meta)}</span>
              </span>
              <span className={`chip flex-none ${FIT[u.fit].tone}`}>{t(FIT[u.fit].label)}</span>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}
