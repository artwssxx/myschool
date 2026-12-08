import { addDays } from "@/lib/data/helpers";
import type { SchoolData } from "@/lib/data/types";
import { hash, subjectTopics } from "@/lib/flashcards/ready";
import { fmtDay, tr, type Lang } from "@/lib/i18n";
import { NOTES, noteText } from "./materials";
import type { NbSource, Notebook } from "./types";

// Тетради предметов: источники — материалы пройденных уроков, домашние задания и ближайшие контрольные.

export function subjectSources(data: SchoolData, subjectId: string, lang: Lang): NbSource[] {
  const out: NbSource[] = [];
  for (const { topic, last } of subjectTopics(data, subjectId).sort((a, b) => a.last.localeCompare(b.last))) {
    const note = NOTES[topic.ru];
    out.push({
      id: `l.${subjectId}.${hash(topic.ru)}`,
      kind: "lesson",
      title: `${tr(lang, { ru: "Материал урока", uz: "Dars materiali" })}: ${tr(lang, topic)}`,
      text: note ? noteText(note, lang) : `${tr(lang, topic)}.`,
      date: last,
    });
  }
  const hw = data.homework.filter((h) => h.subjectId === subjectId && h.assigned <= data.today && h.due >= addDays(data.today, -14)).sort((a, b) => a.due.localeCompare(b.due));
  if (hw.length) {
    out.push({
      id: `h.${subjectId}`,
      kind: "homework",
      title: tr(lang, { ru: "Домашние задания", uz: "Uy vazifalari" }),
      text: hw.map((h) => `${tr(lang, { ru: "Срок", uz: "Muddat" })} ${fmtDay(lang, h.due)}: ${tr(lang, h.text)}.`).join(" "),
      date: hw[hw.length - 1].assigned,
    });
  }
  for (const c of data.controls.filter((x) => x.subjectId === subjectId && x.date >= data.today)) {
    out.push({
      id: `c.${subjectId}.${c.date}`,
      kind: "control",
      title: `${tr(lang, { ru: "Контрольная", uz: "Nazorat ishi" })} ${fmtDay(lang, c.date)}`,
      text: `${tr(lang, { ru: "Контрольная работа", uz: "Nazorat ishi" })} ${fmtDay(lang, c.date)}: ${tr(lang, c.title)}.`,
      date: c.date,
    });
  }
  return out;
}

/** Тетради по предметам, у которых уже были уроки с темами. */
export function autoNotebooks(data: SchoolData, lang: Lang): Notebook[] {
  return data.subjects
    .map((s) => ({ id: `s-${s.id}`, title: tr(lang, s.name), subjectId: s.id, auto: true, sources: subjectSources(data, s.id, lang) }))
    .filter((nb) => nb.sources.some((x) => x.kind === "lesson"));
}
