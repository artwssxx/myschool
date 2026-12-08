import Shell from "@/components/app/Shell";
import NotificationBell from "@/components/inbox/NotificationBell";
import { teacherNotifications } from "@/lib/staff/notify";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { teacherName } from "@/lib/data";

// Кабинет учителя: демо-вход от лица классного руководителя класса.
export default async function StaffLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { data, base } = await schoolCtx(params);
  const me = data.classGroup.homeroomTeacherId;
  return (
    <Shell
      role="teacher"
      person={{ name: teacherName(data, me), sub: { ru: "Учитель", uz: "O'qituvchi" } }}
      headerExtra={<NotificationBell items={teacherNotifications(data)} href={`${base}/staff/notifications`} />}
    >
      {children}
    </Shell>
  );
}
