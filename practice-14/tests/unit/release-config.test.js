import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

const baseEnv = { DATABASE_URL: 'postgresql://user:secret@127.0.0.1:5432/tip_tasks' };

test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  assert.equal(readConfig({ ...baseEnv, API_HOST: '0.0.0.0' }).host, '0.0.0.0');
  assert.equal(readConfig(baseEnv).host, '127.0.0.1');
  for (const badHost of ['', '   ', '127.0.0.1 extra', 'a'.repeat(256)]) {
    assert.throws(() => readConfig({ ...baseEnv, API_HOST: badHost }), /API_HOST/, badHost);
  }
});

test('readConfig применяет безопасные значения NODE_ENV, LOG_LEVEL и RELEASE_VERSION', () => {
  const config = readConfig(baseEnv);
  assert.equal(config.environment, 'development');
  assert.equal(config.logLevel, 'info');
  assert.equal(config.releaseVersion, '0.0.0-local');

  const prod = readConfig({
    ...baseEnv,
    NODE_ENV: 'production',
    LOG_LEVEL: 'warn',
    RELEASE_VERSION: '1.0.0',
  });
  assert.equal(prod.environment, 'production');
  assert.equal(prod.logLevel, 'warn');
  assert.equal(prod.releaseVersion, '1.0.0');
});

test('readConfig отклоняет неизвестные environment, log level и release version', () => {
  assert.throws(() => readConfig({ ...baseEnv, NODE_ENV: 'staging' }), /NODE_ENV/);
  assert.throws(() => readConfig({ ...baseEnv, LOG_LEVEL: 'trace' }), /LOG_LEVEL/);
  assert.throws(() => readConfig({ ...baseEnv, RELEASE_VERSION: '1.0.0 bad!' }), /RELEASE_VERSION/);
});

test('readConfig запрещает ENABLE_DEBUG_RESET=true в production', () => {
  assert.throws(
    () => readConfig({ ...baseEnv, NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'true' }),
    /ENABLE_DEBUG_RESET.*production/i,
  );
  assert.equal(
    readConfig({ ...baseEnv, NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'false' })
      .enableDebugReset,
    false,
  );
});
