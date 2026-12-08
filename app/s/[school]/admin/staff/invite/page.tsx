import type { Metadata } from "next";
import Link from "next/link";
import QrCode from "@/components/QrCode";
import { I } from "@/components/icons";
import { CopyButton } from "@/components/admin/client";
import { DemoNote } from "@/components/admin/ui";
import { PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { one, type SearchParams } from "@/lib/admin/format";
import { PRODUCT } from "@/lib/brand";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { tr, type L } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Приглашение сотрудника", uz: "Xodimga taklif" }) };
}

// Одноразовая ссылка-приглашение и QR-код для нового сотрудника (показывается один раз).
export default async function StaffInvite({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { school, lang, root } = await adminCtx(params);
  const sp = await searchParams;
  const t = (s: L) => tr(lang, s);
  const id = one(sp.id) ?? "";
  const name = (one(sp.name) ?? "").slice(0, 80);
  const token = (one(sp.token) ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 32);
  const link = `https://${school.slug}.${PRODUCT.rootDomain}/invite/${token || "demo"}`;
  return (
    <>
      <Link href={`${root}/staff`} className="mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ChevronLeft size={17} />
        {t({ ru: "Сотрудники", uz: "Xodimlar" })}
      </Link>
      <PageTitle>{t({ ru: "Сотрудник добавлен", uz: "Xodim qo'shildi" })}</PageTitle>
      <section className="card card-pad grid max-w-[760px] gap-6 sm:grid-cols-[auto_1fr]">
        <div className="mx-auto rounded-field bg-surface p-3 text-ink ring-1 ring-line sm:mx-0">
          <QrCode value={link} size={188} label={t({ ru: "QR-код приглашения", uz: "Taklif QR-kodi" })} />
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-bold uppercase tracking-wider text-muted">{t({ ru: "Приглашение для", uz: "Taklif kimga" })}</div>
          <div className="h-display mt-1 text-[24px]">{name || "—"}</div>
          <p className="mt-3 text-[14.5px] text-ink-2">
            {t({ ru: "Передайте ссылку или покажите QR-код. Сотрудник откроет её, привяжет Telegram и сам задаст вход. Ссылка одноразовая, действует 7 дней и показывается только сейчас.", uz: "Havolani bering yoki QR-kodni ko'rsating. Xodim uni ochib, Telegramni ulaydi va kirishni o'zi sozlaydi. Havola bir martalik, 7 kun amal qiladi va faqat hozir ko'rsatiladi." })}
          </p>
          <div className="mt-3 break-all rounded-field bg-surface-2 px-3 py-2 font-mono text-[13px] text-ink-2">{link}</div>
          <div className="mt-4 flex flex-wrap gap-2">
            <CopyButton text={link} label={t({ ru: "Скопировать ссылку", uz: "Havolani nusxalash" })} />
            {id && (
              <Link href={`${root}/staff/${id}`} className="btn btn-sec">
                {t({ ru: "Открыть карточку", uz: "Kartochkani ochish" })}
              </Link>
            )}
            <Link href={`${root}/staff`} className="btn btn-ghost">
              {t({ ru: "Готово", uz: "Tayyor" })}
            </Link>
          </div>
          <DemoNote>{t({ ru: "Демо: ссылка не настоящая, сотрудник сохранён только в этом браузере.", uz: "Demo: havola haqiqiy emas, xodim faqat shu brauzerda saqlangan." })}</DemoNote>
        </div>
      </section>
    </>
  );
}
