import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ObjectService } from '../services/objectService';
import type { BusinessObjectInstance } from '../services/objectService';
import {
  Wrench,
  Building2,
  MessageSquareCode,
  TrendingUp,
  AlertTriangle,
  Clock,
  Calendar,
  Sparkles,
  ArrowUpRight,
  PlusCircle
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { activeCompany, activePersona, focusObject } = useApp();
  const companyId = activeCompany?.id || 'eltizam-holding';

  const [workOrders, setWorkOrders] = useState<BusinessObjectInstance[]>([]);
  const [assets, setAssets] = useState<BusinessObjectInstance[]>([]);
  const [serviceRequests, setServiceRequests] = useState<BusinessObjectInstance[]>([]);

  // Layout widgets array to show mock configurable widgets modularly
  const [widgets, setWidgets] = useState<string[]>([
    'kpis',
    'quickActions',
    'recommendations',
    'activeTickets',
    'recentActivity',
    'calendar'
  ]);

  useEffect(() => {
    setWorkOrders(ObjectService.listObjects('WorkOrder', companyId));
    setAssets(ObjectService.listObjects('Asset', companyId));
    setServiceRequests(ObjectService.listObjects('ServiceRequest', companyId));
  }, [companyId]);

  // Handler to rearrange widgets (simple demo drag style helper/clicks)
  const shiftWidgetUp = (index: number) => {
    if (index === 0) return;
    const nextWidgets = [...widgets];
    const temp = nextWidgets[index];
    nextWidgets[index] = nextWidgets[index - 1];
    nextWidgets[index - 1] = temp;
    setWidgets(nextWidgets);
  };

  // Mock quick action to instantiate a Work Order dynamically
  const handleQuickLaunchWorkOrder = () => {
    const freshWO = ObjectService.createObject('WorkOrder', {
      title: 'Water pressure fluctuation check in Main Tower',
      description: 'Tenants reporting occasional low water pressure during high occupancy times. Auto-assigned to general plumbing crew.',
      category: 'Corrective Maintenance',
      priority: 'Medium',
      assignedTeam: 'General Plumbing & Civils',
      scheduledDate: new Date().toISOString().split('T')[0]
    }, companyId, activePersona?.name || 'System Administrator');

    // Link it to an existing asset AST-114
    ObjectService.addRelationship(freshWO.id, 'AST-114', 'TARGETS');
    // Refresh list
    setWorkOrders(ObjectService.listObjects('WorkOrder', companyId));
    // Instantly focus it to experience metadata-driven object view
    focusObject(freshWO.id, 'WorkOrder');
  };

  const getKPIStats = () => {
    const totalWOs = workOrders.length;
    const activeWOs = workOrders.filter(w => w.lifecycleState !== 'Closed').length;
    const offlineAssets = assets.filter(a => a.lifecycleState === 'Offline').length;
    const newSRs = serviceRequests.filter(s => s.lifecycleState === 'New').length;
    return { totalWOs, activeWOs, offlineAssets, newSRs };
  };

  const { totalWOs, activeWOs, offlineAssets, newSRs } = getKPIStats();

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">

      {/* Dashboard Configurator Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center">
            {activePersona?.name}'s Command Hub
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Persona-scoped perspective over <b>{activeCompany?.name}</b> runtime projections.
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-2 bg-slate-100 p-1.5 rounded-xl border">
          <span className="text-[10px] uppercase font-bold text-slate-400 px-2 font-mono">Rearrange Widgets:</span>
          <button
            onClick={() => setWidgets(['recommendations', 'kpis', 'quickActions', 'activeTickets', 'recentActivity', 'calendar'])}
            className="text-xs bg-white text-slate-700 hover:bg-slate-50 border px-2.5 py-1 rounded-lg font-semibold transition"
          >
            AI-First Layout
          </button>
          <button
            onClick={() => setWidgets(['kpis', 'quickActions', 'recommendations', 'activeTickets', 'recentActivity', 'calendar'])}
            className="text-xs bg-white text-slate-700 hover:bg-slate-50 border px-2.5 py-1 rounded-lg font-semibold transition"
          >
            Reset Default
          </button>
        </div>
      </div>

      {/* Grid of Modular Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {widgets.map((widgetId, index) => {

          if (widgetId === 'kpis') {
            return (
              <div key="kpis" className="lg:col-span-3 grid grid-cols-1 md:grid-cols-4 gap-4 relative group">
                <div className="absolute -top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[9px] font-mono px-2 py-0.5 rounded shadow z-10 flex items-center space-x-1.5">
                  <span className="cursor-pointer font-bold" onClick={() => shiftWidgetUp(index)}>▲ Move Up</span>
                </div>

                {/* Active Work Orders */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition">
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Active Work Orders</span>
                    <span className="text-3xl font-extrabold text-slate-900 mt-1 block">{activeWOs}</span>
                    <span className="text-[10px] text-emerald-600 font-medium flex items-center mt-1">
                      <TrendingUp className="h-3 w-3 mr-1" /> SLA Compliant
                    </span>
                  </div>
                  <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                    <Wrench className="h-6 w-6" />
                  </div>
                </div>

                {/* Critical Offline Assets */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition">
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Critical Assets Offline</span>
                    <span className="text-3xl font-extrabold text-slate-900 mt-1 block">{offlineAssets}</span>
                    {offlineAssets > 0 ? (
                      <span className="text-[10px] text-red-600 font-semibold flex items-center mt-1">
                        <AlertTriangle className="h-3 w-3 mr-1 animate-bounce" /> Urgent Action Needed
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-medium mt-1 block">All systems nominal</span>
                    )}
                  </div>
                  <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${offlineAssets > 0 ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-400'}`}>
                    <Building2 className="h-6 w-6" />
                  </div>
                </div>

                {/* New Service Requests */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition">
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">New Service Requests</span>
                    <span className="text-3xl font-extrabold text-slate-900 mt-1 block">{newSRs}</span>
                    <span className="text-[10px] text-amber-600 font-medium mt-1 block">Awaiting triage</span>
                  </div>
                  <div className="h-12 w-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
                    <MessageSquareCode className="h-6 w-6" />
                  </div>
                </div>

                {/* Global Total Portfolio Tickets */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition">
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Work Orders</span>
                    <span className="text-3xl font-extrabold text-slate-900 mt-1 block">{totalWOs}</span>
                    <span className="text-[10px] text-slate-400 font-medium mt-1 block">In database registry</span>
                  </div>
                  <div className="h-12 w-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                    <Clock className="h-6 w-6" />
                  </div>
                </div>

              </div>
            );
          }

          if (widgetId === 'quickActions') {
            return (
              <div key="quickActions" className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 rounded-2xl border border-slate-700/50 shadow-lg relative group">
                <div className="absolute -top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[9px] font-mono px-2 py-0.5 rounded shadow z-10">
                  <span className="cursor-pointer font-bold" onClick={() => shiftWidgetUp(index)}>▲ Move Up</span>
                </div>
                <h3 className="font-bold text-sm text-slate-300 uppercase tracking-wider">Operational Quick Actions</h3>
                <p className="text-xs text-slate-400 mt-1">Autogenerate bitemporal objects via metadata templates.</p>
                <div className="mt-4 space-y-2">
                  <button
                    onClick={handleQuickLaunchWorkOrder}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl py-2.5 px-4 text-xs font-semibold flex items-center justify-between shadow shadow-emerald-600/10 transition active:scale-98"
                  >
                    <span className="flex items-center">
                      <PlusCircle className="h-4 w-4 mr-2" /> Launch Emergency Work Order
                    </span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                  <div className="bg-slate-850 p-3 rounded-xl border border-slate-700/30 text-[11px] text-slate-400 leading-normal">
                    💡 Clicking this instantly executes the mock Platform Runtime commands pipeline, spawning a real linked Work Order and focusing your viewport context.
                  </div>
                </div>
              </div>
            );
          }

          if (widgetId === 'recommendations') {
            return (
              <div key="recommendations" className="bg-emerald-50/40 p-5 rounded-2xl border border-emerald-100 shadow-sm relative group lg:col-span-2">
                <div className="absolute -top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[9px] font-mono px-2 py-0.5 rounded shadow z-10">
                  <span className="cursor-pointer font-bold" onClick={() => shiftWidgetUp(index)}>▲ Move Up</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Sparkles className="h-5 w-5 text-emerald-600 animate-pulse" />
                  <h3 className="font-bold text-sm text-emerald-800 uppercase tracking-wider">AI Co-Pilot Recommendations</h3>
                </div>
                <div className="mt-3 bg-white p-4 rounded-xl border border-emerald-100 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="px-2 py-0.5 bg-rose-50 text-rose-800 rounded text-[9px] font-bold uppercase tracking-wider border border-rose-100 inline-block">
                        High Priority Alert
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 mt-1.5">Asset vibration anomaly detected on Chiller #902</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Ambient models report bearing health dropped to <b>35%</b>. AI suggests scheduling complete diagnostic on HVAC Elite Squad queue to head off compressor seizure.
                      </p>
                    </div>
                    <span className="text-xs font-mono font-bold bg-emerald-50 text-emerald-800 px-2 py-1 rounded-lg border border-emerald-100 flex-shrink-0 ml-4">
                      94% Conf.
                    </span>
                  </div>
                  <div className="mt-4 flex items-center space-x-2 justify-end">
                    <button
                      onClick={() => focusObject('AST-902', 'Asset')}
                      className="text-xs text-slate-600 hover:text-slate-800 hover:underline font-semibold px-3 py-1.5"
                    >
                      Audit Details
                    </button>
                    <button
                      onClick={handleQuickLaunchWorkOrder}
                      className="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-1.5 rounded-lg shadow-sm transition"
                    >
                      Authorize Work Order Action
                    </button>
                  </div>
                </div>
              </div>
            );
          }

          if (widgetId === 'activeTickets') {
            return (
              <div key="activeTickets" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative group lg:col-span-2">
                <div className="absolute -top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[9px] font-mono px-2 py-0.5 rounded shadow z-10">
                  <span className="cursor-pointer font-bold" onClick={() => shiftWidgetUp(index)}>▲ Move Up</span>
                </div>
                <h3 className="font-bold text-sm text-slate-800 uppercase tracking-wider mb-3">Active Tickets Index</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-100">
                    <thead>
                      <tr className="text-[10px] text-slate-400 font-bold uppercase tracking-wider text-left">
                        <th className="pb-2">ID</th>
                        <th className="pb-2">Summary</th>
                        <th className="pb-2">Priority</th>
                        <th className="pb-2">Lifecycle State</th>
                        <th className="pb-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {workOrders.map(wo => (
                        <tr key={wo.id} className="text-xs hover:bg-slate-50 transition-colors">
                          <td className="py-3 font-mono font-bold text-emerald-600">{wo.id}</td>
                          <td className="py-3 font-semibold text-slate-800 truncate max-w-[200px]" title={wo.properties.title}>
                            {wo.properties.title}
                          </td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              wo.properties.priority === 'Critical' ? 'bg-red-50 text-red-700' :
                              wo.properties.priority === 'High' ? 'bg-amber-50 text-amber-700' :
                              'bg-slate-50 text-slate-600'
                            }`}>
                              {wo.properties.priority}
                            </span>
                          </td>
                          <td className="py-3">
                            <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded text-[9px] font-mono uppercase font-bold tracking-wide">
                              {wo.lifecycleState}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => focusObject(wo.id, 'WorkOrder')}
                              className="text-emerald-600 hover:text-emerald-700 font-bold hover:underline"
                            >
                              Open Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          }

          if (widgetId === 'recentActivity') {
            return (
              <div key="recentActivity" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative group">
                <div className="absolute -top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[9px] font-mono px-2 py-0.5 rounded shadow z-10">
                  <span className="cursor-pointer font-bold" onClick={() => shiftWidgetUp(index)}>▲ Move Up</span>
                </div>
                <h3 className="font-bold text-sm text-slate-800 uppercase tracking-wider mb-4">Eltizam Live Audit Log</h3>
                <div className="flow-root">
                  <ul className="-mb-8">
                    {[
                      { actor: 'Aisha AlMansoori', event: 'WorkOrderCreated', time: '10 mins ago', desc: 'Dispatched emergency HVAC recovery team.' },
                      { actor: 'IoT Daemon', event: 'AssetOffline', time: '1 hr ago', desc: 'Auto-tripped Carrier Chiller due to overtemp.' },
                      { actor: 'System', event: 'Bi-Weekly Test Completed', time: '3 days ago', desc: 'Generator load run was signed off.' }
                    ].map((act, actIdx) => (
                      <li key={actIdx}>
                        <div className="relative pb-8">
                          {actIdx !== 2 ? (
                            <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-slate-100" aria-hidden="true" />
                          ) : null}
                          <div className="relative flex space-x-3">
                            <div>
                              <span className="h-8 w-8 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center text-xs font-mono font-bold">
                                {act.actor[0]}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0 pt-1.5">
                              <p className="text-xs text-slate-600">
                                <b className="text-slate-800">{act.actor}</b> triggered <span className="font-mono bg-slate-50 px-1 border rounded text-[10px]">{act.event}</span>
                              </p>
                              <p className="text-[10px] text-slate-400 mt-0.5">{act.time} • {act.desc}</p>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          }

          if (widgetId === 'calendar') {
            return (
              <div key="calendar" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm relative group">
                <div className="absolute -top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[9px] font-mono px-2 py-0.5 rounded shadow z-10">
                  <span className="cursor-pointer font-bold" onClick={() => shiftWidgetUp(index)}>▲ Move Up</span>
                </div>
                <div className="flex items-center space-x-2 mb-3">
                  <Calendar className="h-5 w-5 text-slate-500" />
                  <h3 className="font-bold text-sm text-slate-800 uppercase tracking-wider">Technician Load Planner</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border">
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">HVAC Elite Squad</span>
                      <span className="text-[10px] text-slate-400">1 active dispatch today</span>
                    </div>
                    <span className="text-xs font-semibold px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full">Busy</span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border">
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">Electrical & Controls</span>
                      <span className="text-[10px] text-slate-400">0 active tasks</span>
                    </div>
                    <span className="text-xs font-semibold px-2 py-0.5 bg-green-50 text-green-700 rounded-full">Available</span>
                  </div>
                </div>
              </div>
            );
          }

          return null;
        })}
      </div>
    </div>
  );
};
