import Shell from "@/components/app/Shell";
import NotificationBell from "@/components/inbox/NotificationBell";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";

// Кабинет родителя: успехи ребёнка, пропуски, домашка, справки, почта с учителями.
export default async function ParentLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { data, base } = await schoolCtx(params);
  return (
    <Shell
      role="parent"
      headerExtra={<NotificationBell items={data.notifications.filter((n) => n.to === data.parent.id)} href={`${base}/parent/notifications`} />}
      person={{ name: data.parent.name, sub: { ru: `Родитель · ${data.me.firstName}, ${data.classGroup.name.ru}`, uz: `Ota-ona · ${data.me.firstName}, ${data.classGroup.name.uz}` } }}
    >
      {children}
    </Shell>
  );
}
