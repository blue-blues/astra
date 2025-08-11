import React, { createContext, useContext, ReactNode } from 'react';

interface AIContextType {
  // Add AI context methods here
  isAIEnabled: boolean;
  toggleAI: () => void;
}

const AIContext = createContext<AIContextType | undefined>(undefined);

export function AIProvider({ children }: { children: ReactNode }) {
  const [isAIEnabled, setIsAIEnabled] = React.useState(true);

  const toggleAI = () => {
    setIsAIEnabled(!isAIEnabled);
  };

  const contextValue: AIContextType = {
    isAIEnabled,
    toggleAI,
  };

  return (
    <AIContext.Provider value={contextValue}>
      {children}
    </AIContext.Provider>
  );
}

export function useAI() {
  const context = useContext(AIContext);
  if (context === undefined) {
    throw new Error('useAI must be used within an AIProvider');
  }
  return context;
}