"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";

// PWA школы: ссылка на манифест (свой для кабинета родителя и учителя), цвет панели браузера,
// значок для iPhone, регистрация service worker, перехват «Установить приложение» (Android/Chrome)
// и плашка «Нет интернета». Вставляется одной строкой в app/s/[school]/layout.tsx.
//
// В разработке (next dev) service worker не регистрируется, чтобы не мешать горячей перезагрузке:
// включить — открыть любую страницу с ?sw=1 (запоминается), выключить — ?sw=0.

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type InstallState = { event: BeforeInstallPromptEvent | null; installed: boolean };
let state: InstallState = { event: null, installed: false };
const listeners = new Set<() => void>();
const emit = (next: Partial<InstallState>) => {
  state = { ...state, ...next };
  for (const l of listeners) l();
};
let hooked = false;
function hook() {
  if (hooked || typeof window === "undefined") return;
  hooked = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    emit({ event: e as BeforeInstallPromptEvent });
  });
  window.addEventListener("appinstalled", () => emit({ event: null, installed: true }));
  if (window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone) emit({ installed: true });
}
const subscribe = (cb: () => void) => {
  hook();
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const SERVER: InstallState = { event: null, installed: false };

/** Можно ли показать системное окно установки и установлено ли уже приложение. */
export function useInstallPrompt() {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER,
  );
  const install = async (): Promise<"accepted" | "dismissed" | "unavailable"> => {
    const e = state.event;
    if (!e) return "unavailable";
    await e.prompt();
    const { outcome } = await e.userChoice;
    emit({ event: null, installed: outcome === "accepted" || state.installed });
    return outcome;
  };
  return { canInstall: !!s.event, installed: s.installed, install };
}

function roleOf(path: string, base: string): "student" | "parent" | "teacher" {
  const rest = path.slice(base.length);
  if (rest.startsWith("/parent")) return "parent";
  if (rest.startsWith("/staff")) return "teacher";
  return "student";
}

function useOnline() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb);
      window.addEventListener("offline", cb);
      return () => {
        window.removeEventListener("online", cb);
        window.removeEventListener("offline", cb);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

export default function PwaRegister({ role: forced }: { role?: "student" | "parent" | "teacher" } = {}) {
  const t = useT();
  const { school, base } = useSchool();
  const path = usePathname() ?? "";
  const role = forced ?? roleOf(path, base);
  const online = useOnline();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    hook();
    if (!("serviceWorker" in navigator)) return;
    const q = new URLSearchParams(window.location.search).get("sw");
    if (q === "1") localStorage.setItem("ms:sw", "1");
    if (q === "0") localStorage.removeItem("ms:sw");
    const on = process.env.NODE_ENV === "production" || localStorage.getItem("ms:sw") === "1";
    if (!on) {
      if (q === "0") navigator.serviceWorker.getRegistrations().then((list) => list.forEach((r) => r.unregister()));
      return;
    }
    navigator.serviceWorker.register(`${base}/install/sw.js`, { scope: `${base}/` }).catch(() => {});
  }, [base]);

  useEffect(() => {
    if (online) setHidden(false);
  }, [online]);

  const manifest = `${base}/manifest.webmanifest${role === "student" ? "" : `?role=${role}`}`;
  // Страница установки ставит свой PwaRegister с выбранным кабинетом (role) — общий из layout там молчит,
  // чтобы на странице не было двух манифестов.
  const deferToPage = !forced && path.slice(base.length).startsWith("/install");
  if (deferToPage) return null;
  return (
    <>
      <link rel="manifest" href={manifest} />
      <meta name="theme-color" content={school.theme.primary} />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-title" content={school.appName} />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <link rel="apple-touch-icon" href={`${base}/install/icon/180`} />
      {!online && !hidden && (
        <div role="status" className="fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 bg-warn-soft px-4 py-2 text-[13.5px] font-semibold text-warn shadow-sm">
          <I.Alert size={16} />
          <span>{t({ ru: "Нет интернета — показаны сохранённые страницы", uz: "Internet yo'q — saqlangan sahifalar ko'rsatilmoqda" })}</span>
          <button type="button" onClick={() => setHidden(true)} className="-my-1 ml-1 flex h-8 w-8 items-center justify-center rounded-btn" aria-label={t({ ru: "Скрыть", uz: "Yashirish" })}>
            <I.Close size={15} />
          </button>
        </div>
      )}
    </>
  );
}
