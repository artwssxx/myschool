import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import AiStudio from "@/components/staff/AiStudio";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr, type L } from "@/lib/i18n";
import { AI_TOOLS, DEFAULT_CRITERIA, type AiTool } from "@/lib/staff/ai";
import { subjectTopics } from "@/lib/staff/records";
import { meId, taughtClasses } from "@/lib/staff/schedule";

// ИИ для урока: генератор вопросов (варианты и ответы), план урока по шаблону (цели, этапы с минутами,
// материалы), раздаточный лист, проверка работы по критериям. Инструмент — ?tool=, предмет — ?subject=.
// С GEMINI_API_KEY отвечает модель, без ключа — шаблоны на данных предмета (app/api/teacher-ai).

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "ИИ для урока", uz: "Dars uchun AI" }) };
}

type Search = Promise<{ tool?: string; subject?: string; class?: string; topic?: string }>;

const TOOLS: Record<AiTool, { label: L; hint: L; icon: (p: { size?: number }) => React.ReactNode }> = {
  questions: { label: { ru: "Вопросы", uz: "Savollar" }, hint: { ru: "Тест с вариантами и ответами", uz: "Variantli va javobli test" }, icon: I.Target },
  plan: { label: { ru: "План урока", uz: "Dars rejasi" }, hint: { ru: "Цели, этапы с минутами, материалы", uz: "Maqsadlar, daqiqali bosqichlar, materiallar" }, icon: I.Layers },
  handout: { label: { ru: "Раздаточный лист", uz: "Tarqatma varaq" }, hint: { ru: "Памятка и задания с ответами для учителя", uz: "Eslatma va o'qituvchi uchun javobli topshiriqlar" }, icon: I.FileText },
  check: { label: { ru: "Проверка работы", uz: "Ishni tekshirish" }, hint: { ru: "Баллы по критериям и предлагаемая оценка", uz: "Mezonlar bo'yicha ballar va taklif etilgan baho" }, icon: I.CheckCircle },
};

export default async function StaffAi({ params, searchParams }: { params: SchoolParams; searchParams: Search }) {
  const { lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const tool: AiTool = (AI_TOOLS as readonly string[]).includes(sp.tool ?? "") ? (sp.tool as AiTool) : "questions";
  const me = meId(data);
  const classes = taughtClasses(data, me);
  const subjectIds = [...new Set(classes.flatMap((c) => c.subjectIds))];
  const subjects = subjectIds.map((id) => data.subjects.find((s) => s.id === id)!).filter(Boolean);
  const topics: Record<string, string[]> = Object.fromEntries(subjects.map((s) => [s.id, subjectTopics(data, s.id).map((x) => tr(lang, x))]));
  const keep = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(o)) if (v) p.set(k, v);
    const s = p.toString();
    return `${base}/staff/ai${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageTitle>{t({ ru: "ИИ для урока", uz: "Dars uchun AI" })}</PageTitle>
      <nav className="mb-4 grid grid-cols-2 gap-2 lg:grid-cols-4" aria-label={t({ ru: "Инструменты", uz: "Vositalar" })}>
        {AI_TOOLS.map((k) => {
          const on = k === tool;
          const Icon = TOOLS[k].icon;
          return (
            <Link
              key={k}
              href={keep({ tool: k === "questions" ? undefined : k, subject: sp.subject, class: sp.class, topic: sp.topic })}
              scroll={false}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-16 items-start gap-2.5 rounded-card border p-3 ${on ? "border-pri bg-pri-soft" : "border-line bg-surface hover:bg-surface-2"}`}
            >
              <span className={`mt-0.5 flex-none ${on ? "text-pri-text" : "text-muted"}`}>
                <Icon size={19} />
              </span>
              <span className="min-w-0">
                <span className="block text-[14.5px] font-bold">{t(TOOLS[k].label)}</span>
                <span className="block text-[12.5px] leading-snug text-muted max-sm:hidden">{t(TOOLS[k].hint)}</span>
              </span>
            </Link>
          );
        })}
      </nav>
      <AiStudio
        key={tool}
        tool={tool}
        subjects={subjects.map((s) => ({ id: s.id, name: tr(lang, s.name), color: s.color }))}
        classes={classes.map((c) => ({ id: c.id, name: tr(lang, c.name), grade: c.grade, subjectIds: c.subjectIds }))}
        topics={topics}
        criteria={DEFAULT_CRITERIA.map((c) => tr(lang, c))}
        initial={{ subject: sp.subject, classId: sp.class, topic: sp.topic }}
      />
    </>
  );
}
