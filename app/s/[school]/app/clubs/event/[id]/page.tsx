import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EventView from "@/components/clubs/EventView";
import { requestOrigin } from "@/components/pwa/origin";
import QrCode from "@/components/QrCode";
import { googleCalendarUrl, ticketCode } from "@/lib/clubs/clubs";
import { getLang, schoolCtx } from "@/lib/ctx";
import { getSchoolData } from "@/lib/data";
import { tr } from "@/lib/i18n";
import { getSchool } from "@/schools";

export async function generateMetadata({ params }: { params: Promise<{ school: string; id: string }> }): Promise<Metadata> {
  const [{ school: slug, id }, lang] = await Promise.all([params, getLang()]);
  const school = getSchool(slug);
  const ev = school ? getSchoolData(school).events.find((e) => e.id === id) : undefined;
  return { title: ev ? tr(lang, ev.title) : tr(lang, { ru: "Событие", uz: "Tadbir" }) };
}

// Мероприятие: запись, места, лист ожидания, билет с QR (рисуется здесь, на сервере), календарь (.ics и Google).
export default async function EventPage({ params }: { params: Promise<{ school: string; id: string }> }) {
  const { school, lang, base, data } = await schoolCtx(params);
  if (!school.modules.includes("clubs")) notFound();
  const { id } = await params;
  const ev = data.events.find((e) => e.id === decodeURIComponent(id));
  if (!ev) notFound();
  const origin = await requestOrigin();
  const page = `${origin}${base}/app/clubs/event/${ev.id}`;
  const ticket = ticketCode(school.slug, ev.id, data.me.id);
  const me = `${data.me.firstName} ${data.me.lastName}`;
  return (
    <EventView
      eventId={ev.id}
      events={data.events}
      clubs={data.clubs}
      qr={<QrCode value={`${page}?ticket=${ticket}`} size={148} label={tr(lang, { ru: `Билет ${ticket}`, uz: `Chipta ${ticket}` })} />}
      ticket={ticket}
      icsHref={`${base}/app/clubs/event/${ev.id}/ics`}
      googleHref={googleCalendarUrl({ title: tr(lang, ev.title), description: tr(lang, ev.about), location: `${tr(lang, ev.place)}, ${tr(lang, school.name)}`, date: ev.date, time: ev.time, url: page })}
      me={me}
      className={tr(lang, data.classGroup.name)}
      today={data.today}
    />
  );
}
