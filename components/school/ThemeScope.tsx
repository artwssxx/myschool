import { themeCss } from "@/lib/theme/engine";
import type { SchoolTheme } from "@/lib/schools/types";

/**
 * Обёртка с темой школы. Тема (светлая/тёмная) запоминается в localStorage по школе;
 * скрипт ставит её до отрисовки, чтобы не было вспышки.
 */
export default function ThemeScope({ slug, theme, children, className = "" }: { slug: string; theme: SchoolTheme; children: React.ReactNode; className?: string }) {
  const restore = `(function(){try{var e=document.currentScript.parentElement;var v=localStorage.getItem('ms-scheme:${slug}');if(v==='light'||v==='dark')e.dataset.scheme=v;}catch(_){}})()`;
  return (
    <div data-school={slug} data-scheme={theme.scheme} className={`min-h-dvh ${className}`} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: restore }} />
      <style dangerouslySetInnerHTML={{ __html: themeCss(slug, theme) }} />
      {children}
    </div>
  );
}
