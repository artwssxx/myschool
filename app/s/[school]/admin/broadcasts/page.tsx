import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import { Card, CardHead, PageTitle } from "@/components/ui";
import { adminChats, audienceChats, AUDIENCES } from "@/lib/bot/broadcast";
import { K, type Audience, type BroadcastRecord } from "@/lib/bot/store";
import { telegramStartLink } from "@/lib/brand";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { nowTashkentHM, todayTashkent } from "@/lib/data/calendar";
import { fmtDay, tr, type L } from "@/lib/i18n";
import { botConfig } from "@/lib/server/bot";
import { getKv } from "@/lib/server/kv";
import BroadcastForm from "./BroadcastForm";
import { AUDIENCE_LABEL } from "./labels";

export const metadata: Metadata = { title: "Рассылки" };
export const dynamic = "force-dynamic";

// Рассылки через Telegram-бота: аудитория, текст, предпросмотр, отправка себе и всем, история.
export default async function Broadcasts({ params }: { params: SchoolParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const t = (s: L) => tr(lang, s);
  const cfg = botConfig();
  const kv = getKv();
  const counts = {} as Record<Exclude<Audience, "class">, number>;
  for (const a of AUDIENCES) if (a !== "class") counts[a] = (await audienceChats(kv, school.slug, a, undefined, data).catch(() => [])).length;
  const classCounts: Record<string, number> = {};
  for (const c of data.classes) classCounts[c.id] = c.id === data.classGroup.id ? (await audienceChats(kv, school.slug, "class", c.id, data).catch(() => [])).length : 0;
  const admins = (await adminChats(kv, school.slug).catch(() => [])).length;
  const history = (await kv.get<BroadcastRecord[]>(K.bc(school.slug)).catch(() => null)) ?? [];
  const className = (id?: string) => {
    const c = data.classes.find((x) => x.id === id);
    return c ? tr(lang, c.name) : "";
  };

  return (
    <>
      <PageTitle
        actions={
          <Link href={`${base}/admin/telegram`} className="btn btn-sec">
            <I.Telegram size={18} />
            {t({ ru: "Настройки бота", uz: "Bot sozlamalari" })}
          </Link>
        }
      >
        {t({ ru: "Рассылки", uz: "Xabar tarqatish" })}
      </PageTitle>

      {!cfg.token && (
        <div className="card card-pad mb-4 flex flex-wrap items-start gap-3">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-btn bg-warn-soft text-warn">
            <I.Alert size={20} />
          </span>
          <div className="min-w-0 flex-1 basis-64">
            <div className="text-[15px] font-bold">{t({ ru: "Бот ещё не подключён", uz: "Bot hali ulanmagan" })}</div>
            <p className="mt-0.5 text-[14px] text-ink-2">
              {t({
                ru: "Рассылки уходят через Telegram-бота платформы. Создайте бота в @BotFather, добавьте TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, NEXT_PUBLIC_TELEGRAM_BOT, ADMIN_KEY и CRON_SECRET в Vercel и нажмите «Обновить настройки бота». Текст и предпросмотр можно готовить уже сейчас.",
                uz: "Xabarlar platformaning Telegram-boti orqali yuboriladi. @BotFather da bot yarating, Vercelga TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, NEXT_PUBLIC_TELEGRAM_BOT, ADMIN_KEY va CRON_SECRET ni qo'shing va «Bot sozlamalarini yangilash»ni bosing. Matn va oldindan ko'rishni hozirdan tayyorlash mumkin.",
              })}
            </p>
          </div>
          <Link href={`${base}/admin/telegram`} className="btn btn-pri">
            {t({ ru: "Как подключить", uz: "Qanday ulash" })}
          </Link>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <BroadcastForm
          classes={data.classes.map((c) => ({ id: c.id, name: c.name }))}
          defaultClass={data.classGroup.id}
          counts={counts}
          classCounts={classCounts}
          admins={admins}
          tokenSet={!!cfg.token}
          adminKeySet={!!cfg.adminKey}
          memory={kv.backend === "memory"}
          adminLink={telegramStartLink(`s_${school.slug}_admin`)}
        />
        <Card>
          <CardHead icon={I.History} title={t({ ru: "История рассылок", uz: "Xabarlar tarixi" })} />
          {history.length ? (
            <ul className="flex flex-col divide-y divide-line">
              {history.map((h) => {
                const ms = Date.parse(h.at);
                return (
                  <li key={h.id} className="min-w-0 py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2 text-[13px]">
                      <span className="chip">{t(AUDIENCE_LABEL[h.audience])}{h.audience === "class" && h.classId ? `: ${className(h.classId)}` : ""}</span>
                      <span className="text-muted">
                        {fmtDay(lang, todayTashkent(ms), true)}, {nowTashkentHM(ms)}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-3 whitespace-pre-line break-words text-[14px] text-ink-2">{h.text}</p>
                    <p className="mt-1 text-[12.5px] text-muted">
                      {t({ ru: `Доставлено ${h.sent} из ${h.recipients}`, uz: `${h.recipients} tadan ${h.sent} tasiga yetkazildi` })}
                      {h.blocked ? ` · ${t({ ru: `заблокировали бота: ${h.blocked}`, uz: `botni bloklagan: ${h.blocked}` })}` : ""}
                      {h.failed ? ` · ${t({ ru: `ошибки: ${h.failed}`, uz: `xatolar: ${h.failed}` })}` : ""}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[14px] text-muted">
              {t({ ru: "Рассылок пока не было. Отправленные «всем» появятся здесь с числом доставленных.", uz: "Hali xabar tarqatilmagan. «Hammaga» yuborilganlar yetkazilganlar soni bilan shu yerda chiqadi." })}
            </p>
          )}
        </Card>
      </div>
    </>
  );
}
