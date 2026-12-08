import Shell from "@/components/app/Shell";
import { schoolCtx, type SchoolParams } from "@/lib/ctx";

// Рабочее место библиотекаря: фонд, выдача и возврат, должники. Демо-вход от лица библиотекаря.
export default async function LibrarianLayout({ children, params }: { children: React.ReactNode; params: SchoolParams }) {
  const { data } = await schoolCtx(params);
  const librarian = data.staff.find((s) => s.id === data.people.librarianId)!;
  return (
    <Shell role="librarian" person={{ name: librarian.name, sub: { ru: "Библиотекарь", uz: "Kutubxonachi" } }}>
      {children}
    </Shell>
  );
}
