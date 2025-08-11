import React, { useState, useEffect } from 'react';
import { useBrowserStore } from '@astra/core';
import { Button } from '@astra/ui';
import { invoke } from '@tauri-apps/api/core';


export const BrowserWindow: React.FC = () => {
  const { tabs, activeTabId, createTab, closeTab, activateTab, updateTab } = useBrowserStore();
  const [addressBarValue, setAddressBarValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const activeTab = tabs.find(tab => tab.id === activeTabId);

  useEffect(() => {
    if (activeTab) {
      setAddressBarValue(activeTab.url);
    }
  }, [activeTab]);

  const handleNewTab = () => {
    createTab('about:blank');
  };

  const handleCloseTab = (tabId: string) => {
    closeTab(tabId);
  };

  const handleTabClick = (tabId: string) => {
    activateTab(tabId);
  };

  const handleNavigate = async (url?: string) => {
    const targetUrl = url || addressBarValue;
    if (!targetUrl.trim()) return;

    setIsLoading(true);
    
    try {
      // Normalize the URL using Rust backend
      const normalizedUrl = await invoke('normalize_url', { url: targetUrl }) as string;
      
      if (activeTab) {
        updateTab(activeTab.id, {
          url: normalizedUrl,
          isLoading: true,
        });
        setAddressBarValue(normalizedUrl);
      }

      // Simulate navigation (in a real implementation, this would load the actual webpage)
      setTimeout(() => {
        if (activeTab) {
          updateTab(activeTab.id, {
            title: `Page - ${normalizedUrl}`,
            isLoading: false,
          });
        }
        setIsLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Navigation error:', error);
      setIsLoading(false);
    }
  };

  const handleAddressBarKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleNavigate();
    }
  };

  const handleRefresh = () => {
    if (activeTab) {
      handleNavigate(activeTab.url);
    }
  };

  const handleBack = async () => {
    if (activeTab) {
      try {
        await invoke('navigate_back', { tabId: activeTab.id });
      } catch (error) {
        console.error('Back navigation error:', error);
      }
    }
  };

  const handleForward = async () => {
    if (activeTab) {
      try {
        await invoke('navigate_forward', { tabId: activeTab.id });
      } catch (error) {
        console.error('Forward navigation error:', error);
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900">
      {/* Tab Bar */}
      <div className="flex items-center bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex flex-1 overflow-x-auto">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={`
                flex items-center min-w-0 max-w-xs px-4 py-2 border-r border-gray-200 dark:border-gray-700 cursor-pointer
                ${tab.id === activeTabId 
                  ? 'bg-white dark:bg-gray-900 border-b-2 border-blue-500' 
                  : 'hover:bg-gray-50 dark:hover:bg-gray-700'
                }
              `}
              onClick={() => handleTabClick(tab.id)}
            >
              {tab.favicon && (
                <img src={tab.favicon} alt="" className="w-4 h-4 mr-2 flex-shrink-0" />
              )}
              <span className="truncate text-sm text-gray-700 dark:text-gray-300">
                {tab.title}
              </span>
              {tab.isLoading && (
                <div className="ml-2 w-3 h-3 border border-blue-500 border-t-transparent rounded-full animate-spin flex-shrink-0" />
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleCloseTab(tab.id);
                }}
                className="ml-2 w-4 h-4 flex items-center justify-center rounded hover:bg-gray-200 dark:hover:bg-gray-600 flex-shrink-0"
              >
                <span className="text-xs text-gray-500 dark:text-gray-400">×</span>
              </button>
            </div>
          ))}
        </div>
        <Button
          onClick={handleNewTab}
          variant="ghost"
          size="sm"
          className="mx-2"
        >
          +
        </Button>
      </div>

      {/* Navigation Bar */}
      <div className="flex items-center p-2 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-1 mr-3">
          <Button
            onClick={handleBack}
            variant="ghost"
            size="sm"
            disabled={!activeTab}
            className="p-2"
          >
            ←
          </Button>
          <Button
            onClick={handleForward}
            variant="ghost"
            size="sm"
            disabled={!activeTab}
            className="p-2"
          >
            →
          </Button>
          <Button
            onClick={handleRefresh}
            variant="ghost"
            size="sm"
            disabled={!activeTab || isLoading}
            className="p-2"
          >
            {isLoading ? '⟳' : '↻'}
          </Button>
        </div>

        <div className="flex-1 mx-2">
          <input
            type="text"
            value={addressBarValue}
            onChange={(e) => setAddressBarValue(e.target.value)}
            onKeyPress={handleAddressBarKeyPress}
            placeholder="Search or enter address"
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <Button
          onClick={() => handleNavigate()}
          variant="primary"
          size="sm"
          disabled={!addressBarValue.trim()}
          className="ml-2"
        >
          Go
        </Button>
      </div>

      {/* Content Area */}
      <div className="flex-1 bg-white dark:bg-gray-900">
        {activeTab ? (
          <div className="h-full flex items-center justify-center">
            {activeTab.isLoading ? (
              <div className="text-center">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400">Loading...</p>
              </div>
            ) : activeTab.url === 'about:blank' ? (
              <div className="text-center">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-4">
                  Welcome to Astra Browser
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Enter a URL or search term in the address bar to get started
                </p>
                <div className="space-y-2">
                  <Button
                    onClick={() => handleNavigate('https://duckduckgo.com')}
                    variant="secondary"
                    className="mr-2"
                  >
                    DuckDuckGo
                  </Button>
                  <Button
                    onClick={() => handleNavigate('https://github.com')}
                    variant="secondary"
                    className="mr-2"
                  >
                    GitHub
                  </Button>
                  <Button
                    onClick={() => handleNavigate('https://stackoverflow.com')}
                    variant="secondary"
                  >
                    Stack Overflow
                  </Button>
                </div>
              </div>
            ) : (
              <div className="h-full w-full flex items-center justify-center">
                <div className="text-center">
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">
                    {activeTab.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {activeTab.url}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500">
                    Web content rendering will be implemented with WebView integration
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4">
                No tabs open
              </h2>
              <Button onClick={handleNewTab} variant="primary">
                Open New Tab
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BrowserWindow;