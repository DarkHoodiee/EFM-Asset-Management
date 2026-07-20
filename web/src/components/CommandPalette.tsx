import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { SearchService } from '../services/searchService';
import type { SearchResult } from '../services/searchService';
import {
  Search,
  Terminal,
  Sparkles,
  ChevronRight,
  Wrench,
  Building2,
  MessageSquareCode,
  AlertCircle,
  FileText
} from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const { activeCompany, focusObject } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setResults([]);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    if (query.trim() === '') {
      setResults([]);
      return;
    }

    const companyId = activeCompany?.id || 'eltizam-holding';
    const searchRes = SearchService.search(query, companyId);
    setResults(searchRes);
    setSelectedIndex(0);
  }, [query, activeCompany]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % (results.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + (results.length || 1)) % (results.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[selectedIndex]) {
        handleSelect(results[selectedIndex]);
      }
    }
  };

  const handleSelect = (item: SearchResult) => {
    focusObject(item.id, item.type);
    onClose();
  };

  if (!isOpen) return null;

  const getIconForType = (type: string) => {
    switch (type) {
      case 'WorkOrder': return <Wrench className="h-4 w-4 text-emerald-500" />;
      case 'Asset': return <Building2 className="h-4 w-4 text-indigo-500" />;
      case 'ServiceRequest': return <MessageSquareCode className="h-4 w-4 text-amber-500" />;
      default: return <FileText className="h-4 w-4 text-slate-500" />;
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-start justify-center pt-[15vh] px-4" onKeyDown={handleKeyDown}>
      <div className="absolute inset-0" onClick={onClose} />

      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col relative z-10 animate-in fade-in zoom-in-95 duration-150">

        {/* Search header bar */}
        <div className="flex items-center space-x-3 px-4 py-3.5 border-b border-slate-200">
          <Search className="h-5 w-5 text-slate-400 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search assets, work orders, service requests, or command palette..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 text-sm bg-transparent border-none outline-none text-slate-800 placeholder-slate-400 focus:ring-0"
          />
          <span className="text-[10px] bg-slate-100 text-slate-500 border rounded px-1.5 py-0.5 font-mono uppercase">ESC to close</span>
        </div>

        {/* Command / Search body results */}
        <div className="flex-1 max-h-[350px] overflow-y-auto p-2">
          {query.trim() === '' ? (
            <div className="py-8 px-4 text-center">
              <Terminal className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <h5 className="font-semibold text-sm text-slate-700">Unified Experience Query Bar</h5>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Type terms like <b className="text-emerald-600">Chiller</b>, <b className="text-emerald-600">AST</b>, or <b className="text-emerald-600">AC</b> to traverse active metadata-scoped business objects instantly.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="py-8 px-4 text-center">
              <AlertCircle className="h-8 w-8 text-amber-500 mx-auto mb-2" />
              <h5 className="font-semibold text-sm text-slate-700">No objects indexed</h5>
              <p className="text-xs text-slate-400 mt-1">
                The Projection engine found zero items matching "{query}" under Company tenant.
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Matching Business Objects
              </div>
              {results.map((item, index) => (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-colors ${
                    selectedIndex === index
                      ? 'bg-slate-100 text-slate-900 font-medium'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <span className="p-1.5 bg-slate-50 border rounded-lg shadow-sm flex-shrink-0">
                      {getIconForType(item.type)}
                    </span>
                    <div className="truncate">
                      <div className="text-xs font-semibold text-slate-900 flex items-center">
                        <span className="mr-1.5 text-[11px] font-mono font-bold text-emerald-600">{item.id}</span>
                        <span className="truncate">{item.title}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{item.subtitle}</div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 flex-shrink-0">
                    <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-800 rounded text-[9px] font-mono uppercase tracking-wider border border-emerald-100">
                      {item.status}
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-300" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* AI quick suggestions bar */}
        <div className="bg-slate-50 px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center font-medium">
            <Sparkles className="h-3.5 w-3.5 text-emerald-500 mr-1.5" /> Ambient intelligence suggests trying "AST-902" or "WO-2041"
          </span>
          <span className="text-[10px] text-slate-400">Ctrl+K / ⌘K</span>
        </div>

      </div>
    </div>
  );
};
