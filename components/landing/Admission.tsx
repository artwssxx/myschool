import { I } from "@/components/icons";
import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { H2, Lead, Lesson, Mark, Mono, PenCheck, Themed } from "./kit";
import type { PreviewSchool } from "./preview-data";

// 4 урок. Поступление в вузы через UniHelper: план поступления — как список на тетрадном
// листе с бланком школы сверху; выполненное учитель отметил галочкой на полях.

const FEATURES: { title: L; text: L }[] = [
  {
    title: { ru: "Вузы и гранты за рубежом", uz: "Xorijdagi universitetlar va grantlar" },
    text: { ru: "Подбор программ по профилю ученика — с учётом стипендий", uz: "O'quvchi profiliga qarab dasturlar — stipendiyalarni hisobga olib" },
  },
  {
    title: { ru: "Пробные SAT и IELTS", uz: "SAT va IELTS sinovlari" },
    text: { ru: "Чтобы знать свой уровень до настоящего экзамена", uz: "Haqiqiy imtihondan oldin o'z darajangizni bilish uchun" },
  },
  {
    title: { ru: "Проверка эссе", uz: "Esse tekshiruvi" },
    text: { ru: "Разбор, что улучшить, и версии текста", uz: "Nimani yaxshilash kerakligi tahlili va matn versiyalari" },
  },
  {
    title: { ru: "Дорожная карта", uz: "Yo'l xaritasi" },
    text: { ru: "Что делать в каждом месяце до подачи заявлений", uz: "Hujjat topshirishgacha har oyda nima qilish kerak" },
  },
];

const PLAN: { month: L; text: L; done?: boolean; now?: boolean }[] = [
  { month: { ru: "Сентябрь", uz: "Sentabr" }, text: { ru: "Список вузов и грантов", uz: "Universitet va grantlar ro'yxati" }, done: true },
  { month: { ru: "Ноябрь", uz: "Noyabr" }, text: { ru: "Пробный SAT — 1310", uz: "SAT sinovi — 1310" }, done: true },
  { month: { ru: "Декабрь", uz: "Dekabr" }, text: { ru: "Эссе — на проверке", uz: "Esse — tekshiruvda" }, now: true },
  { month: { ru: "Январь", uz: "Yanvar" }, text: { ru: "Подача заявлений", uz: "Hujjat topshirish" } },
  { month: { ru: "Март", uz: "Mart" }, text: { ru: "Ответы вузов, выбор гранта", uz: "Universitet javoblari, grant tanlash" } },
];

