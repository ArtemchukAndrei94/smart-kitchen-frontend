import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import type { CookedDish } from '../api'
import {
  formatDateRu,
  getErrorMessage,
  MONTHS_GENITIVE,
  MONTHS_NOMINATIVE,
  MONTHS_PREPOSITIONAL,
  pluralRu,
  toIsoDate,
} from '../format'

interface CalendarTabProps {
  /** Меняется после любой готовки или изменения продуктов — повод перечитать календарь. */
  refreshKey: number
  onGoToRecipes: () => void
}

interface MonthCursor {
  year: number
  month: number
}

interface CalendarResult {
  key: string
  refreshKey: number
  dishes: CookedDish[]
  error: string | null
}

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const NO_DISHES: CookedDish[] = []

function shiftMonth(cursor: MonthCursor, delta: number): MonthCursor {
  const date = new Date(cursor.year, cursor.month + delta, 1)
  return { year: date.getFullYear(), month: date.getMonth() }
}

function monthKey(cursor: MonthCursor): string {
  return `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`
}

export function CalendarTab({ refreshKey, onGoToRecipes }: CalendarTabProps) {
  const [cursor, setCursor] = useState<MonthCursor>(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [result, setResult] = useState<CalendarResult | null>(null)

  const key = monthKey(cursor)

  useEffect(() => {
    let cancelled = false
    api
      .getCalendar(key)
      .then((dishes) => {
        if (!cancelled) setResult({ key, refreshKey, dishes, error: null })
      })
      .catch((error) => {
        if (!cancelled) setResult({ key, refreshKey, dishes: [], error: getErrorMessage(error) })
      })
    return () => {
      cancelled = true
    }
  }, [key, refreshKey])

  // Показываем только данные текущего месяца и актуальной версии — без «мигания» прошлого месяца при перелистывании.
  const current = result?.key === key && result.refreshKey === refreshKey ? result : null
  const dishes = current?.dishes ?? NO_DISHES
  const loading = current === null
  const error = current?.error ?? null

  const byDate = useMemo(() => {
    const map = new Map<string, CookedDish[]>()
    for (const dish of dishes) {
      const list = map.get(dish.date)
      if (list) list.push(dish)
      else map.set(dish.date, [dish])
    }
    return map
  }, [dishes])

  // Сегодняшняя дата — считается один раз при открытии вкладки.
  const [todayIso] = useState(() => toIsoDate(new Date()))
  const [todayYear, todayMonth] = todayIso.split('-').map(Number)
  const isCurrentMonth = cursor.year === todayYear && cursor.month === todayMonth - 1

  const cells = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1)
    const lead = (first.getDay() + 6) % 7 // неделя начинается с понедельника
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate()
    const totalCells = Math.ceil((lead + daysInMonth) / 7) * 7
    return Array.from({ length: totalCells }, (_, index) => {
      const date = new Date(cursor.year, cursor.month, 1 - lead + index)
      return { date, iso: toIsoDate(date), inMonth: date.getMonth() === cursor.month }
    })
  }, [cursor])

  const goToToday = () => {
    const now = new Date()
    setCursor({ year: now.getFullYear(), month: now.getMonth() })
  }

  return (
    <div className="tab-layout">
      <section className="card">
        <div className="calendar-toolbar">
          <div className="calendar-title-group">
            <h2>
              {MONTHS_NOMINATIVE[cursor.month]} {cursor.year}
            </h2>
            {!loading && !error && (
              <span className="muted">
                {dishes.length === 0
                  ? 'пока пусто'
                  : `${dishes.length} ${pluralRu(dishes.length, 'блюдо', 'блюда', 'блюд')} за месяц`}
              </span>
            )}
          </div>
          <div className="calendar-nav">
            <button
              type="button"
              className="btn btn-small calendar-arrow"
              onClick={() => setCursor((previous) => shiftMonth(previous, -1))}
              aria-label="Предыдущий месяц"
            >
              ‹
            </button>
            <button
              type="button"
              className="btn btn-small"
              onClick={goToToday}
              disabled={isCurrentMonth}
            >
              Сегодня
            </button>
            <button
              type="button"
              className="btn btn-small calendar-arrow"
              onClick={() => setCursor((previous) => shiftMonth(previous, 1))}
              aria-label="Следующий месяц"
            >
              ›
            </button>
          </div>
        </div>

        <p className="hint">
          Здесь видно, что вы готовили. Чтобы отметить блюдо, на вкладке «Рецепты» выберите дату и
          нажмите «Приготовить» — продукты спишутся с кухни, а блюдо появится в календаре.
        </p>

        <div className="calendar-scroll">
          <div
            className="calendar-grid"
            role="grid"
            aria-label={`Календарь приготовленного: ${MONTHS_NOMINATIVE[cursor.month]} ${cursor.year}`}
          >
            {WEEKDAYS.map((day) => (
              <div key={day} className="calendar-weekday" role="columnheader">
                {day}
              </div>
            ))}
            {cells.map((cell) => {
              const dayDishes = cell.inMonth ? (byDate.get(cell.iso) ?? []) : []
              const classNames = ['calendar-cell']
              if (!cell.inMonth) classNames.push('calendar-cell-muted')
              if (cell.iso === todayIso) classNames.push('calendar-cell-today')
              return (
                <div
                  key={cell.iso}
                  className={classNames.join(' ')}
                  role="gridcell"
                  aria-label={
                    cell.inMonth
                      ? `${cell.date.getDate()} ${MONTHS_GENITIVE[cursor.month]}${
                          dayDishes.length > 0
                            ? `: ${dayDishes.map((dish) => dish.recipeTitle).join(', ')}`
                            : ''
                        }`
                      : undefined
                  }
                >
                  <span className="calendar-day">{cell.date.getDate()}</span>
                  {dayDishes.length > 0 && (
                    <ul className="calendar-dishes">
                      {dayDishes.map((dish) => (
                        <li key={dish.id} title={dish.recipeTitle}>
                          {dish.recipeTitle}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {loading && <p className="calendar-status">Загружаем календарь…</p>}

        {!loading && error && <p className="form-error">{error}</p>}

        {!loading && !error && dishes.length === 0 && (
          <p className="calendar-status">
            В {MONTHS_PREPOSITIONAL[cursor.month]} {cursor.year} вы ещё ничего не готовили.{' '}
            <button type="button" className="link-button" onClick={onGoToRecipes}>
              Перейти к рецептам
            </button>
          </p>
        )}
      </section>

      {!loading && !error && dishes.length > 0 && (
        <section className="card">
          <h2>Что приготовили в {MONTHS_PREPOSITIONAL[cursor.month]}</h2>
          <ul className="calendar-log">
            {[...byDate.entries()].map(([date, dayDishes]) => (
              <li key={date} className="calendar-log-day">
                <span className="calendar-log-date">{formatDateRu(date, true)}</span>
                <span className="calendar-log-dishes">
                  {dayDishes.map((dish) => (
                    <span
                      key={dish.id}
                      className="dish-chip"
                      title={dish.recipeId === null ? 'Рецепт удалён' : undefined}
                    >
                      {dish.recipeTitle}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
