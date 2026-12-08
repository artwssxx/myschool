"use client";

import { useEffect, useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { Role } from "@/components/app/nav";
import { TELEGRAM_BOT, telegramStartLink } from "@/lib/brand";
import { insideTelegram } from "./TelegramBridge";

// Карточка «Подключить Telegram» для настроек и главной любой роли: ссылка на бота с привязкой
// к школе и роли (t.me/<бот>?start=s_<slug>_<role>), на компьютере — QR-код. Если бот платформы
// ещё не подключён (нет NEXT_PUBLIC_TELEGRAM_BOT) — понятная плашка вместо кнопки.
// Публичный интерфейс ({ role, compact }) не менять: им пользуются кабинеты всех ролей.
export default function ConnectTelegram({ role, compact = false }: { role: Role; compact?: boolean }) {
  const { school } = useSchool();
  const t = useT();
  const href = telegramStartLink(`s_${school.slug}_${role}`);
  const [inTg, setInTg] = useState(false);
  useEffect(() => setInTg(insideTelegram()), []);

  if (!href)
    return (
      <div className={`card ${compact ? "p-4" : "card-pad"} flex items-start gap-3`}>
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-btn bg-surface-2 text-muted">
          <I.Telegram size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-bold">{t({ ru: "Telegram-бот школы скоро", uz: "Maktab Telegram-boti tez orada" })}</div>
          <p className="mt-0.5 text-[13.5px] text-muted">
            {t({
              ru: "Администрация подключает бота в разделе «Telegram-бот». После этого здесь появится ссылка: расписание, оценки и уведомления придут в Telegram.",
              uz: "Ma'muriyat botni «Telegram bot» bo'limida ulaydi. Shundan so'ng bu yerda havola paydo bo'ladi: jadval, baholar va bildirishnomalar Telegramga keladi.",
            })}
          </p>
        </div>
      </div>
    );

  if (inTg)
    return (
      <div className={`card ${compact ? "p-4" : "card-pad"} flex flex-wrap items-center gap-3`}>
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-btn bg-good-soft text-good">
          <I.Check size={20} />
        </span>
        <div className="min-w-0 flex-1 text-[14px] text-ink-2">{t({ ru: "Кабинет открыт из Telegram — бот уже подключён.", uz: "Kabinet Telegramdan ochilgan — bot allaqachon ulangan." })}</div>
      </div>
    );

  if (compact)
    return (
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-btn bg-pri-soft text-pri-text">
          <I.Telegram size={20} />
        </span>
        <div className="min-w-0 flex-1 text-[14px] text-ink-2">{t({ ru: "Уведомления и расписание в Telegram", uz: "Telegramda bildirishnomalar va jadval" })}</div>
        <a className="btn btn-pri" href={href} target="_blank" rel="noopener noreferrer">
          {t({ ru: "Подключить", uz: "Ulash" })}
        </a>
      </div>
    );

  const points = [
    { ru: "Уроки на сегодня, оценки и домашка — в пару нажатий", uz: "Bugungi darslar, baholar va uy vazifalari — bir necha bosishda" },
    { ru: "Вечерняя сводка на завтра и напоминания о контрольных", uz: "Ertangi kun xulosasi va nazorat ishlari eslatmalari" },
    { ru: `Кнопка «Кабинет» открывает ${school.appName} прямо в Telegram`, uz: `«Kabinet» tugmasi ${school.appName} ni Telegramning o'zida ochadi` },
  ];
  return (
    <section className="card card-pad flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-btn bg-pri-soft text-pri-text">
            <I.Telegram size={20} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[16px] font-extrabold">{t({ ru: "Telegram-бот", uz: "Telegram bot" })}</div>
            <div className="truncate text-[13px] text-muted">@{TELEGRAM_BOT}</div>
          </div>
        </div>
        <ul className="mt-3 flex flex-col gap-1.5 text-[14px] text-ink-2">
          {points.map((p) => (
            <li key={p.ru} className="flex gap-2">
              <span className="mt-0.5 flex-none text-good">
                <I.Check size={16} />
              </span>
              <span>{t(p)}</span>
            </li>
          ))}
        </ul>
        <a className="btn btn-pri mt-4" href={href} target="_blank" rel="noopener noreferrer">
          <I.Telegram size={18} />
          {t({ ru: "Открыть бота", uz: "Botni ochish" })}
        </a>
      </div>
      <figure className="hidden flex-none flex-col items-center gap-2 sm:flex">
        {/* QR — картинка с белым полем (так её читает любая камера), поэтому без цветов темы. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/telegram/qr?school=${encodeURIComponent(school.slug)}&role=${role}`}
          width={132}
          height={132}
          alt={t({ ru: "QR-код ссылки на бота", uz: "Bot havolasining QR kodi" })}
          className="rounded-chip border border-line"
        />
        <figcaption className="max-w-[150px] text-center text-[12px] text-muted">{t({ ru: "Наведите камеру телефона", uz: "Telefon kamerasini qarating" })}</figcaption>
      </figure>
    </section>
  );
}
