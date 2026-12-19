import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

async function withApp(options, run) {
  const running = await startServer(createApp(options));
  try {
    await run(running.origin);
  } finally {
    await running.close();
  }
}

test('GET /health/live отвечает 200 без обращения к PostgreSQL', async () => {
  const explodingStore = {
    ...createFakeStore(),
    async ping() {
      throw new Error('ping не должен вызываться в /health/live');
    },
  };
  await withApp({ store: explodingStore, releaseVersion: '1.0.0' }, async (origin) => {
    const { response, body } = await request(origin, '/health/live');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { status: 'ok' });
  });
});

test('GET /health/ready отвечает 200 и сообщает версию при доступной базе', async () => {
  await withApp({ store: createFakeStore(), releaseVersion: '1.0.0' }, async (origin) => {
    const { response, body } = await request(origin, '/health/ready');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { status: 'ready', version: '1.0.0' });
  });
});

test('GET /health/ready отвечает 503 без внутренних деталей при отказе базы', async () => {
  const brokenStore = {
    ...createFakeStore(),
    async ping() {
      throw Object.assign(new Error('SECRET_DB_HOST_5432'), { code: '08006' });
    },
  };
  await withApp({ store: brokenStore, releaseVersion: '1.0.0' }, async (origin) => {
    const { response, body } = await request(origin, '/health/ready');
    assert.equal(response.status, 503);
    assert.deepEqual(body, { status: 'not_ready', version: '1.0.0' });
    assert.doesNotMatch(JSON.stringify(body), /SECRET_DB_HOST_5432|08006/);
  });
});

// Вариант 3: ограничение времени readiness-проверки и 503 при зависшем ping.
test('вариант 3: GET /health/ready возвращает 503 по таймауту при зависшем ping', async () => {
  const hangingStore = {
    ...createFakeStore(),
    ping() {
      return new Promise(() => {});
    },
  };
  await withApp(
    { store: hangingStore, releaseVersion: '1.0.0', readyTimeoutMs: 40 },
    async (origin) => {
      const { response, body } = await request(origin, '/health/ready');
      assert.equal(response.status, 503);
      assert.deepEqual(body, { status: 'not_ready', version: '1.0.0' });
    },
  );
});
