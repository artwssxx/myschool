import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Mailbox from "@/components/inbox/Mailbox";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { STAFF_ROLE_LABEL } from "@/lib/data/directory";
import { tr } from "@/lib/i18n";
import { studentContacts } from "@/components/student/contacts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Почта", uz: "Pochta" }) };
}

export default async function MessagesPage({ params }: { params: SchoolParams }) {
  const { school, lang, data } = await schoolCtx(params);
  if (!school.modules.includes("messages")) notFound();
  const contacts = studentContacts(data, lang, STAFF_ROLE_LABEL);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Почта", uz: "Pochta" })}</PageTitle>
      <Suspense>
        <Mailbox messages={data.messages} me={{ id: data.me.id, name: `${data.me.firstName} ${data.me.lastName}`, role: "student" }} contacts={contacts} />
      </Suspense>
    </>
  );
}
