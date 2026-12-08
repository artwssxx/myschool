import type { Metadata } from "next";
import { Suspense } from "react";
import NotificationsView from "@/components/inbox/NotificationsView";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Уведомления", uz: "Bildirishnomalar" }) };
}

// Уведомления родителя: оценки, пропуски, справки, объявления школы.
export default async function ParentNotifications({ params }: { params: SchoolParams }) {
  const { lang, base, data } = await schoolCtx(params);
  const items = data.notifications.filter((n) => n.to === data.parent.id);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Уведомления", uz: "Bildirishnomalar" })}</PageTitle>
      <Suspense>
        <NotificationsView items={items} hrefBase={base} />
      </Suspense>
    </>
  );
}
