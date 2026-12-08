import type { Metadata } from "next";
import RolesBoard from "@/components/admin/RolesBoard";
import { DemoNote } from "@/components/admin/ui";
import { PageTitle } from "@/components/ui";
import { adminCtx } from "@/lib/admin/ctx";
import { one, type SearchParams } from "@/lib/admin/format";
import { getLang, type SchoolParams } from "@/lib/ctx";
import { tr } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: tr(await getLang(), { ru: "Роли и доступ", uz: "Rollar va kirish" }) };
}

export default async function AdminUsers({ params, searchParams }: { params: SchoolParams; searchParams: SearchParams }) {
  const { lang, data, ad, root } = await adminCtx(params);
  const sp = await searchParams;
  const logins = Object.fromEntries(data.staff.map((s) => [s.id, { login: ad.staff[s.id]?.login ?? s.id, lastLogin: ad.staff[s.id]?.lastLogin ?? "" }]));
  return (
    <>
      <PageTitle>{tr(lang, { ru: "Роли и доступ", uz: "Rollar va kirish" })}</PageTitle>
      <RolesBoard key={JSON.stringify(sp)} seed={data.staff} logins={logins} root={root} meId={data.people.deputyId} initial={{ q: one(sp.q) ?? "", role: one(sp.role) ?? "" }} />
      <div className="mt-4">
        <DemoNote>
          {tr(lang, {
            ru: "Доступ учеников и родителей (сброс входа, блокировка, Telegram) — в карточке ученика. Роли директора меняет учредитель школы. В демо правки хранятся в этом браузере.",
            uz: "O'quvchi va ota-onalar kirishi (tiklash, bloklash, Telegram) — o'quvchi kartochkasida. Direktor rolini maktab ta'sischisi o'zgartiradi. Demoda o'zgarishlar shu brauzerda saqlanadi.",
          })}
        </DemoNote>
      </div>
    </>
  );
}
