import type { Metadata } from "next";
import Link from "next/link";
import { I } from "@/components/icons";
import ImportWizard from "@/components/admin/ImportWizard";
import { PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { tr, type L } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Импорт учеников", uz: "O'quvchilar importi" }) };
}

export default async function AdminStudentsImport({ params }: { params: SchoolParams }) {
  const { lang, ad, root } = await adminCtx(params);
  const t = (s: L) => tr(lang, s);
  const existing = ad.students.map((s) => ({ id: s.id, firstName: s.firstName, lastName: s.lastName, classId: s.classId, parentPhone: s.parentPhone }));
  const classes = ad.classes.map((c) => ({ id: c.id, name: c.name }));
  // В примере — один уже учащийся ученик, который «переводится» в соседний класс.
  const s0 = ad.students[0];
  const other = ad.classes.find((c) => c.grade === ad.classes.find((x) => x.id === s0.classId)?.grade && c.id !== s0.classId);
  const sampleMove = other ? { lastName: s0.lastName, firstName: s0.firstName, moveTo: tr(lang, other.name) } : null;
  return (
    <>
      <Link href={`${root}/students`} className="mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-muted hover:text-ink">
        <I.ChevronLeft size={17} />
        {t({ ru: "Ученики", uz: "O'quvchilar" })}
      </Link>
      <PageTitle>{t({ ru: "Импорт учеников из CSV", uz: "CSV dan o'quvchilar importi" })}</PageTitle>
      <ImportWizard existing={existing} classes={classes} root={root} sampleMove={sampleMove} />
    </>
  );
}
