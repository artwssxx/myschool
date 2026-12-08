import Shell from "@/components/app/Shell";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";

// Кабинет ученика. Пока вход демо: кабинет открыт от лица демо-ученика школы.
export default async function StudentLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { data } = await schoolCtx(params);
  const name = `${data.me.firstName} ${data.me.lastName}`;
  return (
    <Shell role="student" person={{ name, sub: { ru: `${data.classGroup.name.ru} класс`, uz: `${data.classGroup.name.uz}-sinf` } }}>
      {children}
    </Shell>
  );
}
