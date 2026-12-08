# my.school

Платформа для школ Ташкента: кабинеты ученика, родителя, учителя (и классного руководителя), администрации и библиотекаря, курсы (LMS), библиотека, Telegram-бот с мини-приложением и публичная страница школы. Одна кодовая база на все школы, у каждой — свой дизайн. Поступление в вузы — через UniHelper (`artwssxx/unihelper`), оформленный в стиле школы.

Функциональный образец — my.iht (`interhousedev/ihsp-web`, `ihsp-backend`). Его код под AGPL-3.0 — **не копировать**, только идеи и сценарии.

## Стек
Next.js 15 App Router, TypeScript strict, Tailwind v4, Vitest. Деплой — Vercel. Данные сейчас — демо-генератор; позже Supabase и импорт из eMaktab/EMIS.

## Где что лежит
- `schools/<slug>.ts` — конфиг школы (название, тексты, модули, **тема**); `schools/index.ts` — реестр.
- `lib/schools/types.ts` — `SchoolConfig`, `SchoolTheme` (все поля с пояснениями).
- `lib/theme/engine.ts` — из `SchoolTheme` строит CSS-переменные (светлая и тёмная тема); `color.ts` — цветовая математика; `logo.ts` — SVG-знак школы; `fonts.ts` + `app/fonts.ts` — шрифты.
- `app/globals.css` — привязка переменных к Tailwind и общие классы: `card`, `card-pad`, `btn btn-pri|btn-sec|btn-ghost`, `chip`, `field`, `tabs-row`, `tab`, `h-display`, узоры `pat-grid|pat-dots|pat-waves|pat-girih`.
- `lib/data/` — модель данных (`types.ts`), демо-генератор (`demo.ts`, `catalog.ts`), календарь четвертей и праздников (`calendar.ts`), помощники (`helpers.ts`: `lessonsOn`, `nextSchoolDay`, `dayOffReason`, `marksOf`, `average`, `quarterGrade`, `fmtAvg`, `subjectById`, `teacherName`; `index.ts` — `getSchoolData` + реэкспорт помощников). Клиентский код импортирует только из `@/lib/data/helpers`, иначе в бандл попадёт генератор.
- Кабинет ученика — `app/s/[school]/app/*` + `components/student/*` (хуки демо-правок — `components/student/demo.ts`), логика с тестами — `lib/student/*` (планировщик оценок, .ics, рейтинг, домашка, отработки, уведомления, почта, ученический билет `card.ts` — единый код для входа и библиотеки), `lib/marks.ts`. ИИ-помощник — `app/api/assistant` + `lib/assistant.ts` (Gemini при `GEMINI_API_KEY`, иначе ответы по правилам), `?q=` открывает чат с вопросом.
- Общие компоненты связи: `components/inbox/*` (колокольчик, уведомления, почта — для ученика, родителя, учителя), `components/excuses/ExcuseCenter` (справки ученика и родителя).
- Карточки — `lib/flashcards/*` (SM-2, импорт из текста, ссылка-колода `/share/deck/<код>`), конспекты — `lib/notebooks/*` + `app/api/notebooks` (Gemini или разбор по правилам, ответы только по источникам с номерами цитат), кружки и события — `lib/clubs/*`; компоненты — `components/{flashcards,notebooks,clubs}`.
- Кабинет родителя — `app/s/[school]/parent/*` + `components/parent/*` + `lib/parent/*`.
- Установка как приложение — `components/pwa/PwaRegister` (в `app/s/[school]/layout.tsx`), манифест школы `/s/<slug>/manifest.webmanifest` (`?role=parent|teacher`), service worker `/s/<slug>/install/sw.js` (маршрут, а не `public/`, чтобы работал на доменах школ), страница `/install`. В `next dev` SW включается через `?sw=1`.
- Кабинет учителя — `app/s/[school]/staff/*` + `components/staff/*` (ключи — `components/staff/store.ts`), логика — `lib/staff/*` (уроки учителя во всех классах, статусы уроков, посещаемость и отчёты, отработки и шаблоны, справки, задания, контрольные `EXAMS_KEY = "staff.exams"` — их читают ученик и администрация), `lib/journal.ts`. Классный руководитель — `/staff/class/*`. ИИ для урока — `app/api/teacher-ai` (Gemini или шаблоны).
- Кабинет администрации — `app/s/[school]/admin/*` + `components/admin/*` (ключи `ADMIN_KEYS` в `components/admin/keys.ts`), логика — `lib/admin/*` (расписание всей школы с проверкой накладок, импорт CSV, отчёты, контрольные, звонки, тема). Редактор темы в настройках выдаёт готовый фрагмент `theme` для `schools/<slug>.ts`.
- Библиотека — `lib/library/*` (фонд, экземпляры, выдачи, брони и очередь, поиск с латиницей↔кириллицей, CSV, свои электронные тексты), `components/library/*`; ученик — `/app/library/*` (каталог, книга, читалка, моя библиотека, списки чтения), библиотекарь — `/library/*` (группа `(desk)`: выдача и возврат, фонд, должники, списки, проверка, статистика).
- Курсы (LMS) — `lib/lms/*` (курсы в `content/`, проверка ответов `check.ts`, прогресс и сертификаты `progress.ts`, запуск JS в Web Worker `code.ts`), `components/lms/*`; ученик — `/app/courses/*`, учитель — `/staff/courses/*` (прогресс класса, проверка, аналитика, назначение со сроками, редактор с версиями), сертификат — `/cert/<код>`. Правильные ответы не уходят в браузер: проверка — `POST /api/lms/check`.
- Telegram-бот — ядро `lib/bot/handler.ts` (`handleUpdate(update, deps)`: экраны ученика, родителя, учителя, администрации в `lib/bot/*`), хранилище `lib/server/kv.ts` (Supabase `ms_kv`, SQL в `supabase/migrations/`, иначе память), маршруты `app/api/telegram/{webhook,cron,auth,setup,pages,broadcast,qr}`, мини-приложение `/s/<slug>/tg` + `components/telegram/TelegramBridge` (SDK только внутри Telegram, `--tg-safe-*`), админка бота `/admin/telegram` и рассылки `/admin/broadcasts`. Ссылка в бота — `telegramStartLink()` из `lib/brand.ts`.
- Поступление — `app/s/[school]/app/admission` (только при `admission.enabled`), ссылка в UniHelper — `admissionUrl(slug)` из `lib/brand.ts` (`NEXT_PUBLIC_UNIHELPER_URL`). UniHelper сам берёт оформление с `/api/schools/<slug>/brand`; между сервисами ходит только дизайн, данные учеников — нет.
- Лендинг продукта — `app/page.tsx` + `components/landing/*` (стили — `components/landing/landing.css`). Стиль «школа в клетку»: тетрадный лист с красным полем, синяя ручка (кнопки), красная ручка учителя только для пометок (1–2 на экран), разворот классного журнала, метки разделов — уроки по расписанию звонков, модуль панджары ташкентского модернизма (полосы и знак my.school); шрифты PT Serif + Golos Text + JetBrains Mono; без фото и стоков. Не возвращать шаблонные приёмы: капитель с ромбиком над заголовком, иконки в скруглённых квадратиках, «бенто», шаги 01–04, наклонённые телефоны. Заявка школы — `app/api/lead` + `lib/lead.ts` (уходит в UniHelper `/api/partners`; `LEAD_DRY_RUN=1` — только в лог, для проверок).
- Роли и кабинеты: ученик `/app`, родитель `/parent`, учитель `/staff` (классный руководитель — `/staff/class/*`), администрация `/admin`, библиотекарь `/library`; вход и выбор роли в демо — `/login`. Меню всех ролей — `components/app/nav.ts` (`NAV`, `ROLE_ROOT`), оболочка — `components/app/Shell.tsx` (`role`, `person`, `headerExtra`).
- Вся школа: `lib/data/directory.ts` (все классы `data.classes`, персонал с ролями `data.staff`, родитель `data.parent`, персоны демо-входа `data.people`). Общие процессы ролей — `lib/data/processes.ts`: отработки `workOffs`, справки `excuses`, сданные работы `submissions`, уведомления `notifications`, почта `messages`, кружки `clubs`, мероприятия `events`, обратная связь `feedback`; типы — в `lib/data/types.ts` (там же `LessonChange` — замены).
- Демо-правки: `lib/demo-store.ts` — `useDemoState(key, initial)` и `useDemoCollection(key, seed)` (хранит только изменения поверх демо-данных), ключи — `DEMO_KEYS`. Роли видят правки друг друга в том же браузере (ученик подал справку → классный руководитель её видит). Свои ключи раздела — с префиксом раздела (`lms.*`, `lib.*`, `admin.*`…). Сброс — `/login` → «Сбросить мои демо-правки».
- Общие компоненты нескольких ролей: `components/inbox/*` (колокольчик, уведомления, почта), `components/excuses/*` (справки), `components/telegram/*` (подключение Telegram, мост мини-приложения), `components/QrCode.tsx` (QR как SVG, серверный).
- `lib/ctx.ts` — `schoolCtx(params)` для серверных страниц: `{ school, lang, base, data }`.
- `lib/i18n.ts` — языки ru/uz, `tr(lang, {ru, uz})`, даты `fmtDay`/`fmtDayLong`, `WEEKDAYS`, `plural`.
- `components/school/` — `SchoolProvider` (`useSchool`, `useT` в клиенте), `ThemeScope`, `Logo`, `Toggles` (язык, тема).
- `components/app/Shell.tsx` — оболочка кабинета (меню, шапка, нижняя панель на телефоне).
- `components/ui.tsx` — `PageTitle`, `Card`, `CardHead`, `Empty`, `MarkBadge`, `SubjectDot`, `SubjectIcon`, `Stat`, `LinkTabs`. `components/icons.tsx` — иконки `I.*` (в т. ч. иконки предметов по `subject.icon`).
- Маршруты: `/` — лендинг продукта; `/s/<slug>` — публичная страница школы; `/s/<slug>/login` — вход; `/s/<slug>/{app,parent,staff,admin,library}/*` — кабинеты; `/api/schools/<slug>/brand` и `/logo.svg` — бренд школы для UniHelper.
- `middleware.ts` — поддомены `<slug>.myschool.uz` и свои домены школ → `/s/<slug>`; ссылки строить через `base` из `schoolCtx`/`useSchool`, никогда не писать `/s/<slug>` руками.

