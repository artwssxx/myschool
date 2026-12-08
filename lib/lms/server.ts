import "server-only";
import type { SchoolConfig } from "@/lib/schools/types";
import type { SchoolData } from "@/lib/data/types";
import { publicLesson } from "./check";
import { coursesFor, findCourse } from "./content";
import { courseCard, seedAssignments, seedBroadcasts, seedProgress } from "./demo";
import { outlineOf } from "./progress";
import { variantSeed } from "./variant";
import type { Course, LmsSeed } from "./types";

// Серверная точка входа к курсам: страницы берут курсы и демо-данные отсюда.
// Полный контент (с ответами) не передавайте в клиентские компоненты — только publicLessonFor,
// outlineOf и courseCard.

export { coursesFor, findCourse };
export { courseAuthors, courseCard, courseSubject, courseVersion, classRows, findCertificate, questionHitRate, seedReviews, simulateStudent } from "./demo";
export { outlineOf, variantSeed };


export function publicLessonFor(course: Course, lessonId: string, variant: string) {
  const lesson = course.modules.flatMap((m) => m.lessons).find((l) => l.id === lessonId);
  return lesson ? publicLesson(lesson, variantSeed(variant)) : null;
}

/** Всё, что нужно клиентскому провайдеру курсов: карточки, назначения, сообщения, прогресс демо-ученика. */
export function lmsSeed(school: SchoolConfig, data: SchoolData): LmsSeed {
  const courses = coursesFor(school);
  const assignments = seedAssignments(courses, data);
  return {
    cards: courses.map((c) => courseCard(c, data)),
    outlines: Object.fromEntries(courses.map((c) => [c.id, outlineOf(c.modules)])),
    assignments,
    broadcasts: seedBroadcasts(courses, data),
    progress: seedProgress(courses, assignments, data),
    classId: data.classGroup.id,
    grade: data.classGroup.grade,
    studentId: data.me.id,
    teacherId: data.classGroup.homeroomTeacherId,
    today: data.today,
  };
}
