import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { I } from "@/components/icons";
import CertGate, { CertDate, PrintButton } from "@/components/lms/CertGate";
import Certificate, { PRINT_CSS } from "@/components/lms/Certificate";
import CertCheck from "@/components/lms/CertCheck";
import { docDate } from "@/components/lms/labels";
import { LmsProvider } from "@/components/lms/LmsProvider";
import { getLang, schoolCtx } from "@/lib/ctx";
import { tr, type L } from "@/lib/i18n";
import { isCertCode } from "@/lib/lms/progress";
import { courseAuthors, coursesFor, findCertificate, lmsSeed, outlineOf } from "@/lib/lms/server";

type P = Promise<{ school: string; code: string }>;

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Проверка сертификата", uz: "Sertifikatni tekshirish" }), robots: { index: false } };
}

export default async function CertPage({ params }: { params: P }) {
  const p = await params;
  const { school, lang, base, data } = await schoolCtx(params);
  const t = (s: L) => tr(lang, s);
  const code = decodeURIComponent(p.code).trim().toUpperCase();
  const seed = lmsSeed(school, data);
  const found = isCertCode(code) ? findCertificate(school.slug, coursesFor(school), seed.assignments, data, code, lang) : null;

  if (!found)
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <section className="card card-pad flex items-start gap-3">
          <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-bad-soft text-bad">
            <I.Alert size={22} />
          </span>
          <div className="min-w-0">
            <h1 className="text-[19px] font-extrabold text-ink">{t({ ru: "Сертификат не найден", uz: "Sertifikat topilmadi" })}</h1>
            <p className="mt-1 text-[14.5px] text-ink-2">
              {t({ ru: "Сертификата с номером ", uz: "" })}
              <span className="break-all font-mono font-bold">{code}</span>
              {t({ ru: " в этой школе нет. Проверьте номер на листе.", uz: " raqamli sertifikat bu maktabda yo'q. Varaqdagi raqamni tekshiring." })}
            </p>
          </div>
        </section>
        <CertCheck />
      </div>
    );

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "myschool.uz";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const verifyUrl = `${proto}://${host}${base}/cert/${code}`;
  const { course, student } = found;
  const cls = data.classes.find((c) => c.id === found.classId);
  const authors = courseAuthors(course, data).map((a) => ({ name: a.name, role: { ru: "Автор курса", uz: "Kurs muallifi" } }));
  const sheet = (date: React.ReactNode) => (
    <Certificate
      school={school}
      lang={lang}
      student={`${student.firstName} ${student.lastName}`}
      className={cls?.name}
      course={course.title}
      hours={course.hoursPerWeek * course.weeks}
      authors={authors}
      date={date}
      code={code}
      verifyUrl={verifyUrl}
    />
  );
  const verified = (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
      <div className="flex items-start gap-2.5 rounded-field bg-good-soft px-4 py-3 text-[14.5px] text-ink">
        <span className="mt-0.5 flex-none text-good">
          <I.CheckCircle size={18} />
        </span>
        <span>
          <b>{t({ ru: "Сертификат действителен. ", uz: "Sertifikat haqiqiy. " })}</b>
          {t({ ru: "Выдан: ", uz: "Beruvchi: " })}
          {t(school.name)}.
        </span>
      </div>
      <PrintButton />
    </div>
  );

  // Одноклассники демо-ученика: прогресс смоделирован на сервере.
  if (!found.self) {
    if (!found.completedAt)
      return (
        <section className="card card-pad mx-auto flex max-w-xl items-start gap-3">
          <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-warn-soft text-warn">
            <I.Clock size={22} />
          </span>
          <div>
            <h1 className="text-[19px] font-extrabold text-ink">{t({ ru: "Курс ещё не завершён", uz: "Kurs hali tugallanmagan" })}</h1>
            <p className="mt-1 text-[14.5px] text-ink-2">
              {t({ ru: `${student.firstName} ${student.lastName} проходит курс «${t(course.title)}». Сертификат появится после завершения.`, uz: `${student.firstName} ${student.lastName} «${t(course.title)}» kursini o'qimoqda. Sertifikat kurs tugagach paydo bo'ladi.` })}
            </p>
          </div>
        </section>
      );
    return (
      <>
        <style>{PRINT_CSS}</style>
        {verified}
        {sheet(docDate(lang, found.completedAt))}
      </>
    );
  }

  // Демо-ученик: выдан ли сертификат, знает браузер (прогресс — в демо-хранилище).
  return (
    <LmsProvider seed={seed}>
      <style>{PRINT_CSS}</style>
      <CertGate courseId={course.id} outline={outlineOf(course.modules)} passPct={course.passPct} courseHref={`${base}/app/courses/${course.id}`}>
        {verified}
        {sheet(<CertDate courseId={course.id} />)}
        <p className="mt-4 text-center text-[13px] text-muted print:hidden">
          <Link href={`${base}/app/courses/${course.id}?tab=progress`} className="font-semibold text-pri-text hover:underline">
            {t({ ru: "Вернуться к курсу", uz: "Kursga qaytish" })}
          </Link>
        </p>
      </CertGate>
    </LmsProvider>
  );
}
