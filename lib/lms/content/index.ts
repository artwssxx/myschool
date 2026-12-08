import type { SchoolConfig } from "@/lib/schools/types";
import type { Course } from "../types";
import { quadratic } from "./algebra";
import { finance } from "./finance";
import { ielts } from "./ielts";
import { javascript } from "./javascript";
import { readEnglish, timesTables } from "./primary";
import { python } from "./python";

// Встроенные курсы школы. Полный контент с ответами — только для сервера (страницы, API проверки);
// в браузер уходят публичные версии из lib/lms/check.ts.

export const ALL_COURSES: Course[] = [quadratic, python, ielts, finance, javascript, timesTables, readEnglish];

/** Набор курсов школы: для начальной — свой, попроще. */
export function coursesFor(school: Pick<SchoolConfig, "kind">): Course[] {
  const kind = school.kind === "primary" ? "primary" : "secondary";
  return ALL_COURSES.filter((c) => c.audienceKind === kind);
}

export function findCourse(school: Pick<SchoolConfig, "kind">, id: string): Course | undefined {
  return coursesFor(school).find((c) => c.id === id);
}
