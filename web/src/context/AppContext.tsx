import React, { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import type { CompanyTenant, UserPersona } from '../services/identityService';

export type ActiveView = 'dashboard' | 'object-detail' | 'settings';

export interface AppContextType {
  authenticated: boolean;
  activeCompany: CompanyTenant | null;
  activePersona: UserPersona | null;
  activeView: ActiveView;
  focusedObjectId: string | null;
  focusedObjectType: string | null;
  sidebarOpen: boolean;
  history: string[]; // stack of object ids visited
  login: (company: CompanyTenant, persona: UserPersona) => void;
  logout: () => void;
  setView: (view: ActiveView) => void;
  focusObject: (id: string | null, type: string | null) => void;
  setCompany: (company: CompanyTenant) => void;
  setPersona: (persona: UserPersona) => void;
  toggleSidebar: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [authenticated, setAuthenticated] = useState<boolean>(false);
  const [activeCompany, setActiveCompany] = useState<CompanyTenant | null>(null);
  const [activePersona, setActivePersona] = useState<UserPersona | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [focusedObjectId, setFocusedObjectId] = useState<string | null>(null);
  const [focusedObjectType, setFocusedObjectType] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [history, setHistory] = useState<string[]>([]);

  const login = (company: CompanyTenant, persona: UserPersona) => {
    setActiveCompany(company);
    setActivePersona(persona);
    setAuthenticated(true);
    setActiveView('dashboard');
    setFocusedObjectId(null);
    setFocusedObjectType(null);
  };

  const logout = () => {
    setAuthenticated(false);
    setActiveCompany(null);
    setActivePersona(null);
    setActiveView('dashboard');
    setFocusedObjectId(null);
    setFocusedObjectType(null);
    setHistory([]);
  };

  const setView = (view: ActiveView) => {
    setActiveView(view);
    if (view === 'dashboard') {
      setFocusedObjectId(null);
      setFocusedObjectType(null);
    }
  };

  const focusObject = (id: string | null, type: string | null) => {
    setFocusedObjectId(id);
    setFocusedObjectType(type);
    if (id) {
      setActiveView('object-detail');
      setHistory(prev => {
        const filtered = prev.filter(item => item !== id);
        return [id, ...filtered].slice(0, 10); // keep top 10 unique focus history
      });
    } else {
      setActiveView('dashboard');
    }
  };

  const setCompany = (company: CompanyTenant) => {
    setActiveCompany(company);
    // When switching companies, reset focus context (ADR-004 style isolation)
    setFocusedObjectId(null);
    setFocusedObjectType(null);
    setActiveView('dashboard');
  };

  const setPersona = (persona: UserPersona) => {
    setActivePersona(persona);
  };

  const toggleSidebar = () => {
    setSidebarOpen(prev => !prev);
  };

  return (
    <AppContext.Provider
      value={{
        authenticated,
        activeCompany,
        activePersona,
        activeView,
        focusedObjectId,
        focusedObjectType,
        sidebarOpen,
        history,
        login,
        logout,
        setView,
        focusObject,
        setCompany,
        setPersona,
        toggleSidebar,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
};
