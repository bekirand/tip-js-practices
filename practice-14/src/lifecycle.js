function closeServer(server) {
  if (!server || typeof server.close !== 'function') {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

export function createShutdown({ server, pool, logger, timeoutMs = 10000 } = {}) {
  let pending = null;

  return function shutdown(signal) {
    if (pending) {
      return pending;
    }

    pending = (async () => {
      let timer;
      const runClose = async () => {
        await closeServer(server);
        if (pool && typeof pool.end === 'function') {
          await pool.end();
        }
        logger?.info('shutdown_complete', { signal });
      };

      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => {
          const timeoutError = new Error(`Превышен таймаут завершения (${timeoutMs} мс).`);
          logger?.error('shutdown_timeout', { signal, timeoutMs });
          reject(timeoutError);
        }, timeoutMs);
      });

      try {
        await Promise.race([runClose(), timeoutPromise]);
      } finally {
        clearTimeout(timer);
      }
    })();

    return pending;
  };
}
