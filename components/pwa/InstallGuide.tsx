"use client";

import { useState } from "react";
import { I, Svg, type P } from "@/components/icons";
import { useT } from "@/components/school/SchoolProvider";
import type { L } from "@/lib/i18n";
import { DEVICES, type Device } from "./pwa-config";
import { useInstallPrompt } from "./PwaRegister";


// Свои иконки раздела: «Поделиться» (iPhone), «Добавить на экран», телефон и компьютер.
export const PwaIcons = {
  Share: (p: P) => (
    <Svg {...p}>
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
    </Svg>
  ),
  AddSquare: (p: P) => (
    <Svg {...p}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <path d="M12 8v8M8 12h8" />
    </Svg>
  ),
  Dots: (p: P) => (
    <Svg {...p}>
      <circle cx="12" cy="5" r="1.2" fill="currentColor" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      <circle cx="12" cy="19" r="1.2" fill="currentColor" />
    </Svg>
  ),
  Phone: (p: P) => (
    <Svg {...p}>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </Svg>
  ),
  Laptop: (p: P) => (
    <Svg {...p}>
      <rect x="4" y="4.5" width="16" height="11" rx="1.5" />
      <path d="M2 19.5h20" />
    </Svg>
  ),
};

const DEVICE_LABEL: Record<Device, { label: L; icon: (p: P) => React.ReactNode }> = {
  android: { label: { ru: "Android", uz: "Android" }, icon: PwaIcons.Phone },
  ios: { label: { ru: "iPhone и iPad", uz: "iPhone va iPad" }, icon: PwaIcons.Phone },
  desktop: { label: { ru: "Компьютер", uz: "Kompyuter" }, icon: PwaIcons.Laptop },
};

function Step({ n, icon, title, children }: { n: number; icon?: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-pri-soft text-[15px] font-extrabold text-pri-text">{n}</span>
      <div className="min-w-0 flex-1 pt-1">
        <div className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-ink">
          {title}
          {icon && <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-btn border border-line-2 bg-surface px-1.5 text-ink-2">{icon}</span>}
        </div>
        {children && <div className="mt-0.5 text-[13.5px] text-muted">{children}</div>}
      </div>
    </li>
  );
}

function InstallButton({ appName }: { appName: string }) {
  const t = useT();
  const { canInstall, installed, install } = useInstallPrompt();
  const [result, setResult] = useState<string | null>(null);
  if (installed)
    return (
      <div className="flex items-center gap-2 rounded-field bg-good-soft px-4 py-3 text-[14.5px] font-semibold text-good" role="status">
        <I.CheckCircle size={19} />
        {t({ ru: `${appName} уже установлено на этом устройстве`, uz: `${appName} bu qurilmada allaqachon o'rnatilgan` })}
      </div>
    );
  if (!canInstall) return null;
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        className="btn btn-pri w-full sm:w-auto"
        onClick={async () => {
          const r = await install();
          setResult(r === "accepted" ? t({ ru: "Готово: значок появится на главном экране.", uz: "Tayyor: belgi bosh ekranda paydo bo'ladi." }) : null);
        }}
      >
        <I.Download size={18} />
        {t({ ru: `Установить ${appName}`, uz: `${appName}ni o'rnatish` })}
      </button>
      {result && (
        <p className="text-[13.5px] font-semibold text-good" role="status">
          {result}
        </p>
      )}
    </div>
  );
}

