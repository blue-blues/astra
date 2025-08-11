import React, { createContext, useContext, ReactNode } from 'react';

interface SecurityContextType {
  // Add security context methods here
  isSecureMode: boolean;
  toggleSecureMode: () => void;
  checkUrlSafety: (url: string) => Promise<boolean>;
}

const SecurityContext = createContext<SecurityContextType | undefined>(undefined);

export function SecurityProvider({ children }: { children: ReactNode }) {
  const [isSecureMode, setIsSecureMode] = React.useState(true);

  const toggleSecureMode = () => {
    setIsSecureMode(!isSecureMode);
  };

  const checkUrlSafety = async (url: string): Promise<boolean> => {
    // Placeholder implementation - will be replaced with actual security checks
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const contextValue: SecurityContextType = {
    isSecureMode,
    toggleSecureMode,
    checkUrlSafety,
  };

  return (
    <SecurityContext.Provider value={contextValue}>
      {children}
    </SecurityContext.Provider>
  );
}

export function useSecurity() {
  const context = useContext(SecurityContext);
  if (context === undefined) {
    throw new Error('useSecurity must be used within a SecurityProvider');
  }
  return context;
}