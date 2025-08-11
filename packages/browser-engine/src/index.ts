export interface BrowserTab {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface NavigationEvent {
  tabId: string;
  url: string;
  title?: string;
  timestamp: Date;
}

export interface PageLoadEvent {
  tabId: string;
  url: string;
  loadTime: number;
  success: boolean;
  error?: string;
}

export interface BrowserEngine {
  // Tab management
  createTab(url?: string): Promise<BrowserTab>;
  closeTab(tabId: string): Promise<void>;
  getTab(tabId: string): Promise<BrowserTab | null>;
  getAllTabs(): Promise<BrowserTab[]>;
  setActiveTab(tabId: string): Promise<void>;
  
  // Navigation
  navigate(tabId: string, url: string): Promise<void>;
  goBack(tabId: string): Promise<void>;
  goForward(tabId: string): Promise<void>;
  reload(tabId: string): Promise<void>;
  stop(tabId: string): Promise<void>;
  
  // Page interaction
  executeScript(tabId: string, script: string): Promise<any>;
  injectCSS(tabId: string, css: string): Promise<void>;
  getPageContent(tabId: string): Promise<string>;
  getPageTitle(tabId: string): Promise<string>;
  getPageUrl(tabId: string): Promise<string>;
  
  // Events
  onNavigationStart(callback: (event: NavigationEvent) => void): void;
  onNavigationComplete(callback: (event: NavigationEvent) => void): void;
  onPageLoad(callback: (event: PageLoadEvent) => void): void;
  onTitleChange(callback: (tabId: string, title: string) => void): void;
  onFaviconChange(callback: (tabId: string, favicon: string) => void): void;
}

export interface WebViewConfig {
  userAgent?: string;
  enableDevTools?: boolean;
  enableContextMenu?: boolean;
  enableJavaScript?: boolean;
  enableImages?: boolean;
  enablePlugins?: boolean;
  zoomLevel?: number;
}

export interface DownloadItem {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  totalBytes: number;
  receivedBytes: number;
  state: 'in_progress' | 'completed' | 'cancelled' | 'interrupted';
  startTime: Date;
  endTime?: Date;
  savePath: string;
}

export interface DownloadManager {
  startDownload(url: string, savePath?: string): Promise<DownloadItem>;
  pauseDownload(downloadId: string): Promise<void>;
  resumeDownload(downloadId: string): Promise<void>;
  cancelDownload(downloadId: string): Promise<void>;
  getDownload(downloadId: string): Promise<DownloadItem | null>;
  getAllDownloads(): Promise<DownloadItem[]>;
  clearDownloads(): Promise<void>;
  
  onDownloadStart(callback: (download: DownloadItem) => void): void;
  onDownloadProgress(callback: (download: DownloadItem) => void): void;
  onDownloadComplete(callback: (download: DownloadItem) => void): void;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  favicon?: string;
  parentId?: string;
  isFolder: boolean;
  createdAt: Date;
  updatedAt: Date;
  children?: BookmarkItem[];
}

export interface BookmarkManager {
  addBookmark(bookmark: Omit<BookmarkItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<BookmarkItem>;
  updateBookmark(bookmarkId: string, updates: Partial<BookmarkItem>): Promise<void>;
  deleteBookmark(bookmarkId: string): Promise<void>;
  getBookmark(bookmarkId: string): Promise<BookmarkItem | null>;
  getAllBookmarks(): Promise<BookmarkItem[]>;
  searchBookmarks(query: string): Promise<BookmarkItem[]>;
  
  createFolder(name: string, parentId?: string): Promise<BookmarkItem>;
  moveBookmark(bookmarkId: string, newParentId?: string): Promise<void>;
}

export interface HistoryItem {
  id: string;
  url: string;
  title: string;
  visitTime: Date;
  visitCount: number;
  favicon?: string;
}

export interface HistoryManager {
  addHistoryItem(item: Omit<HistoryItem, 'id' | 'visitCount'>): Promise<void>;
  getHistoryItem(itemId: string): Promise<HistoryItem | null>;
  searchHistory(query: string, limit?: number): Promise<HistoryItem[]>;
  getRecentHistory(limit?: number): Promise<HistoryItem[]>;
  deleteHistoryItem(itemId: string): Promise<void>;
  clearHistory(olderThan?: Date): Promise<void>;
  
  getMostVisited(limit?: number): Promise<HistoryItem[]>;
  getHistoryByDate(date: Date): Promise<HistoryItem[]>;
}

// Utility functions
export const browserUtils = {
  isValidUrl: (url: string): boolean => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  },
  
  normalizeUrl: (input: string): string => {
    const trimmed = input.trim();
    
    // If it looks like a search query, convert to search URL
    if (!trimmed.includes('.') || trimmed.includes(' ')) {
      return `https://duckduckgo.com/?q=${encodeURIComponent(trimmed)}`;
    }
    
    // Add protocol if missing
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      return `https://${trimmed}`;
    }
    
    return trimmed;
  },
  
  extractDomain: (url: string): string => {
    try {
      return new URL(url).hostname;
    } catch {
      return '';
    }
  },
  
  generateTabId: (): string => {
    return `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  },
  
  sanitizeFilename: (filename: string): string => {
    return filename.replace(/[<>:"/\\|?*]/g, '_');
  },
  
  formatFileSize: (bytes: number): string => {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  },
};

// Default configurations
export const DEFAULT_WEBVIEW_CONFIG: WebViewConfig = {
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Astra/1.0.0',
  enableDevTools: true,
  enableContextMenu: true,
  enableJavaScript: true,
  enableImages: true,
  enablePlugins: false,
  zoomLevel: 1.0,
};

export const BROWSER_EVENTS = {
  TAB_CREATED: 'tab:created',
  TAB_CLOSED: 'tab:closed',
  TAB_ACTIVATED: 'tab:activated',
  NAVIGATION_START: 'navigation:start',
  NAVIGATION_COMPLETE: 'navigation:complete',
  PAGE_LOAD_START: 'page:load:start',
  PAGE_LOAD_COMPLETE: 'page:load:complete',
  TITLE_CHANGED: 'page:title:changed',
  FAVICON_CHANGED: 'page:favicon:changed',
  DOWNLOAD_START: 'download:start',
  DOWNLOAD_PROGRESS: 'download:progress',
  DOWNLOAD_COMPLETE: 'download:complete',
} as const;