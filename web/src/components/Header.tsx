import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MOCK_COMPANIES, MOCK_PERSONAS } from '../services/identityService';
import { NotificationService } from '../services/notificationService';
import {
  Search,
  Bell,
  X,
  Building,
  HelpCircle,
  AlertTriangle,
  Clock,
  FolderLock
} from 'lucide-react';

interface HeaderProps {
  onSearchPaletteOpen: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onSearchPaletteOpen }) => {
  const {
    activeCompany,
    activePersona,
    setCompany,
    setPersona,
    focusedObjectId,
    focusedObjectType,
    setView,
    focusObject
  } = useApp();

  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const attentionFeed = NotificationService.listAttentionFeed();

  const handleCompanyChange = (id: string) => {
    const comp = MOCK_COMPANIES.find(c => c.id === id);
    if (comp) setCompany(comp);
  };

  const handlePersonaChange = (id: string) => {
    const pers = MOCK_PERSONAS.find(p => p.id === id);
    if (pers) setPersona(pers);
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 z-10 relative">

      {/* Search & Breadcrumbs bar */}
      <div className="flex items-center space-x-4 flex-1">
        {/* Universal Search launcher */}
        <button
          onClick={onSearchPaletteOpen}
          className="flex items-center space-x-2 text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200/80 px-4 py-1.5 rounded-xl text-sm font-medium w-64 text-left transition-colors cursor-pointer border border-slate-200/30"
        >
          <Search className="h-4 w-4" />
          <span className="flex-1">Search or Command...</span>
          <kbd className="hidden sm:inline-block text-[10px] font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-500 shadow-sm">
            ⌘K
          </kbd>
        </button>

        {/* Experience-Context Breadcrumbs */}
        <div className="hidden md:flex items-center space-x-2 text-sm font-medium text-slate-500">
          <span className="text-slate-400">/</span>
          <button onClick={() => setView('dashboard')} className="hover:text-emerald-600 transition-colors">
            {activePersona?.name}'s Workspace
          </button>
          {focusedObjectId && (
            <>
              <span className="text-slate-400">/</span>
              <span className="bg-slate-100 text-slate-800 px-2.5 py-0.5 rounded-md text-xs font-semibold flex items-center">
                <FolderLock className="h-3 w-3 mr-1 text-slate-500" />
                {focusedObjectType}: {focusedObjectId}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right control side */}
      <div className="flex items-center space-x-4">

        {/* Dynamic Tenant selector (ADR-004 isolation validator) */}
        <div className="relative flex items-center space-x-1.5 bg-slate-50 border border-slate-200/80 px-3 py-1 rounded-xl">
          <Building className="h-3.5 w-3.5 text-slate-500" />
          <span className="text-xs text-slate-500 uppercase font-mono tracking-wider font-bold">Tenant Isolation:</span>
          <select
            value={activeCompany?.id || ''}
            onChange={(e) => handleCompanyChange(e.target.value)}
            className="text-xs font-semibold text-slate-800 bg-transparent border-none focus:outline-none focus:ring-0 cursor-pointer pr-1"
          >
            {MOCK_COMPANIES.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* Dynamic Persona Lens selector */}
        <div className="relative flex items-center space-x-1.5 bg-slate-50 border border-slate-200/80 px-3 py-1 rounded-xl">
          <span className="text-sm">{activePersona?.avatar}</span>
          <span className="text-xs text-slate-500 uppercase font-mono tracking-wider font-bold">Lens:</span>
          <select
            value={activePersona?.id || ''}
            onChange={(e) => handlePersonaChange(e.target.value)}
            className="text-xs font-semibold text-slate-800 bg-transparent border-none focus:outline-none focus:ring-0 cursor-pointer pr-1"
          >
            {MOCK_PERSONAS.map(p => (
              <option key={p.id} value={p.id}>{p.id}</option>
            ))}
          </select>
        </div>

        {/* Notifications & Attention Feed Center */}
        <div className="relative">
          <button
            onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl relative transition-all"
          >
            <Bell className="h-5 w-5" />
            {attentionFeed.length > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 bg-rose-500 rounded-full ring-2 ring-white animate-pulse" />
            )}
          </button>

          {/* Attention Feed Dropdown */}
          {notifDropdownOpen && (
            <div className="absolute right-0 mt-2 w-96 bg-white rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden z-20">
              <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-sm">Unified Attention Feed</h4>
                  <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">Operational & AI Events</p>
                </div>
                <button onClick={() => setNotifDropdownOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {attentionFeed.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-sm">
                    No active attention logs. Operational status nominal.
                  </div>
                ) : (
                  attentionFeed.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 hover:bg-slate-50 transition-colors flex items-start space-x-3 cursor-pointer"
                      onClick={() => {
                        if (item.targetObjectId && item.targetObjectType) {
                          focusObject(item.targetObjectId, item.targetObjectType);
                          setNotifDropdownOpen(false);
                        }
                      }}
                    >
                      <div className={`mt-0.5 p-1.5 rounded-lg ${
                        item.urgency === 'Critical' ? 'bg-red-50 text-red-600' :
                        item.urgency === 'High' ? 'bg-amber-50 text-amber-600' :
                        'bg-blue-50 text-blue-600'
                      }`}>
                        <AlertTriangle className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{item.type}</span>
                          <span className="text-[10px] text-slate-400 flex items-center">
                            <Clock className="h-3 w-3 mr-0.5" /> Just Now
                          </span>
                        </div>
                        <h5 className="font-semibold text-xs text-slate-800 truncate mt-0.5">{item.title}</h5>
                        <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{item.description}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-3 bg-slate-50 text-center border-t border-slate-100">
                <button
                  onClick={() => setNotifDropdownOpen(false)}
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
                >
                  Dismiss all notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Global Documentation Help Tooltip indicator */}
        <div className="relative group hidden sm:block">
          <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl">
            <HelpCircle className="h-5 w-5" />
          </button>
          <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-4 text-xs text-slate-600 hidden group-hover:block z-20">
            <h5 className="font-bold text-slate-800 mb-1">Architectural Prototype Help</h5>
            <p className="leading-relaxed mb-2">This is the Experience Prototype for Eltizam-Tech.</p>
            <p className="leading-relaxed">Verify metadata capability by clicking on work tickets or searching <b>Carrier Chiller</b> with <kbd className="bg-slate-100 px-1 border rounded">⌘K</kbd>.</p>
          </div>
        </div>

      </div>
    </header>
  );
};
