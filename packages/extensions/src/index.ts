export interface Extension {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  homepage?: string;
  permissions: string[];
  isEnabled: boolean;
  isInstalled: boolean;
  installDate?: Date;
  updateDate?: Date;
  manifest: ExtensionManifest;
}

export interface ExtensionManifest {
  manifest_version: number;
  name: string;
  version: string;
  description: string;
  author: string;
  homepage_url?: string;
  permissions: string[];
  background?: {
    scripts: string[];
    persistent?: boolean;
  };
  content_scripts?: ContentScript[];
  browser_action?: BrowserAction;
  page_action?: PageAction;
  options_page?: string;
  web_accessible_resources?: string[];
  icons?: Record<string, string>;
}

export interface ContentScript {
  matches: string[];
  js?: string[];
  css?: string[];
  run_at?: 'document_start' | 'document_end' | 'document_idle';
  all_frames?: boolean;
}

export interface BrowserAction {
  default_title?: string;
  default_icon?: string | Record<string, string>;
  default_popup?: string;
}

export interface PageAction {
  default_title?: string;
  default_icon?: string | Record<string, string>;
  default_popup?: string;
}

export interface ExtensionAPI {
  // Tab management
  tabs: {
    query(queryInfo: any): Promise<any[]>;
    get(tabId: number): Promise<any>;
    create(createProperties: any): Promise<any>;
    update(tabId: number, updateProperties: any): Promise<any>;
    remove(tabIds: number | number[]): Promise<void>;
    executeScript(tabId: number, details: any): Promise<any>;
    insertCSS(tabId: number, details: any): Promise<void>;
  };
  
  // Storage
  storage: {
    local: {
      get(keys?: string | string[] | null): Promise<any>;
      set(items: any): Promise<void>;
      remove(keys: string | string[]): Promise<void>;
      clear(): Promise<void>;
    };
    sync: {
      get(keys?: string | string[] | null): Promise<any>;
      set(items: any): Promise<void>;
      remove(keys: string | string[]): Promise<void>;
      clear(): Promise<void>;
    };
  };
  
  // Runtime
  runtime: {
    sendMessage(message: any): Promise<any>;
    onMessage: {
      addListener(callback: (message: any, sender: any, sendResponse: any) => void): void;
      removeListener(callback: Function): void;
    };
    getManifest(): ExtensionManifest;
    getURL(path: string): string;
  };
  
  // Browser action
  browserAction: {
    setTitle(details: { title: string; tabId?: number }): Promise<void>;
    setIcon(details: { path: string | Record<string, string>; tabId?: number }): Promise<void>;
    setBadgeText(details: { text: string; tabId?: number }): Promise<void>;
    setBadgeBackgroundColor(details: { color: string; tabId?: number }): Promise<void>;
    setPopup(details: { popup: string; tabId?: number }): Promise<void>;
  };
  
  // Web requests
  webRequest: {
    onBeforeRequest: {
      addListener(callback: (details: any) => void, filter: any, extraInfoSpec?: string[]): void;
      removeListener(callback: Function): void;
    };
    onBeforeSendHeaders: {
      addListener(callback: (details: any) => void, filter: any, extraInfoSpec?: string[]): void;
      removeListener(callback: Function): void;
    };
    onHeadersReceived: {
      addListener(callback: (details: any) => void, filter: any, extraInfoSpec?: string[]): void;
      removeListener(callback: Function): void;
    };
  };
}

export interface ExtensionManager {
  // Extension lifecycle
  installExtension(extensionPath: string): Promise<Extension>;
  uninstallExtension(extensionId: string): Promise<void>;
  enableExtension(extensionId: string): Promise<void>;
  disableExtension(extensionId: string): Promise<void>;
  updateExtension(extensionId: string): Promise<Extension>;
  
  // Extension queries
  getExtension(extensionId: string): Promise<Extension | null>;
  getAllExtensions(): Promise<Extension[]>;
  getEnabledExtensions(): Promise<Extension[]>;
  searchExtensions(query: string): Promise<Extension[]>;
  
