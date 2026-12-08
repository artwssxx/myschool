"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ROLE_ROOT, type Role } from "@/components/app/nav";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { insideTelegram, loadTelegram } from "@/components/telegram/TelegramBridge";

type State = "checking" | "redirect" | "outside" | "not_linked" | "expired" | "error" | "not_configured";

const ROLES = Object.keys(ROLE_ROOT) as Role[];

export default function TgEntry({ botLink }: { botLink: string | null }) {
  const { school, base } = useSchool();
  const t = useT();
  const router = useRouter();
  const [state, setState] = useState<State>("checking");

  const enter = useCallback(async () => {
    setState("checking");
    if (!insideTelegram()) return setState("outside");
    const wa = await loadTelegram();
    const initData = wa?.initData ?? "";
    if (!initData) return setState("outside");
    try {
      const res = await fetch("/api/telegram/auth", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ initData }) });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; slug?: string; role?: string; error?: string };
      if (json.ok && json.slug && ROLES.includes(json.role as Role)) {
        setState("redirect");
        const prefix = json.slug === school.slug ? base : `/s/${json.slug}`;
        router.replace(`${prefix}${ROLE_ROOT[json.role as Role]}`);
        router.refresh();
        return;
      }
      if (json.error === "not_linked") return setState("not_linked");
      if (json.error === "expired") return setState("expired");
      if (json.error === "not_configured") return setState("not_configured");
      setState("error");
    } catch {
      setState("error");
    }
  }, [base, router, school.slug]);

  useEffect(() => {
    void enter();
  }, [enter]);

  const openBot = () => {
    if (!botLink) return;
    const wa = window.Telegram?.WebApp;
    if (wa?.openTelegramLink && wa.initData) {
      wa.openTelegramLink(botLink);
      wa.close?.();
    } else window.location.href = botLink;
  };

  if (state === "checking" || state === "redirect")
    return (
      <div className="card card-pad mt-8 flex items-center gap-3" role="status" aria-live="polite">
        <span className="h-5 w-5 flex-none animate-spin rounded-full border-2 border-line-2 border-t-pri" aria-hidden="true" />
        <span className="text-[15px] text-ink-2">{state === "redirect" ? t({ ru: "Открываем кабинет…", uz: "Kabinet ochilmoqda…" }) : t({ ru: "Проверяем вход через Telegram…", uz: "Telegram orqali kirish tekshirilmoqda…" })}</span>
      </div>
    );

  const view: Record<Exclude<State, "checking" | "redirect">, { icon: (p: { size?: number }) => React.ReactNode; title: string; text: string }> = {
    outside: {
      icon: I.Telegram,
      title: t({ ru: "Это вход из Telegram", uz: "Bu Telegram orqali kirish" }),
      text: t({
        ru: `Страница открывается кнопкой «Кабинет» в боте ${school.appName}. На компьютере войдите через сайт или откройте бота.`,
        uz: `Sahifa ${school.appName} botidagi «Kabinet» tugmasi bilan ochiladi. Kompyuterda sayt orqali kiring yoki botni oching.`,
      }),
    },
    not_linked: {
      icon: I.Link,
      title: t({ ru: "Сначала привяжите аккаунт в боте", uz: "Avval botda hisobni ulang" }),
      text: t({ ru: "Откройте бота, нажмите «Начать» и выберите школу и роль — затем вернитесь сюда.", uz: "Botni oching, «Boshlash»ni bosing, maktab va rolni tanlang — keyin bu yerga qayting." }),
    },
    expired: {
      icon: I.Clock,
      title: t({ ru: "Сеанс устарел", uz: "Seans eskirgan" }),
      text: t({ ru: "Закройте мини-приложение и откройте его снова кнопкой «Кабинет» в боте.", uz: "Mini-ilovani yoping va botdagi «Kabinet» tugmasi bilan qayta oching." }),
    },
    not_configured: {
      icon: I.Settings,
      title: t({ ru: "Бот ещё не настроен", uz: "Bot hali sozlanmagan" }),
      text: t({ ru: "Администрация школы подключает Telegram-бота. Пока войдите через сайт.", uz: "Maktab ma'muriyati Telegram botni ulamoqda. Hozircha sayt orqali kiring." }),
    },
    error: {
      icon: I.Alert,
      title: t({ ru: "Не удалось проверить вход", uz: "Kirishni tekshirib bo'lmadi" }),
      text: t({ ru: "Проверьте интернет и попробуйте ещё раз.", uz: "Internetni tekshiring va qayta urinib ko'ring." }),
    },
  };
  const v = view[state];
  return (
    <section className="card card-pad mt-8">
      <span className="flex h-11 w-11 items-center justify-center rounded-btn bg-pri-soft text-pri-text">
        <v.icon size={22} />
      </span>
      <h1 className="h-display mt-4 text-[24px] leading-tight">{v.title}</h1>
      <p className="mt-2 text-[15px] text-ink-2">{v.text}</p>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {botLink && state !== "not_configured" && (
          <button type="button" className="btn btn-pri" onClick={openBot}>
            <I.Telegram size={18} />
            {t({ ru: "Открыть бота", uz: "Botni ochish" })}
          </button>
        )}
        {state === "error" && (
          <button type="button" className="btn btn-sec" onClick={() => void enter()}>
            <I.Repeat size={18} />
            {t({ ru: "Повторить", uz: "Qayta urinish" })}
          </button>
        )}
        <Link href={`${base}/login`} className="btn btn-sec">
          <I.User size={18} />
          {t({ ru: "Войти на сайте", uz: "Saytda kirish" })}
        </Link>
      </div>
    </section>
  );
}
