import { CacheHandler } from '@fortedigital/nextjs-cache-handler'
import createRedisHandler from '@fortedigital/nextjs-cache-handler/redis-strings'
import createLruHandler from '@fortedigital/nextjs-cache-handler/local-lru'
import { createClient } from 'redis'

CacheHandler.onCreation(async () => {
  // In-memory fallback: not shared across instances/pods, but keeps caching
  // working (instead of a total no-op) when Redis isn't configured or reachable,
  // e.g. in staging environments without a Redis instance.
  const localHandler = createLruHandler({
    maxItemsNumber: 1000,
    maxItemSizeBytes: 1024 * 1024 * 50
  })

  if (process.env.REDIS_AVAILABLE == null) {
    console.info('REDIS_AVAILABLE not set; using in-memory cache handler only.')
    return { handlers: [localHandler] }
  }

  let client

  try {
    client = createClient({
      url: process.env.REDIS_URL ?? 'redis://localhost:6379',
      socket: {
        // node-redis retries forever by default, so an unreachable Redis would
        // otherwise hang client.connect() indefinitely instead of ever hitting
        // the catch block below and falling back to the in-memory handler.
        connectTimeout: 2000,
        reconnectStrategy: (retries) => {
          if (retries > 2) return new Error('Redis reconnect attempts exhausted')
          return Math.min(retries * 200, 1000)
        }
      }
    })

    client.on('error', (error) => {
      console.error('Redis error:', error.message)
    })
  } catch (error) {
    console.warn('Failed to create Redis client:', error)
    return { handlers: [localHandler] }
  }

  let redisHandler

  try {
    console.info('Connecting Redis client...')

    await client.connect()

    console.info('Redis client connected.')

    redisHandler = await createRedisHandler({
      client,
      timeoutMs: 5000
    })
  } catch (error) {
    console.warn('Failed to connect Redis client, falling back to in-memory cache handler:', error)
    client
      .disconnect()
      .then(() => {
        console.info('  ** Redis client disconnected. **')
      })
      .catch(() => {
        console.warn('Failed to quit the Redis client after failing to connect.')
      })
    return { handlers: [localHandler] }
  }

  // Redis first (shared across instances), local-lru as a fallback: if Redis
  // errors on a given read after this point, CacheHandler falls through to it
  // automatically instead of the request going fully uncached.
  return {
    handlers: [redisHandler, localHandler]
  }
})

export default CacheHandler
