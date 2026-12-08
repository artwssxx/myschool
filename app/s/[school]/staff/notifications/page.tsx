import type { Metadata } from "next";
import { Suspense } from "react";
import NotificationsView from "@/components/inbox/NotificationsView";
import { PageTitle } from "@/components/ui";
import { getLang, schoolCtx, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";
import { teacherNotifications } from "@/lib/staff/notify";

// Уведомления учителя: из данных школы и по его урокам (посещаемость, замены, контрольные).

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Уведомления", uz: "Bildirishnomalar" }) };
}

export default async function StaffNotifications({ params }: { params: SchoolParams }) {
  const { lang, base, data } = await schoolCtx(params);
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Уведомления", uz: "Bildirishnomalar" })}</PageTitle>
      <Suspense>
        <NotificationsView items={teacherNotifications(data)} hrefBase={base} />
      </Suspense>
    </>
  );
}
