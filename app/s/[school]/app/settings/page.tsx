import type { Metadata } from "next";
import Link from "next/link";
import QrCode from "@/components/QrCode";
import { I } from "@/components/icons";
import ConnectTelegram from "@/components/telegram/ConnectTelegram";
import CopyButton from "@/components/student/CopyButton";
import { one, type SearchParams } from "@/components/student/format";
import { ChangesProvider, IcsDownload } from "@/components/student/LessonChanges";
import { AppearanceSettings, FeedbackCenter, NotifySettings } from "@/components/student/Settings";
import { Card, CardHead, PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { addDays, lessonsOn, teacherName } from "@/lib/data";
import { fmtDay, tr, type L } from "@/lib/i18n";
import { studentCardCode } from "@/lib/student/card";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Настройки", uz: "Sozlamalar" }) };
}

const SECTIONS = ["profile", "appearance", "notifications", "calendar", "help"] as const;
type Section = (typeof SECTIONS)[number];

export default async function SettingsPage({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (x: L) => tr(lang, x);
  const raw = one(sp.section);
  const section: Section = (SECTIONS as readonly string[]).includes(raw ?? "") ? (raw as Section) : "profile";
  const app = `${base}/app`;
  const path = `${app}/settings`;
  const me = data.me;
  const fullName = `${me.firstName} ${me.lastName}`;

  const nav: { key: Section; label: L; icon: (p: { size?: number }) => React.ReactNode }[] = [
    { key: "profile", label: { ru: "Профиль", uz: "Profil" }, icon: I.User },
    { key: "appearance", label: { ru: "Оформление", uz: "Ko'rinish" }, icon: I.Palette },
    { key: "notifications", label: { ru: "Уведомления", uz: "Bildirishnomalar" }, icon: I.Bell },
    { key: "calendar", label: { ru: "Календарь", uz: "Taqvim" }, icon: I.Calendar },
    { key: "help", label: { ru: "Помощь и отзывы", uz: "Yordam va fikrlar" }, icon: I.Info },
  ];
  const href = (k: Section) => (k === "profile" ? path : `${path}?section=${k}`);

  let body: React.ReactNode;
  if (section === "profile") {
    const code = studentCardCode(school.slug, me.id);
    const curator = data.staff.find((s) => s.id === data.classGroup.homeroomTeacherId);
    const open = one(sp.card) === "open";
    const rows: [L, string][] = [
      [{ ru: "Фамилия и имя", uz: "Familiya va ism" }, `${me.lastName} ${me.firstName}`],
      [{ ru: "Класс", uz: "Sinf" }, t(data.classGroup.name)],
      [{ ru: "Школа", uz: "Maktab" }, t(school.name)],
      [{ ru: "Классный руководитель", uz: "Sinf rahbari" }, curator?.name ?? teacherName(data, data.classGroup.homeroomTeacherId)],
      [{ ru: "Родитель", uz: "Ota-ona" }, `${data.parent.name}, ${data.parent.phone}`],
      [{ ru: "Учебный год", uz: "O'quv yili" }, `${data.quarters[0]?.start.slice(0, 4)}–${data.quarters[data.quarters.length - 1]?.end.slice(0, 4)}`],
    ];
    body = (
      <div className="flex flex-col gap-4">
        <Card>
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 flex-none items-center justify-center rounded-full bg-pri text-[22px] font-extrabold text-pri-ink" aria-hidden="true">
              {me.firstName[0]}
              {me.lastName[0]}
            </span>
            <div className="min-w-0">
              <div className="h-display text-[22px] [overflow-wrap:anywhere]">{fullName}</div>
              <div className="text-[14px] text-muted">
                {t({ ru: "Ученик", uz: "O'quvchi" })} · {t(data.classGroup.name)}
              </div>
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k.ru} className="flex flex-col border-b border-line py-2.5">
                <dt className="text-[12.5px] font-semibold text-muted">{t(k)}</dt>
                <dd className="text-[14.5px] font-semibold text-ink [overflow-wrap:anywhere]">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[13px] text-muted">
            {t({ ru: "Данные ведёт школа. Нашли ошибку — напишите классному руководителю.", uz: "Ma'lumotlarni maktab yuritadi. Xato topsangiz — sinf rahbariga yozing." })}
            {school.modules.includes("messages") && curator && (
              <>
                {" "}
                <Link href={`${app}/messages?compose=1&to=${curator.id}`} className="font-semibold text-pri-text hover:underline">
                  {t({ ru: "Написать", uz: "Yozish" })}
                </Link>
              </>
            )}
          </p>
        </Card>

        <Card>
          <CardHead icon={I.Qr} title={t({ ru: "Ученический билет", uz: "O'quvchi guvohnomasi" })} />
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            {/* QR всегда тёмным по светлому (так его читают все сканеры) — светлая тема школы на обёртке. */}
            <div data-school={school.slug} data-scheme="light" className="flex-none rounded-card border border-line bg-surface p-3 text-ink">
              <QrCode value={code} size={168} label={t({ ru: `QR-код билета ${code}`, uz: `Guvohnoma QR-kodi ${code}` })} />
            </div>
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="text-[12.5px] font-semibold uppercase tracking-wide text-muted">{t({ ru: "Код билета", uz: "Guvohnoma kodi" })}</div>
              <div className="mt-0.5 font-mono text-[24px] font-bold tracking-wider text-ink">{code}</div>
              <p className="mt-2 text-[14px] text-ink-2">
                {t({
                  ru: "Покажите QR на входе, в библиотеке или столовой. Если сканера нет — продиктуйте код.",
                  uz: "QR-ni kirishda, kutubxonada yoki oshxonada ko'rsating. Skaner bo'lmasa — kodni ayting.",
                })}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                <Link href={`${path}?card=open`} className="btn btn-pri" scroll={false}>
                  <I.Qr size={16} />
                  {t({ ru: "На весь экран", uz: "To'liq ekranda" })}
                </Link>
                <CopyButton value={code} label={{ ru: "Скопировать код", uz: "Kodni nusxalash" }} />
              </div>
            </div>
          </div>
        </Card>

        {open && (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-surface p-6 text-ink" role="dialog" aria-modal="true" aria-label={t({ ru: "Ученический билет", uz: "O'quvchi guvohnomasi" })}>
            <div className="text-center">
              <div className="h-display text-[24px]">{fullName}</div>
              <div className="text-[15px] text-muted">
                {t(data.classGroup.name)} · {t(school.name)}
              </div>
            </div>
            <div data-school={school.slug} data-scheme="light" className="rounded-card border border-line bg-surface p-4 text-ink">
              <QrCode value={code} size={260} label={code} />
            </div>
            <div className="font-mono text-[28px] font-bold tracking-widest">{code}</div>
            <div className="text-[13px] text-muted">{t({ ru: `Действует до ${fmtDay(lang, data.quarters[data.quarters.length - 1]?.end ?? data.today)}`, uz: `${fmtDay(lang, data.quarters[data.quarters.length - 1]?.end ?? data.today)} gacha amal qiladi` })}</div>
            <Link href={path} className="btn btn-sec" scroll={false}>
              <I.Close size={16} />
              {t({ ru: "Закрыть", uz: "Yopish" })}
            </Link>
          </div>
        )}
      </div>
    );
  } else if (section === "appearance") {
    body = <AppearanceSettings />;
  } else if (section === "notifications") {
    body = <NotifySettings telegram={<ConnectTelegram role="student" compact />} />;
  } else if (section === "calendar") {
    const days = Array.from({ length: 14 }, (_, i) => addDays(data.today, i))
      .map((d) => ({ date: d, lessons: lessonsOn(data, d) }))
      .filter((d) => d.lessons.length);
    const className = t(data.classGroup.name);
    const steps: [L, L][] = [
      [
        { ru: "Google Календарь", uz: "Google Taqvim" },
        { ru: "На компьютере откройте «Другие календари», затем «Импортировать» и выберите скачанный файл.", uz: "Kompyuterda «Boshqa taqvimlar»ni, so'ng «Import qilish»ni oching va yuklab olingan faylni tanlang." },
      ],
      [
        { ru: "iPhone и Mac", uz: "iPhone va Mac" },
        { ru: "Откройте файл — Календарь предложит добавить уроки.", uz: "Faylni oching — Taqvim darslarni qo'shishni taklif qiladi." },
      ],
      [
        { ru: "Android и Outlook", uz: "Android va Outlook" },
        { ru: "Откройте файл в приложении календаря или импортируйте в настройках.", uz: "Faylni taqvim ilovasida oching yoki sozlamalarda import qiling." },
      ],
    ];
    body = (
      <div className="flex flex-col gap-4">
        <Card>
          <CardHead icon={I.Calendar} title={t({ ru: "Уроки в вашем календаре", uz: "Darslar sizning taqvimingizda" })} />
          <p className="text-[14px] text-ink-2">
            {t({
              ru: `Файл .ics с уроками на 2 недели (${days.length} учебных дней, с ${fmtDay(lang, days[0]?.date ?? data.today)}): время, кабинет, учитель и замены. Скачайте заново, когда расписание изменится.`,
              uz: `2 haftalik darslar bilan .ics fayli (${days.length} o'quv kuni, ${fmtDay(lang, days[0]?.date ?? data.today)} dan): vaqt, xona, o'qituvchi va almashtirishlar. Jadval o'zgarsa, qayta yuklab oling.`,
            })}
          </p>
          <div className="mt-4">
            <ChangesProvider classId={data.classGroup.id} seed={data.lessonChanges} teachers={Object.fromEntries(data.staff.map((s) => [s.id, s.name]))} subjects={Object.fromEntries(data.subjects.map((s) => [s.id, s.name]))}>
              <IcsDownload days={days} bells={data.bells} calName={t({ ru: `Расписание ${className} — ${school.shortName}`, uz: `${className} jadvali — ${school.shortName}` })} fileName={`${school.slug}-${data.classGroup.id}-timetable.ics`} />
            </ChangesProvider>
          </div>
        </Card>
        <Card>
          <CardHead icon={I.Info} title={t({ ru: "Как добавить", uz: "Qanday qo'shish mumkin" })} />
          <ol className="flex flex-col gap-3">
            {steps.map(([h, x], i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-pri-soft text-[13px] font-extrabold text-pri-text">{i + 1}</span>
                <span className="min-w-0">
                  <span className="block text-[14.5px] font-bold text-ink">{t(h)}</span>
                  <span className="block text-[14px] text-ink-2">{t(x)}</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    );
  } else {
    const faq: { q: L; a: L; href?: string; module?: Parameters<typeof school.modules.includes>[0] }[] = [
      {
        q: { ru: "Заболел — что делать?", uz: "Kasal bo'ldim — nima qilish kerak?" },
        a: { ru: "Подайте справку в разделе «Справки» и приложите документ. Пропуск станет уважительным после проверки классным руководителем.", uz: "«Arizalar» bo'limida ma'lumotnoma topshiring va hujjatni ilova qiling. Sinf rahbari tekshirgach, dars sababli hisoblanadi." },
        href: `${app}/excuses`,
        module: "excuses",
      },
      {
        q: { ru: "Откуда отработки?", uz: "Qayta topshirishlar qayerdan paydo bo'ladi?" },
        a: { ru: "Учитель назначает отработку за пропущенную контрольную или «2». Сдайте её до срока — и она закроется.", uz: "O'qituvchi qoldirilgan nazorat ishi yoki «2» uchun qayta topshirish tayinlaydi. Muddatigacha topshiring — u yopiladi." },
        href: `${app}/workoffs`,
        module: "workoffs",
      },
      {
        q: { ru: "Как считается четвертная?", uz: "Chorak bahosi qanday hisoblanadi?" },
        a: { ru: "По среднему: от 4,5 — «5», от 3,5 — «4», от 2,5 — «3». Контрольные весят вдвое.", uz: "O'rtacha bo'yicha: 4,5 dan — «5», 3,5 dan — «4», 2,5 dan — «3». Nazorat ishlari ikki baravar og'ir." },
        href: `${app}/marks/plan`,
        module: "marks",
      },
      {
        q: { ru: "Не приходят уведомления", uz: "Bildirishnomalar kelmayapti" },
        a: { ru: "Проверьте настройки уведомлений и подключите Telegram-бот школы.", uz: "Bildirishnoma sozlamalarini tekshiring va maktab Telegram-botini ulang." },
        href: `${path}?section=notifications`,
      },
    ];
    body = (
      <div className="flex flex-col gap-4">
        <Card>
          <CardHead icon={I.Info} title={t({ ru: "Частые вопросы", uz: "Ko'p beriladigan savollar" })} />
          <ul className="flex flex-col divide-y divide-line">
            {faq
              .filter((f) => !f.module || school.modules.includes(f.module))
              .map((f) => (
                <li key={f.q.ru} className="py-3">
                  <div className="text-[14.5px] font-bold text-ink">{t(f.q)}</div>
                  <p className="mt-0.5 text-[14px] text-ink-2">{t(f.a)}</p>
                  {f.href && (
                    <Link href={f.href} className="mt-1 inline-flex min-h-9 items-center gap-1 text-[13.5px] font-bold text-pri-text hover:underline">
                      {t({ ru: "Перейти", uz: "O'tish" })}
                      <I.ChevronRight size={14} />
                    </Link>
                  )}
                </li>
              ))}
          </ul>
          <p className="mt-2 text-[13.5px] text-muted">
            {t({ ru: "Школа", uz: "Maktab" })}: <a href={`tel:${school.phone.replace(/\s/g, "")}`} className="font-semibold text-ink hover:underline">{school.phone}</a> · <a href={`mailto:${school.email}`} className="font-semibold text-ink hover:underline">{school.email}</a>
          </p>
        </Card>
        <FeedbackCenter seed={data.feedback} me={fullName} today={data.today} />
      </div>
    );
  }

  return (
    <>
      <PageTitle>{t({ ru: "Настройки", uz: "Sozlamalar" })}</PageTitle>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
        <nav aria-label={t({ ru: "Разделы настроек", uz: "Sozlamalar bo'limlari" })} className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
          <ul className="flex w-max gap-1.5 lg:w-auto lg:flex-col">
            {nav.map((n) => {
              const on = n.key === section;
              const Icon = n.icon;
              return (
                <li key={n.key}>
                  <Link
                    href={href(n.key)}
                    aria-current={on ? "page" : undefined}
                    className={`flex min-h-10 items-center gap-2.5 whitespace-nowrap rounded-btn px-3 text-[14px] font-semibold lg:min-h-11 ${on ? "bg-pri-soft text-pri-text" : "text-ink-2 hover:bg-surface-2"}`}
                  >
                    <Icon size={17} />
                    {t(n.label)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="min-w-0 max-w-[760px]">{body}</div>
      </div>
    </>
  );
}
