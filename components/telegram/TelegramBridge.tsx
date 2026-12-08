"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ROLE_ROOT } from "@/components/app/nav";
import { useSchool } from "@/components/school/SchoolProvider";

// Мост мини-приложения Telegram: подключает SDK только внутри Telegram (признак — tgWebAppData в адресе
// или уже открытый WebApp), разворачивает окно, ведёт кнопку «Назад» (history.back, на корне кабинета
// скрыта), учитывает безопасные отступы и красит шапку Telegram в фон школы. Оформление — школьное:
// тему Telegram не применяем. Вне Telegram ничего не делает.

const SDK = "https://telegram.org/js/telegram-web-app.js";
const FLAG = "ms-tg";

interface Inset {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

export interface TgWebApp {
  initData: string;
  version: string;
  ready(): void;
  expand(): void;
  disableVerticalSwipes?(): void;
  setHeaderColor?(c: string): void;
  setBackgroundColor?(c: string): void;
  setBottomBarColor?(c: string): void;
  safeAreaInset?: Inset;
  contentSafeAreaInset?: Inset;
  onEvent(e: string, cb: () => void): void;
  BackButton: { show(): void; hide(): void; onClick(cb: () => void): void };
  openTelegramLink?(url: string): void;
  close?(): void;
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TgWebApp };
  }
}

/** Открыта ли страница внутри Telegram (без загрузки SDK). */
export function insideTelegram(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.Telegram?.WebApp?.initData) return true;
    const loc = `${window.location.hash}${window.location.search}`;
    if (/tgWebAppData=|tgWebAppPlatform=/.test(loc)) {
      sessionStorage.setItem(FLAG, "1");
      return true;
    }
    return sessionStorage.getItem(FLAG) === "1";
  } catch {
    return false;
  }
}

let loading: Promise<TgWebApp | null> | null = null;

/** Загрузить SDK Telegram (один раз). null — не удалось. */
export function loadTelegram(): Promise<TgWebApp | null> {
  if (window.Telegram?.WebApp) return Promise.resolve(window.Telegram.WebApp);
  loading ??= new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = SDK;
    s.async = true;
    s.onload = () => resolve(window.Telegram?.WebApp ?? null);
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
  return loading;
}

function toHex(rgb: string): string | null {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(rgb);
  if (!m) return null;
  return `#${[m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, "0")).join("")}`;
}

export default function TelegramBridge() {
  const { base } = useSchool();
  const path = usePathname();
  const [app, setApp] = useState<TgWebApp | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !insideTelegram()) return;
    started.current = true;
    let cancelled = false;
    loadTelegram().then((wa) => {
      if (!wa || cancelled) return;
      const root = document.querySelector<HTMLElement>("[data-school]");
      document.documentElement.dataset.tg = "1";
      const paint = () => {
        const hex = root ? toHex(getComputedStyle(root).backgroundColor) : null;
        if (!hex) return;
        try {
          wa.setHeaderColor?.(hex);
          wa.setBackgroundColor?.(hex);
          wa.setBottomBarColor?.(hex);
        } catch {
          // Старые клиенты Telegram не умеют красить шапку — не страшно.
        }
      };
      const insets = () => {
        const s = wa.safeAreaInset ?? {};
        const c = wa.contentSafeAreaInset ?? {};
        const el = document.documentElement.style;
        const top = (s.top ?? 0) + (c.top ?? 0);
        const bottom = (s.bottom ?? 0) + (c.bottom ?? 0);
        el.setProperty("--tg-safe-top", `${top}px`);
        el.setProperty("--tg-safe-bottom", `${bottom}px`);
        if (root) {
          root.style.paddingTop = top ? `${top}px` : "";
          root.style.paddingBottom = bottom ? `${bottom}px` : "";
          root.style.paddingLeft = s.left ? `${s.left}px` : "";
          root.style.paddingRight = s.right ? `${s.right}px` : "";
        }
      };
      try {
        wa.ready();
        wa.expand();
        wa.disableVerticalSwipes?.();
      } catch {
        // ignore
      }
      paint();
      insets();
      wa.onEvent("safeAreaChanged", insets);
      wa.onEvent("contentSafeAreaChanged", insets);
      wa.onEvent("viewportChanged", insets);
      wa.BackButton.onClick(() => window.history.back());
      // Переключатель светлой/тёмной темы школы — перекрасить шапку Telegram.
      if (root) new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ["data-scheme"] });
      setApp(wa);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!app) return;
    const clean = path.replace(/\/$/, "") || "/";
    const roots = new Set([base || "/", `${base}/tg`, `${base}/login`, ...Object.values(ROLE_ROOT).map((r) => `${base}${r}`)]);
    try {
      if (roots.has(clean)) app.BackButton.hide();
      else app.BackButton.show();
    } catch {
      // ignore
    }
  }, [app, path, base]);

  return null;
}