## Правила
- **Цвета, скругления, шрифты — только токены темы**: `bg-bg`, `bg-surface`, `bg-surface-2`, `border-line`, `text-ink`, `text-ink-2`, `text-muted`, `bg-pri`/`text-pri-ink`, `bg-pri-soft`, `text-pri-text`, `bg-acc`, `bg-acc-soft`, `text-acc-text`, `good`/`warn`/`bad` (+ `-soft`), `rounded-card|btn|chip|field`, `font-head` (или `.h-display`), `font-body`. Никаких `#hex`, `bg-blue-500`, `text-white` в разметке страниц школы: страница должна выглядеть «родной» в любой теме, светлой и тёмной. Исключение — цвет предмета `subject.color` (метки предметов).
- **Весь текст — на двух языках**: пара `{ ru, uz }` через `tr(lang, …)` (сервер) или `useT()` (клиент). Узбекский — латиница, с правильными `o'`, `g'`. Термины: «четверть» = «chorak», «домашнее задание» = «uy vazifasi», «оценка» = «baho», «посещаемость» = «davomat», «контрольная работа» = «nazorat ishi».
- Серверные компоненты по умолчанию; `"use client"` — только где нужна интерактивность. Состояние вкладок/фильтров — в адресе (`?tab=`), чтобы работали ссылки.
- Мобайл-first (375px): ничего не вылезает по ширине, таблицы — с горизонтальной прокруткой, кнопки ≥ 40px. Без эмодзи и стрелок-символов — только иконки `I.*`.
- Данные — только через `lib/data` (`schoolCtx(params).data`), страницы не знают, демо это или реальный источник. Сегодняшняя дата — `data.today` (по Ташкенту).
- Демо-данные явно помечены (плашка в меню, `school.demo`).
- Оценки — пятибалльные; четвертная — `quarterGrade(average(...))`; контрольные весят вдвое. Средний балл — с запятой (`fmtAvg`).
- Тесты — Vitest рядом с кодом (`*.test.ts`), для чистой логики.
- Иконки только из `components/icons.tsx` (`I.*`); своя иконка раздела — через экспортированный `Svg` в файле раздела.
- Новые зависимости — только при сильной нужде (сейчас: `qrcode`).

