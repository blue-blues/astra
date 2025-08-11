export interface Tab {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  isLoading: boolean;
  isActive: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface BrowserState {
  tabs: Tab[];
  activeTabId: string | null;
  isAISidebarOpen: boolean;
  isDevToolsOpen: boolean;
  zoomLevel: number;
}

export interface NavigationEvent {
  tabId: string;
  url: string;
  title?: string;
  timestamp: Date;
}

export interface AIAgent {
  id: string;
  name: string;
  description: string;
  version: string;
  capabilities: string[];
  isEnabled: boolean;
  config: Record<string, any>;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface AIConversation {
  id: string;
  tabId?: string;
  messages: AIMessage[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SecurityPolicy {
  id: string;
  name: string;
  rules: SecurityRule[];
  isEnabled: boolean;
}

export interface SecurityRule {
  id: string;
  type: 'block' | 'allow' | 'warn';
  pattern: string;
  description: string;
}

export interface Extension {
  id: string;
  name: string;
  version: string;
  description: string;
  permissions: string[];
  isEnabled: boolean;
  manifest: ExtensionManifest;
}

export interface ExtensionManifest {
  name: string;
  version: string;
  description: string;
  permissions: string[];
  background?: {
    scripts: string[];
    persistent: boolean;
  };
  content_scripts?: {
    matches: string[];
    js: string[];
    css?: string[];
  }[];
  web_accessible_resources?: string[];
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  defaultSearchEngine: string;
  aiAssistantEnabled: boolean;
  privacyMode: 'strict' | 'balanced' | 'minimal';
  autoUpdates: boolean;
  telemetryEnabled: boolean;
}

export interface BookmarkFolder {
  id: string;
  name: string;
  parentId?: string;
  children: (Bookmark | BookmarkFolder)[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  favicon?: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface HistoryEntry {
  id: string;
  url: string;
  title: string;
  visitCount: number;
  lastVisited: Date;
  favicon?: string;
}

export interface DownloadItem {
  id: string;
  url: string;
  filename: string;
  filepath: string;
  size: number;
  progress: number;
  status: 'pending' | 'downloading' | 'completed' | 'failed' | 'cancelled';
  startTime: Date;
  endTime?: Date;
}

// Event types
export type BrowserEvent = 
  | { type: 'TAB_CREATED'; payload: Tab }
  | { type: 'TAB_UPDATED'; payload: Partial<Tab> & { id: string } }
  | { type: 'TAB_CLOSED'; payload: { id: string } }
  | { type: 'TAB_ACTIVATED'; payload: { id: string } }
  | { type: 'NAVIGATION_STARTED'; payload: NavigationEvent }
  | { type: 'NAVIGATION_COMPLETED'; payload: NavigationEvent }
  | { type: 'AI_SIDEBAR_TOGGLED'; payload: { isOpen: boolean } }
  | { type: 'ZOOM_CHANGED'; payload: { level: number } };

// API Response types
export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: Date;
}

export interface PaginatedResponse<T> extends APIResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}