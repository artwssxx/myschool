import { I } from "@/components/icons";
import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { BrowserFrame, Container, Eyebrow, H2, Lead } from "./kit";
import { AdmissionMock } from "./mocks";
import type { PreviewSchool } from "./preview-data";

// Поступление в вузы через UniHelper — раздел выглядит как часть школы.

type Icon = (p: { size?: number }) => React.ReactNode;

const FEATURES: { icon: Icon; title: L; text: L }[] = [
  {
    icon: I.Globe,
    title: { ru: "Вузы и гранты за рубежом", uz: "Xorijdagi universitetlar va grantlar" },
    text: { ru: "Подбор программ по профилю ученика — с учётом стипендий", uz: "O'quvchi profiliga qarab dasturlar — stipendiyalarni hisobga olib" },
  },
  {
    icon: I.Trophy,
    title: { ru: "Пробные SAT и IELTS", uz: "SAT va IELTS sinovlari" },
    text: { ru: "Чтобы знать свой уровень до настоящего экзамена", uz: "Haqiqiy imtihondan oldin o'z darajangizni bilish uchun" },
  },
  {
    icon: I.Pencil,
    title: { ru: "Проверка эссе", uz: "Esse tekshiruvi" },
    text: { ru: "Разбор, что улучшить, и версии текста", uz: "Nimani yaxshilash kerakligi tahlili va matn versiyalari" },
  },
  {
    icon: I.Calendar,
    title: { ru: "Дорожная карта", uz: "Yo'l xaritasi" },
    text: { ru: "Что делать в каждом месяце до подачи заявлений", uz: "Hujjat topshirishgacha har oyda nima qilish kerak" },
  },
];

export default function Admission({ lang, school }: { lang: Lang; school: PreviewSchool }) {
  const t = (s: L) => tr(lang, s);
  const host = PRODUCT.unihelperUrl.replace(/^https?:\/\//, "");
  return (
    <section id="admission" className="scroll-mt-20 bg-bg-2 py-20 sm:py-28">
      <Container className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
        <div className="min-w-0">
          <Eyebrow>{t({ ru: "Для 9–11 классов", uz: "9–11-sinflar uchun" })}</Eyebrow>
          <H2 className="mt-4">{t({ ru: "Поступление в вузы — в разделе вашей школы", uz: "Oliygohga kirish — maktabingiz bo'limida" })}</H2>
          <Lead className="mt-5">
            {t({
              ru: "Консультант по поступлению стоит дорого, и он есть не у каждой семьи. Мы встраиваем в кабинет UniHelper — платформу для поступления в вузы. У каждого старшеклассника появляется свой план, а раздел выглядит как часть школы: её цвета, логотип и пометка «на платформе UniHelper».",
              uz: "Oliygohga kirish bo'yicha maslahatchi qimmat va har bir oilada ham yo'q. Biz kabinetga UniHelper — oliygohga kirish platformasini — joylaymiz. Har bir yuqori sinf o'quvchisida o'z rejasi paydo bo'ladi, bo'lim esa maktabning bir qismidek ko'rinadi: uning ranglari, logotipi va «UniHelper platformasida» belgisi.",
            })}
          </Lead>
          <ul className="mt-8 grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.title.ru} className="flex gap-3">
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-chip bg-surface text-pri-text">
                  <f.icon size={19} />
                </span>
                <div className="min-w-0">
                  <div className="text-[15.5px] font-extrabold leading-snug">{t(f.title)}</div>
                  <div className="mt-0.5 text-[14px] leading-snug text-ink-2">{t(f.text)}</div>
                </div>
              </li>
            ))}
          </ul>
          <a href={PRODUCT.unihelperUrl} target="_blank" rel="noopener" className="btn btn-sec mt-9">
            {t({ ru: `Подробнее о UniHelper — ${host}`, uz: `UniHelper haqida batafsil — ${host}` })}
            <I.External size={16} />
          </a>
        </div>

        <div className="min-w-0">
          <BrowserFrame
            url={
              <>
                <b className="font-bold text-ink-2">{school.slug}</b>.{PRODUCT.rootDomain}/app/admission
              </>
            }
          >
            <AdmissionMock p={school} lang={lang} />
          </BrowserFrame>
          <p className="mt-4 flex items-center gap-2 text-[13.5px] text-ink-2">
            <I.Palette size={16} />
            {t({ ru: "Цвета и логотип — школы, движок — UniHelper", uz: "Ranglar va logotip — maktabniki, dvigatel — UniHelper" })}
          </p>
        </div>
      </Container>
    </section>
  );
}
