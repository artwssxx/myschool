// Соль «варианта» ученика (перемешивание вариантов и элементов). Только для сервера:
// по публичной версии вопроса без соли нельзя восстановить правильный порядок.
// В продакшене задайте LMS_VARIANT_SALT.

const SALT = process.env.LMS_VARIANT_SALT || "myschool-lms-variant-v1";

export function variantSeed(variant: string): string {
  return `${SALT}:${variant}`;
}
