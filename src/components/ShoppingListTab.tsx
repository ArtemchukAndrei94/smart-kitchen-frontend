import { useState } from 'react'
import type { RecipeView, ShoppingListItem, ShoppingListResponse, UnitOption } from '../api'
import { formatQuantity, getErrorMessage, unitLabel } from '../format'

interface ShoppingListTabProps {
  recipes: RecipeView[]
  selectedIds: number[]
  shoppingList: ShoppingListResponse | null
  loading: boolean
  error: string | null
  units: UnitOption[]
  purchasedItems: ShoppingListItem[]
  onPurchase: (item: ShoppingListItem) => Promise<void>
  onClearPurchased: () => void
  onRemove: (id: number) => void
  onGoToRecipes: () => void
}

function itemKey(item: ShoppingListItem): string {
  return `${item.name}|${item.unit}`
}

export function ShoppingListTab({
  recipes,
  selectedIds,
  shoppingList,
  loading,
  error,
  units,
  purchasedItems,
  onPurchase,
  onClearPurchased,
  onRemove,
  onGoToRecipes,
}: ShoppingListTabProps) {
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const [purchaseError, setPurchaseError] = useState<string | null>(null)

  const selectedRecipes = recipes.filter((recipe) => selectedIds.includes(recipe.id))

  const handlePurchase = async (item: ShoppingListItem) => {
    if (pendingKey !== null) return
    setPurchaseError(null)
    setPendingKey(itemKey(item))
    try {
      await onPurchase(item)
    } catch (error) {
      setPurchaseError(getErrorMessage(error))
    } finally {
      setPendingKey(null)
    }
  }

  if (selectedIds.length === 0) {
    return (
      <section className="card state-card-inline">
        <h2>Список покупок пока пуст</h2>
        <p className="muted">
          Отметьте блюда на вкладке «Рецепты» — мы посчитаем, чего не хватает с учётом того, что уже
          есть на кухне.
        </p>
        <button type="button" className="btn btn-primary" onClick={onGoToRecipes}>
          Перейти к рецептам
        </button>
      </section>
    )
  }

  const hasItems = !loading && !error && shoppingList !== null && shoppingList.items.length > 0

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
          Продукты учитываются суммарно на все выбранные блюда: остаток на кухне вычитается один
          раз.
        </p>
      )}

      {hasItems && (
        <p className="hint">
          Отмечайте купленное — оно сразу добавится на кухню: к уже имеющемуся продукту или новым.
        </p>
      )}

      {purchaseError && <p className="form-error">{purchaseError}</p>}

      {loading && <p className="empty">Считаем список покупок…</p>}

      {!loading && error && <p className="form-error">{error}</p>}

      {!loading && !error && shoppingList && shoppingList.items.length === 0 && (
        <div className="success-box">
          Всё есть на кухне — покупать ничего не нужно 🎉
        </div>
      )}

      {hasItems && shoppingList && (
        <ul className="shopping-list">
          {shoppingList.items.map((item, index) => {
            const key = itemKey(item)
            const pending = pendingKey === key
            const busy = pendingKey !== null
            const amount = `${formatQuantity(item.quantity)} ${unitLabel(units, item.unit)}`
            return (
              <li
                key={`${item.name}-${index}`}
                className={pending ? 'shopping-item shopping-item-pending' : 'shopping-item'}
              >
                <label className="shopping-check" title="Куплено — добавить на кухню">
                  <input
                    type="checkbox"
                    checked={pending}
                    onChange={() => void handlePurchase(item)}
                    disabled={busy}
                    aria-label={`Купить «${item.name}» (${amount})`}
                  />
                </label>
                <span className="shopping-name">{item.name}</span>
                <span className="shopping-amount">{amount}</span>
                <span className="shopping-for">
                  {pending ? 'Добавляем на кухню…' : `Для: ${item.requiredBy.join(', ')}`}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {purchasedItems.length > 0 && (
        <section className="purchased-box">
          <div className="purchased-header">
            <h3>Куплено — добавлено на кухню</h3>
            <button type="button" className="btn btn-small" onClick={onClearPurchased}>
              Скрыть
            </button>
          </div>
          <ul className="purchased-list">
            {purchasedItems.map((item) => (
              <li key={itemKey(item)}>
                <span className="purchased-mark" aria-hidden="true">
                  ✓
                </span>
                <span className="purchased-name">{item.name}</span>
                <span className="purchased-amount">
                  {formatQuantity(item.quantity)} {unitLabel(units, item.unit)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  )
}
