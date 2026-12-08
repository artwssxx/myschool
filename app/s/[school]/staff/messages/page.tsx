import type { Metadata } from "next";
import { Suspense } from "react";
import Mailbox, { type MailContact } from "@/components/inbox/Mailbox";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { STAFF_ROLE_LABEL } from "@/lib/data/directory";
import { tr } from "@/lib/i18n";
import { fullName } from "@/lib/staff/format";
import { teacherMessages } from "@/lib/staff/notify";
import { meId } from "@/lib/staff/schedule";

// Почта учителя: письма, где он отправитель или получатель. Контакты — ученики и родитель класса,
// коллеги. ?compose=1&to=<id> открывает новое письмо (так ведут ссылки «Написать» из кабинета).

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Почта", uz: "Pochta" }) };
}

export default async function StaffMessages({ params }: { params: SchoolParams }) {
  const { lang, data } = await schoolCtx(params);
  const me = meId(data);
  const myName = data.staff.find((s) => s.id === me)?.name ?? "";
  const mine = teacherMessages(data, lang, me);
  const cls = tr(lang, data.classGroup.name);
  const child = data.classGroup.students.find((s) => data.parent.childIds.includes(s.id));
  const contacts: MailContact[] = [
    { id: data.parent.id, name: data.parent.name, sub: tr(lang, { ru: `Родитель · ${child ? fullName(child) : cls}`, uz: `Ota-ona · ${child ? fullName(child) : cls}` }) },
    ...data.classGroup.students.map((s) => ({ id: s.id, name: fullName(s), sub: tr(lang, { ru: `Ученик · ${cls}`, uz: `O'quvchi · ${cls}` }) })),
    ...data.staff.filter((s) => s.id !== me).map((s) => ({ id: s.id, name: s.name, sub: s.roles.map((r) => tr(lang, STAFF_ROLE_LABEL[r])).join(", ") })),
  ];
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Почта", uz: "Pochta" })}</PageTitle>
      <Suspense>
        <Mailbox messages={mine} me={{ id: me, name: myName, role: "curator" }} contacts={contacts} />
      </Suspense>
    </>
  );
}
