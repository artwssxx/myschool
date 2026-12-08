"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Закрытие серверной боковой панели по Escape: переход на адрес без параметра панели. */
export default function SheetKeys({ closeHref }: { closeHref: string }) {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") router.replace(closeHref, { scroll: false });
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [router, closeHref]);
  return null;
}
