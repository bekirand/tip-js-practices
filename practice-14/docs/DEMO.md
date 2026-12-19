# Сценарий итоговой демонстрации (DEMO)

## Основной сценарий (8–10 минут)

1. **0:00–1:00 — Релиз и архитектура:** показать `package.json` (`1.0.0`), `git status`, структуру `src/` (`health.js`, `logger.js`, `lifecycle.js`).
2. **1:00–2:00 — Запуск контейнеров:** выполнить `docker compose up --build -d`, `docker compose ps`, `npm run smoke`.
3. **2:00–4:00 — Основной CRUD-сценарий:** `GET /api/tasks`, `POST /api/tasks`, `PATCH /api/tasks/:id`, фильтрация.
4. **4:00–5:00 — Валидация и ошибки:** отправить некорректный `POST` и убедиться в безопасном `400 VALIDATION_ERROR`.
5. **5:00–6:00 — Постоянство данных:** выполнить `docker compose restart api` и повторно прочитать созданную задачу.
6. **6:00–7:00 — Наблюдаемость:** показать `X-Request-Id`, `GET /health/live`, `GET /health/ready` и JSON-логи в `docker compose logs api`.
7. **7:00–8:00 — Quality gate и CI:** выполнить `npm run quality` (56/56) и показать `.github/workflows/quality.yml`.
8. **8:00–9:00 — Вариант 3:** показать таймаут в `src/health.js` и прохождение теста в `tests/integration/health.test.js`.

## Запасной сценарий

При отсутствии доступа к Docker на демонстрационной машине запускается локальный прогон: `npm run quality`, `npm run test:db`, `npm run release:files` и `npm start` против локальной PostgreSQL с демонстрацией `/health/live`, `/health/ready`, `/api/health` и JSON-логов в консоли.
