import { I } from "@/components/icons";
import { MarkBadge } from "@/components/ui";
import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { Container, Eyebrow, H2, Lead, Mark, Themed } from "./kit";
import type { PreviewJournal, PreviewSchool } from "./preview-data";

// Модули платформы — «бенто» разного размера, у крупных плиток — живые фрагменты интерфейса.

type Icon = (p: { size?: number }) => React.ReactNode;

function Tile({
  icon: Ico,
  title,
  text,
  className = "",
  children,
  badge,
}: {
  icon: Icon;
  title: string;
  text: string;
  className?: string;
  children?: React.ReactNode;
  badge?: string;
}) {
  return (
    <article className={`card flex min-w-0 flex-col gap-4 p-5 sm:p-6 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-chip bg-pri-soft text-pri-text">
          <Ico size={21} />
        </span>
        {badge && <span className="chip bg-acc-soft text-acc-text">{badge}</span>}
      </div>
      <div>
        <h3 className="h-display text-[19px] sm:text-[20px]">{title}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{text}</p>
      </div>
      {children}
    </article>
  );
}

export default function Modules({ lang, school, journal }: { lang: Lang; school: PreviewSchool; journal: PreviewJournal }) {
  const t = (s: L) => tr(lang, s);
  return (
    <section id="modules" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:items-end lg:gap-16">
          <div>
            <Eyebrow>{t({ ru: "Возможности", uz: "Imkoniyatlar" })}</Eyebrow>
            <H2 className="mt-4">{t({ ru: "Всё, что нужно школе каждый день", uz: "Maktabga har kuni kerak bo'lgan hamma narsa" })}</H2>
          </div>
          <Lead>
            {t({
              ru: "Модули включаются под школу: начальной не нужен раздел поступления, лицею — нужен. Работает в браузере телефона и компьютера, ничего устанавливать не надо.",
              uz: "Modullar maktabga moslab yoqiladi: boshlang'ich maktabga oliygohga kirish bo'limi kerak emas, litseyga esa kerak. Telefon va kompyuter brauzerida ishlaydi, hech narsa o'rnatish shart emas.",
            })}
          </Lead>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Кабинет ученика */}
          <Tile
            icon={I.Home}
            className="sm:col-span-2"
            title={t({ ru: "Кабинет ученика", uz: "O'quvchi kabineti" })}
            text={t({
              ru: "Сегодня, расписание, оценки по четвертям, домашние задания и посещаемость. Средний балл и четвертная считаются сами — контрольные весят вдвое.",
              uz: "Bugun, dars jadvali, chorak baholari, uy vazifalari va davomat. O'rtacha va chorak bahosi o'zi hisoblanadi — nazorat ishlari ikki baravar og'ir.",
            })}
          >
            <div className="mt-auto rounded-card border border-line bg-bg p-3 sm:p-4">
              <div className="mb-2 flex items-center justify-between text-[12.5px] font-bold text-muted">
                <span>{t({ ru: `Оценки · ${school.quarter} четверть`, uz: `Baholar · ${school.quarter}-chorak` })}</span>
                <span className="hidden sm:inline">{t({ ru: "средний / четвертная", uz: "o'rtacha / chorak" })}</span>
              </div>
              <ul>
                {school.subjects.slice(0, 4).map((s, i) => (
                  <li key={s.subject} className={`flex items-center gap-2.5 py-2 ${i ? "border-t border-line" : ""}`}>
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
            </div>
          </Tile>

          {/* Родители */}
          <Tile
            icon={I.Users}
            title={t({ ru: "Родителям", uz: "Ota-onalar uchun" })}
            text={t({
              ru: "Оценки, домашка и посещаемость своего ребёнка — без вопросов в общем чате и без звонков классному руководителю.",
              uz: "Farzandining baholari, uy vazifalari va davomati — umumiy chatda so'ramasdan va sinf rahbariga qo'ng'iroq qilmasdan.",
            })}
          >
            <ul className="mt-auto flex flex-col gap-2">
              {[
                { icon: I.Chart, text: t({ ru: `${school.student.first}: новая оценка — 5`, uz: `${school.student.first}: yangi baho — 5` }) },
                { icon: I.Pencil, text: t({ ru: "Домашка на завтра: 3 задания", uz: "Ertaga uchun: 3 ta vazifa" }) },
                { icon: I.CheckCircle, text: t({ ru: "Пропусков на этой неделе нет", uz: "Bu hafta dars qoldirilmagan" }) },
              ].map((n, i) => (
                <li key={i} className="flex items-center gap-2.5 rounded-field bg-surface-2 px-3 py-2.5 text-[13.5px] font-semibold">
                  <span className="text-pri-text">
                    <n.icon size={16} />
                  </span>
                  <span className="min-w-0 truncate">{n.text}</span>
                </li>
              ))}
            </ul>
          </Tile>

          {/* ИИ-помощник */}
          <Tile
            icon={I.Sparkles}
            title={t({ ru: "ИИ-помощник", uz: "AI yordamchi" })}
            text={t({
              ru: "Объясняет тему простыми словами и подсказывает ход решения — чтобы ученик понял, а не списал.",
              uz: "Mavzuni oddiy so'zlar bilan tushuntiradi va yechim yo'lini ko'rsatadi — o'quvchi ko'chirmasin, tushunsin.",
            })}
          >
            <div className="mt-auto flex flex-col gap-2 text-[13.5px] leading-snug">
              <div className="ml-auto max-w-[85%] rounded-card rounded-br-[4px] bg-pri px-3 py-2 font-semibold text-pri-ink">
                {t({ ru: "Не понимаю теорему Виета", uz: "Viyet teoremasini tushunmayapman" })}
              </div>
              <div className="max-w-[90%] rounded-card rounded-bl-[4px] bg-surface-2 px-3 py-2">
                {t({
                  ru: "Давай на примере: x² − 5x + 6 = 0. Какие два числа в сумме дают 5, а в произведении 6?",
                  uz: "Keling, misolda: x² − 5x + 6 = 0. Qaysi ikki sonning yig'indisi 5, ko'paytmasi esa 6?",
                })}
              </div>
            </div>
          </Tile>

          {/* Журнал учителя */}
          <Tile
            icon={I.Table}
            className="sm:col-span-2"
            title={t({ ru: "Журнал учителя", uz: "O'qituvchi jurnali" })}
            text={t({
              ru: "Оценки и отметки о посещаемости в пару касаний — с телефона прямо на уроке. Ученик и родители видят их сразу.",
              uz: "Baho va davomat belgilari bir necha bosishda — darsda to'g'ridan-to'g'ri telefondan. O'quvchi va ota-onalar ularni darhol ko'radi.",
            })}
          >
            <div className="mt-auto overflow-x-auto rounded-card border border-line bg-bg">
              <table className="w-full min-w-[440px] text-[13px]">
                <caption className="border-b border-line px-3 py-2 text-left text-[12.5px] font-bold text-muted">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: journal.color }} aria-hidden="true" />
                    {journal.subject} · {journal.className}
                  </span>
                </caption>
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
            </div>
          </Tile>

          {/* Публичная страница */}
          <Tile
            icon={I.Globe}
            title={t({ ru: "Сайт школы", uz: "Maktab sayti" })}
            text={t({
              ru: `О школе, новости, контакты и поступление — на адресе школа.${PRODUCT.rootDomain} или на вашем домене.`,
              uz: `Maktab haqida, yangiliklar, aloqa va qabul — maktab.${PRODUCT.rootDomain} manzilida yoki o'z domeningizda.`,
            })}
          >
            <div className="mt-auto overflow-hidden rounded-card border border-line">
              <div className="flex items-center gap-1.5 border-b border-line bg-surface-2 px-3 py-1.5 text-[11.5px] text-muted">
                <I.Lock size={11} />
                {school.slug}.{PRODUCT.rootDomain}
              </div>
              <Themed theme={school.theme} className="relative overflow-hidden">
                <div className="flex items-center gap-2.5 px-4 py-4" style={{ background: "var(--side-bg)", color: "var(--side-text)" }}>
                  <Mark theme={school.theme} size={30} />
                  <div className="min-w-0">
                    <div className="h-display truncate text-[15px]">{school.name}</div>
                    <div className="truncate text-[11px]" style={{ color: "var(--side-muted)" }}>
                      {t({ ru: "Новости · О школе · Поступление", uz: "Yangiliklar · Maktab haqida · Qabul" })}
                    </div>
                  </div>
                </div>
              </Themed>
            </div>
          </Tile>

          <Tile
            icon={I.Library}
            title={t({ ru: "Библиотека", uz: "Kutubxona" })}
            text={t({
              ru: "Каталог школьной библиотеки: что есть на полке, что взято и когда вернуть.",
              uz: "Maktab kutubxonasi katalogi: javonda nima bor, nima olingan va qachon qaytarish kerak.",
            })}
          >
            <ul className="mt-auto flex flex-col gap-2">
              {school.books.map((b) => (
                <li key={b.title} className="flex items-center gap-3 rounded-field bg-surface-2 p-2.5">
                  <span
                    className="h-10 w-7 flex-none rounded-[3px] shadow-[inset_-3px_0_0_color-mix(in_srgb,var(--text)_22%,transparent)]"
                    style={{ background: b.cover }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-bold">{b.title}</span>
                    <span className="block truncate text-[12px] text-muted">{b.author}</span>
                  </span>
                  {b.due ? (
                    <span className="chip flex-none bg-acc-soft text-ink">{t({ ru: `до ${b.due}`, uz: `${b.due} gacha` })}</span>
                  ) : (
                    <span className={`chip flex-none ${b.available ? "bg-good-soft text-good" : "bg-surface text-muted"}`}>
                      {b.available ? t({ ru: "есть", uz: "bor" }) : t({ ru: "нет", uz: "yo'q" })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </Tile>

          <Tile
            icon={I.News}
            title={t({ ru: "Новости школы", uz: "Maktab yangiliklari" })}
            text={t({
              ru: "Объявления, события и родительские собрания — важное закреплено сверху и не тонет в чате.",
              uz: "E'lonlar, tadbirlar va ota-onalar yig'ilishlari — muhimi tepada qadab qo'yiladi va chatda yo'qolmaydi.",
            })}
          >
            {school.news[0] && (
              <div className="mt-auto rounded-field border-l-[3px] border-acc bg-surface-2 p-3">
                <div className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wide text-ink-2">
                  <span className="text-acc-text">
                    <I.Pin size={13} />
                  </span>
                  {school.news[0].pinned ? t({ ru: "Закреплено", uz: "Qadalgan" }) : school.news[0].date}
                </div>
                <div className="mt-1 text-[14px] font-bold leading-snug">{school.news[0].title}</div>
              </div>
            )}
          </Tile>

          {/* Telegram — тёмная полоса */}
          <article className="flex min-w-0 flex-col gap-4 rounded-card bg-ink p-5 text-bg sm:col-span-2 sm:flex-row sm:items-center sm:gap-6 sm:p-6 lg:col-span-3">
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-chip bg-bg/10 text-acc">
              <I.Send size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="h-display text-[19px] sm:text-[20px]">{t({ ru: "Мини-приложение в Telegram", uz: "Telegram mini-ilovasi" })}</h3>
                <span className="chip bg-acc text-acc-ink">{t({ ru: "Скоро", uz: "Tez kunda" })}</span>
              </div>
              <p className="mt-1.5 text-[15px] leading-relaxed text-bg/75">
                {t({
                  ru: "Кабинет откроется прямо в Telegram — там, где родители и ученики и так проводят день. Тот же дизайн школы, тот же вход.",
                  uz: "Kabinet to'g'ridan-to'g'ri Telegramda ochiladi — ota-onalar va o'quvchilar baribir kun bo'yi o'sha yerda. Maktabning o'sha dizayni, o'sha kirish.",
                })}
              </p>
            </div>
          </article>
        </div>
      </Container>
    </section>
  );
}
