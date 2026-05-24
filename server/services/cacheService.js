import logger from '../utils/logger.js';

/**
 * In-Memory Cache Service with TTL
 *
 * A lightweight caching layer for expensive MongoDB aggregation results.
 * Uses a plain Map with per-entry TTL tracking and automatic cleanup.
 *
 * Why not Redis?
 *  - This is a single-instance app; in-memory is sufficient
 *  - Zero infrastructure overhead
 *  - For multi-instance deployments, swap this for a Redis adapter
 *
 * Cache entries are stored as { value, expiresAt } tuples.
 * A cleanup interval runs every 60s to purge expired entries and
 * prevent memory leaks from entries that are never read after expiry.
 *
 * Default TTL: 5 minutes (300,000 ms) — long enough to absorb
 * dashboard refresh storms, short enough to reflect data changes.
 */

class CacheService {
  constructor() {
    this.cache = new Map();

    // Periodic cleanup every 60 seconds to remove expired entries
    // that were never accessed (and thus never lazily evicted)
    this._cleanupInterval = setInterval(() => {
      this._cleanup();
    }, 60 * 1000);

    // Allow the process to exit even if the interval is still running
    if (this._cleanupInterval.unref) {
      this._cleanupInterval.unref();
    }
  }

  /**
   * Retrieve a cached value by key.
   * Returns null if the key doesn't exist or has expired.
   */
  get(key) {
    const entry = this.cache.get(key);

    if (!entry) return null;

    // Lazy expiration: check TTL on read
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    logger.debug(`Cache HIT: ${key}`);
    return entry.value;
  }

  /**
   * Store a value in the cache.
   *
   * @param {string} key    - Cache key
   * @param {*}      value  - Value to cache (any serializable type)
   * @param {number} ttlMs  - Time-to-live in milliseconds (default: 5 min)
   */
  set(key, value, ttlMs = 300000) {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
    logger.debug(`Cache SET: ${key} (TTL: ${ttlMs}ms)`);
  }

  /**
   * Remove a specific entry from the cache.
   */
  delete(key) {
    this.cache.delete(key);
  }

  /**
   * Check if a valid (non-expired) entry exists for the given key.
   */
  has(key) {
    const entry = this.cache.get(key);
    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }
    return true;
  }

  /**
   * Remove all entries from the cache.
   */
  clear() {
    this.cache.clear();
    logger.debug('Cache cleared');
  }

  /**
   * Internal: sweep all expired entries.
   * Called by the periodic cleanup interval.
   */
  _cleanup() {
    const now = Date.now();
    let purged = 0;

    for (const [key, entry] of this.cache) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
        purged++;
      }
    }

    if (purged > 0) {
      logger.debug(`Cache cleanup: purged ${purged} expired entries`);
    }
  }
}

// Export a singleton instance — all modules share the same cache
const cacheService = new CacheService();
export default cacheService;
