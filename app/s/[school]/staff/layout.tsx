import Shell from "@/components/app/Shell";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";
import { teacherName } from "@/lib/data";

// Кабинет учителя: демо-вход от лица классного руководителя класса.
export default async function StaffLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { data } = await schoolCtx(params);
  return (
    <Shell role="teacher" person={{ name: teacherName(data, data.classGroup.homeroomTeacherId), sub: { ru: "Учитель", uz: "O'qituvchi" } }}>
      {children}
    </Shell>
  );
}
