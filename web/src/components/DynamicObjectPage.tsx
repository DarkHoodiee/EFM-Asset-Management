import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { MetadataService } from '../services/metadataService';
import { ObjectService } from '../services/objectService';
import type { BusinessObjectInstance } from '../services/objectService';
import type { MetadataSection, MetadataField, WorkflowState, WorkflowTransition, MetadataCommand } from '../services/metadataService';
import {
  Lock,
  Wrench,
  Building2,
  MessageSquareCode,
  ArrowRight,
  CheckCircle,
  History,
  GitCommit,
  Sparkles,
  Link2,
  AlertCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const DynamicObjectPage: React.FC = () => {
  const { focusedObjectId, focusedObjectType, activeCompany, activePersona, focusObject } = useApp();

  const [instance, setInstance] = useState<BusinessObjectInstance | null>(null);
  const [activeTab, setActiveTab] = useState<'details' | 'timeline' | 'relations'>('details');
  const [formInputs, setFormInputs] = useState<Record<string, any>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (focusedObjectId) {
      const obj = ObjectService.getObject(focusedObjectId);
      if (obj) {
        setInstance(obj);
        setFormInputs(obj.properties);
        setErrorMessage(null);
        setSuccessMessage(null);
      }
    }
  }, [focusedObjectId]);

  if (!instance || !focusedObjectType) {
    return (
      <div className="p-8 text-center text-slate-500">
        No active object selected in Experience Context. Use Search (Cmd+K) to find an item.
      </div>
    );
  }

  const meta = MetadataService.getMetadata(focusedObjectType);

  const handleFieldChange = (name: string, value: any) => {
    setFormInputs(prev => ({ ...prev, [name]: value }));
  };

  const handleCommandExecution = (commandName: string) => {
    try {
      setErrorMessage(null);
      setSuccessMessage(null);

      // Verify Supervisor role check (Mock Policy Engine)
      const transition = meta.transitions.find((t: WorkflowTransition) => t.command === commandName && t.from === instance.lifecycleState);
      if (transition?.supervisorOnly && activePersona?.id !== 'supervisor' && activePersona?.id !== 'facility-manager') {
        throw new Error(`Policy Denied: Only Supervisor or Facility Manager role can execute transition '${transition.label}'`);
      }

      const updated = ObjectService.executeTransition(
        instance.id,
        commandName,
        activePersona?.name || 'Anonymous User',
        formInputs
      );

      setInstance({ ...updated });
      setSuccessMessage(`Successfully committed transaction command [${commandName}]. Event published to bus.`);

      if (updated.lifecycleState === 'Closed' || updated.lifecycleState === 'Active') {
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.8 } });
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Workflow violation occurred.');
    }
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'WorkOrder': return <Wrench className="h-5 w-5 text-emerald-600" />;
      case 'Asset': return <Building2 className="h-5 w-5 text-indigo-600" />;
      case 'ServiceRequest': return <MessageSquareCode className="h-5 w-5 text-amber-600" />;
      default: return <Sparkles className="h-5 w-5 text-slate-600" />;
    }
  };

  const currentWorkflowState = meta.states.find((s: WorkflowState) => s.name === instance.lifecycleState);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">

      {/* Object Header Frame (Universal Envelope details) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-slate-50 border rounded-xl shadow-sm">
            {getIconForType(focusedObjectType)}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-slate-400 font-mono tracking-wider">{focusedObjectType} • {instance.id}</span>
              <span className="text-xs text-slate-300">|</span>
              <span className="text-xs text-slate-500 font-medium">v{instance.version} envelope</span>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 mt-1 leading-tight">
              {instance.properties.title || instance.properties.name || 'Untitled Object'}
            </h2>
            <p className="text-xs text-slate-500 mt-1 flex items-center">
              <Lock className="h-3.5 w-3.5 mr-1 text-slate-400" /> Ownership: <b>{activeCompany?.name}</b> isolation boundary.
            </p>
          </div>
        </div>

        {/* Dynamic Workflow State chip */}
        <div className="flex items-center space-x-3 self-start md:self-auto">
          <div className="text-right hidden sm:block">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Current State</span>
            <span className="text-xs text-slate-600 font-medium">{instance.lifecycleState}</span>
          </div>
          <span className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${currentWorkflowState?.color || 'bg-slate-100 text-slate-800'}`}>
            {currentWorkflowState?.label || instance.lifecycleState}
          </span>
        </div>
      </div>

      {/* Transaction status notifications */}
      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-semibold flex items-start">
          <AlertCircle className="h-4 w-4 mr-2 text-rose-600 flex-shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}
      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-start">
          <CheckCircle className="h-4 w-4 mr-2 text-emerald-600 flex-shrink-0 mt-0.5" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Primary Layout grid (Details/timeline on Left, Controls & Related on Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column (Metadata rendering) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            {/* Tabs selector */}
            <div className="border-b border-slate-100 bg-slate-50 px-6 flex space-x-6">
              <button
                onClick={() => setActiveTab('details')}
                className={`py-3.5 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
                  activeTab === 'details' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Property Details
              </button>
              <button
                onClick={() => setActiveTab('timeline')}
                className={`py-3.5 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
                  activeTab === 'timeline' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Immutable Event Stream
              </button>
              <button
                onClick={() => setActiveTab('relations')}
                className={`py-3.5 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
                  activeTab === 'relations' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Object Relationships
              </button>
            </div>

            {/* Tab content rendering */}
            <div className="p-6">

              {/* Tab: details */}
              {activeTab === 'details' && (
                <div className="space-y-6">
                  {meta.sections.map((sec: MetadataSection) => (
                    <div key={sec.id} className="border-b border-slate-100 pb-6 last:border-0 last:pb-0">
                      <h4 className="font-bold text-xs text-slate-400 uppercase tracking-wider mb-4">{sec.title}</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {sec.fields.map((f: MetadataField) => {
                          const value = formInputs[f.name] || '';
                          return (
                            <div key={f.name} className={`${f.type === 'text' ? 'md:col-span-2' : ''}`}>
                              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                {f.label} {f.required && <span className="text-red-500">*</span>}
                              </label>
                              {f.type === 'text' ? (
                                <textarea
                                  value={value}
                                  onChange={(e) => handleFieldChange(f.name, e.target.value)}
                                  placeholder={f.placeholder}
                                  className="w-full text-xs p-2.5 border rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 border-slate-200"
                                  rows={3}
                                />
                              ) : f.type === 'select' ? (
                                <select
                                  value={value}
                                  onChange={(e) => handleFieldChange(f.name, e.target.value)}
                                  className="w-full text-xs p-2.5 border rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 border-slate-200 font-semibold"
                                >
                                  <option value="">-- Select option --</option>
                                  {f.options?.map((opt: string) => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                                  value={value}
                                  onChange={(e) => handleFieldChange(f.name, e.target.value)}
                                  placeholder={f.placeholder}
                                  className="w-full text-xs p-2.5 border rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 border-slate-200"
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Tab: Timeline Event stream */}
              {activeTab === 'timeline' && (
                <div className="flow-root">
                  <div className="flex items-center space-x-2 text-xs text-slate-500 mb-6 bg-slate-50 p-2.5 rounded-lg border">
                    <History className="h-4 w-4 text-emerald-600 animate-spin" style={{ animationDuration: '4s' }} />
                    <span><b>Bitemporal Integrity Verified:</b> This audit trail records immutable business facts. Erasures/Hard deletes are forbidden by system design.</span>
                  </div>
                  <ul className="-mb-8">
                    {instance.auditLogs.map((log: any, logIdx: number) => (
                      <li key={logIdx}>
                        <div className="relative pb-8">
                          {logIdx !== instance.auditLogs.length - 1 ? (
                            <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-slate-100" aria-hidden="true" />
                          ) : null}
                          <div className="relative flex space-x-3">
                            <div>
                              <span className="h-8 w-8 rounded-full bg-slate-50 text-slate-600 border flex items-center justify-center text-xs font-mono font-bold">
                                {log.actor[0]}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0 pt-1.5">
                              <p className="text-xs text-slate-600">
                                <b className="text-slate-800">{log.actor}</b> committed action <span className="font-mono bg-slate-100 px-1.5 py-0.5 border rounded text-[10px] font-bold text-emerald-700">{log.event}</span>
                              </p>
                              <p className="text-xs text-slate-500 mt-1">{log.details}</p>
                              <p className="text-[10px] text-slate-400 mt-1">
                                {new Date(log.timestamp).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Tab: relations */}
              {activeTab === 'relations' && (
                <div className="space-y-4">
                  <h4 className="font-bold text-xs text-slate-400 uppercase tracking-wider">Traversable Graph Edges</h4>
                  {instance.relationships.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs">
                      No active relationships defined for this object.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {instance.relationships.map((rel: any, idx: number) => (
                        <div
                          key={idx}
                          onClick={() => focusObject(rel.targetId, rel.targetType)}
                          className="p-3 border border-slate-200/85 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer flex items-center justify-between"
                        >
                          <div className="flex items-center space-x-2.5 min-w-0">
                            <Link2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                            <div className="truncate">
                              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block">{rel.type}</span>
                              <span className="text-xs font-semibold text-slate-800 truncate block">{rel.targetId} • {rel.targetType}</span>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-slate-400" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>
        </div>

        {/* Right Column (Commands Panel) */}
        <div className="space-y-6">

          {/* Metadata Workflow state machine controls */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="font-bold text-xs text-slate-400 uppercase tracking-wider">State Machine Transitions</h3>
            <p className="text-xs text-slate-500 leading-normal">
              Authorize state advancements matching system metadata policies. All updates append transaction logs.
            </p>

            {/* Available transition buttons */}
            <div className="space-y-2.5">
              {meta.transitions
                .filter((t: WorkflowTransition) => t.from === instance.lifecycleState)
                .map((t: WorkflowTransition) => (
                  <button
                    key={t.command}
                    onClick={() => handleCommandExecution(t.command)}
                    className="w-full flex items-center justify-between text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 py-2.5 px-4 rounded-xl shadow-sm transition active:scale-98"
                  >
                    <span>{t.label}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ))}
              {meta.transitions.filter((t: WorkflowTransition) => t.from === instance.lifecycleState).length === 0 && (
                <div className="p-4 bg-slate-50 text-slate-400 text-center text-xs rounded-xl border border-dashed">
                  This object is in terminal state <b>{instance.lifecycleState}</b>. No further transitions allowed.
                </div>
              )}
            </div>
          </div>

          {/* Type commands catalog reference */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/60 text-xs text-slate-600 space-y-3">
            <div className="flex items-center space-x-1.5">
              <GitCommit className="h-4 w-4 text-emerald-600" />
              <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">Type Command Schema</h4>
            </div>
            <p className="leading-normal text-slate-500">
              This type declares {meta.commands.length} unique commands. Handlers reject requests violating company constraints.
            </p>
            <div className="space-y-1.5">
              {meta.commands.map((cmd: MetadataCommand) => (
                <div key={cmd.name} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border text-[10px] font-semibold text-slate-700">
                  <span className="font-mono">{cmd.name}</span>
                  <span className="text-slate-400 font-normal truncate max-w-[150px]" title={cmd.description}>{cmd.label}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
