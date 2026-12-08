import { getSchool } from "@/schools";
import type { SchoolConfig } from "@/lib/schools/types";
import { todayTashkent } from "./calendar";
import { buildDemoData } from "./demo";
import type { SchoolData } from "./types";

export * from "./helpers";

// Точка входа к данным школы. Сейчас — демо-генератор; источник подменяется здесь, страницы не меняются.
// В клиентских компонентах импортируйте помощники из "@/lib/data/helpers", а не отсюда.

const cache = new Map<string, SchoolData>();

export function getSchoolData(school: SchoolConfig | string, today = todayTashkent()): SchoolData {
  const cfg = typeof school === "string" ? getSchool(school) : school;
  if (!cfg) throw new Error(`Unknown school ${String(school)}`);
  const key = `${cfg.slug}:${today}`;
  let data = cache.get(key);
  if (!data) {
    data = buildDemoData(cfg, today);
    if (cache.size > 50) cache.clear();
    cache.set(key, data);
  }
  return data;
}
