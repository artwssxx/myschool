import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { I } from "@/components/icons";
import { Card, CardHead, PageTitle, Stat } from "@/components/ui";
import { ROLE_COMMANDS } from "@/lib/bot/commands";
import { ROLE_NAME } from "@/lib/bot/common";
import { infoPages } from "@/lib/bot/pages";
import { botStatus } from "@/lib/bot/setup";
import { K, linkStats, type BotFeedback } from "@/lib/bot/store";
import type { BotRole } from "@/lib/bot/types";
import { telegramStartLink } from "@/lib/brand";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { nowTashkentHM, todayTashkent } from "@/lib/data/calendar";
import { fmtDay, tr, type L } from "@/lib/i18n";
import { appUrl, botConfig } from "@/lib/server/bot";
import { getKv } from "@/lib/server/kv";
import { createTelegramApi } from "@/lib/server/telegram";
import BotSetup from "./BotSetup";
import PagesEditor from "./PagesEditor";

export const metadata: Metadata = { title: "Telegram-бот" };
export const dynamic = "force-dynamic";

const ROLES: BotRole[] = ["student", "parent", "teacher", "admin", "librarian"];

// Кабинет администрации → Telegram-бот: состояние (токен, вебхук, хранилище), привязки по ролям,
// «Обновить настройки бота», команды, страницы для гостей и родителей, обращения из бота.
export default async function TelegramAdmin({ params }: { params: SchoolParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const t = (s: L) => tr(lang, s);
  const cfg = botConfig();
  const kv = getKv();
  const [status, stats, pages, feedback] = await Promise.all([
    botStatus(cfg.token ? createTelegramApi(cfg.token, undefined, fetch, 4000) : null),
    linkStats(kv, school.slug).catch(() => null),
    infoPages(kv, school, data.bells).catch(() => ({ pages: [], custom: false })),
    kv.get<BotFeedback[]>(K.fb(school.slug)).catch(() => null),
  ]);
  const hd = await headers();
  const site = appUrl(hd.get("host") ? `${hd.get("x-forwarded-proto") ?? "http"}://${hd.get("host")}` : undefined);
  const expectedHook = `${site}/api/telegram/webhook`;
  const hookUrl = status.webhook?.url ?? "";
  const hookOk = !!hookUrl && hookUrl === expectedHook;
  const ready = status.tokenSet && !!cfg.secret && hookOk;
  const adminLink = telegramStartLink(`s_${school.slug}_admin`);

  const tile = (ok: boolean | "warn", title: L, value: React.ReactNode, note?: React.ReactNode) => (
    <div className="card card-pad flex min-w-0 flex-col gap-1">
      <div className="flex items-center gap-2 text-[13px] font-bold text-muted">
        <span className={ok === true ? "text-good" : ok === "warn" ? "text-warn" : "text-bad"}>{ok === true ? <I.CheckCircle size={17} /> : <I.Alert size={17} />}</span>
        {t(title)}
      </div>
      <div className="min-w-0 break-words text-[16px] font-extrabold">{value}</div>
      {note && <div className="min-w-0 break-words text-[13px] text-muted">{note}</div>}
    </div>
  );

  const steps: { done: boolean; text: L }[] = [
    { done: status.tokenSet, text: { ru: "Создайте бота в @BotFather (/newbot) и скопируйте токен.", uz: "@BotFather da bot yarating (/newbot) va tokenni nusxalang." } },
    {
      done: status.tokenSet && !!cfg.secret && !!cfg.botName,
      text: {
        ru: "В Vercel → Settings → Environment Variables добавьте TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET (случайная строка из A–Z, a–z, 0–9, _ и -), NEXT_PUBLIC_TELEGRAM_BOT (имя бота без @), ADMIN_KEY и CRON_SECRET.",
        uz: "Vercel → Settings → Environment Variables bo'limida TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET (A–Z, a–z, 0–9, _ va - dan tasodifiy qator), NEXT_PUBLIC_TELEGRAM_BOT (bot nomi, @ siz), ADMIN_KEY va CRON_SECRET ni qo'shing.",
      },
    },
    { done: kv.backend === "supabase", text: { ru: "Для надёжного хранения привязок — SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY и таблица из supabase/migrations/0001_kv.sql (необязательно).", uz: "Bog'lanishlarni ishonchli saqlash uchun — SUPABASE_URL va SUPABASE_SERVICE_ROLE_KEY hamda supabase/migrations/0001_kv.sql jadvali (ixtiyoriy)." } },
    { done: hookOk, text: { ru: "Сделайте новый деплой и нажмите «Обновить настройки бота» ниже.", uz: "Qayta deploy qiling va quyidagi «Bot sozlamalarini yangilash» tugmasini bosing." } },
  ];

  const fbList = (feedback ?? []).slice(0, 5);
  const kind: Record<BotFeedback["kind"], L> = { idea: { ru: "Идея", uz: "G'oya" }, problem: { ru: "Проблема", uz: "Muammo" }, other: { ru: "Другое", uz: "Boshqa" } };

  return (
    <>
      <PageTitle
        actions={
          <Link href={`${base}/admin/broadcasts`} className="btn btn-sec">
            <I.Megaphone size={18} />
            {t({ ru: "Рассылки", uz: "Xabar tarqatish" })}
          </Link>
        }
      >
        {t({ ru: "Telegram-бот", uz: "Telegram bot" })}
      </PageTitle>
      <p className="-mt-3 mb-5 max-w-[760px] text-[14.5px] text-ink-2">
        {t({
          ru: `Один бот платформы на все школы: ученики, родители и учителя ${school.shortName} выбирают школу и роль, бот говорит от имени ${school.appName}, а кнопка «Кабинет» открывает кабинет в оформлении школы.`,
          uz: `Barcha maktablar uchun platformaning bitta boti: ${school.shortName} o'quvchilari, ota-onalari va o'qituvchilari maktab va rolni tanlaydi, bot ${school.appName} nomidan gapiradi, «Kabinet» tugmasi esa kabinetni maktab dizaynida ochadi.`,
        })}
      </p>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 [&>*]:min-w-0">
        {tile(
          status.tokenSet ? (status.me ? true : "warn") : false,
          { ru: "Бот", uz: "Bot" },
          status.me ? `@${status.me.username}` : status.tokenSet ? t({ ru: "Токен задан", uz: "Token berilgan" }) : t({ ru: "Токен не задан", uz: "Token berilmagan" }),
          status.me ? status.me.first_name : status.tokenSet ? (status.error ? `${t({ ru: "Ответ Telegram", uz: "Telegram javobi" })}: ${status.error}` : null) : "TELEGRAM_BOT_TOKEN",
        )}
        {tile(
          hookOk ? (status.webhook?.last_error_message ? "warn" : true) : false,
          { ru: "Вебхук", uz: "Vebhuk" },
          hookOk ? t({ ru: "Подключён", uz: "Ulangan" }) : hookUrl ? t({ ru: "Другой адрес", uz: "Boshqa manzil" }) : t({ ru: "Не подключён", uz: "Ulanmagan" }),
          status.webhook
            ? [
                hookUrl || expectedHook,
                `${t({ ru: "в очереди", uz: "navbatda" })}: ${status.webhook.pending_update_count}`,
                status.webhook.last_error_message ? `${t({ ru: "последняя ошибка", uz: "oxirgi xato" })}: ${status.webhook.last_error_message}` : "",
              ]
                .filter(Boolean)
                .join(" · ")
            : cfg.secret
              ? expectedHook
              : t({ ru: "Нет TELEGRAM_WEBHOOK_SECRET", uz: "TELEGRAM_WEBHOOK_SECRET yo'q" }),
        )}
        {tile(
          kv.backend === "supabase" ? true : "warn",
          { ru: "Хранилище", uz: "Saqlash joyi" },
          kv.backend === "supabase" ? t({ ru: "База Supabase", uz: "Supabase bazasi" }) : t({ ru: "Память процесса", uz: "Jarayon xotirasi" }),
          kv.backend === "supabase"
            ? t({ ru: "Привязки, настройки и рассылки сохраняются.", uz: "Bog'lanishlar, sozlamalar va xabarlar saqlanadi." })
            : t({
                ru: "Без базы привязки живут до перезапуска сервера. Бот восстановит школу и роль по кнопке «Кабинет», но настройки уведомлений и история забудутся, а вечерняя сводка дойдёт не до всех.",
                uz: "Bazasiz bog'lanishlar server qayta ishga tushguncha yashaydi. Bot maktab va rolni «Kabinet» tugmasi orqali tiklaydi, lekin bildirishnoma sozlamalari va tarix unutiladi, kechki xulosa esa hammaga yetmaydi.",
              }),
        )}
        {tile(
          cfg.adminKey && cfg.cronSecret ? true : "warn",
          { ru: "Доступ и расписание", uz: "Kirish va jadval" },
          cfg.adminKey ? t({ ru: "Ключ администратора задан", uz: "Administrator kaliti berilgan" }) : t({ ru: "Нет ADMIN_KEY", uz: "ADMIN_KEY yo'q" }),
          cfg.cronSecret
            ? t({ ru: "Вечерняя сводка: каждый день в 19:00 по Ташкенту (CRON_SECRET задан).", uz: "Kechki xulosa: har kuni Toshkent vaqti bilan 19:00 da (CRON_SECRET berilgan)." })
            : t({ ru: "Нет CRON_SECRET — вечерняя сводка не запустится.", uz: "CRON_SECRET yo'q — kechki xulosa ishlamaydi." }),
        )}
      </div>

      {!ready && (
        <Card className="mt-4">
          <CardHead icon={I.Info} title={t({ ru: "Как подключить бота", uz: "Botni qanday ulash kerak" })} />
          <ol className="flex flex-col gap-2.5">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3 text-[14.5px]">
                <span className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-[13px] font-extrabold ${s.done ? "bg-good-soft text-good" : "bg-surface-2 text-ink-2"}`}>{s.done ? <I.Check size={15} /> : i + 1}</span>
                <span className={`pt-0.5 ${s.done ? "text-muted" : "text-ink-2"}`}>{t(s.text)}</span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHead icon={I.Users} title={t({ ru: "Привязали бота", uz: "Botni ulaganlar" })} />
          {stats ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {ROLES.map((r) => (
                  <Stat key={r} value={stats.byRole[r]} label={t(ROLE_NAME[r])} tone={stats.byRole[r] ? "pri" : "ink"} />
                ))}
              </div>
              <p className="mt-3 text-[13.5px] text-muted">
                {t({ ru: `Всего: ${stats.total}. Заблокировали бота: ${stats.blocked} — им бот не пишет.`, uz: `Jami: ${stats.total}. Botni bloklaganlar: ${stats.blocked} — ularga bot yozmaydi.` })}
                {kv.backend === "memory" ? ` ${t({ ru: "Считается по памяти этого сервера.", uz: "Shu server xotirasi bo'yicha hisoblanadi." })}` : ""}
              </p>
            </>
          ) : (
            <p className="text-[14px] text-bad">{t({ ru: "Хранилище не отвечает.", uz: "Saqlash joyi javob bermayapti." })}</p>
          )}
          {adminLink && (
            <a href={adminLink} target="_blank" rel="noopener noreferrer" className="btn btn-sec mt-4">
              <I.Telegram size={18} />
              {t({ ru: "Привязать мой Telegram как администрацию", uz: "Telegramimni ma'muriyat sifatida ulash" })}
            </a>
          )}
        </Card>

        <Card>
          <CardHead icon={I.Settings} title={t({ ru: "Настройки бота в Telegram", uz: "Telegramdagi bot sozlamalari" })} />
          <p className="mb-3 text-[14px] text-ink-2">
            {t({
              ru: "Подключает вебхук с секретом, команды /start и /help и описание бота на двух языках. Нажимайте после каждого изменения переменных или адреса сайта.",
              uz: "Sirli vebhukni, /start va /help buyruqlarini va bot tavsifini ikki tilda ulaydi. O'zgaruvchilar yoki sayt manzili o'zgargandan keyin bosing.",
            })}
          </p>
          <BotSetup adminKeySet={!!cfg.adminKey} tokenSet={status.tokenSet} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHead icon={I.FileText} title={t({ ru: "Страницы для гостей и родителей", uz: "Mehmonlar va ota-onalar uchun sahifalar" })} />
          <p className="mb-3 text-[14px] text-ink-2">
            {t({
              ru: "Бот показывает их гостям (до выбора роли) и родителям в разделе «О школе». По умолчанию — из настроек школы: о школе, контакты, звонки, правила.",
              uz: "Bot ularni mehmonlarga (rol tanlashdan oldin) va ota-onalarga «Maktab haqida» bo'limida ko'rsatadi. Standart holatda — maktab sozlamalaridan: maktab haqida, aloqa, qo'ng'iroqlar, qoidalar.",
            })}
            {pages.custom ? ` ${t({ ru: "Сейчас — свои страницы школы.", uz: "Hozir — maktabning o'z sahifalari." })}` : ""}
          </p>
          <PagesEditor initial={pages.pages} custom={pages.custom} adminKeySet={!!cfg.adminKey} />
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHead icon={I.Menu} title={t({ ru: "Команды по ролям", uz: "Rollar bo'yicha buyruqlar" })} />
            <div className="flex flex-col gap-3">
              {(["student", "parent", "teacher", "admin"] as BotRole[]).map((r) => (
                <div key={r}>
                  <div className="mb-1 text-[13px] font-bold text-muted">{t(ROLE_NAME[r])}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {ROLE_COMMANDS[r].map((c) => (
                      <span key={c.command} className="chip" title={t(c.description)}>
                        /{c.command}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[13px] text-muted">{t({ ru: "Список команд ставится каждому чату по его роли при привязке; до привязки — /start и /help.", uz: "Buyruqlar ro'yxati har bir chatga ulanishda roliga qarab o'rnatiladi; ulanishdan oldin — /start va /help." })}</p>
          </Card>

          <Card>
            <CardHead icon={I.Inbox} title={t({ ru: "Обращения из бота", uz: "Botdagi murojaatlar" })} href={`${base}/admin/feedback`} more={t({ ru: "Вся обратная связь", uz: "Barchasi" })} />
            {fbList.length ? (
              <ul className="flex flex-col gap-3">
                {fbList.map((f) => (
                  <li key={f.id} className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[13px]">
                      <span className={`chip ${f.kind === "problem" ? "bg-bad-soft text-bad" : f.kind === "idea" ? "bg-good-soft text-good" : ""}`}>{t(kind[f.kind])}</span>
                      <span className="text-muted">
                        {f.from} · {fmtDay(lang, f.date, true)}
                      </span>
                    </div>
                    <p className="mt-1 break-words text-[14px] text-ink-2">{f.text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] text-muted">{t({ ru: "Пока пусто. Идеи и проблемы из раздела «Обратная связь» бота появятся здесь.", uz: "Hozircha bo'sh. Botning «Fikr-mulohaza» bo'limidagi g'oya va muammolar shu yerda chiqadi." })}</p>
            )}
          </Card>
        </div>
      </div>
      <p className="mt-6 text-[12.5px] text-muted">
        {t({ ru: "Обновлено", uz: "Yangilandi" })}: {fmtDay(lang, todayTashkent(), true)}, {nowTashkentHM()} · {site}
      </p>
    </>
  );
}
