import { MarkBadge } from "@/components/ui";
import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { H2, Lead, Lesson, Mono, ScreenFrame, Themed } from "./kit";
import type { PreviewClassRow, PreviewJournal, PreviewParentWeek, PreviewSchool } from "./preview-data";

// 3 урок. Возможности по ролям — четыре главы с настоящими фрагментами кабинета
// и «оглавление» остального, как содержание учебника.

type Chapter = { key: string; title: L; path: string; points: L[] };

const CHAPTERS: Chapter[] = [
  {
    key: "student",
    title: { ru: "Ученик", uz: "O'quvchi" },
    path: "/app",
    points: [
      { ru: "Сегодня: уроки, кабинеты и замены", uz: "Bugun: darslar, xonalar va almashtirishlar" },
      {
        ru: "Оценки по четвертям — средний балл и четвертная считаются сами, контрольные весят вдвое",
        uz: "Chorak baholari — o'rtacha va chorak bahosi o'zi hisoblanadi, nazorat ishlari ikki baravar og'ir",
      },
      { ru: "Домашка со сроками и сдачей работ", uz: "Muddatli uy vazifalari va ishlarni topshirish" },
      { ru: "ИИ-помощник объясняет тему, а не решает за ученика", uz: "AI yordamchi mavzuni tushuntiradi, o'quvchi o'rniga yechmaydi" },
    ],
  },
  {
    key: "parent",
    title: { ru: "Родитель", uz: "Ota-ona" },
    path: "/parent",
    points: [
      { ru: "Оценки, домашка и пропуски своего ребёнка", uz: "Farzandining baholari, uy vazifasi va davomati" },
      { ru: "Вечерняя сводка в Telegram", uz: "Telegramda kechki xulosa" },
      { ru: "Справка об отсутствии — с телефона, без похода в школу", uz: "Dars qoldirish haqida ariza — telefondan, maktabga bormasdan" },
      { ru: "Письмо учителю и классному руководителю", uz: "O'qituvchi va sinf rahbariga xat" },
    ],
  },
  {
    key: "teacher",
    title: { ru: "Учитель", uz: "O'qituvchi" },
    path: "/staff",
    points: [
      { ru: "Журнал: оценки и посещаемость с телефона прямо на уроке", uz: "Jurnal: baho va davomat darsda telefondan" },
      { ru: "Задания, сданные работы и проверка", uz: "Vazifalar, topshirilgan ishlar va tekshiruv" },
      { ru: "Контрольные, отработки и ИИ для подготовки урока", uz: "Nazorat ishlari, qayta topshirish va dars tayyorlash uchun AI" },
      {
        ru: "Классному руководителю — справки, сводка класса и связь с родителями",
        uz: "Sinf rahbariga — arizalar, sinf xulosasi va ota-onalar bilan aloqa",
      },
    ],
  },
  {
    key: "admin",
    title: { ru: "Администрация", uz: "Ma'muriyat" },
    path: "/admin",
    points: [
      { ru: "Расписание всей школы с проверкой накладок", uz: "Butun maktab jadvali, ustma-ustlikni tekshirish bilan" },
      { ru: "Замены, звонки и контрольные", uz: "Almashtirishlar, qo'ng'iroqlar va nazorat ishlari" },
      { ru: "Сводка по классам: успеваемость и посещаемость", uz: "Sinflar bo'yicha xulosa: o'zlashtirish va davomat" },
      { ru: "Новости, рассылки в Telegram и дизайн школы", uz: "Yangiliklar, Telegram xabarnomalari va maktab dizayni" },
    ],
  },
];

