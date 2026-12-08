import Shell from "@/components/app/Shell";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";

// Кабинет администрации (директор, завуч). Демо-вход от лица завуча.
export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { data } = await schoolCtx(params);
  const deputy = data.staff.find((s) => s.id === data.people.deputyId)!;
  return (
    <Shell role="admin" person={{ name: deputy.name, sub: { ru: "Завуч", uz: "Direktor o'rinbosari" } }}>
      {children}
    </Shell>
  );
}
