import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { H2, Lead, Lesson } from "./kit";
import type { PreviewSchool } from "./preview-data";
import ThemeSwitcher from "./ThemeSwitcher";

// 2 урок. Главная идея продукта: один код — у каждой школы свой облик.

const NOTES: { title: L; text: L }[] = [
  {
    title: { ru: "Новый дизайн — 10 полей и один день", uz: "Yangi dizayn — 10 ta maydon va bir kun" },
    text: {
      ru: "Цвета, шрифты, скругления, характер и знак — это настройка, а не отдельная разработка. Контраст текста движок подбирает сам — в светлой и тёмной теме.",
      uz: "Ranglar, shriftlar, burchaklar, xarakter va belgi — alohida dasturlash emas, oddiy sozlama. Matn kontrastini dvigatel o'zi tanlaydi — yorug' va qorong'i mavzuda.",
    },
  },
  {
    title: { ru: "Частным школам это видно сразу", uz: "Xususiy maktablar buni darhol sezadi" },
    text: {
      ru: "Семьи выбирают школу и сравнивают. Цифровой кампус в фирменном стиле показывает уровень школы ещё до первого урока.",
      uz: "Oilalar maktab tanlab, solishtiradi. Firma uslubidagi raqamli kampus maktab darajasini birinchi darsdan oldinoq ko'rsatadi.",
    },
  },
];

export default function Themes({ lang, schools }: { lang: Lang; schools: PreviewSchool[] }) {
  const t = (s: L) => tr(lang, s);
  return (
    <Lesson id="themes" lang={lang} bell={{ lesson: 2 }} topic={{ ru: "Дизайн школы", uz: "Maktab dizayni" }}>
      <H2 id="themes-h" className="max-w-[760px]">
        {t({ ru: "Одна платформа — у каждой школы свой облик", uz: "Bitta platforma — har bir maktabning o'z qiyofasi" })}
      </H2>
      <Lead className="mt-5 max-w-[680px]">
        {t({
          ru: "Государственные системы выглядят одинаково для всех школ — бренд школы в них пропадает. В my.school у каждой школы свои цвета, шрифты, знак и характер. Выберите образец — кабинет перекрасится.",
          uz: "Davlat tizimlari barcha maktablar uchun bir xil ko'rinadi — maktab brendi ularda yo'qoladi. my.school'da har bir maktabning o'z ranglari, shriftlari, belgisi va xarakteri bor. Namunani tanlang — kabinet qayta bo'yaladi.",
        })}
      </Lead>

      <div className="mt-10 sm:mt-12">
        <ThemeSwitcher lang={lang} schools={schools} rootDomain={PRODUCT.rootDomain} />
      </div>

      <div className="mt-14 grid gap-8 border-t border-[var(--rule-2)] pt-8 md:grid-cols-2 md:gap-12">
        {NOTES.map((n) => (
          <div key={n.title.ru}>
            <h3 className="ms-serif text-[21px] font-bold leading-snug">{t(n.title)}</h3>
            <p className="mt-2 text-[16px] leading-relaxed text-[var(--ink-2)]">{t(n.text)}</p>
          </div>
        ))}
      </div>
    </Lesson>
  );
}
