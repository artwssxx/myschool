import { notFound } from "next/navigation";
import PublicHeader from "@/components/pwa/PublicHeader";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";

// Публичная проверка сертификатов курсов: открывается без входа (по QR с листа).
export default async function CertLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { school, lang, base } = await schoolCtx(params);
  if (!school.modules.includes("courses")) notFound();
  return (
    <>
      <div className="print:hidden">
        <PublicHeader school={school} lang={lang} base={base} />
      </div>
      <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6 print:max-w-none print:p-0">{children}</main>
    </>
  );
}
