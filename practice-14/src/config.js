const ALLOWED_ENVIRONMENTS = new Set(['development', 'test', 'production']);
const ALLOWED_LOG_LEVELS = new Set(['debug', 'info', 'warn', 'error']);

function parseHost(raw) {
  const value = raw ?? '127.0.0.1';
  if (typeof value !== 'string' || value.length === 0 || value.length > 255 || /\s/.test(value)) {
    throw new Error('API_HOST должен быть непустой строкой без пробелов длиной до 255 символов.');
  }
  return value;
}

function parsePort(raw) {
  if (!/^\d+$/.test(raw)) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  return port;
}

function parseBoolean(raw, name) {
  if (raw === undefined) {
    return false;
  }
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  throw new Error(`${name} должен быть true или false.`);
}

function parseEnum(raw, fallback, allowed, name) {
  const value = raw ?? fallback;
  if (!allowed.has(value)) {
    throw new Error(`${name} содержит недопустимое значение.`);
  }
  return value;
}

function parseReleaseVersion(raw) {
  const value = raw ?? '0.0.0-local';
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(value)) {
    throw new Error('RELEASE_VERSION должен содержать 1–64 допустимых символа.');
  }
  return value;
}

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL. Создайте .env по образцу .env.example.');
  }
  const environment = parseEnum(env.NODE_ENV, 'development', ALLOWED_ENVIRONMENTS, 'NODE_ENV');
  const enableDebugReset = parseBoolean(env.ENABLE_DEBUG_RESET, 'ENABLE_DEBUG_RESET');

  if (environment === 'production' && enableDebugReset) {
    throw new Error('ENABLE_DEBUG_RESET нельзя включать в production.');
  }

  return {
    host: parseHost(env.API_HOST),
    port: parsePort(env.API_PORT ?? '5505'),
    connectionString,
    enableDebugReset,
    environment,
    logLevel: parseEnum(env.LOG_LEVEL, 'info', ALLOWED_LOG_LEVELS, 'LOG_LEVEL'),
    releaseVersion: parseReleaseVersion(env.RELEASE_VERSION),
  };
}
