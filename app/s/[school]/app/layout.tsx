import Shell from "@/components/app/Shell";
import NotificationBell from "@/components/inbox/NotificationBell";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";

// Кабинет ученика. Пока вход демо: кабинет открыт от лица демо-ученика школы.
export default async function StudentLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { data, base } = await schoolCtx(params);
  const name = `${data.me.firstName} ${data.me.lastName}`;
  return (
    <Shell
      role="student"
      person={{ name, sub: { ru: `${data.classGroup.name.ru} класс`, uz: `${data.classGroup.name.uz}-sinf` } }}
      headerExtra={<NotificationBell items={data.notifications.filter((n) => n.to === data.me.id)} href={`${base}/app/notifications`} />}
    >
      {children}
    </Shell>
  );
}