export default function Admission({ lang, school }: { lang: Lang; school: PreviewSchool }) {
  const t = (s: L) => tr(lang, s);
  const host = PRODUCT.unihelperUrl.replace(/^https?:\/\//, "");
  return (
    <Lesson id="admission" lang={lang} bell={{ lesson: 4 }} topic={{ ru: "Поступление, 9–11 классы", uz: "Oliygohga kirish, 9–11-sinflar" }}>
      <div className="grid items-start gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,460px)] xl:gap-14">
        <div className="min-w-0">
          <H2 id="admission-h">{t({ ru: "Поступление в вузы — в разделе вашей школы", uz: "Oliygohga kirish — maktabingiz bo'limida" })}</H2>
          <Lead className="mt-5">
            {t({
              ru: "Консультант по поступлению стоит дорого, и он есть не у каждой семьи. Мы встраиваем в кабинет UniHelper — платформу для поступления в вузы. У каждого старшеклассника появляется свой план, а раздел выглядит как часть школы: её цвета, логотип и пометка «на платформе UniHelper».",
              uz: "Oliygohga kirish bo'yicha maslahatchi qimmat va har bir oilada ham yo'q. Biz kabinetga UniHelper — oliygohga kirish platformasini — joylaymiz. Har bir yuqori sinf o'quvchisida o'z rejasi paydo bo'ladi, bo'lim esa maktabning bir qismidek ko'rinadi: uning ranglari, logotipi va «UniHelper platformasida» belgisi.",
            })}
          </Lead>
          <dl className="mt-8 grid border-t border-[var(--rule-2)] sm:grid-cols-2 sm:gap-x-8">
            {FEATURES.map((f) => (
              <div key={f.title.ru} className="border-b border-[var(--rule)] py-3.5">
                <dt className="ms-serif text-[18px] font-bold leading-snug">{t(f.title)}</dt>
                <dd className="mt-1 text-[15px] leading-snug text-[var(--ink-2)]">{t(f.text)}</dd>
              </div>
            ))}
          </dl>
          <a href={PRODUCT.unihelperUrl} target="_blank" rel="noopener" className="ms-link mt-7 inline-flex min-h-11 items-center gap-1.5 text-[16px]">
            {t({ ru: `Подробнее о UniHelper — ${host}`, uz: `UniHelper haqida batafsil — ${host}` })}
            <I.External size={15} />
          </a>
        </div>

        {/* Лист тетради с бланком школы. */}
        <figure className="min-w-0 max-w-[560px]">
          <div className="ms-sheet overflow-hidden">
            <Themed theme={school.theme}>
              <div className="flex items-center justify-between gap-3 px-4 py-2.5" style={{ background: "var(--side-bg)", color: "var(--side-text)" }}>
                <div className="flex min-w-0 items-center gap-2.5">
                  <Mark theme={school.theme} size={26} />
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-bold leading-tight">{school.appName}</span>
                    <span className="block truncate text-[11.5px]" style={{ color: "var(--side-muted)" }}>
                      {t({ ru: "Поступление в вуз", uz: "Oliygohga kirish" })}
                    </span>
                  </span>
                </div>
                <span className="flex-none text-[11.5px] font-semibold" style={{ color: "var(--side-muted)" }}>
                  {t({ ru: "на платформе UniHelper", uz: "UniHelper platformasida" })}
                </span>
              </div>
            </Themed>
            <div className="ms-grid relative border-t border-[var(--rule-2)] px-4 pb-5 pt-4 [--cell-size:16px] sm:pl-[72px]">
              <div className="ms-margin hidden sm:block" style={{ left: 56 }} aria-hidden="true" />
              <div className="ms-serif text-[24px] leading-8 text-[var(--ink)]">{t({ ru: "Мой план поступления", uz: "Mening kirish rejam" })}</div>
              <div className="text-[14px] leading-8 text-[var(--ink-3)]">
                {school.student.full}, {school.student.className} {t({ ru: "класс", uz: "sinf" })}
              </div>
              <ol className="mt-2">
                {PLAN.map((p, i) => (
                  <li key={i} className="relative grid min-h-12 grid-cols-[88px_minmax(0,1fr)] items-center gap-3 border-b border-[var(--rule)] sm:grid-cols-[96px_minmax(0,1fr)]">
                    {p.done && (
                      <>
                        <PenCheck className="absolute -left-[50px] top-1/2 hidden h-6 w-7 -translate-y-1/2 sm:block" />
                        <span className="sr-only">{t({ ru: "выполнено:", uz: "bajarildi:" })}</span>
                      </>
                    )}
                    <Mono className="!text-[13px]">{t(p.month)}</Mono>
                    <span className={`text-[16.5px] font-medium ${p.done ? "text-[var(--pen)]" : p.now ? "text-[var(--pen)]" : "text-[var(--ink-3)]"}`}>
                      {t(p.text)}
                      {p.now && <span className="ms-mono ml-2 align-middle text-[11.5px] font-normal text-[var(--ink-3)]">{t({ ru: "сейчас", uz: "hozir" })}</span>}
                      {p.done && (
                        <span className="ml-2 align-middle text-[var(--red)] sm:hidden" aria-hidden="true">
                          <PenCheck className="inline h-4 w-5" />
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ol>
              <div className="mt-4 grid gap-1 text-[15px] leading-8 text-[var(--ink-2)]">
                <span>
                  {t({ ru: "Пробный IELTS:", uz: "IELTS sinovi:" })} <b className="font-semibold text-[var(--pen)]">6.5</b>
                  <span className="text-[var(--ink-3)]">{t({ ru: ", цель — 7.0", uz: ", maqsad — 7.0" })}</span>
                </span>
                <span>
                  {t({ ru: "Подобрано:", uz: "Tanlangan:" })} <b className="font-semibold text-[var(--pen)]">{t({ ru: "8 вузов, 3 гранта", uz: "8 ta universitet, 3 ta grant" })}</b>
                </span>
              </div>
            </div>
          </div>
          <figcaption className="mt-3 text-[13.5px] text-[var(--ink-3)]">
            {t({ ru: "Цвета и знак — школы, движок — UniHelper. Данные демо.", uz: "Ranglar va belgi — maktabniki, dvigatel — UniHelper. Demo ma'lumotlar." })}
          </figcaption>
        </figure>
      </div>
    </Lesson>
  );
}
