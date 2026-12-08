// Ключи демо-хранилища библиотеки (lib/demo-store.ts). Общие для ученика и библиотекаря:
// выдача у библиотекаря сразу видна ученику в том же браузере, бронь ученика — библиотекарю.

export const LIB_KEYS = {
  editions: "lib.editions", // Edition — правки фонда, новые издания, импорт CSV
  copies: "lib.copies", // Copy — новые экземпляры, списание, утеря
  loans: "lib.loans", // Loan — выдачи, возвраты, продления, напоминания
  holds: "lib.holds", // Hold — брони и очередь
  lists: "lib.lists", // ReadingList — списки чтения
  suggestions: "lib.suggestions", // Suggestion — предложения учеников и материалы учителей
  searches: "lib.searches", // Record<запрос, { n, last }> — поиски без результата
  shelf: "lib.shelf", // ShelfMap — полка демо-ученика
  progress: "lib.progress", // ProgressMap — позиция и время чтения
  notes: "lib.notes", // Highlight — выделения и заметки
  bookmarks: "lib.bookmarks", // Bookmark — закладки
  reader: "lib.reader", // настройки читалки
} as const;
