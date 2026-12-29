import type { MealCode } from './api'

/** Приёмы пищи в порядке показа на вкладке «Рецепты». */
export const MEALS: { code: MealCode; label: string }[] = [
  { code: 'BREAKFAST', label: 'Завтрак' },
  { code: 'LUNCH', label: 'Обед' },
  { code: 'DINNER', label: 'Ужин' },
]

export function mealLabel(code: MealCode): string {
  return MEALS.find((meal) => meal.code === code)?.label ?? code
}
