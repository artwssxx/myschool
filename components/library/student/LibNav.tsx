"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useSchool, useT } from "@/components/school/SchoolProvider";

// Вкладки раздела «Библиотека» у ученика.

export function LibNav() {
  const { base } = useSchool();
  const t = useT();
  const path = usePathname();
  const root = `${base}/app/library`;
  const nav = useRef<HTMLElement>(null);
  // На телефоне вкладки прокручиваются — показываем активную.
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
    const box = nav.current;
    if (el && box && box.scrollWidth > box.clientWidth) box.scrollLeft = Math.max(0, el.offsetLeft - box.offsetLeft - 16);
  }, [path]);
  const items = [
    { href: root, label: t({ ru: "Главная", uz: "Asosiy" }), on: path === root || path === `${root}/` },
    { href: `${root}/catalog`, label: t({ ru: "Каталог", uz: "Katalog" }), on: path.startsWith(`${root}/catalog`) || path.startsWith(`${root}/book`) },
    { href: `${root}/my`, label: t({ ru: "Моя библиотека", uz: "Mening kutubxonam" }), on: path.startsWith(`${root}/my`) },
    { href: `${root}/lists`, label: t({ ru: "Списки чтения", uz: "O'qish ro'yxatlari" }), on: path.startsWith(`${root}/lists`) },
    { href: `${root}/suggest`, label: t({ ru: "Предложить книгу", uz: "Kitob taklif qilish" }), on: path.startsWith(`${root}/suggest`) },
  ];
  return (
    <nav ref={nav} className="tabs-row -mx-1 mb-6 px-1" aria-label={t({ ru: "Разделы библиотеки", uz: "Kutubxona bo'limlari" })}>
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={i.on ? "page" : undefined} className="tab">
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
