import { tr, type L, type Lang } from "@/lib/i18n";
import { H2, Lesson, Mono } from "./kit";
import type { AskExample } from "./preview-data";

// Большая перемена. «Что спрашивают» — короткие диалоги с ботом школы по ролям.
// Ответы собраны по демо-данным школы, как их собрал бы настоящий бот.

export default function Asks({ lang, asks, appName }: { lang: Lang; asks: AskExample[]; appName: string }) {
  const t = (s: L) => tr(lang, s);
  return (
    <Lesson id="asks" lang={lang} bell={{ kind: "break" }} topic={{ ru: "Бот школы", uz: "Maktab boti" }}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <H2 id="asks-h">{t({ ru: "Что спрашивают у бота школы", uz: "Maktab botidan nima so'rashadi" })}</H2>
        <Mono className="sm:pb-2">{t({ ru: "Примеры, не настоящие сообщения", uz: "Namunalar, haqiqiy xabarlar emas" })}</Mono>
      </div>
      <p className="ms-lead mt-5 max-w-[680px]">
        {t({
          ru: `Бот ${appName} в Telegram отвечает по данным кабинета: расписание, оценки, домашка, пропуски и замены. Вечером присылает сводку дня.`,
          uz: `${appName} boti Telegramda kabinet ma'lumotlari bo'yicha javob beradi: jadval, baholar, uy vazifasi, davomat va almashtirishlar. Kechqurun kun xulosasini yuboradi.`,
        })}
      </p>

      <ul className="mt-10 grid border-t border-[var(--rule-2)] md:grid-cols-2">
        {asks.map((a, i) => (
          <li key={i} className={`min-w-0 border-b border-[var(--rule-2)] py-6 md:px-6 ${i % 2 ? "md:border-l md:pr-0" : "md:pl-0"}`}>
            <Mono className="block">{a.role}</Mono>
            <div className="mt-3 flex flex-col gap-2 text-[15.5px] leading-snug">
              <p className="ml-auto max-w-[85%] rounded-[12px] rounded-br-[4px] bg-[var(--pen)] px-3.5 py-2 text-white">{a.q}</p>
              <p className="mr-auto max-w-[92%] rounded-[12px] rounded-bl-[4px] border border-[var(--rule-2)] bg-[var(--sheet)] px-3.5 py-2 text-[var(--ink)]">{a.a}</p>
            </div>
          </li>
        ))}
      </ul>
    </Lesson>
  );
}
