import { I } from "@/components/icons";
import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { Container, Eyebrow, H2, Lead } from "./kit";
import type { PreviewSchool } from "./preview-data";
import ThemeSwitcher from "./ThemeSwitcher";

// Главная идея продукта: один код — у каждой школы свой облик. Живое переключение демо-школ.

export default function Themes({ lang, schools }: { lang: Lang; schools: PreviewSchool[] }) {
  const t = (s: L) => tr(lang, s);
  return (
    <section id="themes" className="scroll-mt-20 border-y border-line bg-bg-2 py-20 sm:py-28">
      <Container>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:items-end lg:gap-16">
          <div>
            <Eyebrow>{t({ ru: "Дизайн школы", uz: "Maktab dizayni" })}</Eyebrow>
            <H2 className="mt-4">{t({ ru: "Один код — у каждой школы свой облик", uz: "Bitta kod — har bir maktabning o'z qiyofasi" })}</H2>
          </div>
          <Lead>
            {t({
              ru: "Государственные системы выглядят одинаково для всех школ — бренд школы в них пропадает. В my.school у каждой школы свои цвета, шрифты, логотип и характер. Выберите школу — кабинет перекрасится.",
              uz: "Davlat tizimlari barcha maktablar uchun bir xil ko'rinadi — maktab brendi ularda yo'qoladi. my.school'da har bir maktabning o'z ranglari, shriftlari, logotipi va xarakteri bor. Maktabni tanlang — kabinet qayta bo'yaladi.",
            })}
          </Lead>
        </div>

        <div className="mt-10 sm:mt-12">
          <ThemeSwitcher lang={lang} schools={schools} rootDomain={PRODUCT.rootDomain} />
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <div className="flex items-start gap-4 rounded-card border border-line bg-surface p-5 sm:p-6">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-chip bg-pri-soft text-pri-text">
              <I.Palette size={19} />
            </span>
            <div>
              <h3 className="h-display text-[18px] sm:text-[19px]">{t({ ru: "Новый дизайн — 10 полей и один день", uz: "Yangi dizayn — 10 ta maydon va bir kun" })}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
                {t({
                  ru: "Цвета, шрифты, скругления, характер и логотип — это настройка, а не отдельная разработка и не админка. Контраст текста движок подбирает сам — в светлой и тёмной теме.",
                  uz: "Ranglar, shriftlar, yumaloqliklar, xarakter va logotip — bu alohida dasturlash ham, admin panel ham emas, oddiy sozlama. Matn kontrastini dvigatel o'zi tanlaydi — yorug' va qorong'i mavzuda.",
                })}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4 rounded-card border border-line bg-surface p-5 sm:p-6">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-chip bg-acc-soft text-acc-text">
              <I.Star size={19} />
            </span>
            <div>
              <h3 className="h-display text-[18px] sm:text-[19px]">{t({ ru: "Частным школам это видно сразу", uz: "Xususiy maktablar buni darhol sezadi" })}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
                {t({
                  ru: "Семьи выбирают школу и сравнивают. Современный цифровой кампус в фирменном стиле показывает уровень школы ещё до первого урока.",
                  uz: "Oilalar maktab tanlab, solishtiradi. Firma uslubidagi zamonaviy raqamli kampus maktab darajasini birinchi darsdan oldinoq ko'rsatadi.",
                })}
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
