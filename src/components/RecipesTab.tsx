import { useState } from 'react'
import type { RecipeInput, RecipeView, UnitOption } from '../api'
import { formatQuantity, getErrorMessage, unitLabel } from '../format'
import { RecipeForm } from './RecipeForm'

type Filter = 'all' | 'cookable' | 'missing'

interface RecipesTabProps {
  recipes: RecipeView[]
  units: UnitOption[]
  selectedIds: number[]
  onToggleSelected: (id: number) => void
  onCreateRecipe: (input: RecipeInput) => Promise<void>
  onDeleteRecipe: (id: number) => Promise<void>
}

export function RecipesTab({
  recipes,
  units,
  selectedIds,
  onToggleSelected,
  onCreateRecipe,
  onDeleteRecipe,
}: RecipesTabProps) {
  const [filter, setFilter] = useState<Filter>('all')
  const [showForm, setShowForm] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const cookableCount = recipes.filter((recipe) => recipe.canCook).length
  const missingCount = recipes.length - cookableCount

  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: `Все (${recipes.length})` },
    { value: 'cookable', label: `Можно приготовить (${cookableCount})` },
    { value: 'missing', label: `Нужно докупить (${missingCount})` },
  ]

  const visibleRecipes = recipes.filter((recipe) => {
    if (filter === 'cookable') return recipe.canCook
    if (filter === 'missing') return !recipe.canCook
    return true
  })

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

  return (
    <div className="tab-layout">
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
          }}
        />
      )}

      {actionError && <p className="form-error">{actionError}</p>}

      {visibleRecipes.length === 0 ? (
        <p className="empty">
          {recipes.length === 0
            ? 'Рецептов пока нет — нажмите «Добавить рецепт».'
            : 'В этой категории пока нет рецептов.'}
        </p>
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
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
