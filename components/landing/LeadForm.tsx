"use client";

import { useState } from "react";
import { I } from "@/components/icons";
import { tr, type L, type Lang } from "@/lib/i18n";

// Заявка на подключение школы → POST /api/lead (проверка и пересылка в UniHelper на сервере).

type Field = "org" | "name" | "contact" | "message" | "consent";
type State = { kind: "idle" } | { kind: "sending" } | { kind: "done" } | { kind: "error"; code: "rate_limited" | "upstream" };

const FIELD_ERR: Record<Field, L> = {
  org: { ru: "Укажите школу — хотя бы 2 символа", uz: "Maktabni kiriting — kamida 2 ta belgi" },
  name: { ru: "Укажите, как к вам обращаться", uz: "Sizga qanday murojaat qilishni yozing" },
  contact: { ru: "Нужен телефон (+998…) или Telegram (@username)", uz: "Telefon (+998…) yoki Telegram (@username) kerak" },
  message: { ru: "Сообщение слишком длинное — до 900 символов", uz: "Xabar juda uzun — 900 belgigacha" },
  consent: { ru: "Нужно согласие, чтобы мы могли связаться с вами", uz: "Siz bilan bog'lanishimiz uchun rozilik kerak" },
};

export default function LeadForm({ lang }: { lang: Lang }) {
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
      <div className="flex h-full flex-col items-start justify-center gap-3 py-6" role="status">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-good-soft text-good">
          <I.CheckCircle size={26} />
        </span>
        <div className="h-display text-[24px]">{t({ ru: "Заявка отправлена", uz: "Ariza yuborildi" })}</div>
        <p className="text-[15.5px] leading-relaxed text-ink-2">
          {t({
            ru: "Спасибо! Мы свяжемся с вами в Telegram или по телефону, чтобы показать демо в стиле вашей школы.",
            uz: "Rahmat! Maktabingiz uslubidagi demoni ko'rsatish uchun Telegram yoki telefon orqali bog'lanamiz.",
          })}
        </p>
        <button type="button" className="btn btn-sec mt-2" onClick={() => setState({ kind: "idle" })}>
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
  const label = "mb-1.5 block text-[14px] font-bold text-ink-2";

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="lead-org" className={label}>
            {t({ ru: "Школа", uz: "Maktab" })}
          </label>
          <input
            id="lead-org"
            name="org"
            className="field"
            required
            minLength={2}
            maxLength={120}
            autoComplete="organization"
            placeholder={t({ ru: "Например, школа № 110, Юнусабад", uz: "Masalan, 110-maktab, Yunusobod" })}
            {...aria("org")}
          />
          {err("org")}
        </div>
        <div>
          <label htmlFor="lead-name" className={label}>
            {t({ ru: "Ваше имя", uz: "Ismingiz" })}
          </label>
          <input
            id="lead-name"
            name="name"
            className="field"
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
            placeholder={t({ ru: "Имя и должность", uz: "Ism va lavozim" })}
            {...aria("name")}
          />
          {err("name")}
        </div>
        <div>
          <label htmlFor="lead-contact" className={label}>
            {t({ ru: "Телефон или Telegram", uz: "Telefon yoki Telegram" })}
          </label>
          <input
            id="lead-contact"
            name="contact"
            className="field"
            required
            minLength={5}
            maxLength={120}
            autoComplete="tel"
            inputMode="text"
            placeholder="+998 90 123 45 67"
            {...aria("contact")}
          />
          {err("contact")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="lead-message" className={label}>
            {t({ ru: "Сообщение", uz: "Xabar" })} <span className="font-semibold text-muted">{t({ ru: "— необязательно", uz: "— ixtiyoriy" })}</span>
          </label>
          <textarea
            id="lead-message"
            name="message"
            rows={3}
            maxLength={900}
            className="field resize-y"
            placeholder={t({ ru: "Сколько учеников и классов, что важно школе", uz: "Nechta o'quvchi va sinf, maktab uchun nima muhim" })}
            {...aria("message")}
          />
          {err("message")}
        </div>
      </div>

      {/* Ловушка для ботов: скрыта от людей и экранных дикторов. */}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-snug text-ink-2">
          <input id="lead-consent" name="consent" type="checkbox" required className="mt-0.5 h-5 w-5 flex-none accent-[var(--pri)]" {...aria("consent")} />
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
        <div className="flex items-start gap-2.5 rounded-field bg-bad-soft px-3.5 py-3 text-[14px] font-semibold text-bad" role="alert">
          <I.Alert size={18} className="mt-px flex-none" />
          {state.code === "rate_limited"
            ? t({ ru: "Слишком много заявок подряд. Попробуйте через минуту.", uz: "Ketma-ket juda ko'p ariza. Bir daqiqadan so'ng qayta urinib ko'ring." })
            : t({ ru: "Не получилось отправить. Проверьте интернет и попробуйте ещё раз.", uz: "Yuborib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring." })}
        </div>
      )}

      {/* Текст — во вложенном span: глобальное правило button { font: inherit } перебивает вес и размер .btn. */}
      <button type="submit" className="btn btn-pri min-h-[50px] disabled:opacity-70" disabled={state.kind === "sending"} aria-busy={state.kind === "sending"}>
        <span className="text-[16px] font-bold">
          {state.kind === "sending" ? t({ ru: "Отправляем…", uz: "Yuborilmoqda…" }) : t({ ru: "Отправить заявку", uz: "Arizani yuborish" })}
        </span>
        {state.kind !== "sending" && <I.Send size={18} />}
      </button>
    </form>
  );
}