/** Инструкция по установке: вкладки устройств (?device=), кнопка установки там, где браузер её даёт. */
export default function InstallGuide({ initial, appName, qr, pageUrl }: { initial: Device; appName: string; qr: React.ReactNode; pageUrl: string }) {
  const t = useT();
  const [device, setDevice] = useState<Device>(initial);
  const go = (d: Device) => {
    setDevice(d);
    const u = new URL(window.location.href);
    u.searchParams.set("device", d);
    window.history.replaceState(null, "", u.toString());
  };
  return (
    <section className="card card-pad">
      <div className="tabs-row mb-5" role="tablist" aria-label={t({ ru: "Устройство", uz: "Qurilma" })}>
        {DEVICES.map((d) => {
          const x = DEVICE_LABEL[d];
          return (
            <button key={d} type="button" role="tab" aria-selected={device === d} className="tab inline-flex min-h-10 items-center gap-1.5" onClick={() => go(d)}>
              <x.icon size={16} />
              {t(x.label)}
            </button>
          );
        })}
      </div>

      {device === "android" && (
        <div className="flex flex-col gap-5">
          <InstallButton appName={appName} />
          <ol className="flex flex-col gap-4">
            <Step n={1} title={t({ ru: "Откройте эту страницу в Chrome", uz: "Bu sahifani Chrome'da oching" })}>
              {t({ ru: "Подойдут также Яндекс Браузер, Edge и Samsung Internet.", uz: "Yandex Browser, Edge va Samsung Internet ham mos keladi." })}
            </Step>
            <Step n={2} icon={<PwaIcons.Dots size={18} />} title={t({ ru: "Нажмите меню браузера", uz: "Brauzer menyusini bosing" })}>
              {t({ ru: "Три точки в правом верхнем углу.", uz: "O'ng yuqori burchakdagi uchta nuqta." })}
            </Step>
            <Step n={3} icon={<PwaIcons.AddSquare size={18} />} title={t({ ru: "«Установить приложение» или «Добавить на главный экран»", uz: "«Ilovani o'rnatish» yoki «Bosh ekranga qo'shish»" })} />
            <Step n={4} title={t({ ru: `Откройте ${appName} со значка на экране`, uz: `${appName}ni ekrandagi belgidan oching` })}>
              {t({ ru: "Приложение откроется без адресной строки, расписание и домашка будут доступны и без интернета.", uz: "Ilova manzil satrisiz ochiladi, jadval va uy vazifalari internetsiz ham ochiladi." })}
            </Step>
          </ol>
        </div>
      )}

      {device === "ios" && (
        <ol className="flex flex-col gap-4">
          <Step n={1} title={t({ ru: "Откройте эту страницу в Safari", uz: "Bu sahifani Safari'da oching" })}>
            {t({ ru: "На iPhone добавить на экран «Домой» можно только из Safari.", uz: "iPhone'da «Uy» ekraniga faqat Safari orqali qo'shish mumkin." })}
          </Step>
          <Step n={2} icon={<PwaIcons.Share size={18} />} title={t({ ru: "Нажмите «Поделиться»", uz: "«Ulashish»ni bosing" })}>
            {t({ ru: "Квадрат со стрелкой вверх — внизу экрана (на iPad — вверху).", uz: "Yuqoriga strelkali kvadrat — ekran pastida (iPad'da — yuqorida)." })}
          </Step>
          <Step n={3} icon={<PwaIcons.AddSquare size={18} />} title={t({ ru: "Выберите «На экран „Домой“»", uz: "«Uy ekraniga» bandini tanlang" })}>
            {t({ ru: "Если пункта не видно — прокрутите список действий вниз.", uz: "Agar band ko'rinmasa — amallar ro'yxatini pastga suring." })}
          </Step>
          <Step n={4} title={t({ ru: "Нажмите «Добавить»", uz: "«Qo'shish»ni bosing" })}>
            {t({ ru: `Значок ${appName} появится на экране рядом с другими приложениями.`, uz: `${appName} belgisi boshqa ilovalar yonida paydo bo'ladi.` })}
          </Step>
        </ol>
      )}

      {device === "desktop" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-[auto_minmax(0,1fr)] md:items-start">
          <div className="flex flex-col items-center gap-2">
            <div className="rounded-card bg-surface p-3 text-ink ring-1 ring-line">{qr}</div>
            <p className="max-w-[220px] text-center text-[13px] text-muted">{t({ ru: "Наведите камеру телефона — откроется эта страница", uz: "Telefon kamerasini qarating — shu sahifa ochiladi" })}</p>
            <p className="max-w-[240px] break-all text-center font-mono text-[11.5px] text-muted">{pageUrl}</p>
          </div>
          <div className="flex flex-col gap-5">
            <InstallButton appName={appName} />
            <ol className="flex flex-col gap-4">
              <Step n={1} title={t({ ru: "Chrome или Edge: значок установки в адресной строке", uz: "Chrome yoki Edge: manzil satridagi o'rnatish belgisi" })}>
                {t({ ru: "Или откройте меню браузера и выберите «Установить приложение».", uz: "Yoki brauzer menyusini ochib, «Ilovani o'rnatish»ni tanlang." })}
              </Step>
              <Step n={2} title={t({ ru: "Safari на Mac: меню «Файл», пункт «Добавить в Dock»", uz: "Mac'dagi Safari: «Fayl» menyusi, «Dock'ga qo'shish» bandi" })} />
              <Step n={3} title={t({ ru: "Удобнее всего — на телефоне", uz: "Eng qulayi — telefonda" })}>
                {t({ ru: "Отсканируйте QR-код и выберите свою инструкцию: Android или iPhone.", uz: "QR-kodni skanerlang va o'z yo'riqnomangizni tanlang: Android yoki iPhone." })}
              </Step>
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}
