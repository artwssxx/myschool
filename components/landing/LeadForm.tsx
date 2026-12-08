"use client";

import { useState } from "react";
import { I } from "@/components/icons";
import { tr, type L, type Lang } from "@/lib/i18n";
import { PenCheck } from "./kit";

// Заявка на подключение школы → POST /api/lead (проверка и пересылка в UniHelper на сервере).
// Оформлена как школьное заявление: поля с линией вместо рамок, подписи под линией.

type Field = "org" | "name" | "contact" | "message" | "consent";
type State = { kind: "idle" } | { kind: "sending" } | { kind: "done" } | { kind: "error"; code: "rate_limited" | "upstream" };

const FIELD_ERR: Record<Field, L> = {
  org: { ru: "Укажите школу — хотя бы 2 символа", uz: "Maktabni kiriting — kamida 2 ta belgi" },
  name: { ru: "Укажите, как к вам обращаться", uz: "Sizga qanday murojaat qilishni yozing" },
  contact: { ru: "Нужен телефон (+998…) или Telegram (@username)", uz: "Telefon (+998…) yoki Telegram (@username) kerak" },
  message: { ru: "Сообщение слишком длинное — до 900 символов", uz: "Xabar juda uzun — 900 belgigacha" },
  consent: { ru: "Нужно согласие, чтобы мы могли связаться с вами", uz: "Siz bilan bog'lanishimiz uchun rozilik kerak" },
};

