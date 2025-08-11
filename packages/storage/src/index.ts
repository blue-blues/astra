export interface StorageAdapter {
  get<T = any>(key: string): Promise<T | null>;
  set<T = any>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  keys(): Promise<string[]>;
  has(key: string): Promise<boolean>;
  size(): Promise<number>;
}

export interface CacheOptions {
  ttl?: number; // Time to live in milliseconds
  maxSize?: number; // Maximum number of items
  onEvict?: (key: string, value: any) => void;
}

export interface CacheItem<T = any> {
  value: T;
  timestamp: number;
  ttl?: number;
  accessCount: number;
  lastAccessed: number;
}

export class MemoryStorage implements StorageAdapter {
  private data = new Map<string, any>();

  async get<T = any>(key: string): Promise<T | null> {
    return this.data.get(key) || null;
  }

  async set<T = any>(key: string, value: T): Promise<void> {
    this.data.set(key, value);
  }

  async delete(key: string): Promise<void> {
    this.data.delete(key);
  }

  async clear(): Promise<void> {
    this.data.clear();
  }

  async keys(): Promise<string[]> {
    return Array.from(this.data.keys());
  }

  async has(key: string): Promise<boolean> {
    return this.data.has(key);
  }

  async size(): Promise<number> {
    return this.data.size;
  }
}

export class LocalStorageAdapter implements StorageAdapter {
  private prefix: string;

  constructor(prefix = 'astra:') {
    this.prefix = prefix;
  }

  private getKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  async get<T = any>(key: string): Promise<T | null> {
    try {
      const item = localStorage.getItem(this.getKey(key));
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  }

  async set<T = any>(key: string, value: T): Promise<void> {
    try {
      localStorage.setItem(this.getKey(key), JSON.stringify(value));
    } catch (error) {
      throw new Error(`Failed to set item in localStorage: ${error}`);
    }
  }

  async delete(key: string): Promise<void> {
    localStorage.removeItem(this.getKey(key));
  }

  async clear(): Promise<void> {
    const keys = await this.keys();
    keys.forEach(key => localStorage.removeItem(this.getKey(key)));
  }

  async keys(): Promise<string[]> {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.prefix)) {
        keys.push(key.substring(this.prefix.length));
      }
    }
    return keys;
  }

  async has(key: string): Promise<boolean> {
    return localStorage.getItem(this.getKey(key)) !== null;
  }

  async size(): Promise<number> {
    return (await this.keys()).length;
  }
}

export class CacheStorage<T = any> {
  private cache = new Map<string, CacheItem<T>>();
  private options: Required<CacheOptions>;

  constructor(options: CacheOptions = {}) {
    this.options = {
      ttl: options.ttl || 0, // 0 means no expiration
      maxSize: options.maxSize || 1000,
      onEvict: options.onEvict || (() => {}),
    };
  }

  set(key: string, value: T, ttl?: number): void {
    // Check if we need to evict items
    if (this.cache.size >= this.options.maxSize && !this.cache.has(key)) {
      this.evictLRU();
    }

    const now = Date.now();
    const item: CacheItem<T> = {
      value,
      timestamp: now,
      ttl: ttl || this.options.ttl,
      accessCount: 0,
      lastAccessed: now,
    };

    this.cache.set(key, item);
  }

  get(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;

    const now = Date.now();

    // Check if item has expired
    if (item.ttl > 0 && now - item.timestamp > item.ttl) {
      this.cache.delete(key);
      this.options.onEvict(key, item.value);
      return null;
    }

    // Update access statistics
    item.accessCount++;
    item.lastAccessed = now;

    return item.value;
  }

  has(key: string): boolean {
    const item = this.cache.get(key);
    if (!item) return false;

    // Check if expired
    if (item.ttl > 0 && Date.now() - item.timestamp > item.ttl) {
      this.cache.delete(key);
      this.options.onEvict(key, item.value);
      return false;
    }

    return true;
  }

  delete(key: string): boolean {
    const item = this.cache.get(key);
    if (item) {
      this.options.onEvict(key, item.value);
    }
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.forEach((item, key) => {
      this.options.onEvict(key, item.value);
    });
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }

  keys(): string[] {
    return Array.from(this.cache.keys());
  }

