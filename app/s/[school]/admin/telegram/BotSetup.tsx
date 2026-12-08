"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { I } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import { AdminKeyField, ERRORS, postJson, useAdminKey } from "./AdminKey";

type Step = { method: string; ok: boolean; description?: string };

// «Обновить настройки бота»: вебхук с секретом, команды и описание — одним нажатием.
export default function BotSetup({ adminKeySet, tokenSet }: { adminKeySet: boolean; tokenSet: boolean }) {
  const t = useT();
  const router = useRouter();
  const [key, setKey] = useAdminKey();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ error?: string; steps?: Step[]; webhookUrl?: string } | null>(null);

  const run = async () => {
    setBusy(true);
    setResult(null);
    const r = await postJson("/api/telegram/setup", { key });
    setBusy(false);
    if (!r.ok) return setResult({ error: String(r.json.error ?? "network") });
    setResult({ steps: r.json.steps as Step[], webhookUrl: String(r.json.webhookUrl ?? "") });
    router.refresh();
  };

  const disabled = !adminKeySet || !tokenSet || busy || !key;
  return (
    <div className="flex flex-col gap-3">
      <AdminKeyField id="setup-key" value={key} onChange={setKey} enabled={adminKeySet} />
      <div>
        <button type="button" className="btn btn-pri disabled:opacity-50" onClick={run} disabled={disabled} aria-busy={busy}>
          <I.Repeat size={18} />
          {busy ? t({ ru: "Обновляем…", uz: "Yangilanmoqda…" }) : t({ ru: "Обновить настройки бота", uz: "Bot sozlamalarini yangilash" })}
        </button>
        {!tokenSet && <p className="mt-2 text-[13px] text-muted">{t({ ru: "Сначала добавьте TELEGRAM_BOT_TOKEN — см. шаги выше.", uz: "Avval TELEGRAM_BOT_TOKEN ni qo'shing — yuqoridagi qadamlarga qarang." })}</p>}
      </div>
      {result?.error && (
        <p role="alert" className="rounded-field bg-bad-soft p-3 text-[14px] text-bad">
          {ERRORS[result.error] ? t(ERRORS[result.error]) : result.error}
        </p>
      )}
      {result?.steps && (
        <ul className="flex flex-col gap-1 text-[13.5px]" aria-live="polite">
          {result.steps.map((s) => (
            <li key={s.method} className="flex items-start gap-2">
              <span className={`mt-0.5 flex-none ${s.ok ? "text-good" : "text-bad"}`}>{s.ok ? <I.CheckCircle size={16} /> : <I.Alert size={16} />}</span>
              <span className="min-w-0 break-words">
                <code className="text-ink">{s.method}</code>
                {s.description ? <span className="text-muted"> — {s.description}</span> : null}
              </span>
            </li>
          ))}
          {result.webhookUrl && <li className="mt-1 break-all text-muted">{t({ ru: "Вебхук", uz: "Vebhuk" })}: {result.webhookUrl}</li>}
        </ul>
      )}
    </div>
  );
}
