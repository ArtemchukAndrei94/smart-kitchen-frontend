import { useState } from 'react'
import type { MealCode, RecipeInput, RecipeView, UnitOption } from '../api'
import { formatDateRu, formatQuantity, getErrorMessage, toIsoDate, unitLabel } from '../format'
import { MEALS } from '../meals'
import { RecipeForm } from './RecipeForm'

type Filter = 'all' | 'cookable' | 'missing'

interface CookFeedback {
  id: number
  kind: 'success' | 'error'
  text: string
}

interface RecipesTabProps {
  recipes: RecipeView[]
  units: UnitOption[]
  selectedIds: number[]
  onToggleSelected: (id: number) => void
  onCreateRecipe: (input: RecipeInput) => Promise<void>
  onDeleteRecipe: (id: number) => Promise<void>
  onCookRecipe: (id: number, date: string) => Promise<void>
  onGoToCalendar: () => void
}

export function RecipesTab({
  recipes,
  units,
  selectedIds,
  onToggleSelected,
  onCreateRecipe,
  onDeleteRecipe,
  onCookRecipe,
  onGoToCalendar,
}: RecipesTabProps) {
  const [meal, setMeal] = useState<MealCode>(MEALS[0].code)
  const [filter, setFilter] = useState<Filter>('all')
  const [showForm, setShowForm] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  // Дата «когда приготовили» для каждого рецепта (по умолчанию — сегодня) и состояние готовки.
  const [cookDates, setCookDates] = useState<Record<number, string>>({})
  const [cookingId, setCookingId] = useState<number | null>(null)
  const [cookFeedback, setCookFeedback] = useState<CookFeedback | null>(null)
  // Сегодняшняя дата по умолчанию — считается один раз при открытии вкладки.
  const [todayIso] = useState(() => toIsoDate(new Date()))

  const handleCook = async (recipe: RecipeView) => {
    if (cookingId !== null) return
    const date = cookDates[recipe.id] ?? todayIso
    setCookFeedback(null)
    if (!date) {
      setCookFeedback({
        id: recipe.id,
        kind: 'error',
        text: 'Укажите дату, когда приготовили блюдо',
      })
      return
    }
    setCookingId(recipe.id)
    try {
      await onCookRecipe(recipe.id, date)
      setCookFeedback({
        id: recipe.id,
        kind: 'success',
        text: `Добавлено в календарь на ${formatDateRu(date, true)}. Продукты списаны с кухни.`,
      })
    } catch (error) {
      setCookFeedback({ id: recipe.id, kind: 'error', text: getErrorMessage(error) })
    } finally {
      setCookingId(null)
    }
  }

  const handleDelete = async (recipe: RecipeView) => {
    if (deletingId !== null) return
    setActionError(null)
    setDeletingId(recipe.id)
    try {
      await onDeleteRecipe(recipe.id)
    } catch (error) {
      setActionError(getErrorMessage(error))
    } finally {
      setDeletingId(null)
    }
  }

  // Счётчики на табах приёмов пищи показывают все рецепты приёма, независимо от фильтра.
  const mealCounts = MEALS.map((item) => ({
    ...item,
    count: recipes.filter((recipe) => recipe.meal === item.code).length,
  }))

  const mealRecipes = recipes.filter((recipe) => recipe.meal === meal)

  const cookableCount = mealRecipes.filter((recipe) => recipe.canCook).length
  const missingCount = mealRecipes.length - cookableCount

  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: `Все (${mealRecipes.length})` },
    { value: 'cookable', label: `Можно приготовить (${cookableCount})` },
    { value: 'missing', label: `Нужно докупить (${missingCount})` },
  ]

  const visibleRecipes = mealRecipes.filter((recipe) => {
    if (filter === 'cookable') return recipe.canCook
    if (filter === 'missing') return !recipe.canCook
    return true
  })

  const emptyText =
    recipes.length === 0
      ? 'Рецептов пока нет — нажмите «Добавить рецепт».'
      : mealRecipes.length === 0
        ? 'В этом приёме пищи пока нет рецептов.'
        : 'Среди рецептов этого приёма пищи нет подходящих под фильтр.'

  return (
    <div className="tab-layout">
      <div className="tabs meal-tabs" role="tablist" aria-label="Приём пищи">
        {mealCounts.map((item) => {
          const active = meal === item.code
          return (
            <button
              key={item.code}
              type="button"
              role="tab"
              id={`meal-tab-${item.code}`}
              aria-selected={active}
              aria-controls="meal-recipes-panel"
              className={active ? 'tab tab-active' : 'tab'}
              onClick={() => setMeal(item.code)}
            >
              {item.label}
              <span className="tab-count">{item.count}</span>
            </button>
          )
        })}
      </div>

      <div className="recipes-toolbar">
        <div className="filter-row">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              className={filter === item.value ? 'chip chip-active' : 'chip'}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={showForm ? 'btn btn-ghost' : 'btn btn-primary'}
          onClick={() => setShowForm((previous) => !previous)}
        >
          {showForm ? 'Скрыть форму' : '+ Добавить рецепт'}
        </button>
      </div>

      {showForm && (
        <RecipeForm
          units={units}
          onCancel={() => setShowForm(false)}
          onCreate={async (input) => {
            await onCreateRecipe(input)
            setShowForm(false)
            setFilter('all')
            setMeal(input.meal)
          }}
        />
      )}

      {actionError && <p className="form-error">{actionError}</p>}

      <div
        id="meal-recipes-panel"
        role="tabpanel"
        aria-labelledby={`meal-tab-${meal}`}
        className="meal-panel"
      >
        {visibleRecipes.length === 0 ? (
          <p className="empty">{emptyText}</p>
        ) : (
          <div className="recipes-grid">
            {visibleRecipes.map((recipe) => (
              <article
                key={recipe.id}
                className={recipe.canCook ? 'card recipe-card recipe-ready' : 'card recipe-card'}
              >
                <header className="recipe-header">
                  <div>
                    <h3>{recipe.title}</h3>
                    <p className="recipe-meta">
                      {recipe.cookingTimeMinutes > 0 && `⏱ ${recipe.cookingTimeMinutes} мин · `}
                      {recipe.ingredients.length} ингредиентов
                    </p>
                  </div>
                  <span className={recipe.canCook ? 'badge badge-ready' : 'badge badge-missing'}>
                    {recipe.canCook ? 'Можно готовить' : `Не хватает: ${recipe.missing.length}`}
                  </span>
                </header>

                {recipe.description && <p className="recipe-description">{recipe.description}</p>}

                <ul className="ingredient-list">
                  {recipe.ingredients.map((ingredient, index) => (
                    <li
                      key={`${ingredient.name}-${index}`}
                      className={ingredient.covered ? 'ingredient covered' : 'ingredient uncovered'}
                    >
                      <span aria-hidden="true">{ingredient.covered ? '✓' : '✗'}</span>
                      <span>{ingredient.name}</span>
                      <span className="ingredient-amount">
                        {formatQuantity(ingredient.quantity)} {unitLabel(units, ingredient.unit)}
                      </span>
                    </li>
                  ))}
                </ul>

                {recipe.missing.length > 0 && (
                  <div className="missing-box">
                    <strong>Нужно докупить:</strong>
                    <ul>
                      {recipe.missing.map((item, index) => (
                        <li key={`${item.name}-${index}`}>
                          {item.name} — {formatQuantity(item.quantity)} {unitLabel(units, item.unit)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <details className="recipe-steps">
                  <summary>Рецепт приготовления</summary>
                  <ol>
                    {recipe.steps.map((step, index) => (
                      <li key={index}>{step}</li>
                    ))}
                  </ol>
                </details>

                <div className="recipe-footer">
                  <label className="select-recipe">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(recipe.id)}
                      onChange={() => onToggleSelected(recipe.id)}
                    />
                    <span>Добавить в список покупок</span>
                  </label>
                  <button
                    type="button"
                    className="btn btn-small btn-danger"
                    onClick={() => handleDelete(recipe)}
                    disabled={deletingId === recipe.id}
                  >
                    {deletingId === recipe.id ? 'Удаляем…' : 'Удалить'}
                  </button>
                </div>

                <div className="cook-box">
                  <div className="cook-controls">
                    <label className="cook-date-label">
                      <span>Когда приготовили:</span>
                      <input
                        type="date"
                        className="cook-date"
                        value={cookDates[recipe.id] ?? todayIso}
                        onChange={(event) => {
                          const value = event.target.value
                          setCookDates((previous) => ({ ...previous, [recipe.id]: value }))
                          if (cookFeedback?.id === recipe.id) setCookFeedback(null)
                        }}
                        aria-label={`Когда приготовили: ${recipe.title}`}
                        disabled={cookingId === recipe.id}
                      />
                    </label>
                    <button
                      type="button"
                      className="btn btn-primary btn-small"
                      onClick={() => void handleCook(recipe)}
                      disabled={!recipe.canCook || cookingId !== null}
                      title={
                        recipe.canCook
                          ? 'Списать продукты с кухни и записать блюдо в календарь'
                          : 'Не хватает продуктов — сначала докупите их'
                      }
                    >
                      {cookingId === recipe.id ? 'Готовим…' : 'Приготовить'}
                    </button>
                  </div>
                  {!recipe.canCook && (
                    <p className="cook-hint">
                      Приготовить можно, когда на кухне хватает всех продуктов.
                    </p>
                  )}
                  {cookFeedback?.id === recipe.id && (
                    <p
                      className={
                        cookFeedback.kind === 'error'
                          ? 'cook-feedback cook-feedback-error'
                          : 'cook-feedback'
                      }
                    >
                      {cookFeedback.text}
                      {cookFeedback.kind === 'success' && (
                        <>
                          {' '}
                          <button type="button" className="link-button" onClick={onGoToCalendar}>
                            Открыть календарь
                          </button>
                        </>
                      )}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
