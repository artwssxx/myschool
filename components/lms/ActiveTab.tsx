"use client";

import { useEffect } from "react";

/** На телефоне строка вкладок прокручивается: показать активную вкладку. */
export default function ActiveTab({ tab }: { tab: string }) {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('.tabs-row [aria-current="page"]');
    const row = el?.parentElement;
    if (el && row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [tab]);
  return null;
}
