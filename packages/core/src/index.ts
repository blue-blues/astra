// Types
export * from './types';

// Stores
export { useBrowserStore } from './stores/browserStore';

// Utils
export * from './utils';

// Constants
export const ASTRA_PROTOCOL = 'astra://';
export const NEW_TAB_URL = 'astra://new-tab';
export const SETTINGS_URL = 'astra://settings';
export const HISTORY_URL = 'astra://history';
export const BOOKMARKS_URL = 'astra://bookmarks';
export const EXTENSIONS_URL = 'astra://extensions';

export const DEFAULT_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Astra/0.1.0 Chrome/120.0.0.0 Safari/537.36';

export const ZOOM_LEVELS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1.0, 1.1, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0, 4.0, 5.0];

export const DEFAULT_SEARCH_ENGINES = {
  google: 'https://www.google.com/search?q=%s',
  bing: 'https://www.bing.com/search?q=%s',
  duckduckgo: 'https://duckduckgo.com/?q=%s',
  startpage: 'https://www.startpage.com/sp/search?query=%s',
};