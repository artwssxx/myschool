import type { Metadata } from "next";
import CertCheck from "@/components/lms/CertCheck";
import { LI } from "@/components/lms/icons";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr, type L } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Проверка сертификата", uz: "Sertifikatni tekshirish" }) };
}

export default async function CertIndex({ params }: { params: SchoolParams }) {
  const { school, lang } = await schoolCtx(params);
  const t = (s: L) => tr(lang, s);
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-pri-soft text-pri-text">
          <LI.Medal size={24} />
        </span>
        <div>
          <h1 className="h-display text-[26px]">{t({ ru: "Проверка сертификата", uz: "Sertifikatni tekshirish" })}</h1>
          <p className="mt-1 text-[14.5px] text-ink-2">
            {t({ ru: `${t(school.name)}. Введите номер с листа сертификата курса или отсканируйте QR-код на нём.`, uz: `${t(school.name)}. Kurs sertifikati varag'idagi raqamni kiriting yoki undagi QR-kodni skanerlang.` })}
          </p>
        </div>
      </div>
      <CertCheck />
    </div>
  );
}
