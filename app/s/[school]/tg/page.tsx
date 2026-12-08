import type { Metadata } from "next";
import Logo from "@/components/school/Logo";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { telegramStartLink } from "@/lib/brand";
import { tr } from "@/lib/i18n";
import TgEntry from "./TgEntry";

export const metadata: Metadata = { title: "Telegram", robots: { index: false } };

// Вход мини-приложения Telegram: кнопка меню чата и «Открыть кабинет» в боте ведут сюда.
// Страница проверяет initData на сервере (/api/telegram/auth) и открывает кабинет роли из привязки.
export default async function TelegramEntry({ params }: { params: SchoolParams }) {
  const { school, lang } = await schoolCtx(params);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col px-4 pb-10 pt-8 sm:pt-16">
      <div className="flex items-center gap-3">
        <Logo school={school} size={44} />
        <div className="min-w-0">
          <div className="truncate text-[18px] font-extrabold">{school.appName}</div>
          <div className="truncate text-[13.5px] text-muted">{tr(lang, school.name)}</div>
        </div>
      </div>
      <TgEntry botLink={telegramStartLink(`s_${school.slug}`)} />
    </main>
  );
}
