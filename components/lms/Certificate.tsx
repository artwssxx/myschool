import QrCode from "@/components/QrCode";
import Logo from "@/components/school/Logo";
import { tr, type L, type Lang } from "@/lib/i18n";
import type { SchoolConfig } from "@/lib/schools/types";
import { LI } from "./icons";

// Сертификат о прохождении курса: лист A4. Всегда в светлой схеме школы (это «бумага»),
// при печати — ровно одна страница без меню и кнопок.

export const PRINT_CSS = "@media print{@page{size:A4;margin:0}html,body{background:none!important}}";

export default async function Certificate({
  school,
  lang,
  student,
  className,
  course,
  hours,
  authors,
  date,
  code,
  verifyUrl,
}: {
  school: SchoolConfig;
  lang: Lang;
  student: string;
  className?: L;
  course: L;
  hours: number;
  authors: { name: string; role: L }[];
  /** Дата выдачи — готовой строкой или клиентским компонентом (демо-ученик). */
  date: React.ReactNode;
  code: string;
  verifyUrl: string;
}) {
  const t = (s: L) => tr(lang, s);
  return (
    <div data-school={school.slug} data-scheme="light" className="mx-auto w-full max-w-[210mm] print:max-w-none">
      <article
        className="relative flex w-full flex-col overflow-hidden rounded-card border border-line bg-surface text-ink shadow-xl sm:aspect-[210/297] print:aspect-auto print:h-[297mm] print:w-[210mm] print:rounded-none print:border-0 print:shadow-none"
        aria-label={t({ ru: "Сертификат", uz: "Sertifikat" })}
      >
        <span className="pat-girih pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative m-3 flex flex-1 flex-col rounded-[calc(var(--r-card)-4px)] border-2 border-pri bg-surface px-5 py-7 sm:m-[4.5%] sm:px-[8%] sm:py-[9%] print:m-[12mm] print:px-[16mm] print:py-[18mm]">
          <header className="flex items-center gap-3">
            <Logo school={school} size={48} />
            <div className="min-w-0">
              <div className="text-[15px] font-extrabold leading-tight sm:text-[17px]">{t(school.name)}</div>
              <div className="text-[12.5px] text-muted sm:text-[13.5px]">{school.appName}</div>
            </div>
          </header>

          <div className="mt-10 flex flex-1 flex-col items-center text-center sm:mt-[12%]">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-pri text-pri-ink sm:h-16 sm:w-16">
              <LI.Medal size={30} />
            </span>
            <h1 className="h-display mt-4 max-w-full break-words text-[26px] uppercase tracking-[0.04em] sm:text-[46px] sm:tracking-[0.08em]">{t({ ru: "Сертификат", uz: "Sertifikat" })}</h1>
            <p className="mt-1 text-[14px] font-semibold uppercase tracking-[0.14em] text-pri-text sm:text-[15px]">{t({ ru: "о прохождении курса", uz: "kursni tamomlaganlik haqida" })}</p>

            <p className="mt-8 text-[14.5px] text-ink-2 sm:mt-[9%] sm:text-[16px]">{t({ ru: "Настоящим подтверждается, что", uz: "Ushbu sertifikat shuni tasdiqlaydiki," })}</p>
            <p className="h-display mt-2 break-words text-[28px] leading-tight sm:text-[38px]">{student}</p>
            {className && <p className="mt-1 text-[14px] text-muted sm:text-[15px]">{t({ ru: `ученик(ца) ${t(className)} класса`, uz: `${t(className)} sinf o'quvchisi` })}</p>}
            <p className="mt-6 text-[14.5px] text-ink-2 sm:text-[16px]">{t({ ru: "успешно завершил(а) курс", uz: "quyidagi kursni muvaffaqiyatli tamomladi:" })}</p>
            <p className="mt-2 max-w-[30ch] text-[21px] font-extrabold leading-snug sm:text-[26px]">«{t(course)}»</p>
            <p className="mt-2 text-[14px] text-muted sm:text-[15px]">{t({ ru: `Объём: ${hours} ч`, uz: `Hajmi: ${hours} soat` })}</p>
          </div>

          <div className="mt-10 grid gap-6 sm:mt-[8%] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-x-8 gap-y-4">
                {authors.map((a) => (
                  <div key={a.name} className="min-w-[150px]">
                    <div className="h-7 border-b border-line-2" aria-hidden="true" />
                    <div className="mt-1 text-[14px] font-bold">{a.name}</div>
                    <div className="text-[12.5px] text-muted">{t(a.role)}</div>
                  </div>
                ))}
              </div>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-[13.5px]">
                <dt className="text-muted">{t({ ru: "Дата выдачи", uz: "Berilgan sana" })}</dt>
                <dd className="font-semibold">{date}</dd>
                <dt className="text-muted">{t({ ru: "Номер", uz: "Raqami" })}</dt>
                <dd className="break-all font-mono font-semibold tracking-wider">{code}</dd>
              </dl>
            </div>
            <div className="flex items-end gap-3 sm:flex-col sm:items-center sm:gap-1">
              <div className="rounded-field border border-line bg-surface p-1.5 text-ink">
                <QrCode value={verifyUrl} size={104} label={t({ ru: "QR-код для проверки сертификата", uz: "Sertifikatni tekshirish uchun QR-kod" })} />
              </div>
              <p className="max-w-[160px] text-[11.5px] leading-snug text-muted sm:text-center">{t({ ru: "Отсканируйте, чтобы проверить подлинность", uz: "Haqiqiyligini tekshirish uchun skanerlang" })}</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
