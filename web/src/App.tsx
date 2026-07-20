import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { CommandPalette } from './components/CommandPalette';
import { Dashboard } from './components/Dashboard';
import { DynamicObjectPage } from './components/DynamicObjectPage';
import { AIPanel } from './components/AIPanel';
import { Login } from './components/Login';

const ExperienceShell: React.FC = () => {
  const { authenticated, activeView } = useApp();
  const [searchPaletteOpen, setSearchPaletteOpen] = useState(false);

  // Command palette hotkey (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!authenticated) {
    return <Login />;
  }

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">

      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Content Workspace Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top Header */}
        <Header onSearchPaletteOpen={() => setSearchPaletteOpen(true)} />

        {/* Workspace views segment */}
        <div className="flex-1 flex overflow-hidden">

          {/* Active Lens viewport */}
          <main className="flex-1 overflow-y-auto bg-slate-50/50">
            {activeView === 'dashboard' ? (
              <Dashboard />
            ) : (
              <DynamicObjectPage />
            )}
          </main>

          {/* Context Ambient AI Panel (Right sidebar) */}
          <aside className="w-80 hidden xl:flex flex-col border-l border-slate-200 bg-slate-900 text-slate-100 flex-shrink-0">
            <AIPanel />
          </aside>

        </div>

      </div>

      {/* Global Command & Search Palette overlay */}
      <CommandPalette
        isOpen={searchPaletteOpen}
        onClose={() => setSearchPaletteOpen(false)}
      />

    </div>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <ExperienceShell />
    </AppProvider>
  );
};

export default App;
