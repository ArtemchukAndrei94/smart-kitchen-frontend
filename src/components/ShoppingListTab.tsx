import { useState } from 'react'
import type {
  PurchaseInput,
  RecipeView,
  ShoppingListItem,
  ShoppingListResponse,
  UnitCode,
  UnitOption,
} from '../api'
import { formatQuantity, getErrorMessage, unitLabel } from '../format'

interface ShoppingListTabProps {
  recipes: RecipeView[]
  selectedIds: number[]
  shoppingList: ShoppingListResponse | null
  loading: boolean
  error: string | null
  units: UnitOption[]
  purchasedItems: PurchaseInput[]
  onPurchase: (item: PurchaseInput) => Promise<void>
  onClearPurchased: () => void
  onRemove: (id: number) => void
  onGoToRecipes: () => void
}

interface PurchaseDraft {
  quantity: string
  unit: UnitCode
}

function itemKey(item: Pick<PurchaseInput, 'name' | 'unit'>): string {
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
  // Что пользователь ввёл в строке покупки (сколько и в каких единицах реально купил).
  const [drafts, setDrafts] = useState<Record<string, PurchaseDraft>>({})

  const selectedRecipes = recipes.filter((recipe) => selectedIds.includes(recipe.id))

  const updateDraft = (key: string, current: PurchaseDraft, patch: Partial<PurchaseDraft>) => {
    setDrafts((previous) => ({ ...previous, [key]: { ...(previous[key] ?? current), ...patch } }))
  }

  const handlePurchase = async (item: ShoppingListItem) => {
    if (pendingKey !== null) return

    const key = itemKey(item)
    const draft = drafts[key] ?? { quantity: formatQuantity(item.quantity), unit: item.unit }
    const rawQuantity = draft.quantity.trim().replace(',', '.')
    const quantity = Number(rawQuantity)

    setPurchaseError(null)
    if (rawQuantity === '' || !Number.isFinite(quantity) || quantity <= 0) {
      setPurchaseError(`Укажите положительное количество для «${item.name}»`)
      return
    }

    setPendingKey(key)
    try {
      await onPurchase({ name: item.name, quantity, unit: draft.unit })
      // После покупки показываем в строке актуальный остаток дефицита, а не введённое значение.
      setDrafts((previous) => {
        if (!(key in previous)) return previous
        const next = { ...previous }
        delete next[key]
        return next
      })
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
          Отмечайте купленное и при необходимости меняйте количество и единицу — например, купили
          гречку упаковкой 1 кг вместо 150 г. Продукт добавится на кухню к уже имеющемуся или новым;
          если купили меньше нужного, остаток останется в списке.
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
          {shoppingList.items.map((item) => {
            const key = itemKey(item)
            const draft = drafts[key]
            const quantityValue = draft?.quantity ?? formatQuantity(item.quantity)
            const unitValue = draft?.unit ?? item.unit
            const pending = pendingKey === key
            const busy = pendingKey !== null
            const requiredText = `${formatQuantity(item.quantity)} ${unitLabel(units, item.unit)}`
            const dimension = units.find((option) => option.code === item.unit)?.dimension
            const unitChoices = dimension
              ? units.filter((option) => option.dimension === dimension)
              : units
            const currentDraft: PurchaseDraft = { quantity: quantityValue, unit: unitValue }
            return (
              <li
                key={key}
                className={pending ? 'shopping-item shopping-item-pending' : 'shopping-item'}
              >
                <label className="shopping-check" title="Куплено — добавить на кухню">
                  <input
                    type="checkbox"
                    checked={pending}
                    onChange={() => void handlePurchase(item)}
                    disabled={busy}
                    aria-label={`Отметить «${item.name}» купленным`}
                  />
                </label>
                <span className="shopping-name">{item.name}</span>
                <span className="shopping-controls">
                  <input
                    className="shopping-qty-input"
                    value={quantityValue}
                    onChange={(event) =>
                      updateDraft(key, currentDraft, { quantity: event.target.value })
                    }
                    inputMode="decimal"
                    disabled={busy}
                    aria-label={`Сколько купить: ${item.name}`}
                  />
                  <select
                    className="shopping-unit-select"
                    value={unitValue}
                    onChange={(event) =>
                      updateDraft(key, currentDraft, { unit: event.target.value as UnitCode })
                    }
                    disabled={busy}
                    aria-label={`Единица измерения: ${item.name}`}
                  >
                    {unitChoices.map((option) => (
                      <option key={option.code} value={option.code}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </span>
                <span className="shopping-for">
                  {pending
                    ? 'Добавляем на кухню…'
                    : `Нужно: ${requiredText} · Для: ${item.requiredBy.join(', ')}`}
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
