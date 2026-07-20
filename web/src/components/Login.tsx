import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MOCK_COMPANIES, MOCK_PERSONAS } from '../services/identityService';
import { Building2, Shield, Briefcase } from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useApp();
  const [selectedCompanyId, setSelectedCompanyId] = useState(MOCK_COMPANIES[0].id);
  const [selectedPersonaId, setSelectedPersonaId] = useState(MOCK_PERSONAS[0].id);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const company = MOCK_COMPANIES.find(c => c.id === selectedCompanyId)!;
    const persona = MOCK_PERSONAS.find(p => p.id === selectedPersonaId)!;
    login(company, persona);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="mx-auto h-16 w-16 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <Building2 className="h-9 w-9 text-white" />
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-white tracking-tight">
          Eltizam-Tech
        </h2>
        <p className="mt-2 text-center text-sm text-emerald-400 font-medium">
          Enterprise Experience Prototype (Vertical Slice 0)
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-slate-900/80 backdrop-blur-md py-8 px-6 shadow-2xl rounded-2xl border border-slate-700/50">
          <form className="space-y-6" onSubmit={handleLogin}>

            {/* Company / Tenant Selection */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                1. Select Hosting Company (Tenant Isolation Context)
              </label>
              <div className="mt-2 grid grid-cols-1 gap-3">
                {MOCK_COMPANIES.map((company) => (
                  <button
                    key={company.id}
                    type="button"
                    onClick={() => setSelectedCompanyId(company.id)}
                    className={`relative rounded-xl border p-4 text-left flex items-start focus:outline-none transition-all duration-200 ${
                      selectedCompanyId === company.id
                        ? 'border-emerald-500 bg-emerald-500/10 text-white ring-2 ring-emerald-500/30'
                        : 'border-slate-700 bg-slate-800/40 text-slate-300 hover:bg-slate-800/80 hover:border-slate-600'
                    }`}
                  >
                    <Briefcase className={`h-5 w-5 mt-0.5 mr-3 ${selectedCompanyId === company.id ? 'text-emerald-400' : 'text-slate-400'}`} />
                    <div>
                      <div className="font-semibold text-sm">{company.name}</div>
                      <div className="text-xs opacity-75 mt-0.5">{company.country} • {company.segment}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Persona Selection */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                2. Select Active Persona (Experience Lens Context)
              </label>
              <div className="mt-2 grid grid-cols-1 gap-3 max-h-60 overflow-y-auto pr-1">
                {MOCK_PERSONAS.map((persona) => (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => setSelectedPersonaId(persona.id)}
                    className={`relative rounded-xl border p-4 text-left flex items-start focus:outline-none transition-all duration-200 ${
                      selectedPersonaId === persona.id
                        ? 'border-emerald-500 bg-emerald-500/10 text-white ring-2 ring-emerald-500/30'
                        : 'border-slate-700 bg-slate-800/40 text-slate-300 hover:bg-slate-800/80 hover:border-slate-600'
                    }`}
                  >
                    <span className="text-2xl mr-3">{persona.avatar}</span>
                    <div className="flex-1">
                      <div className="font-semibold text-sm flex items-center">
                        {persona.name}
                        {selectedPersonaId === persona.id && (
                          <span className="ml-2 px-1.5 py-0.5 bg-emerald-500 text-[10px] text-white rounded font-bold uppercase tracking-wider">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-emerald-400 mt-0.5 font-medium">{persona.roleName}</div>
                      <div className="text-xs text-slate-400 mt-1 line-clamp-2">{persona.description}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-lg shadow-emerald-500/20 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-all duration-200 active:scale-95"
              >
                Launch Experience Shell
              </button>
            </div>
          </form>

          <div className="mt-6 border-t border-slate-800 pt-4 text-center">
            <span className="text-[10px] text-slate-500 uppercase font-mono tracking-widest flex items-center justify-center">
              <Shield className="h-3.5 w-3.5 mr-1 text-emerald-500/40" /> Metadata-driven Architecture Sandbox
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
