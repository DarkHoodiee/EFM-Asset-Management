import React from 'react';
import { useApp } from '../context/AppContext';
import {
  LayoutDashboard,
  Wrench,
  Building2,
  MessageSquareCode,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  FileCheck2
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const {
    activePersona,
    activeCompany,
    activeView,
    setView,
    sidebarOpen,
    toggleSidebar,
    logout,
    focusObject
  } = useApp();

  const getPersonaBadge = () => {
    switch (activePersona?.id) {
      case 'facility-manager': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'technician': return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'supervisor': return 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20';
      default: return 'text-sky-400 bg-sky-500/10 border-sky-500/20';
    }
  };

  return (
    <aside
      className={`bg-slate-900 border-r border-slate-800 text-slate-300 flex flex-col h-screen transition-all duration-300 ${
        sidebarOpen ? 'w-64' : 'w-20'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
        {sidebarOpen ? (
          <div className="flex items-center space-x-2">
            <div className="h-8 w-8 bg-emerald-50 rounded-lg flex items-center justify-center font-bold text-white shadow-md shadow-emerald-500/20">
              E
            </div>
            <div>
              <span className="font-bold text-white tracking-wide">Eltizam-Tech</span>
              <span className="text-[10px] block text-emerald-400 font-mono -mt-1 font-bold">V0 PROTOTYPE</span>
            </div>
          </div>
        ) : (
          <div className="mx-auto h-8 w-8 bg-emerald-50 rounded-lg flex items-center justify-center font-bold text-white shadow-md shadow-emerald-500/20">
            E
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-white"
        >
          {sidebarOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
      </div>

      {/* Active Persona Lens Summary */}
      <div className={`p-4 border-b border-slate-800/60 bg-slate-950/40 ${sidebarOpen ? '' : 'text-center'}`}>
        {sidebarOpen ? (
          <div>
            <div className="flex items-center space-x-3">
              <span className="text-3xl bg-slate-800 p-1.5 rounded-xl border border-slate-700/50 block">
                {activePersona?.avatar}
              </span>
              <div className="overflow-hidden">
                <h4 className="font-semibold text-white text-sm truncate">{activePersona?.name}</h4>
                <p className="text-xs text-slate-400 truncate">{activePersona?.roleName}</p>
              </div>
            </div>
            <span className={`inline-block mt-2 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 border rounded-full ${getPersonaBadge()}`}>
              {activePersona?.id} Workspace Lens
            </span>
          </div>
        ) : (
          <span className="text-3xl block filter drop-shadow cursor-default" title={activePersona?.name}>
            {activePersona?.avatar}
          </span>
        )}
      </div>

      {/* Primary Workspace Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <div>
          {sidebarOpen && (
            <span className="px-3 text-[10px] font-semibold text-slate-500 uppercase tracking-widest block mb-2">
              Workspace Dashboard
            </span>
          )}
          <button
            onClick={() => setView('dashboard')}
            className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
              activeView === 'dashboard'
                ? 'bg-emerald-600 text-white font-semibold shadow-lg shadow-emerald-600/10'
                : 'hover:bg-slate-800/60 hover:text-white text-slate-400'
            }`}
          >
            <LayoutDashboard className="h-5 w-5 flex-shrink-0" />
            {sidebarOpen && <span>Main Dashboard</span>}
          </button>
        </div>

        <div className="pt-4">
          {sidebarOpen && (
            <span className="px-3 text-[10px] font-semibold text-slate-500 uppercase tracking-widest block mb-2">
              Business Objects (Type Scope)
            </span>
          )}

          <button
            onClick={() => focusObject('AST-902', 'Asset')}
            className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-sm font-medium hover:bg-slate-800/60 hover:text-white text-slate-400 transition-colors"
          >
            <Building2 className="h-5 w-5 flex-shrink-0 text-slate-400" />
            {sidebarOpen && (
              <div className="text-left flex-1 min-w-0">
                <div className="truncate">Assets</div>
                <div className="text-[10px] text-slate-500 truncate">Carrier Chiller</div>
              </div>
            )}
          </button>

          <button
            onClick={() => focusObject('WO-2041', 'WorkOrder')}
            className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-sm font-medium hover:bg-slate-800/60 hover:text-white text-slate-400 transition-colors mt-1"
          >
            <Wrench className="h-5 w-5 flex-shrink-0 text-slate-400" />
            {sidebarOpen && (
              <div className="text-left flex-1 min-w-0">
                <div className="truncate">Work Orders</div>
                <div className="text-[10px] text-slate-500 truncate">WO-2041 Urgent Chiller</div>
              </div>
            )}
          </button>

          <button
            onClick={() => focusObject('SR-809', 'ServiceRequest')}
            className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-sm font-medium hover:bg-slate-800/60 hover:text-white text-slate-400 transition-colors mt-1"
          >
            <MessageSquareCode className="h-5 w-5 flex-shrink-0 text-slate-400" />
            {sidebarOpen && (
              <div className="text-left flex-1 min-w-0">
                <div className="truncate">Service Requests</div>
                <div className="text-[10px] text-slate-500 truncate">SR-809 Mall AC Failure</div>
              </div>
            )}
          </button>
        </div>

        {/* Informative Platform Architecture Links (non-functional, for prototype completeness) */}
        {sidebarOpen && (
          <div className="pt-6 border-t border-slate-800/60 mt-6 px-3">
            <span className="text-[10px] font-semibold text-emerald-400/80 uppercase tracking-widest block mb-2">
              Architecture Control Plane
            </span>
            <div className="space-y-2">
              <div className="flex items-center text-xs text-slate-500 hover:text-slate-300 transition-colors cursor-help" title="Rules, Permissions & Validation policies are processed in unified Policy & Rules Runtime">
                <ShieldAlert className="h-4 w-4 mr-2 text-slate-600 flex-shrink-0" />
                <span>Policy & Rules Engine</span>
              </div>
              <div className="flex items-center text-xs text-slate-500 hover:text-slate-300 transition-colors cursor-help" title="Orchestrates multi-tenant and bitemporal transaction logs.">
                <FileCheck2 className="h-4 w-4 mr-2 text-slate-600 flex-shrink-0" />
                <span>Audit & Event Bus</span>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Footer / Tenant isolation context indicator */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/60">
        {sidebarOpen ? (
          <div className="mb-2">
            <p className="text-[10px] uppercase font-semibold text-slate-500 tracking-wider">Active Tenant</p>
            <p className="text-xs text-white truncate font-medium">{activeCompany?.name}</p>
          </div>
        ) : null}

        <button
          onClick={logout}
          className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-sm font-medium hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-all duration-150"
        >
          <LogOut className="h-5 w-5 flex-shrink-0" />
          {sidebarOpen && <span>Exit Prototype</span>}
        </button>
      </div>
    </aside>
  );
};
