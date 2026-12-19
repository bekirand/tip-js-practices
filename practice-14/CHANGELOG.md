# Журнал изменений (CHANGELOG)

## [1.0.0] — 2026-12-14

### Добавлено

- Выделенные эндпоинты состояния `GET /health/live` (liveness) и `GET /health/ready` (readiness с таймаутом проверки БД по варианту 3).
- Структурированное JSON-логирование с уровнями `debug`/`info`/`warn`/`error`, автоматической генерацией `X-Request-Id` и маскированием чувствительных полей (`password`, `authorization`, `cookie`, `connectionString`).
- Корректное завершение процесса `createShutdown` по сигналам `SIGINT` и `SIGTERM` с ограничением таймаута и закрытием пула PostgreSQL.
- Двухэтапный production `Dockerfile`, `compose.yaml` для запуска API + PostgreSQL и CI-пайплайн `.github/workflows/quality.yml`.
- 15 новых автоматических тестов релизного слоя и варианта 3 (итого 56 локальных тестов + DB-тест).

### Изменено

- Расширена конфигурация `readConfig`: добавлены `API_HOST`, `NODE_ENV`, `LOG_LEVEL`, `RELEASE_VERSION` и запрет `ENABLE_DEBUG_RESET=true` в `production`.
- Точка входа `src/server.js` переведена на структурированные JSON-логи вместо `console.log`.

### Исправлено

- Исключена утечка query-параметров и чувствительных заголовков в журналы HTTP-запросов.
