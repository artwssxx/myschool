import type { Metadata, Viewport } from "next";
import "./globals.css";
import { fontVariables } from "./fonts";
import { getLang } from "@/lib/ctx";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://my-school-uz.vercel.app"),
  title: { default: "my.school — цифровая школа в стиле вашей школы", template: "%s" },
  description:
    "Платформа для школ Ташкента: расписание, оценки, домашка, посещаемость, ИИ-помощник и поступление в вузы — в фирменном стиле каждой школы.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang === "uz" ? "uz" : "ru"} suppressHydrationWarning>
      <body className={fontVariables}>{children}</body>
    </html>
  );
}
