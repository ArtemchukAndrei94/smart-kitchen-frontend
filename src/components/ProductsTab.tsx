import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Product, ProductInput, UnitCode, UnitOption } from '../api'
import { formatQuantity, getErrorMessage, unitLabel } from '../format'

interface ProductsTabProps {
  products: Product[]
  units: UnitOption[]
  onCreate: (input: ProductInput) => Promise<void>
  onUpdate: (id: number, input: ProductInput) => Promise<void>
  onDelete: (id: number) => Promise<void>
}

export function ProductsTab({ products, units, onCreate, onUpdate, onDelete }: ProductsTabProps) {
  const defaultUnit = units[0]?.code ?? 'PIECE'

  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState<UnitCode>(defaultUnit)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const resetForm = () => {
    setEditingId(null)
    setName('')
    setQuantity('')
    setUnit(defaultUnit)
    setFormError(null)
  }

  const startEdit = (product: Product) => {
    setEditingId(product.id)
    setName(product.name)
    setQuantity(String(product.quantity).replace('.', ','))
    setUnit(product.unit)
    setFormError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedName = name.trim()
    const parsedQuantity = Number(quantity.replace(',', '.'))

    if (!trimmedName) {
      setFormError('Введите название продукта')
      return
    }
    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setFormError('Количество должно быть положительным числом')
      return
    }

    setBusy(true)
    setFormError(null)
    try {
      const input: ProductInput = { name: trimmedName, quantity: parsedQuantity, unit }
      if (editingId === null) {
        await onCreate(input)
      } else {
        await onUpdate(editingId, input)
      }
      resetForm()
    } catch (error) {
      setFormError(getErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (id: number) => {
    setFormError(null)
    try {
      await onDelete(id)
      if (editingId === id) {
        resetForm()
      }
    } catch (error) {
      setFormError(getErrorMessage(error))
    }
  }

  return (
    <div className="tab-layout two-columns">
      <section className="card">
        <h2>{editingId === null ? 'Добавить продукт' : 'Изменить продукт'}</h2>
        <form className="product-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Название</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Например, Яйца"
              autoComplete="off"
            />
          </label>
          <div className="form-row">
            <label className="field field-grow">
              <span>Количество</span>
              <input
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                placeholder="6"
                inputMode="decimal"
              />
            </label>
            <label className="field">
              <span>Единица</span>
              <select value={unit} onChange={(event) => setUnit(event.target.value as UnitCode)}>
                {units.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {editingId === null ? 'Добавить' : 'Сохранить'}
            </button>
            {editingId !== null && (
              <button type="button" className="btn btn-ghost" onClick={resetForm} disabled={busy}>
                Отмена
              </button>
            )}
          </div>
        </form>
        {formError && <p className="form-error">{formError}</p>}
      </section>

      <section className="card">
        <div className="card-header">
          <h2>Что есть на кухне</h2>
          <span className="muted">{products.length} поз.</span>
        </div>
        {products.length === 0 ? (
          <p className="empty">На кухне пока нет продуктов — добавьте первый.</p>
        ) : (
          <ul className="product-list">
            {products.map((product) => (
              <li
                key={product.id}
                className={
                  editingId === product.id ? 'product-item product-item-editing' : 'product-item'
                }
              >
                <span className="product-name">{product.name}</span>
                <span className="product-amount">
                  {formatQuantity(product.quantity)} {unitLabel(units, product.unit)}
                </span>
                <span className="product-actions">
                  <button
                    type="button"
                    className="btn btn-small"
                    onClick={() => startEdit(product)}
                  >
                    Изменить
                  </button>
                  <button
                    type="button"
                    className="btn btn-small btn-danger"
                    onClick={() => handleDelete(product.id)}
                  >
                    Удалить
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
