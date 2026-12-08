import type { Metadata } from "next";
import Link from "next/link";
import ResetDemo from "@/components/auth/ResetDemo";
import { I } from "@/components/icons";
import Logo from "@/components/school/Logo";
import { LangSwitch, SchemeToggle } from "@/components/school/Toggles";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { subjectById } from "@/lib/data";
import { tr, type L } from "@/lib/i18n";
import { telegramStartLink } from "@/lib/brand";

export const metadata: Metadata = { title: "Вход" };

type Card = { key: string; href: string; icon: (p: { size?: number }) => React.ReactNode; role: L; name: string; sub: L };

// Вход в кабинет школы. Пока школа в демо — выбор роли; настоящий вход — через Telegram-бота
// (и позже eMaktab/OneID).
export default async function LoginPage({ params, searchParams }: { params: SchoolParams; searchParams: Promise<{ as?: string }> }) {
  const { school, lang, base, data } = await schoolCtx(params);
  const { as } = await searchParams;
  const t = (s: L) => tr(lang, s);
  const hr = data.staff.find((s) => s.id === data.classGroup.homeroomTeacherId)!;
  const hrSubject = hr.subjectIds[0] ? subjectById(data, hr.subjectIds[0]) : null;
  const deputy = data.staff.find((s) => s.id === data.people.deputyId)!;
  const librarian = data.staff.find((s) => s.id === data.people.librarianId)!;

  const cards: Card[] = [
    { key: "student", href: `${base}/app`, icon: I.Cap, role: { ru: "Ученик", uz: "O'quvchi" }, name: `${data.me.firstName} ${data.me.lastName}`, sub: { ru: `${data.classGroup.name.ru} класс`, uz: `${data.classGroup.name.uz}-sinf` } },
    { key: "parent", href: `${base}/parent`, icon: I.Users, role: { ru: "Родитель", uz: "Ota-ona" }, name: data.parent.name, sub: { ru: `Мама: ${data.me.firstName}, ${data.classGroup.name.ru}`, uz: `Onasi: ${data.me.firstName}, ${data.classGroup.name.uz}` } },
    {
      key: "teacher",
      href: `${base}/staff`,
      icon: I.Board,
      role: { ru: "Учитель", uz: "O'qituvchi" },
      name: hr.name,
      sub: {
        ru: `${hrSubject ? hrSubject.name.ru + " · " : ""}классный руководитель ${data.classGroup.name.ru}`,
        uz: `${hrSubject ? hrSubject.name.uz + " · " : ""}${data.classGroup.name.uz} sinf rahbari`,
      },
    },
    { key: "admin", href: `${base}/admin`, icon: I.Shield, role: { ru: "Администрация", uz: "Ma'muriyat" }, name: deputy.name, sub: { ru: "Завуч: расписание, отчёты, рассылки", uz: "Direktor o'rinbosari: jadval, hisobotlar, xabarlar" } },
    { key: "librarian", href: `${base}/library`, icon: I.Library, role: { ru: "Библиотекарь", uz: "Kutubxonachi" }, name: librarian.name, sub: { ru: "Фонд, выдача и возврат книг", uz: "Fond, kitob berish va qaytarish" } },
  ];
  const tg = telegramStartLink(`s_${school.slug}`);

  return (
    <div className="min-h-dvh bg-bg">
      <header className="mx-auto flex h-16 w-full max-w-[1100px] items-center justify-between gap-3 px-4 sm:px-8">
        <Link href={`${base}/`} className="flex min-w-0 items-center gap-2.5">
          <Logo school={school} size={32} />
          <span className="truncate text-[16px] font-extrabold">{school.appName}</span>
        </Link>
        <div className="flex flex-none items-center gap-2">
          <LangSwitch lang={lang} />
          <SchemeToggle slug={school.slug} />
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1100px] gap-8 px-4 pb-16 pt-6 sm:px-8 lg:grid-cols-[1fr_1.35fr] lg:pt-14">
        <section>
          <h1 className="h-display text-[32px] leading-tight sm:text-[42px]">{t({ ru: "Вход в кабинет", uz: "Kabinetga kirish" })}</h1>
          <p className="mt-3 max-w-[440px] text-[16px] text-ink-2">{t(school.name)}</p>

          <div className="mt-7 flex flex-col gap-3">
            {tg ? (
              <a href={tg} className="btn btn-pri justify-center">
                <I.Telegram size={19} />
                {t({ ru: "Войти через Telegram", uz: "Telegram orqali kirish" })}
              </a>
            ) : (
              <span className="btn btn-sec h-auto min-h-11 justify-center whitespace-normal text-center opacity-70" aria-disabled="true">
                <I.Telegram size={19} />
                {t({ ru: "Telegram — после подключения бота", uz: "Telegram — bot ulangandan keyin" })}
              </span>
            )}
            <span className="btn btn-sec h-auto min-h-11 justify-center whitespace-normal text-center opacity-70" aria-disabled="true">
              <I.Lock size={18} />
              {t({ ru: "eMaktab или OneID — скоро", uz: "eMaktab yoki OneID — tez orada" })}
            </span>
          </div>
          <p className="mt-4 max-w-[440px] text-[14px] text-muted">
            {t({
              ru: "Ученик, родитель и учитель входят одним нажатием через Telegram-бота школы. Пароли не нужны.",
              uz: "O'quvchi, ota-ona va o'qituvchi maktab Telegram-boti orqali bir bosishda kiradi. Parol kerak emas.",
            })}
          </p>
        </section>

        <section aria-labelledby="demo-roles">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 id="demo-roles" className="text-[18px] font-extrabold">
              {t({ ru: "Демо-вход: выберите роль", uz: "Demo kirish: rolni tanlang" })}
            </h2>
            {school.demo && <span className="chip">{t({ ru: "Данные вымышленные", uz: "Ma'lumotlar o'ylab topilgan" })}</span>}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {cards.map((c) => (
              <li key={c.key}>
                <Link
                  href={c.href}
                  className={`card flex h-full min-h-[104px] items-start gap-3 p-4 transition-colors hover:border-pri ${as === c.key ? "ring-2 ring-pri" : ""}`}
                >
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-btn bg-pri-soft text-pri-text">
                    <c.icon size={21} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold uppercase tracking-wide text-muted">{t(c.role)}</span>
                    <span className="mt-0.5 block truncate text-[16px] font-extrabold">{c.name}</span>
                    <span className="mt-0.5 block text-[13.5px] leading-snug text-ink-2">{t(c.sub)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[13.5px] text-muted">
            <span>{t({ ru: "Правки в демо сохраняются только в этом браузере.", uz: "Demodagi o'zgarishlar faqat shu brauzerda saqlanadi." })}</span>
            <ResetDemo />
          </div>
        </section>
      </main>
    </div>
  );
}