const CONTENTS: { name: L; what: L }[] = [
  { name: { ru: "Библиотека", uz: "Kutubxona" }, what: { ru: "выдача, брони, читалка", uz: "berish, bron, o'qish" } },
  { name: { ru: "Курсы", uz: "Kurslar" }, what: { ru: "уроки, тесты, сертификаты", uz: "darslar, testlar, sertifikatlar" } },
  { name: { ru: "Telegram-бот", uz: "Telegram bot" }, what: { ru: "расписание, оценки, вечерняя сводка", uz: "jadval, baholar, kechki xulosa" } },
  { name: { ru: "Приложение на телефон", uz: "Telefon ilovasi" }, what: { ru: "ставится с сайта, работает без интернета", uz: "saytdan o'rnatiladi, internetsiz ishlaydi" } },
  { name: { ru: "Сайт школы", uz: "Maktab sayti" }, what: { ru: "новости, контакты, поступление", uz: "yangiliklar, aloqa, qabul" } },
  { name: { ru: "Кружки и мероприятия", uz: "To'garaklar va tadbirlar" }, what: { ru: "запись в один клик", uz: "bir bosishda yozilish" } },
  { name: { ru: "Карточки и конспекты", uz: "Kartochkalar va konspektlar" }, what: { ru: "повторение по своим источникам", uz: "o'z manbalaringiz bo'yicha takrorlash" } },
  { name: { ru: "Почта и уведомления", uz: "Pochta va bildirishnomalar" }, what: { ru: "между учеником, родителем и учителем", uz: "o'quvchi, ota-ona va o'qituvchi o'rtasida" } },
];

