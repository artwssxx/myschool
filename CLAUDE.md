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
- Кабинет ученика — `app/s/[school]/app/*` + `components/student/*`; логика с тестами: `lib/marks.ts` (оценки по предметам и четвертям), `lib/library.ts`, `lib/assistant.ts` + `lib/assistant-text.ts` (ответы помощника по правилам). ИИ-помощник — `app/api/assistant` (Gemini при `GEMINI_API_KEY`, иначе ответы по правилам; 20 запросов в минуту), `?q=` открывает чат с вопросом.
- Кабинет учителя — `app/s/[school]/staff/*` + `components/staff/*` (журнал, отметка присутствия; правки в демо хранятся в браузере), логика — `lib/journal.ts`.
- Поступление — `app/s/[school]/app/admission` (только при `admission.enabled`), ссылка в UniHelper — `admissionUrl(slug)` из `lib/brand.ts` (`NEXT_PUBLIC_UNIHELPER_URL`). UniHelper сам берёт оформление с `/api/schools/<slug>/brand`; между сервисами ходит только дизайн, данные учеников — нет.
- Лендинг продукта — `app/page.tsx` + `components/landing/*`; заявка школы — `app/api/lead` + `lib/lead.ts` (уходит в UniHelper `/api/partners`; `LEAD_DRY_RUN=1` — только в лог, для проверок).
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

## Команды
- `npm run dev`, `npm test`, `npm run typecheck`, `npm run build`
