import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Mailbox from "@/components/inbox/Mailbox";
import { parentContacts } from "@/components/parent/contacts";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { STAFF_ROLE_LABEL } from "@/lib/data/directory";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Почта", uz: "Pochta" }) };
}

// Почта родителя: классный руководитель, учителя класса, администрация. ?compose=1&to=<id> — новое письмо.
export default async function ParentMessages({ params }: { params: SchoolParams }) {
  const { school, lang, data } = await schoolCtx(params);
  if (!school.modules.includes("messages")) notFound();
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Почта", uz: "Pochta" })}</PageTitle>
      <Suspense>
        <Mailbox messages={data.messages} me={{ id: data.parent.id, name: data.parent.name, role: "parent" }} contacts={parentContacts(data, lang, STAFF_ROLE_LABEL)} />
      </Suspense>
    </>
  );
}
