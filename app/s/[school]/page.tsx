import Link from "next/link";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export default async function SchoolHome({ params }: { params: SchoolParams }) {
  const { school, lang, base } = await schoolCtx(params);
  return (
    <main className="p-8">
      <h1 className="h-display text-4xl">{tr(lang, school.name)}</h1>
      <Link className="btn btn-pri mt-6" href={`${base}/app`}>my</Link>
    </main>
  );
}