  // Extension execution
  executeExtensionScript(extensionId: string, scriptPath: string, context: any): Promise<any>;
  injectContentScript(extensionId: string, tabId: string, script: ContentScript): Promise<void>;
  
  // Events
  onExtensionInstalled(callback: (extension: Extension) => void): void;
  onExtensionUninstalled(callback: (extensionId: string) => void): void;
  onExtensionEnabled(callback: (extensionId: string) => void): void;
  onExtensionDisabled(callback: (extensionId: string) => void): void;
}

export interface ExtensionStore {
  id: string;
  name: string;
  description: string;
  version: string;
  author: string;
  rating: number;
  downloadCount: number;
  category: string;
  tags: string[];
  screenshots: string[];
  icon: string;
  downloadUrl: string;
  homepageUrl?: string;
  supportUrl?: string;
  lastUpdated: Date;
  size: number;
  permissions: string[];
}

export interface ExtensionStoreAPI {
  searchExtensions(query: string, category?: string): Promise<ExtensionStore[]>;
  getExtension(extensionId: string): Promise<ExtensionStore | null>;
  getFeaturedExtensions(): Promise<ExtensionStore[]>;
  getPopularExtensions(): Promise<ExtensionStore[]>;
  getExtensionsByCategory(category: string): Promise<ExtensionStore[]>;
  downloadExtension(extensionId: string): Promise<Blob>;
}

// Extension utilities
export const extensionUtils = {
  validateManifest: (manifest: any): boolean => {
    return (
      manifest &&
      typeof manifest.manifest_version === 'number' &&
      typeof manifest.name === 'string' &&
      typeof manifest.version === 'string' &&
      typeof manifest.description === 'string' &&
      Array.isArray(manifest.permissions)
    );
  },
  
  generateExtensionId: (name: string, version: string): string => {
    const hash = btoa(`${name}:${version}`).replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    return `ext_${hash.substring(0, 16)}`;
  },
  
  parseVersion: (version: string): { major: number; minor: number; patch: number } => {
    const parts = version.split('.').map(Number);
    return {
      major: parts[0] || 0,
      minor: parts[1] || 0,
      patch: parts[2] || 0,
    };
  },
  
  compareVersions: (version1: string, version2: string): number => {
    const v1 = extensionUtils.parseVersion(version1);
    const v2 = extensionUtils.parseVersion(version2);
    
    if (v1.major !== v2.major) return v1.major - v2.major;
    if (v1.minor !== v2.minor) return v1.minor - v2.minor;
    return v1.patch - v2.patch;
  },
  
  matchesPattern: (url: string, pattern: string): boolean => {
    // Simple pattern matching for URL patterns
    const regex = new RegExp(
      pattern
        .replace(/\*/g, '.*')
        .replace(/\?/g, '\\?')
        .replace(/\./g, '\\.')
    );
    return regex.test(url);
  },
  
  sanitizeExtensionName: (name: string): string => {
    return name.replace(/[^a-zA-Z0-9\s-_]/g, '').trim();
  },
};

// Default extension categories
export const EXTENSION_CATEGORIES = [
  'productivity',
  'developer-tools',
  'privacy-security',
  'social-media',
  'shopping',
  'news-weather',
  'entertainment',
  'accessibility',
  'themes',
  'other',
] as const;

// Extension permissions
export const EXTENSION_PERMISSIONS = [
  'tabs',
  'activeTab',
  'storage',
  'webRequest',
  'webRequestBlocking',
  'cookies',
  'history',
  'bookmarks',
  'downloads',
  'notifications',
  'contextMenus',
  'background',
  'unlimitedStorage',
] as const;

export type ExtensionCategory = typeof EXTENSION_CATEGORIES[number];
export type ExtensionPermission = typeof EXTENSION_PERMISSIONS[number];