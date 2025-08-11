import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { nanoid } from 'nanoid';
import type { BrowserState, Tab, BrowserEvent } from '../types';

interface BrowserStore extends BrowserState {
  // Tab management
  createTab: (url?: string) => string;
  closeTab: (tabId: string) => void;
  activateTab: (tabId: string) => void;
  updateTab: (tabId: string, updates: Partial<Tab>) => void;
  duplicateTab: (tabId: string) => string;
  
  // Navigation
  navigateTab: (tabId: string, url: string) => void;
  goBack: (tabId: string) => void;
  goForward: (tabId: string) => void;
  reload: (tabId: string) => void;
  
  // UI state
  toggleAISidebar: () => void;
  toggleDevTools: () => void;
  setZoomLevel: (level: number) => void;
  
  // Utility
  getActiveTab: () => Tab | null;
  getTab: (tabId: string) => Tab | null;
  
  // Event handling
  emit: (event: BrowserEvent) => void;
  subscribe: (callback: (event: BrowserEvent) => void) => () => void;
}

const createInitialTab = (): Tab => ({
  id: nanoid(),
  url: 'astra://new-tab',
  title: 'New Tab',
  isLoading: false,
  isActive: true,
  canGoBack: false,
  canGoForward: false,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const initialState: BrowserState = {
  tabs: [createInitialTab()],
  activeTabId: null,
  isAISidebarOpen: false,
  isDevToolsOpen: false,
  zoomLevel: 1.0,
};

// Initialize with the first tab as active
initialState.activeTabId = initialState.tabs[0].id;

export const useBrowserStore = create<BrowserStore>()(
  immer((set, get) => {
    const eventListeners: ((event: BrowserEvent) => void)[] = [];

    const emit = (event: BrowserEvent) => {
      eventListeners.forEach(callback => callback(event));
    };

    return {
      ...initialState,

      createTab: (url = 'astra://new-tab') => {
        const newTab: Tab = {
          id: nanoid(),
          url,
          title: url === 'astra://new-tab' ? 'New Tab' : 'Loading...',
          isLoading: url !== 'astra://new-tab',
          isActive: false,
          canGoBack: false,
          canGoForward: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        set(state => {
          // Deactivate all tabs
          state.tabs.forEach(tab => {
            tab.isActive = false;
          });
          
          // Add new tab and activate it
          state.tabs.push(newTab);
          state.activeTabId = newTab.id;
          newTab.isActive = true;
        });

        emit({ type: 'TAB_CREATED', payload: newTab });
        emit({ type: 'TAB_ACTIVATED', payload: { id: newTab.id } });

        return newTab.id;
      },

      closeTab: (tabId: string) => {
        set(state => {
          const tabIndex = state.tabs.findIndex(tab => tab.id === tabId);
          if (tabIndex === -1) return;

          const wasActive = state.tabs[tabIndex].isActive;
          state.tabs.splice(tabIndex, 1);

          // If we closed the active tab, activate another one
          if (wasActive && state.tabs.length > 0) {
            const newActiveIndex = Math.min(tabIndex, state.tabs.length - 1);
            const newActiveTab = state.tabs[newActiveIndex];
            newActiveTab.isActive = true;
            state.activeTabId = newActiveTab.id;
            emit({ type: 'TAB_ACTIVATED', payload: { id: newActiveTab.id } });
          } else if (state.tabs.length === 0) {
            state.activeTabId = null;
          }
        });

        emit({ type: 'TAB_CLOSED', payload: { id: tabId } });
      },

      activateTab: (tabId: string) => {
        set(state => {
          state.tabs.forEach(tab => {
            tab.isActive = tab.id === tabId;
          });
          state.activeTabId = tabId;
        });

        emit({ type: 'TAB_ACTIVATED', payload: { id: tabId } });
      },

      updateTab: (tabId: string, updates: Partial<Tab>) => {
        set(state => {
          const tab = state.tabs.find(t => t.id === tabId);
          if (tab) {
            Object.assign(tab, updates, { updatedAt: new Date() });
          }
        });

        emit({ type: 'TAB_UPDATED', payload: { id: tabId, ...updates } });
      },

      duplicateTab: (tabId: string) => {
        const originalTab = get().getTab(tabId);
        if (!originalTab) return '';

        const newTabId = get().createTab(originalTab.url);
        get().updateTab(newTabId, {
          title: originalTab.title,
          favicon: originalTab.favicon,
        });

        return newTabId;
      },

      navigateTab: (tabId: string, url: string) => {
        const navigationEvent = {
          tabId,
          url,
          timestamp: new Date(),
        };

        get().updateTab(tabId, {
          url,
          title: 'Loading...',
          isLoading: true,
          canGoBack: true, // Simplified - in real implementation, this would be managed by the browser engine
        });

        emit({ type: 'NAVIGATION_STARTED', payload: navigationEvent });
      },

      goBack: (tabId: string) => {
        const tab = get().getTab(tabId);
        if (tab?.canGoBack) {
          // In a real implementation, this would interact with the browser engine
          get().updateTab(tabId, { isLoading: true });
        }
      },

      goForward: (tabId: string) => {
        const tab = get().getTab(tabId);
        if (tab?.canGoForward) {
          // In a real implementation, this would interact with the browser engine
          get().updateTab(tabId, { isLoading: true });
        }
      },

      reload: (tabId: string) => {
        const tab = get().getTab(tabId);
        if (tab) {
          get().updateTab(tabId, { isLoading: true });
          get().navigateTab(tabId, tab.url);
        }
      },

      toggleAISidebar: () => {
        set(state => {
          state.isAISidebarOpen = !state.isAISidebarOpen;
        });

        const isOpen = get().isAISidebarOpen;
        emit({ type: 'AI_SIDEBAR_TOGGLED', payload: { isOpen } });
      },

      toggleDevTools: () => {
        set(state => {
          state.isDevToolsOpen = !state.isDevToolsOpen;
        });
      },

      setZoomLevel: (level: number) => {
        set(state => {
          state.zoomLevel = Math.max(0.25, Math.min(5.0, level));
        });

        emit({ type: 'ZOOM_CHANGED', payload: { level: get().zoomLevel } });
      },

      getActiveTab: () => {
        const state = get();
        return state.tabs.find(tab => tab.id === state.activeTabId) || null;
      },

      getTab: (tabId: string) => {
        return get().tabs.find(tab => tab.id === tabId) || null;
      },

      emit,

      subscribe: (callback: (event: BrowserEvent) => void) => {
        eventListeners.push(callback);
        return () => {
          const index = eventListeners.indexOf(callback);
          if (index > -1) {
            eventListeners.splice(index, 1);
          }
        };
      },
    };
  })
);