export default function LeadForm({ lang, date }: { lang: Lang; date?: string }) {
  const t = (s: L) => tr(lang, s);
  const [state, setState] = useState<State>({ kind: "idle" });
  const [bad, setBad] = useState<Field[]>([]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.kind === "sending") return;
    const fd = new FormData(e.currentTarget);
    const body = {
      org: String(fd.get("org") ?? ""),
      name: String(fd.get("name") ?? ""),
      contact: String(fd.get("contact") ?? ""),
      message: String(fd.get("message") ?? ""),
      consent: fd.get("consent") === "on",
      website: String(fd.get("website") ?? ""),
    };
    // Простая проверка до отправки; формат контакта и остальное проверяет сервер.
    const local: Field[] = [];
    if (body.org.trim().length < 2) local.push("org");
    if (body.name.trim().length < 2) local.push("name");
    if (body.contact.trim().length < 5) local.push("contact");
    if (!body.consent) local.push("consent");
    if (local.length) {
      setBad(local);
      document.getElementById(`lead-${local[0]}`)?.focus();
      return;
    }
    setBad([]);
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; fields?: Field[] };
      if (res.ok && json.ok) {
        setState({ kind: "done" });
        return;
      }
      if (json.error === "invalid" && json.fields?.length) {
        setBad(json.fields);
        setState({ kind: "idle" });
        document.getElementById(`lead-${json.fields[0]}`)?.focus();
        return;
      }
      setState({ kind: "error", code: json.error === "rate_limited" ? "rate_limited" : "upstream" });
    } catch {
      setState({ kind: "error", code: "upstream" });
    }
  }

  if (state.kind === "done") {
    return (
      <div className="flex flex-col items-start gap-3 py-6" role="status">
        <PenCheck className="h-12 w-14" />
        <div className="ms-serif text-[28px] leading-tight">{t({ ru: "Заявка отправлена", uz: "Ariza yuborildi" })}</div>
        <p className="max-w-[460px] text-[16px] leading-relaxed text-[var(--ink-2)]">
          {t({
            ru: "Спасибо! Мы свяжемся с вами в Telegram или по телефону, чтобы показать демо в стиле вашей школы.",
            uz: "Rahmat! Maktabingiz uslubidagi demoni ko'rsatish uchun Telegram yoki telefon orqali bog'lanamiz.",
          })}
        </p>
        <button type="button" className="btn btn-sec mt-2 min-h-11" onClick={() => setState({ kind: "idle" })}>
          <span className="text-[15px] font-bold">{t({ ru: "Отправить ещё одну", uz: "Yana bitta yuborish" })}</span>
        </button>
      </div>
    );
  }

  const err = (f: Field) =>
    bad.includes(f) ? (
      <p id={`lead-${f}-err`} className="mt-1.5 flex items-start gap-1.5 text-[13px] font-semibold leading-snug text-bad">
        <I.Alert size={14} className="mt-0.5 flex-none" />
        {t(FIELD_ERR[f])}
      </p>
    ) : null;
  const aria = (f: Field) => (bad.includes(f) ? { "aria-invalid": true, "aria-describedby": `lead-${f}-err` } : {});
  const caption = "ms-mono mt-1 block text-[12px] leading-snug text-[var(--ink-3)]";

  return (
    <form onSubmit={submit} noValidate className="flex flex-col">
      {/* Шапка заявления — справа, как положено. */}
      <div className="ml-auto w-full max-w-[380px]">
        <p className="ms-serif text-[18px] leading-snug">{t({ ru: "Директору my.school", uz: "my.school direktoriga" })}</p>
        <div className="mt-2 flex items-start gap-2.5">
          <span className="ms-serif flex-none pt-3 text-[17px]">{t({ ru: "от", uz: "kimdan:" })}</span>
          <div className="min-w-0 flex-1">
            <input
              id="lead-name"
              name="name"
              className="ms-line-field"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              placeholder={t({ ru: "Дилноза Каримова, завуч", uz: "Dilnoza Karimova, zavuch" })}
              {...aria("name")}
            />
            <label htmlFor="lead-name" className={caption}>
              {t({ ru: "ваше имя и должность", uz: "ismingiz va lavozimingiz" })}
            </label>
            {err("name")}
          </div>
        </div>
        <div className="mt-3">
          <input
            id="lead-contact"
            name="contact"
            className="ms-line-field"
            required
            minLength={5}
            maxLength={120}
            autoComplete="tel"
            inputMode="text"
            placeholder="+998 90 123 45 67"
            {...aria("contact")}
          />
          <label htmlFor="lead-contact" className={caption}>
            {t({ ru: "телефон или Telegram", uz: "telefon yoki Telegram" })}
          </label>
          {err("contact")}
        </div>
      </div>

      <p className="ms-serif mt-9 text-center text-[24px] tracking-[0.02em]">{t({ ru: "Заявление", uz: "Ariza" })}</p>

      <div className="mt-4">
        <p className="text-[16.5px] leading-relaxed">{t({ ru: "Прошу подключить к пилоту my.school нашу школу:", uz: "my.school pilotiga maktabimizni ulashingizni so'rayman:" })}</p>
        <input
          id="lead-org"
          name="org"
          className="ms-line-field"
          required
          minLength={2}
          maxLength={120}
          autoComplete="organization"
          placeholder={t({ ru: "школа № 110, Юнусабадский район", uz: "110-maktab, Yunusobod tumani" })}
          {...aria("org")}
        />
        <label htmlFor="lead-org" className={caption}>
          {t({ ru: "название или номер школы и район", uz: "maktab nomi yoki raqami va tumani" })}
        </label>
        {err("org")}
      </div>

      <div className="mt-5">
        <textarea
          id="lead-message"
          name="message"
          rows={3}
          maxLength={900}
          className="ms-line-field"
          placeholder={t({ ru: "Сколько учеников и классов, что важно школе", uz: "Nechta o'quvchi va sinf, maktab uchun nima muhim" })}
          {...aria("message")}
        />
        <label htmlFor="lead-message" className={caption}>
          {t({ ru: "дополнительно — необязательно", uz: "qo'shimcha — ixtiyoriy" })}
        </label>
        {err("message")}
      </div>

      {/* Ловушка для ботов: скрыта от людей и экранных дикторов. */}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="mt-6">
        <label className="flex cursor-pointer items-start gap-3 text-[14.5px] leading-snug text-[var(--ink-2)]">
          <input id="lead-consent" name="consent" type="checkbox" required className="mt-0.5 h-5 w-5 flex-none accent-[var(--pen)]" {...aria("consent")} />
          <span>
            {t({
              ru: "Согласен(на) на обработку моих данных, чтобы со мной связались по этой заявке",
              uz: "Ushbu ariza bo'yicha men bilan bog'lanishlari uchun ma'lumotlarimni qayta ishlashga roziman",
            })}
          </span>
        </label>
        {err("consent")}
      </div>

      {state.kind === "error" && (
        <div className="mt-5 flex items-start gap-2.5 border-l-2 border-bad bg-bad-soft px-3.5 py-3 text-[14px] font-semibold text-bad" role="alert">
          <I.Alert size={18} className="mt-px flex-none" />
          {state.code === "rate_limited"
            ? t({ ru: "Слишком много заявок подряд. Попробуйте через минуту.", uz: "Ketma-ket juda ko'p ariza. Bir daqiqadan so'ng qayta urinib ko'ring." })
            : t({ ru: "Не получилось отправить. Проверьте интернет и попробуйте ещё раз.", uz: "Yuborib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring." })}
        </div>
      )}

      <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Текст — во вложенном span: глобальное правило button { font: inherit } перебивает вес и размер .btn. */}
        <button type="submit" className="btn btn-pri min-h-[50px] px-6 disabled:opacity-70" disabled={state.kind === "sending"} aria-busy={state.kind === "sending"}>
          <span className="text-[16px] font-bold">
            {state.kind === "sending" ? t({ ru: "Отправляем…", uz: "Yuborilmoqda…" }) : t({ ru: "Отправить заявку", uz: "Arizani yuborish" })}
          </span>
          {state.kind !== "sending" && <I.Send size={18} />}
        </button>
        {date && <span className="ms-mono text-[13px] text-[var(--ink-3)]">{t({ ru: `Дата: ${date}`, uz: `Sana: ${date}` })}</span>}
      </div>
    </form>
  );
}
