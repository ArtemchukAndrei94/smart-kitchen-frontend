import type { UnitCode, UnitOption } from './api'

/** 1.5 -> "1,5", 200 -> "200" — числа в русской записи без лишних нулей. */
export function formatQuantity(value: number): string {
  const rounded = Math.round(value * 100) / 100
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace('.', ',')
}

export function unitLabel(units: UnitOption[], code: UnitCode): string {
  return units.find((unit) => unit.code === code)?.label ?? code
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  return 'Неизвестная ошибка'
}