export default function Modules({
  lang,
  school,
  journal,
  week,
  classes,
}: {
  lang: Lang;
  school: PreviewSchool;
  journal: PreviewJournal;
  week: PreviewParentWeek;
  classes: PreviewClassRow[];
}) {
  const t = (s: L) => tr(lang, s);
  const host = `${school.slug}.${PRODUCT.rootDomain}`;
  const fragments: Record<string, React.ReactNode> = {
    student: <StudentMarks school={school} lang={lang} />,
    parent: <ParentWeek week={week} school={school} lang={lang} />,
    teacher: <TeacherJournal journal={journal} school={school} lang={lang} />,
    admin: <ClassBoard rows={classes} school={school} lang={lang} />,
  };
  return (
    <Lesson id="modules" lang={lang} bell={{ lesson: 3 }} topic={{ ru: "Возможности", uz: "Imkoniyatlar" }}>
      <H2 id="modules-h" className="max-w-[760px]">
        {t({ ru: "Всё, что нужно школе каждый день", uz: "Maktabga har kuni kerak bo'lgan hamma narsa" })}
      </H2>
      <Lead className="mt-5 max-w-[680px]">
        {t({
          ru: "Четыре кабинета на одной платформе. Модули включаются под школу: начальной не нужен раздел поступления, лицею — нужен. Ниже — настоящие экраны демо-школы.",
          uz: "Bitta platformada to'rtta kabinet. Modullar maktabga moslab yoqiladi: boshlang'ich maktabga oliygohga kirish bo'limi kerak emas, litseyga esa kerak. Quyida — demo maktabning haqiqiy ekranlari.",
        })}
      </Lead>

      <div className="mt-12">
        {CHAPTERS.map((c, i) => (
          <article
            key={c.key}
            className={`grid items-start gap-8 border-t border-[var(--rule-2)] py-10 sm:py-12 lg:gap-12 ${i % 2 ? "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]" : "lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]"}`}
          >
            <div className={`min-w-0 ${i % 2 ? "lg:order-2" : ""}`}>
              <h3 className="ms-h3 sm:!text-[36px]">{t(c.title)}</h3>
              <Mono className="mt-1 block">
                {host}
                {c.path}
              </Mono>
              <ul className="mt-5 grid gap-2.5">
                {c.points.map((p, j) => (
                  <li key={j} className="flex gap-3 text-[16.5px] leading-snug text-[var(--ink-2)]">
                    <span className="flex-none text-[var(--ink-3)]" aria-hidden="true">
                      —
                    </span>
                    <span>{t(p)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`min-w-0 ${i % 2 ? "lg:order-1" : ""}`}>{fragments[c.key]}</div>
          </article>
        ))}
      </div>

      {/* Оглавление остального — как содержание в конце учебника. */}
      <div className="border-t border-[var(--rule-2)] pt-10">
        <h3 className="ms-serif text-[24px] sm:text-[26px]">{t({ ru: "А ещё в содержании", uz: "Mundarijada yana" })}</h3>
        <ol className="mt-5 max-w-[860px]">
          {CONTENTS.map((c) => (
            <li key={c.name.ru} className="ms-toc-row flex-wrap py-1.5 sm:flex-nowrap">
              <span className="ms-serif text-[18px] text-[var(--ink)] sm:text-[19px]">{t(c.name)}</span>
              <span className="ms-toc-dots hidden sm:block" aria-hidden="true" />
              <span className="w-full text-[15px] text-[var(--ink-2)] sm:w-auto sm:text-right">{t(c.what)}</span>
            </li>
          ))}
        </ol>
      </div>
    </Lesson>
  );
}

/* ------------------------------------------------------------------ */
/* Фрагменты кабинета — в теме демо-школы                               */
/* ------------------------------------------------------------------ */

function Frame({ url, children }: { url: string; children: React.ReactNode }) {
  return <ScreenFrame url={url}>{children}</ScreenFrame>;
}

function StudentMarks({ school, lang }: { school: PreviewSchool; lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  return (
    <Frame url={`${school.slug}.${PRODUCT.rootDomain}/app/marks`}>
      <Themed theme={school.theme} className="p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <div className="h-display text-[20px] sm:text-[22px]">{t({ ru: `Оценки · ${school.quarter} четверть`, uz: `Baholar · ${school.quarter}-chorak` })}</div>
          <span className="hidden text-[12.5px] text-muted sm:inline">{t({ ru: "средний / четвертная", uz: "o'rtacha / chorak" })}</span>
        </div>
        <ul className="card mt-3 px-3 sm:px-4">
          {school.subjects.slice(0, 5).map((s, i) => (
            <li key={s.subject} className={`flex items-center gap-2.5 py-2.5 ${i ? "border-t border-line" : ""}`}>
              <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: s.color }} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{s.subject}</span>
              <span className="hidden gap-1 sm:flex">
                {s.marks.map((m, j) => (
                  <MarkBadge key={j} value={m.v} size="sm" control={m.control} />
                ))}
              </span>
              <span className="w-10 flex-none text-right text-[13.5px] font-extrabold tabular-nums text-ink-2">{s.avg}</span>
              {s.grade && <MarkBadge value={s.grade} size="sm" />}
            </li>
          ))}
        </ul>
      </Themed>
    </Frame>
  );
}

function ParentWeek({ week, school, lang }: { week: PreviewParentWeek; school: PreviewSchool; lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  return (
    <Frame url={`${school.slug}.${PRODUCT.rootDomain}/parent`}>
      <Themed theme={school.theme} className="p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-pri text-[13px] font-extrabold text-pri-ink">{school.student.initials}</span>
          <div className="min-w-0">
            <div className="h-display truncate text-[19px]">{week.child}</div>
            <div className="text-[12.5px] text-muted">
              {week.className} {t({ ru: "класс", uz: "sinf" })} · {t({ ru: "эта неделя", uz: "shu hafta" })}
            </div>
          </div>
        </div>
        <ul className="mt-4 grid grid-cols-5 gap-1.5">
          {week.days.map((d) => (
            <li key={d.label} className={`card min-w-0 px-0.5 py-2 text-center sm:px-1.5 ${d.future ? "opacity-60" : ""}`}>
              <div className="text-[12px] font-bold">{d.label}</div>
              <div className="text-[10.5px] text-muted">{d.date}</div>
              <div className="mt-1.5 text-[10px] font-semibold leading-tight sm:text-[11px]">
                {d.off ? (
                  <span className="text-acc-text">{d.off}</span>
                ) : d.future ? (
                  <span className="text-muted">{t({ ru: `${d.lessons} ур.`, uz: `${d.lessons} dars` })}</span>
                ) : d.absent ? (
                  <span className="text-bad">{t({ ru: `пропуск ${d.absent}`, uz: `${d.absent} qoldirdi` })}</span>
                ) : d.late ? (
                  <span className="text-warn">{t({ ru: "опоздание", uz: "kechikdi" })}</span>
                ) : (
                  <span className="text-good">{t({ ru: "без пропусков", uz: "kelgan" })}</span>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="card mt-3 p-3">
          <div className="text-[12.5px] font-bold text-muted">{t({ ru: "Новые оценки", uz: "Yangi baholar" })}</div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
            {school.recent.slice(0, 4).map((m, i) => (
              <li key={i} className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                <MarkBadge value={m.v} size="sm" control={m.control} />
                {m.subject}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 rounded-card bg-pri-soft px-3 py-2.5 text-[13px]">
          <span className="font-semibold">{t({ ru: "Домашка на завтра", uz: "Ertangi uy vazifasi" })}</span>
          <span className="font-extrabold tabular-nums text-pri-text">{week.homeworkTomorrow}</span>
        </div>
      </Themed>
    </Frame>
  );
}

function TeacherJournal({ journal, school, lang }: { journal: PreviewJournal; school: PreviewSchool; lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  return (
    <Frame url={`${school.slug}.${PRODUCT.rootDomain}/staff/journal`}>
      <div className="overflow-x-auto">
        <Themed theme={school.theme} className="min-w-[440px] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-[13px] font-bold text-ink-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: journal.color }} aria-hidden="true" />
            {journal.subject} · {journal.className}
          </div>
          <table className="card mt-3 w-full text-[13px]">
            <thead>
              <tr className="text-[11.5px] text-muted">
                <th className="px-3 py-2 text-left font-semibold">{t({ ru: "Ученик", uz: "O'quvchi" })}</th>
                {journal.dates.map((d, i) => (
                  <th key={i} className="px-1 py-2 text-center font-semibold tabular-nums">
                    {d}
                  </th>
                ))}
                <th className="px-3 py-2 text-right font-semibold">{t({ ru: "Ср.", uz: "O'rt." })}</th>
              </tr>
            </thead>
            <tbody>
              {journal.rows.map((r) => (
                <tr key={r.name} className="border-t border-line">
                  <td className="whitespace-nowrap px-3 py-1.5 font-semibold">{r.name}</td>
                  {r.cells.map((c, i) => (
                    <td key={i} className="px-1 py-1.5 text-center">
                      {c ? <MarkBadge value={c.v} size="sm" control={c.control} /> : <span className="text-muted">·</span>}
                    </td>
                  ))}
                  <td className="px-3 py-1.5 text-right font-extrabold tabular-nums">{r.avg}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Themed>
      </div>
    </Frame>
  );
}

function ClassBoard({ rows, school, lang }: { rows: PreviewClassRow[]; school: PreviewSchool; lang: Lang }) {
  const t = (s: L) => tr(lang, s);
  return (
    <Frame url={`${school.slug}.${PRODUCT.rootDomain}/admin/reports`}>
      <div className="overflow-x-auto">
        <Themed theme={school.theme} className="min-w-[460px] p-4 sm:p-5">
          <div className="h-display text-[20px] sm:text-[22px]">
            {t({ ru: `Сводка по классам · ${school.quarter} четверть`, uz: `Sinflar bo'yicha xulosa · ${school.quarter}-chorak` })}
          </div>
          <table className="card mt-3 w-full text-[13px]">
            <thead>
              <tr className="text-[11.5px] text-muted">
                <th className="px-3 py-2 text-left font-semibold">{t({ ru: "Класс", uz: "Sinf" })}</th>
                <th className="px-2 py-2 text-right font-semibold">{t({ ru: "Учеников", uz: "O'quvchi" })}</th>
                <th className="px-2 py-2 text-right font-semibold">{t({ ru: "Ср. балл", uz: "O'rt. baho" })}</th>
                <th className="px-2 py-2 text-right font-semibold">{t({ ru: "Посещаемость", uz: "Davomat" })}</th>
                <th className="px-3 py-2 text-right font-semibold">{t({ ru: "В зоне риска", uz: "Xavf ostida" })}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t border-line">
                  <td className="px-3 py-2 font-bold">{r.name}</td>
                  <td className="px-2 py-2 text-right tabular-nums text-ink-2">{r.students}</td>
                  <td className="px-2 py-2 text-right font-bold tabular-nums">{r.avg}</td>
                  <td className="px-2 py-2 text-right tabular-nums text-ink-2">{r.attendance}</td>
                  <td className="px-3 py-2 text-right">
                    {r.atRisk ? <span className="chip bg-warn-soft text-warn">{r.atRisk}</span> : <span className="text-muted">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Themed>
      </div>
    </Frame>
  );
}
