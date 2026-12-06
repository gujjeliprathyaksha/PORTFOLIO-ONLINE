const pino = require('pino');

const logger = pino({ name: 'cache-service' });
const memoryCache = new Map();
const MAX_MEMORY_ENTRIES = 1000;
const AI_CONTEXT_MODELS = new Set([
  'Achievement',
  'AIKnowledge',
  'Certificate',
  'CareerMilestone',
  'Education',
  'Experience',
  'Profile',
  'Project',
  'Skill',
]);
let redisClient = null;
let redisReady = false;
let redisFailed = false;
let redisFailureLogged = false;

function logRedisFailure(error) {
  redisReady = false;
  redisFailed = true;
  if (!redisFailureLogged) {
    redisFailureLogged = true;
    logger.error(
      { errorName: error && error.name ? error.name : 'Error' },
      'Redis cache unavailable; using in-memory cache',
    );
  }
}

if (process.env.REDIS_URL) {
  try {
    const Redis = require('ioredis');
    redisClient = new Redis(process.env.REDIS_URL, {
      connectTimeout: 3000,
      enableOfflineQueue: false,
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      retryStrategy: (attempt) => (attempt < 3 ? attempt * 100 : null),
    });
    redisClient.on('ready', () => {
      if (!redisFailed) redisReady = true;
    });
    redisClient.on('error', logRedisFailure);
    redisClient.connect().catch(logRedisFailure);
  } catch (error) {
    logRedisFailure(error);
  }
}

function getMemoryValue(key) {
  const cached = memoryCache.get(key);
  if (!cached) return null;
  if (cached.expiresAt <= Date.now()) {
    memoryCache.delete(key);
    return null;
  }
  return cached.value;
}

async function get(key) {
  if (redisClient && redisReady && !redisFailed) {
    try {
      const cached = await redisClient.get(key);
      if (cached !== null) return JSON.parse(cached);
    } catch (error) {
      logRedisFailure(error);
    }
  }
  return getMemoryValue(key);
}

async function set(key, value, ttlSeconds = 60) {
  const ttl = Number(ttlSeconds);
  if (!Number.isFinite(ttl) || ttl <= 0) {
    await del(key);
    return;
  }

  memoryCache.delete(key);
  memoryCache.set(key, { value, expiresAt: Date.now() + ttl * 1000 });
  if (memoryCache.size > MAX_MEMORY_ENTRIES) {
    memoryCache.delete(memoryCache.keys().next().value);
  }

  if (redisClient && redisReady && !redisFailed) {
    try {
      await redisClient.set(key, JSON.stringify(value), 'EX', Math.max(1, Math.ceil(ttl)));
    } catch (error) {
      logRedisFailure(error);
    }
  }
}

async function del(prefix) {
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) memoryCache.delete(key);
  }

  if (redisClient && redisReady && !redisFailed) {
    try {
      let cursor = '0';
      do {
        const [nextCursor, keys] = await redisClient.scan(
          cursor,
          'MATCH',
          `${prefix}*`,
          'COUNT',
          100,
        );
        cursor = nextCursor;
        if (keys.length > 0) await redisClient.del(...keys);
      } while (cursor !== '0');
    } catch (error) {
      logRedisFailure(error);
    }
  }
}

async function close() {
  if (redisClient) {
    redisReady = false;
    await redisClient.quit().catch(() => redisClient.disconnect());
    redisClient = null;
  }
}

async function invalidateContent(modelName) {
  const invalidations = [del(`public:list:${modelName}:`)];
  if (AI_CONTEXT_MODELS.has(modelName)) {
    invalidations.push(del('ai:portfolio-context'));
  }
  await Promise.all(invalidations);
}

module.exports = {
  close,
  del,
  get,
  invalidateContent,
  set,
};
