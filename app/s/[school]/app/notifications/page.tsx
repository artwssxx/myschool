import type { Metadata } from "next";
import { Suspense } from "react";
import NotificationsView from "@/components/inbox/NotificationsView";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Уведомления", uz: "Bildirishnomalar" }) };
}

export default async function NotificationsPage({ params }: { params: SchoolParams }) {
  const { lang, base, data } = await schoolCtx(params);
  const items = data.notifications.filter((n) => n.to === data.me.id);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Уведомления", uz: "Bildirishnomalar" })}</PageTitle>
      <Suspense>
        <NotificationsView items={items} hrefBase={base} />
      </Suspense>
    </>
  );
}
