"use client";

import { useEffect, useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import type { L } from "@/lib/i18n";

// Ключ администратора для записи (настройка бота, страницы, рассылки). Хранится только в этой вкладке
// (sessionStorage), на сервер уходит в теле запроса и сверяется с ADMIN_KEY.

const KEY = "admin.tgKey";

export function useAdminKey(): [string, (v: string) => void] {
  const [key, setKey] = useState("");
  useEffect(() => {
    try {
      setKey(sessionStorage.getItem(KEY) ?? "");
    } catch {
      // ignore
    }
  }, []);
  const update = (v: string) => {
    setKey(v);
    try {
      if (v) sessionStorage.setItem(KEY, v);
      else sessionStorage.removeItem(KEY);
    } catch {
      // ignore
    }
  };
  return [key, update];
}

export function AdminKeyField({ value, onChange, enabled, id }: { value: string; onChange: (v: string) => void; enabled: boolean; id: string }) {
  const t = useT();
  if (!enabled)
    return (
      <div className="flex items-start gap-2 rounded-field bg-warn-soft p-3 text-[13.5px] text-ink-2">
        <span className="mt-0.5 flex-none text-warn">
          <I.Lock size={16} />
        </span>
        <span>{t({ ru: "Запись отключена: в окружении не задан ADMIN_KEY. Добавьте его в Vercel (Settings → Environment Variables) и сделайте новый деплой.", uz: "Yozish o'chirilgan: muhitda ADMIN_KEY berilmagan. Uni Vercelda (Settings → Environment Variables) qo'shing va qayta deploy qiling." })}</span>
      </div>
    );
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1 block text-[13px] font-semibold text-muted">{t({ ru: "Ключ администратора", uz: "Administrator kaliti" })}</span>
      <input id={id} type="password" autoComplete="off" className="field" value={value} onChange={(e) => onChange(e.target.value)} placeholder="ADMIN_KEY" />
    </label>
  );
}

export const ERRORS: Record<string, L> = {
  not_configured: { ru: "В окружении не задан ADMIN_KEY.", uz: "Muhitda ADMIN_KEY berilmagan." },
  bad_key: { ru: "Неверный ключ администратора.", uz: "Administrator kaliti noto'g'ri." },
  rate_limited: { ru: "Слишком много попыток. Подождите минуту.", uz: "Urinishlar juda ko'p. Bir daqiqa kuting." },
  no_token: { ru: "Не задан TELEGRAM_BOT_TOKEN.", uz: "TELEGRAM_BOT_TOKEN berilmagan." },
  bad_secret: { ru: "TELEGRAM_WEBHOOK_SECRET не задан или содержит недопустимые символы (можно A–Z, a–z, 0–9, _ и -).", uz: "TELEGRAM_WEBHOOK_SECRET berilmagan yoki ruxsat etilmagan belgilar bor (A–Z, a–z, 0–9, _ va -)." },
  need_https: { ru: "Нужен публичный https-адрес сайта: задайте APP_URL (локально вебхук не подключить).", uz: "Saytning ochiq https manzili kerak: APP_URL ni bering (lokal kompyuterda vebhuk ulanmaydi)." },
  no_admin_chat: { ru: "Нет вашего Telegram: откройте бота по ссылке ниже и войдите как «Администрация», затем повторите.", uz: "Telegramingiz yo'q: quyidagi havola orqali botni oching va «Ma'muriyat» sifatida kiring, so'ng takrorlang." },
  bad_text: { ru: "Текст пустой или длиннее 3500 символов.", uz: "Matn bo'sh yoki 3500 belgidan uzun." },
  bad_pages: { ru: "Проверьте страницы: у каждой нужен заголовок и текст.", uz: "Sahifalarni tekshiring: har biriga sarlavha va matn kerak." },
  network: { ru: "Нет связи с сервером. Попробуйте ещё раз.", uz: "Server bilan aloqa yo'q. Qayta urinib ko'ring." },
};

export async function postJson(url: string, body: unknown): Promise<{ ok: boolean; status: number; json: Record<string, unknown> }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = ((await res.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
    return { ok: res.ok, status: res.status, json };
  } catch {
    return { ok: false, status: 0, json: { error: "network" } };
  }
}
