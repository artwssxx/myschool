import { PageTitle } from "@/components/ui";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { fmtDayLong, tr } from "@/lib/i18n";

export default async function Today({ params }: { params: SchoolParams }) {
  const { lang, data } = await schoolCtx(params);
  return (
    <>
      <PageTitle>{tr(lang, { ru: `Здравствуйте, ${data.me.firstName}`, uz: `Salom, ${data.me.firstName}` })}</PageTitle>
      <p className="text-muted">{fmtDayLong(lang, data.today)}</p>
    </>
  );
}
