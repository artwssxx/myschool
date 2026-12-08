import { tr } from "@/lib/i18n";
import { BOT_DESCRIPTION, BOT_SHORT_DESCRIPTION, commandList, DEFAULT_COMMANDS } from "./commands";
import type { BotApi } from "./types";

// «Обновить настройки бота» из кабинета администрации: вебхук с секретом, команды и описание
// (русский — по умолчанию, узбекский — для language_code=uz).

export interface SetupStep {
  method: string;
  ok: boolean;
  description?: string;
}

export const ALLOWED_UPDATES = ["message", "callback_query", "my_chat_member"];

export async function setupBot(api: BotApi, opts: { webhookUrl: string; secret: string }): Promise<SetupStep[]> {
  const steps: SetupStep[] = [];
  const run = async (method: string, params: Record<string, unknown>, label = method) => {
    const r = await api.call(method, params);
    steps.push(r.ok ? { method: label, ok: true } : { method: label, ok: false, description: r.description });
  };
  await run("setWebhook", { url: opts.webhookUrl, secret_token: opts.secret, allowed_updates: ALLOWED_UPDATES, max_connections: 40 });
  await run("setMyCommands", { commands: commandList(DEFAULT_COMMANDS, "ru"), scope: { type: "all_private_chats" } }, "setMyCommands (ru)");
  await run("setMyCommands", { commands: commandList(DEFAULT_COMMANDS, "uz"), scope: { type: "all_private_chats" }, language_code: "uz" }, "setMyCommands (uz)");
  await run("setMyDescription", { description: tr("ru", BOT_DESCRIPTION) }, "setMyDescription (ru)");
  await run("setMyDescription", { description: tr("uz", BOT_DESCRIPTION), language_code: "uz" }, "setMyDescription (uz)");
  await run("setMyShortDescription", { short_description: tr("ru", BOT_SHORT_DESCRIPTION) }, "setMyShortDescription (ru)");
  await run("setMyShortDescription", { short_description: tr("uz", BOT_SHORT_DESCRIPTION), language_code: "uz" }, "setMyShortDescription (uz)");
  return steps;
}

export interface WebhookInfo {
  url: string;
  pending_update_count: number;
  last_error_date?: number;
  last_error_message?: string;
}

export interface BotStatus {
  tokenSet: boolean;
  me?: { username: string; first_name: string };
  webhook?: WebhookInfo;
  error?: string;
}

/** Состояние бота для админ-страницы: getMe и getWebhookInfo. */
export async function botStatus(api: BotApi | null): Promise<BotStatus> {
  if (!api) return { tokenSet: false };
  const [me, wh] = await Promise.all([api.call<{ username: string; first_name: string }>("getMe"), api.call<WebhookInfo>("getWebhookInfo")]);
  return {
    tokenSet: true,
    me: me.ok ? me.result : undefined,
    webhook: wh.ok ? wh.result : undefined,
    error: !me.ok ? me.description : !wh.ok ? wh.description : undefined,
  };
}