  private evictLRU(): void {
    let oldestKey = '';
    let oldestTime = Date.now();

    this.cache.forEach((item, key) => {
      if (item.lastAccessed < oldestTime) {
        oldestTime = item.lastAccessed;
        oldestKey = key;
      }
    });

    if (oldestKey) {
      const item = this.cache.get(oldestKey);
      if (item) {
        this.options.onEvict(oldestKey, item.value);
      }
      this.cache.delete(oldestKey);
    }
  }

  // Clean up expired items
  cleanup(): number {
    const now = Date.now();
    let cleaned = 0;

    this.cache.forEach((item, key) => {
      if (item.ttl > 0 && now - item.timestamp > item.ttl) {
        this.cache.delete(key);
        this.options.onEvict(key, item.value);
        cleaned++;
      }
    });

    return cleaned;
  }

  // Get cache statistics
  getStats(): {
    size: number;
    maxSize: number;
    hitRate: number;
    totalAccesses: number;
  } {
    let totalAccesses = 0;
    this.cache.forEach(item => {
      totalAccesses += item.accessCount;
    });

    return {
      size: this.cache.size,
      maxSize: this.options.maxSize,
      hitRate: totalAccesses > 0 ? this.cache.size / totalAccesses : 0,
      totalAccesses,
    };
  }
}

// Storage manager that combines multiple storage adapters
export class StorageManager {
  private adapters = new Map<string, StorageAdapter>();
  private cache: CacheStorage;

  constructor(cacheOptions?: CacheOptions) {
    this.cache = new CacheStorage(cacheOptions);
  }

  registerAdapter(name: string, adapter: StorageAdapter): void {
    this.adapters.set(name, adapter);
  }

  getAdapter(name: string): StorageAdapter | undefined {
    return this.adapters.get(name);
  }

  async get<T = any>(adapterName: string, key: string, useCache = true): Promise<T | null> {
    const cacheKey = `${adapterName}:${key}`;
    
    if (useCache && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    const adapter = this.adapters.get(adapterName);
    if (!adapter) {
      throw new Error(`Storage adapter '${adapterName}' not found`);
    }

    const value = await adapter.get<T>(key);
    
    if (useCache && value !== null) {
      this.cache.set(cacheKey, value);
    }

    return value;
  }

  async set<T = any>(adapterName: string, key: string, value: T, useCache = true): Promise<void> {
    const adapter = this.adapters.get(adapterName);
    if (!adapter) {
      throw new Error(`Storage adapter '${adapterName}' not found`);
    }

    await adapter.set(key, value);

    if (useCache) {
      const cacheKey = `${adapterName}:${key}`;
      this.cache.set(cacheKey, value);
    }
  }

  async delete(adapterName: string, key: string): Promise<void> {
    const adapter = this.adapters.get(adapterName);
    if (!adapter) {
      throw new Error(`Storage adapter '${adapterName}' not found`);
    }

    await adapter.delete(key);

    const cacheKey = `${adapterName}:${key}`;
    this.cache.delete(cacheKey);
  }

  clearCache(): void {
    this.cache.clear();
  }

  getCacheStats() {
    return this.cache.getStats();
  }
}

// Utility functions
export const storageUtils = {
  serialize: <T>(value: T): string => {
    return JSON.stringify(value);
  },

  deserialize: <T>(value: string): T => {
    return JSON.parse(value);
  },

  compress: async (data: string): Promise<string> => {
    // Simple compression using base64 (in a real implementation, use proper compression)
    return btoa(data);
  },

  decompress: async (data: string): Promise<string> => {
    try {
      return atob(data);
    } catch {
      return data; // Return original if decompression fails
    }
  },

  estimateSize: (value: any): number => {
    return new Blob([JSON.stringify(value)]).size;
  },

  isQuotaExceeded: (error: any): boolean => {
    return error && (
      error.code === 22 ||
      error.code === 1014 ||
      error.name === 'QuotaExceededError' ||
      error.name === 'NS_ERROR_DOM_QUOTA_REACHED'
    );
  },
};

// Default storage configuration
export const DEFAULT_STORAGE_CONFIG = {
  cache: {
    ttl: 5 * 60 * 1000, // 5 minutes
    maxSize: 1000,
  },
  localStorage: {
    prefix: 'astra:',
  },
};