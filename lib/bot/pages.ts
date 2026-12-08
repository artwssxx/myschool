import type { Bell } from "@/lib/data/types";
import type { Kv } from "@/lib/server/kv";
import type { SchoolConfig } from "@/lib/schools/types";
import { K, type InfoPage } from "./store";

// Информационные страницы бота для гостей и родителей: контакты, звонки, правила.
// По умолчанию собираются из конфига школы; администрация может переписать их в кабинете
// (/admin/telegram) — тогда хранятся в tg:pages:<slug>.

export const MAX_PAGES = 12;
export const MAX_TITLE = 60;
export const MAX_BODY = 1500;

export function defaultPages(school: SchoolConfig, bells: Bell[]): InfoPage[] {
  const contacts = (lang: "ru" | "uz") => {
    const lines = [
      school.name[lang],
      `${lang === "ru" ? "Адрес" : "Manzil"}: ${school.address[lang]}`,
      `${lang === "ru" ? "Телефон" : "Telefon"}: ${school.phone}`,
      `E-mail: ${school.email}`,
    ];
    if (school.website) lines.push(`${lang === "ru" ? "Сайт" : "Sayt"}: ${school.website}`);
    if (school.telegram) lines.push(`${lang === "ru" ? "Канал в Telegram" : "Telegram kanal"}: @${school.telegram}`);
    return lines.join("\n");
  };
  const bellText = (lang: "ru" | "uz") =>
    bells.map((b) => `${b.period}${lang === "ru" ? "-й урок" : "-dars"}: ${b.start}–${b.end}`).join("\n") +
    (lang === "ru"
      ? `\n\nУчебных дней в неделю: ${school.weekDays}. Каникулы — по календарю четвертей.`
      : `\n\nHaftasiga o'quv kunlari: ${school.weekDays}. Ta'til — choraklar taqvimi bo'yicha.`);
  return [
    { id: "about", title: { ru: "О школе", uz: "Maktab haqida" }, body: { ru: `${school.about.ru}\n\n${school.motto.ru}`, uz: `${school.about.uz}\n\n${school.motto.uz}` } },
    { id: "contacts", title: { ru: "Контакты", uz: "Aloqa" }, body: { ru: contacts("ru"), uz: contacts("uz") } },
    { id: "bells", title: { ru: "Расписание звонков", uz: "Qo'ng'iroqlar jadvali" }, body: { ru: bellText("ru"), uz: bellText("uz") } },
    {
      id: "rules",
      title: { ru: "Правила для учеников и родителей", uz: "O'quvchilar va ota-onalar uchun qoidalar" },
      body: {
        ru: [
          "Занятия начинаются по первому звонку — приходите за 10 минут.",
          "О пропуске сообщите классному руководителю в день пропуска; справку можно подать в боте или в кабинете.",
          "Пропущенные уроки без уважительной причины отрабатываются по заданию учителя.",
          "Телефоны на уроках — только по разрешению учителя.",
          "Вопросы по оценкам — сначала учителю предмета, затем классному руководителю.",
        ].map((s, i) => `${i + 1}. ${s}`).join("\n"),
        uz: [
          "Darslar birinchi qo'ng'iroqdan boshlanadi — 10 daqiqa oldin keling.",
          "Dars qoldirilganini o'sha kuni sinf rahbariga xabar bering; arizani botda yoki kabinetda topshirish mumkin.",
          "Sababsiz qoldirilgan darslar o'qituvchi topshirig'i bo'yicha qayta topshiriladi.",
          "Darsda telefondan faqat o'qituvchi ruxsati bilan foydalaniladi.",
          "Baholar bo'yicha savollar — avval fan o'qituvchisiga, keyin sinf rahbariga.",
        ].map((s, i) => `${i + 1}. ${s}`).join("\n"),
      },
    },
  ];
}

/** Страницы школы: сохранённые администрацией или стандартные. */
export async function infoPages(kv: Kv, school: SchoolConfig, bells: Bell[]): Promise<{ pages: InfoPage[]; custom: boolean }> {
  const saved = await kv.get<InfoPage[]>(K.pages(school.slug));
  return saved && saved.length ? { pages: saved, custom: true } : { pages: defaultPages(school, bells), custom: false };
}

/** Проверка и очистка страниц из формы администрации. null — данные негодные. */
export function sanitizePages(input: unknown): InfoPage[] | null {
  if (!Array.isArray(input) || input.length > MAX_PAGES) return null;
  const out: InfoPage[] = [];
  const ids = new Set<string>();
  for (const raw of input) {
    const p = raw as Partial<InfoPage> | null;
    const str = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim().slice(0, n) : "");
    const title = { ru: str(p?.title?.ru, MAX_TITLE), uz: str(p?.title?.uz, MAX_TITLE) };
    const body = { ru: str(p?.body?.ru, MAX_BODY), uz: str(p?.body?.uz, MAX_BODY) };
    if (!title.ru && !title.uz) continue;
    if (!title.ru) title.ru = title.uz;
    if (!title.uz) title.uz = title.ru;
    if (!body.ru) body.ru = body.uz;
    if (!body.uz) body.uz = body.ru;
    if (!body.ru) continue;
    let id = typeof p?.id === "string" && /^[a-z0-9-]{1,24}$/.test(p.id) ? p.id : `p${out.length + 1}`;
    while (ids.has(id)) id = `${id}x`.slice(-24);
    ids.add(id);
    out.push({ id, title, body });
  }
  return out;
}
