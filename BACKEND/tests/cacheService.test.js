process.env.NODE_ENV = 'test';
delete process.env.REDIS_URL;

const cacheService = require('../services/cacheService');

describe('cache service', () => {
  test('uses the in-memory cache with TTL and prefix deletion', async () => {
    const now = Date.now;
    let timestamp = now();
    jest.spyOn(Date, 'now').mockImplementation(() => timestamp);

    await cacheService.set('b11:test:one', { value: 1 }, 1);
    await cacheService.set('b11:test:two', { value: 2 }, 60);
    expect(await cacheService.get('b11:test:one')).toEqual({ value: 1 });

    timestamp += 1001;
    expect(await cacheService.get('b11:test:one')).toBeNull();
    expect(await cacheService.get('b11:test:two')).toEqual({ value: 2 });

    await cacheService.del('b11:test:');
    expect(await cacheService.get('b11:test:two')).toBeNull();
    Date.now.mockRestore();
  });

  test('invalidates public list and assistant context keys for content writes', async () => {
    await cacheService.set('public:list:Skill:{"q":"js"}', { items: [] }, 60);
    await cacheService.set('ai:portfolio-context', 'stale context', 60);

    await cacheService.invalidateContent('Skill');

    expect(await cacheService.get('public:list:Skill:{"q":"js"}')).toBeNull();
    expect(await cacheService.get('ai:portfolio-context')).toBeNull();
  });

  test('falls back to memory when an optional Redis connection fails', async () => {
    const previousRedisUrl = process.env.REDIS_URL;
    const listeners = {};
    const redisClient = {
      on(event, listener) {
        listeners[event] = listener;
        return this;
      },
      connect: jest.fn().mockRejectedValue(new Error('offline')),
      get: jest.fn(),
      set: jest.fn(),
      scan: jest.fn(),
      del: jest.fn(),
      quit: jest.fn().mockResolvedValue('OK'),
      disconnect: jest.fn(),
    };
    const logWrite = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);

    try {
      jest.resetModules();
      jest.doMock('ioredis', () => jest.fn(() => redisClient));
      process.env.REDIS_URL = 'redis://cache-test.invalid';
      const redisCache = require('../services/cacheService');
      await new Promise((resolve) => setImmediate(resolve));
      await redisCache.set('b11:fallback', { available: true }, 60);

      expect(await redisCache.get('b11:fallback')).toEqual({ available: true });
      expect(redisClient.get).not.toHaveBeenCalled();
      expect(logWrite).toHaveBeenCalledTimes(1);
      await redisCache.close();
    } finally {
      jest.dontMock('ioredis');
      jest.resetModules();
      if (previousRedisUrl === undefined) delete process.env.REDIS_URL;
      else process.env.REDIS_URL = previousRedisUrl;
      logWrite.mockRestore();
    }
  });
});
