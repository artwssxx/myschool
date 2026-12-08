import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { I } from "@/components/icons";
import InstallGuide from "@/components/pwa/InstallGuide";
import { requestOrigin } from "@/components/pwa/origin";
import { DEVICES, PWA_ROLES, type Device, type PwaRole } from "@/components/pwa/pwa-config";
import PublicHeader from "@/components/pwa/PublicHeader";
import PwaRegister from "@/components/pwa/PwaRegister";
import QrCode from "@/components/QrCode";
import Logo from "@/components/school/Logo";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { telegramStartLink } from "@/lib/brand";
import { tr, type L } from "@/lib/i18n";
import { getSchool } from "@/schools";

export async function generateMetadata({ params }: { params: SchoolParams }): Promise<Metadata> {
  const [school, lang] = await Promise.all([params.then((p) => getSchool(p.school)), getLang()]);
  return { title: tr(lang, { ru: "Установить приложение", uz: "Ilovani o'rnatish" }), description: school ? tr(lang, { ru: `${school.appName} на главном экране телефона`, uz: `${school.appName} telefon bosh ekranida` }) : undefined };
}

function guessDevice(ua: string): Device {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && /Mobile/i.test(ua))) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

const ROLE_LABEL: Record<PwaRole, L> = {
  student: { ru: "Ученику", uz: "O'quvchiga" },
  parent: { ru: "Родителю", uz: "Ota-onaga" },
  teacher: { ru: "Учителю", uz: "O'qituvchiga" },
};

// Установка приложения школы: кнопка установки (Android, Chrome), шаги для iPhone, QR-код для компьютера,
// выбор кабинета (?role=) и ссылка на Telegram-бота школы. Публичная страница, без входа.
export default async function InstallPage({ params, searchParams }: { params: SchoolParams; searchParams: Promise<{ device?: string; role?: string }> }) {
  const { school, lang, base } = await schoolCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const h = await headers();
  const device = DEVICES.find((d) => d === sp.device) ?? guessDevice(h.get("user-agent") ?? "");
  const role = PWA_ROLES.find((r) => r === sp.role) ?? "student";
  const origin = await requestOrigin();
  const path = `${base}/install`;
  const pageUrl = `${origin}${path}${role === "student" ? "" : `?role=${role}`}`;
  const tg = telegramStartLink(`s_${school.slug}_${role}`) ?? (school.telegram ? `https://t.me/${school.telegram.replace(/^@/, "")}` : null);
  const roleHref = (r: PwaRole) => {
    const u = new URLSearchParams();
    if (r !== "student") u.set("role", r);
    if (sp.device) u.set("device", device);
    const s = u.toString();
    return s ? `${path}?${s}` : path;
  };
  const perks: { icon: (p: { size?: number }) => React.ReactNode; title: L; text: L }[] = [
    { icon: I.Home, title: { ru: "Со значка на экране", uz: "Ekrandagi belgidan" }, text: { ru: "Открывается как обычное приложение — без адресной строки и поиска ссылки.", uz: "Oddiy ilova kabi ochiladi — manzil satri va havola qidirishsiz." } },
    { icon: I.Download, title: { ru: "Без интернета", uz: "Internetsiz" }, text: { ru: "Последние открытые расписание, домашка и оценки сохраняются на телефоне.", uz: "Oxirgi ochilgan jadval, uy vazifalari va baholar telefonda saqlanadi." } },
    { icon: I.Bell, title: { ru: "Уведомления в Telegram", uz: "Telegramda bildirishnomalar" }, text: { ru: "Оценки, пропуски и замены уроков приходят от бота школы.", uz: "Baholar, qoldirishlar va dars almashinuvlari maktab botidan keladi." } },
  ];

  return (
    <>
      <PwaRegister role={role} />
      <PublicHeader school={school} lang={lang} base={base} />
      <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-6 sm:px-6">
        <div className="mb-6 flex items-center gap-4">
          <span className="flex h-16 w-16 flex-none items-center justify-center rounded-[22%] bg-surface shadow-sm ring-1 ring-line">
            <Logo school={school} size={44} />
          </span>
          <div className="min-w-0">
            <h1 className="h-display text-[26px] leading-tight sm:text-[34px]">{t({ ru: `Приложение ${school.appName}`, uz: `${school.appName} ilovasi` })}</h1>
            <p className="mt-1 text-[14.5px] text-ink-2">{t({ ru: "Поставьте кабинет школы на главный экран телефона — это займёт полминуты и не требует магазина приложений.", uz: "Maktab kabinetini telefon bosh ekraniga qo'ying — yarim daqiqa vaqt oladi va ilovalar do'koni kerak emas." })}</p>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[13.5px] font-semibold text-muted">{t({ ru: "Какой кабинет открывать:", uz: "Qaysi kabinet ochilsin:" })}</span>
          {PWA_ROLES.map((r) => (
            <Link key={r} href={roleHref(r)} aria-current={r === role ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-btn border px-3.5 text-[13.5px] font-bold ${r === role ? "border-pri bg-pri text-pri-ink" : "border-line-2 bg-surface text-ink-2 hover:bg-surface-2"}`}>
              {t(ROLE_LABEL[r])}
            </Link>
          ))}
        </div>

        <InstallGuide initial={device} appName={school.appName} pageUrl={pageUrl} qr={<QrCode value={pageUrl} size={176} label={t({ ru: "QR-код страницы установки", uz: "O'rnatish sahifasining QR-kodi" })} />} />

        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {perks.map((p) => (
            <li key={p.title.ru} className="card p-4">
              <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-chip bg-pri-soft text-pri-text">
                <p.icon size={18} />
              </span>
              <div className="text-[15px] font-bold text-ink">{t(p.title)}</div>
              <p className="mt-0.5 text-[13.5px] text-muted">{t(p.text)}</p>
            </li>
          ))}
        </ul>

        <section className="card card-pad mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-chip bg-acc-soft text-acc-text">
            <I.Telegram size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-bold text-ink">{t({ ru: "Или откройте в Telegram", uz: "Yoki Telegramda oching" })}</h2>
            <p className="text-[13.5px] text-muted">{t({ ru: "Бот школы присылает уведомления и открывает кабинет как мини-приложение — ничего устанавливать не нужно.", uz: "Maktab boti bildirishnomalar yuboradi va kabinetni mini-ilova sifatida ochadi — hech narsa o'rnatish shart emas." })}</p>
          </div>
          {tg ? (
            <a href={tg} target="_blank" rel="noopener noreferrer" className="btn btn-pri flex-none">
              <I.Telegram size={18} />
              {t({ ru: "Открыть в Telegram", uz: "Telegramda ochish" })}
            </a>
          ) : (
            <span className="text-[13.5px] font-semibold text-muted">{t({ ru: "Бот школы скоро", uz: "Maktab boti tez orada" })}</span>
          )}
        </section>

        <p className="mt-6 text-center text-[13.5px] text-muted">
          <Link href={`${base}/login`} className="inline-flex min-h-10 items-center gap-1 font-bold text-pri-text hover:underline">
            {t({ ru: "Войти в кабинет в браузере", uz: "Brauzerda kabinetga kirish" })}
            <I.ChevronRight size={15} />
          </Link>
        </p>
      </main>
    </>
  );
}
