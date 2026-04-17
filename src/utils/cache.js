/**
 * VenueIQ — Cache Utility
 * =========================
 * In-memory TTL cache to reduce redundant API calls.
 * Reduces Google API costs and improves response times.
 *
 * @module utils/cache
 */

/**
 * A simple time-to-live (TTL) cache.
 * Entries are automatically evicted after their TTL expires.
 */
export class TTLCache {
  /**
   * @param {number} [defaultTTL=300000] - Default TTL in ms (5 minutes)
   * @param {number} [maxSize=1000] - Maximum number of entries
   */
  constructor(defaultTTL = 5 * 60 * 1000, maxSize = 1000) {
    /** @type {Map<string, {value: *, expiresAt: number}>} */
    this.store = new Map();
    this.defaultTTL = defaultTTL;
    this.maxSize = maxSize;
  }

  /**
   * Stores a value with an optional custom TTL.
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   * @param {number} [ttl] - Custom TTL in ms
   */
  set(key, value, ttl) {
    // Evict oldest if at capacity
    if (this.store.size >= this.maxSize) {
      const oldestKey = this.store.keys().next().value;
      this.store.delete(oldestKey);
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + (ttl || this.defaultTTL)
    });
  }

  /**
   * Retrieves a cached value. Returns undefined if expired or missing.
   * @param {string} key - Cache key
   * @returns {*|undefined} The cached value or undefined
   */
  get(key) {
    const entry = this.store.get(key);
    if (!entry) return undefined;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    return entry.value;
  }

  /**
   * Checks if a non-expired entry exists.
   * @param {string} key - Cache key
   * @returns {boolean}
   */
  has(key) {
    return this.get(key) !== undefined;
  }

  /**
   * Removes a specific entry.
   * @param {string} key - Cache key
   */
  delete(key) {
    this.store.delete(key);
  }

  /** Clears all cached entries. */
  clear() {
    this.store.clear();
  }

  /** @returns {number} Current number of entries */
  get size() {
    return this.store.size;
  }
}

/** Pre-configured caches for different purposes */
export const translationCache = new TTLCache(30 * 60 * 1000, 500); // 30 min
export const aiResponseCache = new TTLCache(2 * 60 * 1000, 100);   // 2 min
export const venueDataCache = new TTLCache(10 * 1000, 50);          // 10 sec
