"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import type { Audience } from "@/lib/bot/store";
import type { L } from "@/lib/i18n";
import { AUDIENCE_LABEL } from "./labels";
import { AdminKeyField, ERRORS, postJson, useAdminKey } from "../telegram/AdminKey";

const MAX = 3500;

const ORDER: Audience[] = ["all", "students", "parents", "teachers", "class"];

interface Props {
  classes: { id: string; name: L }[];
  defaultClass: string;
  counts: Record<Exclude<Audience, "class">, number>;
  classCounts: Record<string, number>;
  admins: number;
  tokenSet: boolean;
  adminKeySet: boolean;
  memory: boolean;
  adminLink: string | null;
}

export default function BroadcastForm({ classes, defaultClass, counts, classCounts, admins, tokenSet, adminKeySet, memory, adminLink }: Props) {
  const { school } = useSchool();
  const t = useT();
  const router = useRouter();
  const [audience, setAudience] = useState<Audience>("all");
  const [classId, setClassId] = useState(defaultClass);
  const [text, setText] = useState("");
  const [key, setKey] = useAdminKey();
  const [busy, setBusy] = useState<"self" | "all" | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; link?: boolean } | null>(null);

  const recipients = audience === "class" ? (classCounts[classId] ?? 0) : counts[audience];
  const trimmed = text.trim();
  const canSend = tokenSet && adminKeySet && !!key && !!trimmed && trimmed.length <= MAX && !busy;

  const send = async (mode: "self" | "all") => {
    setBusy(mode);
    setMsg(null);
    setConfirm(false);
    const r = await postJson("/api/telegram/broadcast", { slug: school.slug, key, audience, classId: audience === "class" ? classId : undefined, text: trimmed, mode });
    setBusy(null);
    if (!r.ok) {
      const err = String(r.json.error ?? "network");
      return setMsg({ ok: false, text: t(ERRORS[err] ?? ERRORS.network), link: err === "no_admin_chat" });
    }
    const res = r.json.result as { recipients: number; sent: number; blocked: number; failed: number };
    if (mode === "self") setMsg({ ok: true, text: t({ ru: "Отправлено вам в Telegram — проверьте, как выглядит.", uz: "Telegramingizga yuborildi — qanday ko'rinishini tekshiring." }) });
    else {
      setMsg({
        ok: res.failed === 0,
        text: t({
          ru: `Доставлено ${res.sent} из ${res.recipients}${res.blocked ? `, заблокировали бота: ${res.blocked}` : ""}${res.failed ? `, ошибки: ${res.failed}` : ""}.`,
          uz: `${res.recipients} tadan ${res.sent} tasiga yetkazildi${res.blocked ? `, botni bloklagan: ${res.blocked}` : ""}${res.failed ? `, xatolar: ${res.failed}` : ""}.`,
        }),
      });
      setText("");
      router.refresh();
    }
  };

  return (
    <section className="card card-pad flex min-w-0 flex-col gap-4">
      <div>
        <div className="mb-2 text-[13px] font-bold text-muted">{t({ ru: "Кому", uz: "Kimga" })}</div>
        <div className="tabs-row" role="radiogroup" aria-label={t({ ru: "Аудитория", uz: "Auditoriya" })}>
          {ORDER.map((a) => (
            <button key={a} type="button" role="radio" aria-checked={audience === a} aria-selected={audience === a} className="tab" onClick={() => setAudience(a)}>
              {t(AUDIENCE_LABEL[a])}
            </button>
          ))}
        </div>
        {audience === "class" && (
          <label className="mt-3 block max-w-[260px]">
            <span className="mb-1 block text-[13px] font-semibold text-muted">{t({ ru: "Класс", uz: "Sinf" })}</span>
            <select className="field" value={classId} onChange={(e) => setClassId(e.target.value)}>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(c.name)}
                </option>
              ))}
            </select>
          </label>
        )}
        <p className="mt-2 text-[13.5px] text-ink-2">
          {t({ ru: "Получат в Telegram", uz: "Telegramda oladi" })}: <b className="tabular-nums">{recipients}</b>
          <span className="text-muted">
            {" "}
            {audience === "class"
              ? t({ ru: "(ученики и родители класса, привязавшие бота)", uz: "(botni ulagan sinf o'quvchilari va ota-onalari)" })
              : t({ ru: "(привязали бота и не заблокировали его)", uz: "(botni ulagan va bloklamaganlar)" })}
          </span>
        </p>
        {memory && <p className="mt-1 text-[12.5px] text-muted">{t({ ru: "Хранилище — память сервера: в демо считаются только те, кто писал боту после последнего перезапуска.", uz: "Saqlash joyi — server xotirasi: demoda faqat oxirgi qayta ishga tushirishdan keyin botga yozganlar hisoblanadi." })}</p>}
      </div>

      <label className="block">
        <span className="mb-1 flex items-baseline justify-between gap-2 text-[13px] font-bold text-muted">
          <span>{t({ ru: "Текст", uz: "Matn" })}</span>
          <span className={`tabular-nums font-semibold ${text.length > MAX ? "text-bad" : ""}`}>
            {text.length} / {MAX}
          </span>
        </span>
        <textarea
          className="field min-h-[150px] resize-y"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t({ ru: "Например: Завтра, 9 декабря, уроки начинаются в 08:00. Не забудьте сменную обувь.", uz: "Masalan: Ertaga, 9-dekabr, darslar 08:00 da boshlanadi. Almashtiriladigan poyabzalni unutmang." })}
        />
      </label>

      <div>
        <div className="mb-2 text-[13px] font-bold text-muted">{t({ ru: "Как увидят в Telegram", uz: "Telegramda qanday ko'rinadi" })}</div>
        <div className="rounded-card bg-surface-2 p-3 sm:p-4">
          <div className="max-w-[420px] rounded-card border border-line bg-surface px-3.5 py-2.5 shadow-sm">
            <div className="text-[13px] font-bold text-pri-text">{school.appName}</div>
            <div className="mt-1 text-[14.5px] font-bold">
              {t({ ru: "Объявление", uz: "E'lon" })} · {school.appName}
            </div>
            <p className="mt-1.5 min-h-[1.4em] whitespace-pre-line break-words text-[14.5px] text-ink">{trimmed || <span className="text-muted">{t({ ru: "Текст появится здесь", uz: "Matn shu yerda chiqadi" })}</span>}</p>
            <div className="mt-1 text-right text-[11.5px] tabular-nums text-muted">19:00</div>
          </div>
        </div>
      </div>

      <AdminKeyField id="bc-key" value={key} onChange={setKey} enabled={adminKeySet} />

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <button type="button" className="btn btn-sec disabled:opacity-50" disabled={!canSend} onClick={() => send("self")} aria-busy={busy === "self"}>
          <I.Eye size={17} />
          {busy === "self" ? t({ ru: "Отправляем…", uz: "Yuborilmoqda…" }) : t({ ru: "Отправить себе", uz: "O'zimga yuborish" })}
        </button>
        {!confirm ? (
          <button type="button" className="btn btn-pri disabled:opacity-50" disabled={!canSend || recipients === 0} onClick={() => setConfirm(true)}>
            <I.Send size={17} />
            {t({ ru: "Отправить всем", uz: "Hammaga yuborish" })}
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2 rounded-field bg-warn-soft p-2 pl-3">
            <span className="text-[14px] font-semibold">{t({ ru: `Отправить ${recipients} получателям?`, uz: `${recipients} ta qabul qiluvchiga yuborilsinmi?` })}</span>
            <button type="button" className="btn btn-pri disabled:opacity-50" onClick={() => send("all")} disabled={!!busy}>
              {busy === "all" ? t({ ru: "Отправляем…", uz: "Yuborilmoqda…" }) : t({ ru: "Да, отправить", uz: "Ha, yuborish" })}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>
              {t({ ru: "Отмена", uz: "Bekor qilish" })}
            </button>
          </div>
        )}
      </div>
      <p className="-mt-2 text-[12.5px] text-muted">
        {admins
          ? t({ ru: `«Отправить себе» — в Telegram администрации школы (привязано: ${admins}).`, uz: `«O'zimga yuborish» — maktab ma'muriyati Telegramiga (ulangan: ${admins}).` })
          : t({ ru: "«Отправить себе» сработает, когда вы привяжете свой Telegram к боту как «Администрация».", uz: "«O'zimga yuborish» Telegramingizni botga «Ma'muriyat» sifatida ulaganingizdan keyin ishlaydi." })}
        {!tokenSet ? ` ${t({ ru: "Сейчас бот не подключён — кнопки неактивны.", uz: "Hozir bot ulanmagan — tugmalar faol emas." })}` : ""}
      </p>
      {msg && (
        <div role="status" className={`rounded-field p-3 text-[14px] ${msg.ok ? "bg-good-soft text-good" : "bg-bad-soft text-bad"}`}>
          {msg.text}
          {msg.link && adminLink && (
            <a href={adminLink} target="_blank" rel="noopener noreferrer" className="ml-1 font-bold underline">
              {t({ ru: "Открыть бота", uz: "Botni ochish" })}
            </a>
          )}
        </div>
      )}
    </section>
  );
}
