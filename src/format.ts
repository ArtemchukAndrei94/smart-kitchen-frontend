import type { UnitCode, UnitOption } from './api'

export const MONTHS_NOMINATIVE = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]

export const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
]

/** «в январе», «в декабре» — для фраз «что приготовили в …». */
export const MONTHS_PREPOSITIONAL = [
  'январе',
  'феврале',
  'марте',
  'апреле',
  'мае',
  'июне',
  'июле',
  'августе',
  'сентябре',
  'октябре',
  'ноябре',
  'декабре',
]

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

/** Дата в локальном времени -> "ГГГГ-ММ-ДД" (именно в таком виде её ждёт backend). */
export function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** "2026-12-29" -> "29 декабря" или "29 декабря 2026". */
export function formatDateRu(isoDate: string, withYear = false): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day || month < 1 || month > 12) return isoDate
  const base = `${day} ${MONTHS_GENITIVE[month - 1]}`
  return withYear ? `${base} ${year}` : base
}

/** Русская форма множественного числа: 1 блюдо, 2 блюда, 5 блюд. */
export function pluralRu(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}
