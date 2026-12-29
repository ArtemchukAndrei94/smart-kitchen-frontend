import { useCallback, useEffect, useState } from 'react'
import './App.css'
import { api } from './api'
import type {
  Product,
  ProductInput,
  PurchaseInput,
  RecipeInput,
  RecipeView,
  ShoppingListResponse,
  UnitOption,
} from './api'
import { CalendarTab } from './components/CalendarTab'
import { ProductsTab } from './components/ProductsTab'
import { RecipesTab } from './components/RecipesTab'
import { ShoppingListTab } from './components/ShoppingListTab'
import { getErrorMessage } from './format'

type Tab = 'products' | 'recipes' | 'shopping' | 'calendar'

interface ShoppingResult {
  ids: number[]
  version: number
  data: ShoppingListResponse | null
  error: string | null
}

function App() {
  const [tab, setTab] = useState<Tab>('products')

  const [units, setUnits] = useState<UnitOption[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [recipes, setRecipes] = useState<RecipeView[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [shoppingResult, setShoppingResult] = useState<ShoppingResult | null>(null)

  // Что уже отмечено купленным за этот «поход в магазин» — фактически купленные количества.
  const [purchasedItems, setPurchasedItems] = useState<PurchaseInput[]>([])

  // Меняется после любого изменения продуктов — чтобы пересчитать список покупок.
  const [dataVersion, setDataVersion] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const [unitsData, productsData, recipesData] = await Promise.all([
          api.getUnits(),
          api.getProducts(),
          api.getRecipes(),
        ])
        if (cancelled) return
        setUnits(unitsData)
        setProducts(productsData)
        setRecipes(recipesData)
        setLoadError(null)
      } catch (error) {
        if (!cancelled) setLoadError(getErrorMessage(error))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const refreshStock = useCallback(async () => {
    const [productsData, recipesData] = await Promise.all([api.getProducts(), api.getRecipes()])
    setProducts(productsData)
    setRecipes(recipesData)
    setDataVersion((version) => version + 1)
  }, [])

  const handleCreateProduct = useCallback(
    async (input: ProductInput) => {
      await api.createProduct(input)
      await refreshStock()
    },
    [refreshStock],
  )

  const handleUpdateProduct = useCallback(
    async (id: number, input: ProductInput) => {
      await api.updateProduct(id, input)
      await refreshStock()
    },
    [refreshStock],
  )

  const handleDeleteProduct = useCallback(
    async (id: number) => {
      await api.deleteProduct(id)
      await refreshStock()
    },
    [refreshStock],
  )

  const refreshRecipes = useCallback(async () => {
    const recipesData = await api.getRecipes()
    setRecipes(recipesData)
    setDataVersion((version) => version + 1)
  }, [])

  const handleCreateRecipe = useCallback(
    async (input: RecipeInput) => {
      await api.createRecipe(input)
      await refreshRecipes()
    },
    [refreshRecipes],
  )

  const handleDeleteRecipe = useCallback(
    async (id: number) => {
      await api.deleteRecipe(id)
      setSelectedIds((previous) => previous.filter((item) => item !== id))
      await refreshRecipes()
    },
    [refreshRecipes],
  )

  // Приготовили блюдо: backend списал продукты и записал его в календарь — обновляем остатки и рецепты.
  const handleCookRecipe = useCallback(
    async (id: number, date: string) => {
      await api.cookRecipe(id, date)
      await refreshStock()
    },
    [refreshStock],
  )

  const toggleSelected = useCallback((id: number) => {
    setSelectedIds((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id],
    )
  }, [])

  const removeSelected = useCallback((id: number) => {
    setSelectedIds((previous) => previous.filter((item) => item !== id))
  }, [])

  const handlePurchaseItem = useCallback(
    async (item: PurchaseInput) => {
      await api.purchaseProduct(item)
      await refreshStock()
      setPurchasedItems((previous) => {
        const alreadyBought = previous.find(
          (purchased) => purchased.name === item.name && purchased.unit === item.unit,
        )
        if (!alreadyBought) return [...previous, item]
        // Покупали этот же продукт в этой же единице несколько раз — показываем суммарно.
        return previous.map((purchased) =>
          purchased === alreadyBought
            ? {
                ...purchased,
                quantity: Math.round((purchased.quantity + item.quantity) * 100) / 100,
              }
            : purchased,
        )
      })
    },
    [refreshStock],
  )

  const clearPurchasedItems = useCallback(() => {
    setPurchasedItems([])
  }, [])

  useEffect(() => {
    if (selectedIds.length === 0) return

    let cancelled = false

    api
      .getShoppingList(selectedIds)
      .then((data) => {
        if (!cancelled) {
          setShoppingResult({ ids: selectedIds, version: dataVersion, data, error: null })
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setShoppingResult({
            ids: selectedIds,
            version: dataVersion,
            data: null,
            error: getErrorMessage(error),
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [selectedIds, dataVersion])

  // Результат актуален, только если он получен для текущей выборки и текущего состава продуктов на кухне.
  const currentShopping =
    shoppingResult?.ids === selectedIds && shoppingResult.version === dataVersion
      ? shoppingResult
      : null
  const effectiveShoppingLoading = selectedIds.length > 0 && currentShopping === null

  if (loading) {
    return (
      <div className="app-shell">
        <p className="state-message">Загружаем кухню…</p>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="app-shell">
        <div className="card state-card">
          <h1>Не удалось загрузить данные</h1>
          <p className="form-error">{loadError}</p>
          <p className="muted">Проверьте, что backend запущен на http://localhost:8080</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            Повторить
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-icon" aria-hidden="true">
            🍳
          </span>
          <div>
            <h1>Умная кухня</h1>
            <p className="muted">Что есть на кухне, что приготовить и что докупить</p>
          </div>
        </div>

        <nav className="tabs" aria-label="Разделы">
          <button
            type="button"
            className={tab === 'products' ? 'tab tab-active' : 'tab'}
            onClick={() => setTab('products')}
          >
            Продукты <span className="tab-count">{products.length}</span>
          </button>
          <button
            type="button"
            className={tab === 'recipes' ? 'tab tab-active' : 'tab'}
            onClick={() => setTab('recipes')}
          >
            Рецепты <span className="tab-count">{recipes.length}</span>
          </button>
          <button
            type="button"
            className={tab === 'shopping' ? 'tab tab-active' : 'tab'}
            onClick={() => setTab('shopping')}
          >
            Список покупок
            {selectedIds.length > 0 && <span className="tab-count">{selectedIds.length}</span>}
          </button>
          <button
            type="button"
            className={tab === 'calendar' ? 'tab tab-active' : 'tab'}
            onClick={() => setTab('calendar')}
          >
            Календарь
          </button>
        </nav>
      </header>

      <main>
        {tab === 'products' && (
          <ProductsTab
            products={products}
            units={units}
            onCreate={handleCreateProduct}
            onUpdate={handleUpdateProduct}
            onDelete={handleDeleteProduct}
          />
        )}

        {tab === 'recipes' && (
          <RecipesTab
            recipes={recipes}
            units={units}
            selectedIds={selectedIds}
            onToggleSelected={toggleSelected}
            onCreateRecipe={handleCreateRecipe}
            onDeleteRecipe={handleDeleteRecipe}
            onCookRecipe={handleCookRecipe}
            onGoToCalendar={() => setTab('calendar')}
          />
        )}

        {tab === 'shopping' && (
          <ShoppingListTab
            recipes={recipes}
            selectedIds={selectedIds}
            shoppingList={currentShopping?.data ?? null}
            loading={effectiveShoppingLoading}
            error={currentShopping?.error ?? null}
            units={units}
            purchasedItems={purchasedItems}
            onPurchase={handlePurchaseItem}
            onClearPurchased={clearPurchasedItems}
            onRemove={removeSelected}
            onGoToRecipes={() => setTab('recipes')}
          />
        )}

        {tab === 'calendar' && (
          <CalendarTab refreshKey={dataVersion} onGoToRecipes={() => setTab('recipes')} />
        )}
      </main>
    </div>
  )
}

export default App
