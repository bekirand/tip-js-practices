import { Router } from 'express';

// Проверка готовности БД с ограничением времени ожидания (Вариант 3).
async function pingWithTimeout(store, timeoutMs) {
  let timer;
  try {
    return await Promise.race([
      Promise.resolve().then(() => store.ping()),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Readiness ping timeout')), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export function createHealthRouter({
  store,
  releaseVersion = '0.0.0-local',
  readyTimeoutMs = 3000,
} = {}) {
  if (!store || typeof store.ping !== 'function') {
    throw new TypeError('Для health router требуется store.ping().');
  }

  const router = Router({ caseSensitive: true });

  router.get('/live', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  router.get('/ready', async (req, res) => {
    try {
      const ok = await pingWithTimeout(store, readyTimeoutMs);
      if (ok) {
        return res.status(200).json({ status: 'ready', version: releaseVersion });
      }
      return res.status(503).json({ status: 'not_ready', version: releaseVersion });
    } catch {
      return res.status(503).json({ status: 'not_ready', version: releaseVersion });
    }
  });

  return router;
}
