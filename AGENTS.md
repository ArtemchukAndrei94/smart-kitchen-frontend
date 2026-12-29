# AGENTS.md — Умная кухня: frontend

Веб-интерфейс учебного приложения «Умная кухня»: React 19 + TypeScript + Vite 8, линтер Oxlint.
Backend — соседний репозиторий `../backend` (Kotlin/Spring Boot, http://localhost:8080); Vite проксирует `/api/*` на него.

## Команды

```powershell
npm run dev      # http://localhost:5173, прокси /api → :8080
npm run lint     # Oxlint
npm run build    # проверка типов (tsc -b) и production-сборка
```

Backend запускается отдельно из `..\backend` (см. его `AGENTS.md`).

## Правила

- Интерфейс и README — по-русски; формулировки «на кухне».
- Вкладка «Продукты» — компонент `ProductsTab.tsx` (идентификатор вкладки `products`).
- Рецепты переключаются табами по приёмам пищи (`BREAKFAST`, `LUNCH`, `DINNER`, `role="tablist"` в `RecipesTab.tsx`); порядок и подписи — в `src/meals.ts`, поле `meal` обязательно в `RecipeInput` и приходит в `RecipeView`.
- Типы DTO и запросы — в `src/api.ts`, синхронизировать с backend-DTO (`CookedDish`, `Recipe` и т.д.).
- Форматирование количеств, дат и месяцев — в `src/format.ts`, не дублировать по компонентам.
- После правок `npm run lint` и `npm run build` должны быть чистыми (без предупреждений).
- Vite watcher иногда пропускает правки (отдаёт старый модуль, ошибки вида «X is not a function») — при подозрении перезапустите dev-сервер и проверьте, что реально отдаёт `http://localhost:5173/src/App.tsx`.
- Живая проверка в браузере: временные рецепты/продукты потом удалять и возвращать состояние backend как было (реальные данные пользователя — в `../backend/data/smart-kitchen.mv.db`).
- Браузерный инструмент: `browser.fill`/`browser.click` не всегда обновляют React-состояние; для `<input type="date">` и кнопки «Приготовить» помогает нативный setter + `input` event и `element.click()` через `browser.evaluate`.

## Проверка и коммиты

- После изменений: `npm run lint`, `npm run build`, затем живой сценарий в браузере на запущенных backend и Vite.
- Изменения API/поведения — отражать в `README.md`.
- Один коммит на спринт, сообщение на английском (например, `Add ...`).
- Пользователь — ученик: объясняйте, что и зачем сделано, и предлагайте следующий шаг.
