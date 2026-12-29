import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { MealCode, RecipeIngredientInput, RecipeInput, UnitCode, UnitOption } from '../api'
import { getErrorMessage } from '../format'
import { MEALS } from '../meals'

interface RecipeFormProps {
  units: UnitOption[]
  onCreate: (input: RecipeInput) => Promise<void>
  onCancel: () => void
}

interface IngredientRow {
  key: number
  name: string
  quantity: string
  unit: UnitCode
}

export function RecipeForm({ units, onCreate, onCancel }: RecipeFormProps) {
  const defaultUnit = units[0]?.code ?? 'PIECE'
  const nextKey = useRef(1)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [cookingTime, setCookingTime] = useState('')
  const [meal, setMeal] = useState<MealCode>('BREAKFAST')
  const [ingredients, setIngredients] = useState<IngredientRow[]>([
    { key: 0, name: '', quantity: '', unit: defaultUnit },
  ])
  const [stepsText, setStepsText] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const updateIngredient = (key: number, patch: Partial<Omit<IngredientRow, 'key'>>) => {
    setIngredients((previous) =>
      previous.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    )
  }

  const addIngredient = () => {
    const key = nextKey.current
    nextKey.current += 1
    setIngredients((previous) => [...previous, { key, name: '', quantity: '', unit: defaultUnit }])
  }

  const removeIngredient = (key: number) => {
    setIngredients((previous) => previous.filter((row) => row.key !== key))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setFormError('Введите название рецепта')
      return
    }

    const parsedTime = cookingTime.trim() === '' ? 0 : Number(cookingTime.replace(',', '.'))
    if (!Number.isInteger(parsedTime) || parsedTime < 0) {
      setFormError('Время приготовления должно быть целым неотрицательным числом')
      return
    }

    const parsedIngredients: RecipeIngredientInput[] = []
    for (const [index, row] of ingredients.entries()) {
      const name = row.name.trim()
      if (!name) {
        setFormError(`Введите название ингредиента №${index + 1}`)
        return
      }
      const quantity = Number(row.quantity.replace(',', '.'))
      if (!Number.isFinite(quantity) || quantity <= 0) {
        setFormError(`Количество для «${name}» должно быть положительным числом`)
        return
      }
      parsedIngredients.push({ name, quantity, unit: row.unit })
    }

    const steps = stepsText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
    if (steps.length === 0) {
      setFormError('Добавьте хотя бы один шаг приготовления (каждый шаг — с новой строки)')
      return
    }

    setBusy(true)
    setFormError(null)
    try {
      await onCreate({
        title: trimmedTitle,
        description: description.trim(),
        cookingTimeMinutes: parsedTime,
        meal,
        ingredients: parsedIngredients,
        steps,
      })
    } catch (error) {
      setFormError(getErrorMessage(error))
      setBusy(false)
    }
  }

  return (
    <section className="card recipe-form-card">
      <h2>Новый рецепт</h2>
      <form className="recipe-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <label className="field field-grow">
            <span>Название</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Например, Овощной суп"
              autoFocus
            />
          </label>
          <label className="field field-time">
            <span>Время, мин</span>
            <input
              value={cookingTime}
              onChange={(event) => setCookingTime(event.target.value)}
              placeholder="30"
              inputMode="numeric"
            />
          </label>
        </div>

        <label className="field">
          <span>Приём пищи</span>
          <select value={meal} onChange={(event) => setMeal(event.target.value as MealCode)}>
            {MEALS.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Описание</span>
          <input
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Коротко о блюде (необязательно)"
          />
        </label>

        <fieldset className="ingredients-fieldset">
          <legend>Ингредиенты</legend>
          {ingredients.map((row, index) => (
            <div className="ingredient-row" key={row.key}>
              <input
                className="ingredient-name-input"
                value={row.name}
                onChange={(event) => updateIngredient(row.key, { name: event.target.value })}
                placeholder={`Ингредиент ${index + 1}`}
                aria-label={`Название ингредиента ${index + 1}`}
              />
              <input
                className="ingredient-qty-input"
                value={row.quantity}
                onChange={(event) => updateIngredient(row.key, { quantity: event.target.value })}
                placeholder="Кол-во"
                inputMode="decimal"
                aria-label={`Количество ингредиента ${index + 1}`}
              />
              <select
                value={row.unit}
                onChange={(event) =>
                  updateIngredient(row.key, { unit: event.target.value as UnitCode })
                }
                aria-label={`Единица измерения ингредиента ${index + 1}`}
              >
                {units.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-small btn-danger"
                onClick={() => removeIngredient(row.key)}
                disabled={ingredients.length === 1}
                aria-label={`Удалить ингредиент ${index + 1}`}
              >
                ×
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-small add-ingredient-btn"
            onClick={addIngredient}
          >
            + Добавить ингредиент
          </button>
        </fieldset>

        <label className="field">
          <span>Шаги приготовления</span>
          <textarea
            value={stepsText}
            onChange={(event) => setStepsText(event.target.value)}
            rows={4}
            placeholder={'Каждый шаг — с новой строки, например:\nНарежьте овощи\nВарите 15 минут'}
          />
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Сохраняем…' : 'Сохранить рецепт'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
            Отмена
          </button>
        </div>
        {formError && <p className="form-error">{formError}</p>}
      </form>
    </section>
  )
}