## Новая школа или новый дизайн
1. Скопировать `schools/chinor.ts` в `schools/<slug>.ts`, поменять тексты и `theme`, добавить в `schools/index.ts`.
2. Тема — это 10 полей `SchoolTheme`: `primary`, `accent`, `neutral`, `scheme`, `headingFont`, `bodyFont`, `radius`, `style` (classic | modern | playful), `pattern`, `logo`. Контраст текста движок подбирает сам.
3. Свой логотип — файл в `public/schools/<slug>/logo.svg` и `theme.logo.image`.
4. Свой домен — `domains: ["school.uz"]` + домен в Vercel.
5. Проверить: `npm run dev`, открыть `/s/<slug>`, `/s/<slug>/app`, `/s/<slug>/staff` в светлой и тёмной теме.

## Переменные окружения (Vercel)
- `GEMINI_API_KEY` — ИИ-помощник, конспекты, ИИ для урока, ответы бота (без него — ответы по правилам).
- Бот: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` (`[A-Za-z0-9_-]`), `NEXT_PUBLIC_TELEGRAM_BOT` (имя без @), `ADMIN_KEY` (запись из админки бота), `CRON_SECRET` (вечерняя сводка, cron в `vercel.json` — 14:00 UTC); постоянное хранилище — `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`. После деплоя — `/s/<slug>/admin/telegram` → «Обновить настройки бота».
- `LMS_VARIANT_SALT` — соль порядка вариантов в тестах курсов; `NEXT_PUBLIC_UNIHELPER_URL`, `NEXT_PUBLIC_ROOT_DOMAIN` — см. `lib/brand.ts`; `LEAD_DRY_RUN=1` — заявки только в лог.

## Команды
- `npm run dev`, `npm test`, `npm run typecheck`, `npm run build`
