import type { MailContact } from "@/components/inbox/Mailbox";
import type { SchoolData, StaffRole } from "@/lib/data/helpers";
import { tr, type L, type Lang } from "@/lib/i18n";

// Кому может написать ученик: классный руководитель, учителя класса, администрация школы.
export function studentContacts(data: SchoolData, lang: Lang, roleLabel: Record<StaffRole, L>): MailContact[] {
  const hr = data.classGroup.homeroomTeacherId;
  const subjectsOf = (id: string) =>
    data.subjects
      .filter((s) => s.teacherId === id)
      .map((s) => tr(lang, s.name))
      .join(", ");
  const out: MailContact[] = [];
  const hrName = data.teachers.find((x) => x.id === hr)?.name ?? data.staff.find((x) => x.id === hr)?.name;
  if (hrName) out.push({ id: hr, name: hrName, sub: [tr(lang, roleLabel.curator), subjectsOf(hr)].filter(Boolean).join(" · ") });
  for (const t of data.teachers) {
    if (t.id === hr) continue;
    out.push({ id: t.id, name: t.name, sub: subjectsOf(t.id) || tr(lang, roleLabel.teacher) });
  }
  for (const s of data.staff) {
    const role = s.roles.find((r) => r === "director" || r === "deputy" || r === "psychologist");
    if (!role) continue;
    out.push({ id: s.id, name: s.name, sub: tr(lang, roleLabel[role]) });
  }
  return out;
}
