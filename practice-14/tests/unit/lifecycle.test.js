import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const steps = [];
  const server = {
    close(cb) {
      steps.push('server.close');
      cb();
    },
  };
  const pool = {
    async end() {
      steps.push('pool.end');
    },
  };
  const logger = {
    info(event, fields) {
      steps.push(`${event}:${fields.signal}`);
    },
    error() {},
  };

  const shutdown = createShutdown({ server, pool, logger, timeoutMs: 500 });
  await shutdown('SIGTERM');

  assert.deepEqual(steps, ['server.close', 'pool.end', 'shutdown_complete:SIGTERM']);
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  let closeCalls = 0;
  let endCalls = 0;
  const server = {
    close(cb) {
      closeCalls += 1;
      setTimeout(cb, 10);
    },
  };
  const pool = {
    async end() {
      endCalls += 1;
    },
  };

  const shutdown = createShutdown({ server, pool, timeoutMs: 500 });
  const first = shutdown('SIGINT');
  const second = shutdown('SIGTERM');
  assert.equal(first, second);
  await Promise.all([first, second]);

  assert.equal(closeCalls, 1);
  assert.equal(endCalls, 1);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const errors = [];
  const server = {
    close() {
      // Намеренно не вызываем callback, имитируя зависшее соединение.
    },
  };
  const pool = { async end() {} };
  const logger = {
    info() {},
    error(event, fields) {
      errors.push({ event, fields });
    },
  };

  const shutdown = createShutdown({ server, pool, logger, timeoutMs: 30 });
  await assert.rejects(() => shutdown('SIGTERM'), /таймаут/i);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].event, 'shutdown_timeout');
});
