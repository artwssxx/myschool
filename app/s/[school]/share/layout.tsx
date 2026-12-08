import PublicHeader from "@/components/pwa/PublicHeader";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";

// Публичные страницы, которыми делятся ученики (колода карточек по ссылке). Без входа.
export default async function ShareLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { school, lang, base } = await schoolCtx(params);
  return (
    <>
      <PublicHeader school={school} lang={lang} base={base} />
      <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6">{children}</main>
    </>
  );
}
