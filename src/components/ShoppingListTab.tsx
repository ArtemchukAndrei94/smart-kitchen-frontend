import type { RecipeView, ShoppingListResponse, UnitOption } from '../api'
import { formatQuantity, unitLabel } from '../format'

interface ShoppingListTabProps {
  recipes: RecipeView[]
  selectedIds: number[]
  shoppingList: ShoppingListResponse | null
  loading: boolean
  error: string | null
  units: UnitOption[]
  onRemove: (id: number) => void
  onGoToRecipes: () => void
}

export function ShoppingListTab({
  recipes,
  selectedIds,
  shoppingList,
  loading,
  error,
  units,
  onRemove,
  onGoToRecipes,
}: ShoppingListTabProps) {
  const selectedRecipes = recipes.filter((recipe) => selectedIds.includes(recipe.id))

  if (selectedIds.length === 0) {
    return (
      <section className="card state-card-inline">
        <h2>Список покупок пока пуст</h2>
        <p className="muted">
          Отметьте блюда на вкладке «Рецепты» — мы посчитаем, чего не хватает с учётом того, что уже
          есть в холодильнике.
        </p>
        <button type="button" className="btn btn-primary" onClick={onGoToRecipes}>
          Перейти к рецептам
        </button>
      </section>
    )
  }

  return (
    <section className="card">
      <div className="card-header">
        <h2>Что нужно докупить</h2>
        <span className="muted">выбрано рецептов: {selectedRecipes.length}</span>
      </div>

      <div className="selected-chip-list">
        {selectedRecipes.map((recipe) => (
          <span key={recipe.id} className="selected-chip">
            {recipe.title}
            <button
              type="button"
              aria-label={`Убрать «${recipe.title}» из списка`}
              onClick={() => onRemove(recipe.id)}
            >
              ×
            </button>
          </span>
        ))}
      </div>

      {selectedRecipes.length > 1 && (
        <p className="hint">
          Продукты учитываются суммарно на все выбранные блюда: остаток в холодильнике вычитается один
          раз.
        </p>
      )}

      {loading && <p className="empty">Считаем список покупок…</p>}

      {!loading && error && <p className="form-error">{error}</p>}

      {!loading && !error && shoppingList && shoppingList.items.length === 0 && (
        <div className="success-box">
          Всё есть в холодильнике — покупать ничего не нужно 🎉
        </div>
      )}

      {!loading && !error && shoppingList && shoppingList.items.length > 0 && (
        <ul className="shopping-list">
          {shoppingList.items.map((item, index) => (
            <li key={`${item.name}-${index}`} className="shopping-item">
              <span className="shopping-name">{item.name}</span>
              <span className="shopping-amount">
                {formatQuantity(item.quantity)} {unitLabel(units, item.unit)}
              </span>
              <span className="shopping-for">Для: {item.requiredBy.join(', ')}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
