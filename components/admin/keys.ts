// Ключи демо-хранилища администрации (свои; общие — DEMO_KEYS в lib/demo-store.ts).
export const ADMIN_KEYS = {
  students: "admin.students", // StudentPatch: перевод, блокировка, Telegram, импорт
  staff: "admin.staff", // StaffMember + active/blocked: сотрудники и роли
  classes: "admin.classes", // ClassPatch: классный руководитель, староста, архив, новые классы
  subjects: "admin.subjects", // SubjectPlan: названия, часы по параллелям, группы
  timetable: "admin.timetable", // TimetableEdits: правки шаблона недели
  terms: "admin.terms", // TermsDraft: звонки, перенос дней
  exams: "admin.exams", // ExamRow: добавленные и отменённые контрольные
  knowledge: "admin.knowledge", // KnowledgeEntry
  ai: "admin.ai", // AiSettings: лимиты по ролям, выключенный ИИ у учеников
  audit: "admin.audit", // AuditEntry[]: собственные действия
  settings: "admin.settings", // SettingsDraft: профиль, разделы, тема
  notified: "admin.changes.notified", // Record<changeId, ISO>: отметка «уведомлены»
} as const;
