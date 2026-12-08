import Link from "next/link";
import { I } from "@/components/icons";
import { PRODUCT } from "@/lib/brand";
import { tr, type L, type Lang } from "@/lib/i18n";
import { Container, Eyebrow, Mark } from "./kit";
import { PhoneMock } from "./mocks";
import type { PreviewSchool } from "./preview-data";

const GIRIH = "M28 4l7 17 17 7-17 7-7 17-7-17-17-7 17-7z";

/** Стрельчатая арка-портал (пештак) с узором гирих — фон для телефонов. */
function Portal({ className = "" }: { className?: string }) {
  const arch = "M0 620 V300 A420 420 0 0 1 260 0 A420 420 0 0 1 520 300 V620 Z";
  const inner = "M34 620 V310 A386 386 0 0 1 260 44 A386 386 0 0 1 486 310 V620";
  return (
    <svg viewBox="0 0 520 620" className={className} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <defs>
        <pattern id="ms-girih" width="56" height="56" patternUnits="userSpaceOnUse">
          <g fill="none" strokeWidth="1.3" className="stroke-acc">
            <path d={GIRIH} />
            <circle cx="28" cy="28" r="6" />
            <path d="M0 0l14 14M56 0L42 14M0 56l14-14M56 56L42 42" />
          </g>
        </pattern>
      </defs>
      <path d={arch} className="fill-pri" />
      <path d={arch} fill="url(#ms-girih)" opacity="0.42" />
      <path d={inner} fill="none" strokeWidth="3" className="stroke-acc" />
    </svg>
  );
}

export default function Hero({ lang, previews }: { lang: Lang; previews: PreviewSchool[] }) {
  const t = (s: L) => tr(lang, s);
  const [a, b, c] = previews;
  const demo = previews[0]?.slug ?? "chinor";
  return (
    <section id="top" className="relative overflow-hidden">
      <Container className="grid items-center gap-12 pb-16 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-10 lg:pb-24 lg:pt-16">
        <div className="min-w-0">
          <Eyebrow>{t({ ru: "Для школ Ташкента", uz: "Toshkent maktablari uchun" })}</Eyebrow>
          <h1 className="h-display mt-5 text-balance text-[35px] leading-[1.06] sm:text-[50px] xl:text-[58px]">
            {t({ ru: "Цифровая школа ", uz: "Raqamli maktab — " })}
            <span
              className="[box-decoration-break:clone] [-webkit-box-decoration-break:clone]"
              style={{
                backgroundImage:
                  "linear-gradient(transparent 66%, color-mix(in srgb, var(--acc) 55%, transparent) 66%, color-mix(in srgb, var(--acc) 55%, transparent) 90%, transparent 90%)",
              }}
            >
              {t({ ru: "в стиле вашей школы", uz: "maktabingiz uslubida" })}
            </span>
          </h1>
          <p className="mt-6 max-w-[580px] text-pretty text-[17px] leading-relaxed text-ink-2 sm:text-[19px]">
            {t({
              ru: "Кабинет ученика, журнал учителя, страница для родителей и поступление в вузы — на одной платформе. В цветах, шрифтах и с логотипом вашей школы, на её собственном адресе.",
              uz: "O'quvchi kabineti, o'qituvchi jurnali, ota-onalar uchun sahifa va oliygohga kirish — bitta platformada. Maktabingiz ranglari, shriftlari va logotipi bilan, o'z manzilida.",
            })}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#contact" className="btn btn-pri min-h-[52px] px-6 text-[16px]">
              {t({ ru: "Подключить школу", uz: "Maktabni ulash" })}
              <I.ArrowRight size={18} />
            </a>
            <Link href={`/s/${demo}/app`} className="btn btn-sec min-h-[52px] px-6 text-[16px]">
              {t({ ru: "Посмотреть демо", uz: "Demoni ko'rish" })}
            </Link>
          </div>
          <ul className="mt-9 grid gap-3 text-[15px] text-ink-2">
            {[
              { ru: "Пилот для первых школ — бесплатно", uz: "Birinchi maktablar uchun pilot — bepul" },
              {
                ru: "Построено по опыту платформы, которой уже каждый день пользуется лицей в Ташкенте",
                uz: "Toshkentdagi litsey har kuni foydalanayotgan platforma tajribasi asosida qurilgan",
              },
              { ru: `Свой адрес: школа.${PRODUCT.rootDomain} или домен школы`, uz: `O'z manzili: maktab.${PRODUCT.rootDomain} yoki maktab domeni` },
            ].map((s, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-px flex-none text-pri-text">
                  <I.CheckCircle size={19} />
                </span>
                <span>{t(s)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0">
          <figure
            role="img"
            className="relative mx-auto h-[600px] w-full max-w-[580px] sm:h-[640px]"
            aria-label={t({ ru: "Один и тот же кабинет ученика в трёх демо-школах", uz: "Bitta o'quvchi kabineti uchta demo maktabda" })}
          >
            <Portal className="absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2" />
            {b && (
              <div className="absolute left-1/2 top-[150px] z-10 -translate-x-[calc(50%+104px)] -rotate-[8deg] scale-[.84] sm:top-[140px] sm:-translate-x-[calc(50%+158px)]">
                <PhoneMock p={b} lang={lang} />
              </div>
            )}
            {c && (
              <div className="absolute left-1/2 top-[150px] z-10 -translate-x-[calc(50%-104px)] rotate-[8deg] scale-[.84] sm:top-[140px] sm:-translate-x-[calc(50%-158px)]">
                <PhoneMock p={c} lang={lang} />
              </div>
            )}
            {a && (
              <div className="absolute left-1/2 top-[92px] z-20 -translate-x-1/2 sm:top-[100px]">
                <PhoneMock p={a} lang={lang} />
              </div>
            )}
          </figure>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13px] font-semibold text-muted">
            {previews.map((p) => (
              <span key={p.slug} className="flex items-center gap-1.5">
                <Mark theme={p.theme} size={20} />
                <span>
                  {p.slug}
                  <span className="hidden sm:inline">.{PRODUCT.rootDomain}</span>
                </span>
              </span>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
