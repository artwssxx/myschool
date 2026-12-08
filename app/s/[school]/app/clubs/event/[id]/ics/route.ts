import { requestOrigin } from "@/components/pwa/origin";
import { eventIcs } from "@/lib/clubs/clubs";
import { getLang } from "@/lib/ctx";
import { getSchoolData } from "@/lib/data";
import { tr } from "@/lib/i18n";
import { getSchool } from "@/schools";

// Файл календаря (.ics) для мероприятия школы: время по Ташкенту переводится в UTC, напоминание за час.
export async function GET(_req: Request, { params }: { params: Promise<{ school: string; id: string }> }) {
  const { school: slug, id } = await params;
  const school = getSchool(slug);
  if (!school || !school.modules.includes("clubs")) return new Response("Not found", { status: 404 });
  const data = getSchoolData(school);
  const ev = data.events.find((e) => e.id === decodeURIComponent(id));
  if (!ev) return new Response("Not found", { status: 404 });
  const lang = await getLang();
  const origin = await requestOrigin();
  const host = new URL(origin).hostname;
  const name = tr(lang, school.name);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const body = eventIcs(
    {
      uid: `${ev.id}-${ev.date}@${slug}.${host}`,
      title: tr(lang, ev.title),
      description: tr(lang, ev.about),
      location: `${tr(lang, ev.place)}, ${name}`,
      date: ev.date,
      time: ev.time,
      stamp,
    },
    name,
  );
  return new Response(body, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="${ev.id}.ics"`,
      "cache-control": "private, max-age=300",
    },
  });
}
