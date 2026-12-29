export type Dimension = 'COUNT' | 'MASS' | 'VOLUME'

export type UnitCode =
  | 'PIECE'
  | 'GRAM'
  | 'KILOGRAM'
  | 'MILLILITER'
  | 'LITER'
  | 'TEASPOON'
  | 'TABLESPOON'

export type MealCode = 'BREAKFAST' | 'LUNCH' | 'DINNER'

export interface UnitOption {
  code: UnitCode
  label: string
  dimension: Dimension
}

export interface Product {
  id: number
  name: string
  quantity: number
  unit: UnitCode
}

export interface ProductInput {
  name: string
  quantity: number
  unit: UnitCode
}

export interface IngredientView {
  name: string
  quantity: number
  unit: UnitCode
  covered: boolean
}

export interface MissingItem {
  name: string
  quantity: number
  unit: UnitCode
}

export interface RecipeIngredientInput {
  name: string
  quantity: number
  unit: UnitCode
}

export interface RecipeInput {
  title: string
  description: string
  cookingTimeMinutes: number
  meal: MealCode
  ingredients: RecipeIngredientInput[]
  steps: string[]
}

export interface RecipeView {
  id: number
  title: string
  description: string
  cookingTimeMinutes: number
  meal: MealCode
  ingredients: IngredientView[]
  steps: string[]
  canCook: boolean
  missing: MissingItem[]
}

export interface RecipeSummary {
  id: number
  title: string
  canCook: boolean
  missingCount: number
}

export interface ShoppingListItem {
  name: string
  quantity: number
  unit: UnitCode
  requiredBy: string[]
}

export interface ShoppingListResponse {
  items: ShoppingListItem[]
  recipes: RecipeSummary[]
}

export interface PurchaseInput {
  name: string
  quantity: number
  unit: UnitCode
}

/** Запись календаря приготовленного. date — "ГГГГ-ММ-ДД"; recipeId = null, если рецепт удалён. */
export interface CookedDish {
  id: number
  recipeId: number | null
  recipeTitle: string
  date: string
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    })
  } catch {
    throw new ApiError('Не удалось связаться с сервером. Проверьте, что backend запущен.', 0)
  }

  if (!response.ok) {
    let message = `Ошибка запроса (${response.status})`
    try {
      const data = (await response.json()) as { message?: string; detail?: string }
      message = data.message ?? data.detail ?? message
    } catch {
      // тело ответа не JSON — оставляем общий текст
    }
    throw new ApiError(message, response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

export const api = {
  getUnits: () => request<UnitOption[]>('/api/units'),

  getProducts: () => request<Product[]>('/api/products'),
  createProduct: (input: ProductInput) =>
    request<Product>('/api/products', { method: 'POST', body: JSON.stringify(input) }),
  updateProduct: (id: number, input: ProductInput) =>
    request<Product>(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deleteProduct: (id: number) =>
    request<void>(`/api/products/${id}`, { method: 'DELETE' }),

  getRecipes: () => request<RecipeView[]>('/api/recipes'),
  createRecipe: (input: RecipeInput) =>
    request<RecipeView>('/api/recipes', { method: 'POST', body: JSON.stringify(input) }),
  deleteRecipe: (id: number) =>
    request<void>(`/api/recipes/${id}`, { method: 'DELETE' }),
  /** Приготовить блюдо: backend спишет продукты с кухни и запишет блюдо в календарь на дату. */
  cookRecipe: (id: number, date: string) =>
    request<CookedDish>(`/api/recipes/${id}/cook`, {
      method: 'POST',
      body: JSON.stringify({ date }),
    }),
  /** Приготовленные блюда за месяц "ГГГГ-ММ". */
  getCalendar: (month: string) =>
    request<CookedDish[]>(`/api/calendar?month=${encodeURIComponent(month)}`),
  getShoppingList: (recipeIds: number[]) =>
    request<ShoppingListResponse>('/api/shopping-list', {
      method: 'POST',
      body: JSON.stringify({ recipeIds }),
    }),
  /** Отметить позицию купленной: backend добавит её к продуктам на кухне. */
  purchaseProduct: (input: PurchaseInput) =>
    request<Product>('/api/shopping-list/purchase', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
}
