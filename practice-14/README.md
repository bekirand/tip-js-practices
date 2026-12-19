# Практическая работа № 14 — релизная версия Task Tracker API (v1.0.0)

- **Автор:** Белишко Кирилл Андреевич
- **Группа:** ЭФБО-17-25
- **Вариант:** 3 (ограничение времени readiness-проверки и `503` при зависшем `ping`)
- **Версия релиза:** `1.0.0`
- **Стек:** Node.js 24.x, Express 5, PostgreSQL, Docker Compose, GitHub Actions

## Архитектура

`HTTP-клиент → Express (requestLogger, CORS, /health, /api) → task-validation → store (pg Pool) → PostgreSQL`

## Требования

- Node.js 24.x, npm 11.x
- PostgreSQL 17/18 или Docker Engine + Docker Compose v2

## Переменные окружения (без секретов)

Шаблон переменных находится в `.env.example`:

- `API_HOST` (по умолчанию `127.0.0.1`)
- `API_PORT` (по умолчанию `5505`)
- `DATABASE_URL` (обязательно)
- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` (для Docker Compose)
- `ENABLE_DEBUG_RESET` (`true`/`false`, запрещено включать в `production`)
- `NODE_ENV` (`development`, `test`, `production`)
- `LOG_LEVEL` (`debug`, `info`, `warn`, `error`)
- `RELEASE_VERSION` (например `1.0.0`)

## Запуск

### Локально

```bash
npm ci
cp .env.example .env
npm run db:prepare
npm start
```

### Через Docker Compose

```bash
docker compose up --build -d
docker compose ps
npm run smoke
```

## Endpoints состояния

- `GET /health/live` — liveness-проверка процесса (`200 {"status":"ok"}`), не обращается к БД.
- `GET /health/ready` — readiness-проверка (`200 {"status":"ready","version":"1.0.0"}` или `503 {"status":"not_ready","version":"1.0.0"}` при отказе/таймауте БД).
- `GET /api/health` — статус API и соединения с БД (`200 {"data":{"status":"ok","database":"connected"}}`).

## Проверки и CI

```bash
npm run quality
npm run test:db
npm run release:files
npm run smoke
```

- Локальный quality gate: **56 тестов** (41 базовый + 14 релизных + 1 тест варианта 3), Prettier, ESLint, отсутствие `only/skip/todo`, покрытие выше порогов (85/85/75%).
- CI-пайплайн настроен в `.github/workflows/quality.yml`.

## Индивидуальный вариант (Вариант 3)

Реализовано ограничение времени readiness-проверки `pingWithTimeout(store, readyTimeoutMs)` в `src/health.js`. При зависании `store.ping()` запрос завершается по таймауту, таймер очищается в `finally`, и клиент получает `503 {"status":"not_ready","version":"1.0.0"}`. Покрыто тестом в `tests/integration/health.test.js`.

## Известные ограничения

- Отсутствует авторизация пользователей и HTTPS-терминация (предполагается reverse proxy в эксплуатации).
- Контейнерный запуск рассчитан на один узел (Docker Compose).
