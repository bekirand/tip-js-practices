import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const LEVELS = Object.freeze({
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
});

const SENSITIVE_KEYS = new Set(['password', 'authorization', 'cookie', 'connectionstring']);

function redactValue(value) {
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item));
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [key, entry] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        clean[key] = '[REDACTED]';
      } else {
        clean[key] = redactValue(entry);
      }
    }
    return clean;
  }
  return value;
}

export function createLogger({
  level = 'info',
  output = process.stdout,
  clock = () => new Date(),
} = {}) {
  if (!Object.hasOwn(LEVELS, level)) {
    throw new RangeError(`Неизвестный уровень логирования: ${level}`);
  }
  const threshold = LEVELS[level];

  function write(entryLevel, event, fields = {}) {
    if (LEVELS[entryLevel] < threshold) {
      return;
    }
    const safeFields = fields && typeof fields === 'object' ? redactValue(fields) : {};
    const record = {
      timestamp: clock().toISOString(),
      level: entryLevel,
      event,
      ...safeFields,
    };
    output.write(`${JSON.stringify(record)}\n`);
  }

  return {
    debug: (event, fields) => write('debug', event, fields),
    info: (event, fields) => write('info', event, fields),
    warn: (event, fields) => write('warn', event, fields),
    error: (event, fields) => write('error', event, fields),
  };
}

export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = () => performance.now(),
} = {}) {
  if (!logger || typeof logger.info !== 'function') {
    throw new TypeError('Для requestLogger требуется logger.');
  }

  return (req, res, next) => {
    const requestId = createRequestId();
    const started = clock();
    const path = (req.originalUrl ?? req.url ?? '/').split('?')[0];
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    res.on('finish', () => {
      const durationMs = Number((clock() - started).toFixed(2));
      logger.info('http_request', {
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs,
      });
    });

    next();
  };
}
