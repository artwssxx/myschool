import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ClubView from "@/components/clubs/ClubView";
import { studentContacts } from "@/components/student/contacts";
import { getLang, schoolCtx } from "@/lib/ctx";
import { STAFF_ROLE_LABEL } from "@/lib/data/directory";
import { getSchoolData } from "@/lib/data";
import { getSchool } from "@/schools";
import { tr } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ school: string; id: string }> }): Promise<Metadata> {
  const [{ school: slug, id }, lang] = await Promise.all([params, getLang()]);
  const school = getSchool(slug);
  const club = school ? getSchoolData(school).clubs.find((c) => c.id === id) : undefined;
  return { title: club ? tr(lang, club.name) : tr(lang, { ru: "Кружок", uz: "To'garak" }) };
}

/** Детерминированный «случайный» выбор: одни и те же участники при каждом открытии. */
function pick<T>(list: T[], n: number, seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const out: T[] = [];
  const used = new Set<number>();
  while (out.length < Math.min(n, list.length)) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    const i = h % list.length;
    if (used.has(i)) continue;
    used.add(i);
    out.push(list[i]);
  }
  return out;
}

// Страница кружка: о кружке, руководитель, расписание, кабинет, участники, вступление и выход.
export default async function ClubPage({ params }: { params: Promise<{ school: string; id: string }> }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("clubs")) notFound();
  const { id } = await params;
  const club = data.clubs.find((c) => c.id === decodeURIComponent(id));
  if (!club) notFound();
  const lead = data.staff.find((s) => s.id === club.leaderId);
  const subjects = data.subjects.filter((s) => lead?.subjectIds.includes(s.id)).map((s) => tr(lang, s.name));
  const canWrite = school.modules.includes("messages") && studentContacts(data, lang, STAFF_ROLE_LABEL).some((c) => c.id === club.leaderId);
  const pool = data.classes
    .filter((c) => c.grade >= 1)
    .flatMap((c) => c.students.filter((s) => s.id !== data.me.id).map((s) => ({ name: `${s.firstName} ${s.lastName}`, cls: tr(lang, c.name) })));
  return (
    <ClubView
      clubId={club.id}
      clubs={data.clubs}
      events={data.events}
      leader={{
        name: lead?.name ?? "",
        sub: subjects.length ? subjects.join(", ") : tr(lang, STAFF_ROLE_LABEL.teacher),
        writeHref: canWrite ? `${base}/app/messages?compose=1&to=${encodeURIComponent(club.leaderId)}` : null,
      }}
      members={pick(pool, 8, `${school.slug}:${club.id}`)}
      me={`${data.me.firstName} ${data.me.lastName}`}
      today={data.today}
    />
  );
}
