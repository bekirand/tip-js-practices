# Эксплуатационная памятка (OPERATIONS)

## 1. Запуск и проверка готовности

```bash
docker compose up --build -d
docker compose ps
npm run smoke
```

Ожидаются статусы `200` на `/health/live`, `/health/ready` и `/api/tasks`.

## 2. Безопасная остановка

```bash
docker compose down
```

Обычная остановка сохраняет volume `postgres_data`. Команда `docker compose down -v` удаляет данные БД и применяется только осознанно в учебном окружении.

## 3. Диагностика

```bash
docker compose ps
docker compose logs --tail=50 api
docker compose logs --tail=50 db
```

## 4. Резервирование и восстановление учебной базы

```bash
docker compose exec -T db pg_dump -U tip_app tip_tasks > backup.sql
docker compose exec -T db psql -U tip_app -d tip_tasks < backup.sql
```

## 5. Типовые неисправности (симптом → проверка → действие)

1. **`/health/ready` отвечает `503`, `/health/live` отвечает `200`** → проверить `docker compose ps` и логи `db` → запустить контейнер `db` (`docker compose start db`) и дождаться восстановления readiness.
2. **Процесс API не стартует с ошибкой `ENABLE_DEBUG_RESET`** → проверить `NODE_ENV` и `ENABLE_DEBUG_RESET` в `.env` → установить `ENABLE_DEBUG_RESET=false` для `production`.
3. **Порт `5505` занят (`EADDRINUSE`)** → проверить занятый порт на хосте → изменить `API_PORT` в `.env` или остановить конфликтующий процесс.
4. **Не проходит `npm run smoke` при запущенных контейнерах** → проверить `docker compose logs api` → убедиться, что применена схема `01_schema.sql` и верна переменная `DATABASE_URL`.

## 6. Ограничения

- Один экземпляр API и один контейнер PostgreSQL без кластеризации.
- Нет встроенного TLS и ролевой авторизации.
