interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

export function getCache<T>(key: string): T | null {
  const entry = memoryCache.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;

  if (Date.now() - entry.timestamp > entry.ttl * 1000) {
    memoryCache.delete(key);
    return null;
  }

  return entry.data;
}

export function setCache<T>(key: string, data: T, ttl = 900): void {
  memoryCache.set(key, {
    data,
    timestamp: Date.now(),
    ttl,
  });
}

export function clearCache(key: string): void {
  memoryCache.delete(key);
}

export function clearAllCache(): void {
  memoryCache.clear();
}

export function hasValidCache(key: string, ttl = 900): boolean {
  const entry = memoryCache.get(key) as CacheEntry<unknown> | undefined;
  if (!entry) return false;
  return Date.now() - entry.timestamp <= ttl * 1000;
}