import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createLogger, requestLogger } from '../../src/logger.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

function memoryOutput() {
  const lines = [];
  return {
    lines,
    write(chunk) {
      lines.push(chunk);
    },
  };
}

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const output = memoryOutput();
  const logger = createLogger({
    level: 'info',
    output,
    clock: () => new Date('2026-12-14T12:00:00.000Z'),
  });

  logger.info('server_started', { port: 5505 });

  assert.equal(output.lines.length, 1);
  assert.ok(output.lines[0].endsWith('\n'));
  const parsed = JSON.parse(output.lines[0]);
  assert.deepEqual(parsed, {
    timestamp: '2026-12-14T12:00:00.000Z',
    level: 'info',
    event: 'server_started',
    port: 5505,
  });
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const output = memoryOutput();
  const logger = createLogger({ level: 'warn', output });

  logger.debug('dbg_event');
  logger.info('info_event');
  logger.warn('warn_event');
  logger.error('err_event');

  assert.equal(output.lines.length, 2);
  assert.equal(JSON.parse(output.lines[0]).level, 'warn');
  assert.equal(JSON.parse(output.lines[1]).level, 'error');
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const output = memoryOutput();
  const logger = createLogger({ level: 'debug', output });

  logger.info('auth_check', {
    password: 'secret-password',
    Authorization: 'Bearer top-secret',
    nested: {
      cookie: 'sid=abc',
      connectionString: 'postgresql://user:pass@localhost/db',
      safe: 'visible',
    },
  });

  const raw = output.lines[0];
  assert.doesNotMatch(raw, /secret-password|top-secret|sid=abc|postgresql:/);
  const parsed = JSON.parse(raw);
  assert.equal(parsed.password, '[REDACTED]');
  assert.equal(parsed.Authorization, '[REDACTED]');
  assert.equal(parsed.nested.cookie, '[REDACTED]');
  assert.equal(parsed.nested.connectionString, '[REDACTED]');
  assert.equal(parsed.nested.safe, 'visible');
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', async () => {
  const output = memoryOutput();
  const logger = createLogger({
    level: 'info',
    output,
    clock: () => new Date('2026-12-14T12:00:00.000Z'),
  });
  let ticks = 100;
  const app = createApp({ store: createFakeStore() });
  // Проверка работы middleware напрямую через Express-приложение.
  const loggedApp = createApp({ store: createFakeStore(), logger });
  assert.ok(
    typeof requestLogger({ logger, createRequestId: () => 'req-1', clock: () => (ticks += 5) }) ===
      'function',
  );
  void app;

  const running = await startServer(loggedApp);
  try {
    const { response } = await request(running.origin, '/api/tasks?q=secret_query');
    assert.equal(response.status, 200);
    const requestId = response.headers.get('x-request-id');
    assert.ok(requestId && requestId.length > 0);

    assert.equal(output.lines.length, 1);
    const entry = JSON.parse(output.lines[0]);
    assert.equal(entry.event, 'http_request');
    assert.equal(entry.requestId, requestId);
    assert.equal(entry.method, 'GET');
    assert.equal(entry.path, '/api/tasks');
    assert.equal(entry.status, 200);
    assert.equal(typeof entry.durationMs, 'number');
    assert.ok(entry.durationMs >= 0);
  } finally {
    await running.close();
  }
});
