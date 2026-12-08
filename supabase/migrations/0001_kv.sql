-- Хранилище ключ-значение для серверной части my.school (Telegram-бот, рассылки, страницы для гостей).
-- Доступ только с сервера по ключу service_role (SUPABASE_SERVICE_ROLE_KEY): RLS включён, политик нет,
-- поэтому роли anon и authenticated не видят и не меняют ничего.

create table if not exists public.ms_kv (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- Выборка по префиксу ключа (like 'tg:chat:%').
create index if not exists ms_kv_key_prefix_idx on public.ms_kv (key text_pattern_ops);

alter table public.ms_kv enable row level security;

comment on table public.ms_kv is 'my.school: key-value для бота (tg:chat:<id>, tg:att:<slug>:..., tg:pages:<slug>, tg:bc:<slug>)';
