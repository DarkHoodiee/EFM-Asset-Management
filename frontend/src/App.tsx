import { useState } from 'react';
import {
  Bot,
  Settings,
  Layers,
  Activity,
  ArrowRight,
  AlertTriangle,
  CheckCircle,
  Clock,
  Send,
  Image as ImageIcon,
  FileText,
  Sparkles,
  RefreshCw
} from 'lucide-react';

interface TimelineEvent {
  time: string;
  action: string;
  payload: string;
  type: 'AI' | 'DISPATCH' | 'SLA' | 'TRANSITION' | 'CREATE';
}

interface NodeItem {
  id: string;
  name: string;
  type: string;
  company: string;
}

interface EdgeItem {
  source: string;
  target: string;
  type: string;
}

export default function App() {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'intake' | 'graph' | 'orders' | 'config'>('intake');

  // Multi-tenant Federated Context state
  const [currentTenant, setCurrentTenant] = useState('Dubai Properties');
  const [currentUserRole] = useState('Enterprise Admin (Sarah)');

  // AI Intake States
  const [intakeChannel, setIntakeChannel] = useState<'WhatsApp' | 'Email' | 'Web Portal' | 'Mobile App'>('WhatsApp');
  const [rawText, setRawText] = useState('AC Chiller Unit-09 is leaking water and blowing hot air in Tower A, unit 102. I am furious, it has been broken for 2 days!');
  const [selectedMockImage, setSelectedMockImage] = useState<string>('mock_leak.jpg');

  // Simulation results
  const [aiExtraction, setAiExtraction] = useState<any>(null);
  const [visionAnalysis, setVisionAnalysis] = useState<any>(null);
  const [assignedWorkOrder, setAssignedWorkOrder] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Clarification States (low confidence fallback)
  const [clarificationResponse, setClarificationResponse] = useState('');
  const [showClarificationDialog, setShowClarificationDialog] = useState(false);

  // Knowledge Graph Data (Sample metadata-driven graph nodes and edges)
  const [graphNodes] = useState<NodeItem[]>([
    { id: 'DP-01', name: 'Dubai Properties', type: 'Owner Company', company: 'Dubai Properties' },
    { id: 'T-A', name: 'Tower A (Dubai Marina)', type: 'Property', company: 'Dubai Properties' },
    { id: 'CH-09', name: 'Chiller Unit-09', type: 'Asset Node', company: 'Dubai Properties' },
    { id: 'U-102', name: 'Apartment Unit 102', type: 'Unit Node', company: 'Dubai Properties' },
    { id: 'TEAM-A', name: 'Residential HVAC Team Alpha', type: 'Dispatch Team', company: 'Dubai Properties' },
    { id: 'TEAM-B', name: 'Flying Electrical Team Beta', type: 'Dispatch Team', company: 'Dubai Properties' }
  ]);

  const [graphEdges] = useState<EdgeItem[]>([
    { source: 'DP-01', target: 'T-A', type: 'Owns' },
    { source: 'T-A', target: 'U-102', type: 'Contains' },
    { source: 'U-102', target: 'CH-09', type: 'Serves' },
    { source: 'CH-09', target: 'TEAM-A', type: 'Maintained By' }
  ]);

  // SLA and Escalation level states
  const [woStatus, setWoStatus] = useState<string>('ASSIGNED');
  const [escalationLevel, setEscalationLevel] = useState<number>(0);
  const [slaTimeRemaining, setSlaTimeRemaining] = useState<string>('15 minutes remaining');
  const [isSlaBreached, setIsSlaBreached] = useState<boolean>(false);

  // Immutable Audit Timeline/Log State
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([
    { time: '10:00:00 AM', action: 'System Init', payload: 'Eltizam-Tech core database seed active. Federated single ownership mappings populated.', type: 'CREATE' },
    { time: '10:01:05 AM', action: 'Tenant Verified', payload: 'Secure enterprise isolation established for Dubai Properties.', type: 'CREATE' }
  ]);

  // Presets helper
  const loadPreset = (text: string, image: string) => {
    setRawText(text);
    setSelectedMockImage(image);
    setAiExtraction(null);
    setVisionAnalysis(null);
    setAssignedWorkOrder(null);
    setShowClarificationDialog(false);
  };

  // Run the Unified AI analysis and auto-routing dispatch engine
  const handleRunAIAnalysis = () => {
    if (!rawText.trim()) return;
    setIsAnalyzing(true);

    setTimeout(() => {
      // 1. Process Text
      const textLower = rawText.toLowerCase();
      let category: 'HVAC' | 'Plumbing' | 'Electrical' | 'Fire Alarm' | 'Broken Asset' | 'Other' = 'Other';
      let intent = 'General Inquiry';
      let priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' = 'MEDIUM';
      let sentiment: 'Positive' | 'Neutral' | 'Angry' = 'Neutral';
      let assetMentioned: string | null = null;
      let confidenceScore = 0.96;

      // Rule matching
      if (textLower.includes('leak') || textLower.includes('water') || textLower.includes('flood')) {
        category = 'Plumbing';
        intent = 'Report Plumbing Leak';
        priority = 'HIGH';
      } else if (textLower.includes('ac') || textLower.includes('chiller') || textLower.includes('cool') || textLower.includes('hot')) {
        category = 'HVAC';
        intent = 'Report AC Failure';
        priority = 'URGENT';
        assetMentioned = 'Chiller Unit-09';
      } else if (textLower.includes('spark') || textLower.includes('wire') || textLower.includes('power') || textLower.includes('electricity')) {
        category = 'Electrical';
        intent = 'Report Electrical Fault';
        priority = 'HIGH';
      } else if (textLower.includes('fire') || textLower.includes('smoke') || textLower.includes('alarm')) {
        category = 'Fire Alarm';
        intent = 'Report Fire Hazard';
        priority = 'URGENT';
      }

      if (textLower.includes('furious') || textLower.includes('angry') || textLower.includes('worst') || textLower.includes('broken for 2 days')) {
        sentiment = 'Angry';
        priority = 'URGENT';
      }

      // Check brief / vague input fallback (low confidence trigger)
      if (rawText.trim().length < 12) {
        confidenceScore = 0.42;
        setAiExtraction({
          intent: 'Unclear Request',
          category: 'Other',
          priority: 'LOW',
          sentiment: 'Neutral',
          confidenceScore,
          clarificationRequired: true,
          clarificationQuestion: 'Your intake input is too brief. Could you specify the issue details (e.g. leakage, sparks, cooling failure) and unit number?'
        });
        setShowClarificationDialog(true);
        setIsAnalyzing(false);

        setTimelineEvents(prev => [
          ...prev,
          {
            time: new Date().toLocaleTimeString(),
            action: 'AI Confidence Alert',
            payload: `Intake processed with low confidence (0.42). Prompting clarification loop to user: "Your intake input is too brief..."`,
            type: 'AI'
          }
        ]);
        return;
      }

      const extraction = {
        intent,
        category,
        priority,
        sentiment,
        assetMentioned,
        confidenceScore,
        propertyName: 'Tower A (Dubai Marina)',
        unitNumber: '102'
      };

      setAiExtraction(extraction);

      // 2. Process image Vision defect analyzer
      let vDefect = false;
      let vType = 'Other';
      let vFindings = 'Processed. No facilities hazard found.';
      let vSeverity = 'LOW';

      if (selectedMockImage === 'mock_leak.jpg') {
        vDefect = true;
        vType = 'Leak';
        vSeverity = 'HIGH';
        vFindings = 'AI Vision identified dynamic water pooling on tiles surface, matching active plumbing burst.';
      } else if (selectedMockImage === 'mock_ac_rust.png') {
        vDefect = true;
        vType = 'HVAC issue';
        vSeverity = 'MEDIUM';
        vFindings = 'AI Vision detected rust corrosion casing and active chiller coolant warning gauge status.';
      } else if (selectedMockImage === 'mock_exposed_wire.jpg') {
        vDefect = true;
        vType = 'Electrical issue';
        vSeverity = 'HIGH';
        vFindings = 'AI Vision detected exposed conductor wire strands in junction boxes. Critical safety risk.';
      }

      const vision = {
        defectDetected: vDefect,
        defectType: vType,
        severity: vSeverity,
        findings: vFindings,
        confidence: 0.98
      };
      setVisionAnalysis(vision);

      // 3. Auto-routing dispatch selector (workload-aware dispatch teams)
      let assignedTeam = 'Flying Electrical Team Beta';
      let skills = 'Electrical, Power Grid';
      if (category === 'HVAC' || category === 'Plumbing') {
        assignedTeam = 'Residential HVAC Team Alpha';
        skills = 'HVAC Systems, Piping, Coolant';
      }

      // 4. Repeat failure detection rules (within 14-30 days)
      const isRepeat = category === 'HVAC'; // Chiller Unit-09 had past issue in seed
      const rcaRecommendation = isRepeat
        ? 'CRITICAL ALERT: Same Asset & same problem category (HVAC Chiller) flagged within 12 days. Recommended Action: Initiate root-cause analysis. Standard fix cycles should be suspended to check fundamental metrics.'
        : null;

      const workOrder = {
        id: `WO-${Math.floor(100000 + Math.random() * 900000)}`,
        status: 'ASSIGNED',
        assignedTeam,
        skillsNeeded: skills,
        isRepeatFailure: isRepeat,
        recommendation: rcaRecommendation,
        slaDueAt: new Date(Date.now() + 180 * 60000).toLocaleString()
      };

      setAssignedWorkOrder(workOrder);
      setWoStatus('ASSIGNED');
      setEscalationLevel(0);
      setIsSlaBreached(false);
      setSlaTimeRemaining('15 minutes remaining');
      setIsAnalyzing(false);

      // Save chronological events (Immutable Audit logs)
      setTimelineEvents(prev => [
        ...prev,
        {
          time: new Date().toLocaleTimeString(),
          action: 'AI Multi-Channel Intake',
          payload: `Channel: ${intakeChannel}. Cleaned description: "${rawText}". Extracted Category: ${category} with confidence ${confidenceScore}.`,
          type: 'AI'
        },
        {
          time: new Date().toLocaleTimeString(),
          action: 'AI Vision Analysis',
          payload: `Scanned image file "${selectedMockImage}". Defect: ${vType}, Severity: ${vSeverity}. Findings: "${vFindings}"`,
          type: 'AI'
        },
        {
          time: new Date().toLocaleTimeString(),
          action: 'Intelligent Auto-Dispatch',
          payload: `Dispatched ${workOrder.id} to "${assignedTeam}" (Matches skills list: [${skills}] & shift metrics).`,
          type: 'DISPATCH'
        },
        ...(isRepeat ? [{
          time: new Date().toLocaleTimeString(),
          action: 'Repeat Failure Flagged',
          payload: `Auto-alerted HVAC chiller repeat occurrence on asset "Chiller Unit-09". Prescribed Root Cause Analysis recommendation.`,
          type: 'DISPATCH' as const
        }] : [])
      ]);

    }, 1000);
  };

  // Handle Low-Confidence response from resident
  const handleSendClarification = () => {
    if (!clarificationResponse.trim()) return;
    setShowClarificationDialog(false);

    // Resume standard HVAC matching
    const extraction = {
      intent: 'Report AC Failure (Clarified)',
      category: 'HVAC',
      priority: 'URGENT',
      sentiment: 'Neutral',
      assetMentioned: 'Chiller Unit-09',
      confidenceScore: 0.94,
      propertyName: 'Tower A (Dubai Marina)',
      unitNumber: '102'
    };

    const workOrder = {
      id: `WO-${Math.floor(100000 + Math.random() * 900000)}`,
      status: 'ASSIGNED',
      assignedTeam: 'Residential HVAC Team Alpha',
      skillsNeeded: 'HVAC Systems, Cooling, AC Repair',
      isRepeatFailure: true,
      recommendation: 'CRITICAL ALERT: Same Asset & problem category (HVAC) within 12 days. Recommended Action: Initiate root-cause analysis.',
      slaDueAt: new Date(Date.now() + 15 * 60000).toLocaleString()
    };

    setAiExtraction(extraction);
    setAssignedWorkOrder(workOrder);
    setClarificationResponse('');

    setTimelineEvents(prev => [
      ...prev,
      {
        time: new Date().toLocaleTimeString(),
        action: 'Clarification Received',
        payload: `User provided additional context: "${clarificationResponse}". Confidence increased to 0.94.`,
        type: 'AI'
      },
      {
        time: new Date().toLocaleTimeString(),
        action: 'Intelligent Auto-Dispatch',
        payload: `Dispatched ${workOrder.id} to "Residential HVAC Team Alpha" following successful clarification loop.`,
        type: 'DISPATCH'
      }
    ]);
  };

  // Simulates SLA breaches and escalates up configured chain
  const triggerSLABreach = () => {
    if (!assignedWorkOrder) return;

    const escalationChain = [
      { level: 1, role: 'Supervisor (Sarah)' },
      { level: 2, role: 'Project Manager (David)' },
      { level: 3, role: 'Area Manager (Fatima)' },
      { level: 4, role: 'Director (Mohammed)' },
      { level: 5, role: 'Executive (CEO Office)' }
    ];

    if (escalationLevel < 5) {
      const nextLvl = escalationLevel + 1;
      const targetRole = escalationChain[nextLvl - 1].role;
      setEscalationLevel(nextLvl);
      setIsSlaBreached(true);
      setSlaTimeRemaining('BREACHED - OVERDUE');

      setTimelineEvents(prev => [
        ...prev,
        {
          time: new Date().toLocaleTimeString(),
          action: 'SLA Breach Triggered',
          payload: `SLA target expired for Work Order ${assignedWorkOrder.id}. Scaled up to Level ${nextLvl}: ${targetRole}.`,
          type: 'SLA'
        }
      ]);
    }
  };

  // Transition Work Order state (Workflow engine constraints checks)
  const handleTransitionState = (next: string) => {
    if (!assignedWorkOrder) return;

    if (woStatus === 'CLOSED') {
      alert('Compliance Lock: Closed work orders cannot be edited or reopened. Please create a new Work Order linked to this historical node.');
      return;
    }

    setWoStatus(next);

    setTimelineEvents(prev => [
      ...prev,
      {
        time: new Date().toLocaleTimeString(),
        action: 'State Transition',
        payload: `Work Order state transitioned from "${woStatus}" to "${next}". Verification: Success.`,
        type: 'TRANSITION'
      }
    ]);
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-950 text-gray-100 font-sans selection:bg-teal-500 selection:text-black">
      {/* Platform Header */}
      <header className="border-b border-gray-800 bg-gray-900/60 backdrop-blur px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-teal-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-teal-500/10">
            <Bot className="h-6 w-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-teal-400 via-emerald-300 to-indigo-300 bg-clip-text text-transparent">
              ELTIZAM-TECH
            </span>
            <p className="text-[10px] text-gray-500 font-mono tracking-wider">AI-NATIVE ENTERPRISE PLATFORM FOUNDATION</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Tenant and user selector mock */}
          <div className="bg-gray-800/80 rounded-lg px-3 py-1.5 border border-gray-700 flex items-center gap-2">
            <span className="text-[11px] font-mono text-gray-400">ACTIVE TENANT:</span>
            <span className="text-xs font-semibold text-teal-400">{currentTenant}</span>
          </div>

          <div className="bg-gray-800/80 rounded-lg px-3 py-1.5 border border-gray-700 flex items-center gap-2">
            <span className="text-[11px] font-mono text-gray-400">ROLE:</span>
            <span className="text-xs font-semibold text-indigo-400">{currentUserRole}</span>
          </div>
        </div>
      </header>

      {/* Main Layout Workspace */}
      <div className="flex flex-1 overflow-hidden">

        {/* Navigation Sidebar */}
        <aside className="w-64 border-r border-gray-800 bg-gray-900/40 p-4 flex flex-col gap-2">
          <button
            onClick={() => setActiveTab('intake')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
              activeTab === 'intake'
                ? 'bg-gradient-to-r from-teal-900/40 to-teal-800/20 text-teal-400 border border-teal-800/60'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <Bot className="h-5 w-5" />
            AI Intake Simulator
          </button>

          <button
            onClick={() => setActiveTab('graph')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
              activeTab === 'graph'
                ? 'bg-gradient-to-r from-teal-900/40 to-teal-800/20 text-teal-400 border border-teal-800/60'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <Layers className="h-5 w-5" />
            Knowledge Graph Map
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
              activeTab === 'orders'
                ? 'bg-gradient-to-r from-teal-900/40 to-teal-800/20 text-teal-400 border border-teal-800/60'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <Activity className="h-5 w-5" />
            Operations Console
          </button>

          <button
            onClick={() => setActiveTab('config')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
              activeTab === 'config'
                ? 'bg-gradient-to-r from-teal-900/40 to-teal-800/20 text-teal-400 border border-teal-800/60'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <Settings className="h-5 w-5" />
            Platform Metadata
          </button>

          <div className="mt-auto border-t border-gray-800/80 pt-4 flex flex-col gap-2">
            <span className="text-[10px] font-mono text-gray-500 uppercase tracking-wider block">MOCK TENANT MIGRATOR</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => { setCurrentTenant('Dubai Properties'); }}
                className={`text-[10px] py-1 px-2 rounded border transition ${
                  currentTenant === 'Dubai Properties'
                    ? 'border-teal-500 bg-teal-950/40 text-teal-400 font-bold'
                    : 'border-gray-800 text-gray-400 hover:bg-gray-800'
                }`}
              >
                Dubai Props
              </button>
              <button
                onClick={() => { setCurrentTenant('Eltizam Holding'); }}
                className={`text-[10px] py-1 px-2 rounded border transition ${
                  currentTenant === 'Eltizam Holding'
                    ? 'border-teal-500 bg-teal-950/40 text-teal-400 font-bold'
                    : 'border-gray-800 text-gray-400 hover:bg-gray-800'
                }`}
              >
                Eltizam Corp
              </button>
            </div>
          </div>
        </aside>

        {/* Dynamic Content Panel */}
        <main className="flex-1 overflow-y-auto p-8 bg-gray-950 flex flex-col gap-8">

          {/* TAB 1: AI INTAKE SIMULATOR */}
          {activeTab === 'intake' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

              {/* Left Column: Intakes Input controller */}
              <div className="lg:col-span-7 flex flex-col gap-6">
                <div className="bg-gray-900/60 border border-gray-800/80 rounded-2xl p-6 shadow-xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Bot className="h-5 w-5 text-teal-400" />
                      <h2 className="text-lg font-semibold text-white">Dynamic AI Intake Simulator</h2>
                    </div>
                    <span className="text-xs bg-gray-800 text-gray-400 px-2.5 py-1 rounded-full border border-gray-700">
                      Multi-Channel Intake Node
                    </span>
                  </div>

                  {/* Channel selectors */}
                  <div className="grid grid-cols-4 gap-2 mb-4">
                    {(['WhatsApp', 'Email', 'Web Portal', 'Mobile App'] as const).map(c => (
                      <button
                        key={c}
                        onClick={() => setIntakeChannel(c)}
                        className={`py-2 px-3 rounded-xl text-xs font-medium transition ${
                          intakeChannel === c
                            ? 'bg-teal-500 text-black shadow-md'
                            : 'bg-gray-800/60 text-gray-400 hover:bg-gray-800'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>

                  {/* Input form */}
                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between items-center">
                      <label htmlFor="customer-input" className="text-xs text-gray-400 font-medium">Customer Service Input Message</label>
                      <span className={`text-[10px] font-mono ${rawText.trim().length < 12 ? 'text-amber-400' : 'text-teal-400'}`}>
                        {rawText.trim().length} chars
                      </span>
                    </div>
                    <textarea
                      id="customer-input"
                      value={rawText}
                      onChange={(e) => setRawText(e.target.value)}
                      aria-describedby="customer-input-hint"
                      className="w-full bg-gray-950 border border-gray-800 rounded-xl p-4 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 min-h-[100px] transition"
                      placeholder="Describe facilities issue or paste incoming WhatsApp text..."
                    />
                    <p id="customer-input-hint" className="text-[11px] text-gray-500">
                      {rawText.trim().length < 12 ? (
                        <span className="text-amber-400/90 flex items-center gap-1 font-mono">
                          ⚠️ Short message ({rawText.trim().length}/12 chars). Triggers clarification callback.
                        </span>
                      ) : (
                        <span className="text-teal-400/90 flex items-center gap-1 font-mono">
                          ✓ Length optimal for automated dispatch logic.
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Mock Upload Image selector */}
                  <div className="mt-4 flex flex-col gap-2">
                    <label htmlFor="facility-defect-photo" className="text-xs text-gray-400 font-medium flex items-center gap-1.5">
                      <ImageIcon className="h-4 w-4 text-gray-500" />
                      Upload Facility Defect Photo (Mock AI Vision scanner)
                    </label>
                    <select
                      id="facility-defect-photo"
                      value={selectedMockImage}
                      onChange={(e) => setSelectedMockImage(e.target.value)}
                      className="w-full bg-gray-950 border border-gray-800 rounded-xl p-3 text-xs text-gray-300 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500"
                    >
                      <option value="mock_leak.jpg">mock_leak.jpg (Flooding, active leakage defect)</option>
                      <option value="mock_ac_rust.png">mock_ac_rust.png (HVAC corrosion, casing decay)</option>
                      <option value="mock_exposed_wire.jpg">mock_exposed_wire.jpg (Exposed wires, high hazard)</option>
                      <option value="clean_lobby.jpg">clean_lobby.jpg (Clean area, zero defect)</option>
                    </select>
                  </div>

                  <div className="mt-6 flex justify-between gap-3">
                    <button
                      onClick={handleRunAIAnalysis}
                      disabled={isAnalyzing}
                      className="flex-1 bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-black font-semibold rounded-xl py-3 px-4 flex items-center justify-center gap-2 shadow-lg shadow-teal-500/10 transition disabled:opacity-50"
                    >
                      {isAnalyzing ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          Evaluating Prompt Templates...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          Trigger Intelligent Intake Analysis
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Presets and samples */}
                <div className="bg-gray-900/40 border border-gray-800/60 rounded-xl p-4">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-3">
                    PRESET SIMULATION CASES
                  </span>
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => loadPreset('Water is leaking aggressively from under unit 402 kitchen sink! Massive flood risk!', 'mock_leak.jpg')}
                      className="text-left py-2 px-3 rounded bg-gray-800/40 hover:bg-gray-800/80 border border-gray-800 text-xs text-gray-300 hover:text-white transition"
                    >
                      Case A: Critical Water Leak (Plumbing, High Priority)
                    </button>
                    <button
                      onClick={() => loadPreset('AC is blowing hot air in Apt 102. Asset Chiller unit-09 looks burnt. Resident is furious, repair immediately!', 'mock_ac_rust.png')}
                      className="text-left py-2 px-3 rounded bg-gray-800/40 hover:bg-gray-800/80 border border-gray-800 text-xs text-gray-300 hover:text-white transition"
                    >
                      Case B: HVAC Failure & Angry Sentiment (Repeat failure, Urgent)
                    </button>
                    <button
                      onClick={() => loadPreset('Broken', 'clean_lobby.jpg')}
                      className="text-left py-2 px-3 rounded bg-gray-800/40 hover:bg-gray-800/80 border border-gray-800 text-xs text-gray-300 hover:text-white transition"
                    >
                      Case C: Short vague text (Triggers Low-Confidence Clarification Fallback)
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: AI Extraction & Vision analysis findings */}
              <div className="lg:col-span-5 flex flex-col gap-6">

                {/* Low Confidence fallback prompt dialog */}
                {showClarificationDialog && (
                  <div className="bg-amber-950/30 border border-amber-800/80 rounded-2xl p-5 flex flex-col gap-3 shadow-lg shadow-amber-950/20">
                    <div className="flex items-center gap-2 text-amber-400">
                      <AlertTriangle className="h-5 w-5" />
                      <span className="text-sm font-semibold">Low Confidence Fallback Active</span>
                    </div>
                    <p className="text-xs text-gray-300 italic">
                      "Your intake input is too brief. Could you specify the issue details (e.g. leakage, sparks, cooling failure) and unit number?"
                    </p>
                    <div className="flex gap-2">
                      <label htmlFor="clarification-input" className="sr-only">Type resident answer here</label>
                      <input
                        id="clarification-input"
                        type="text"
                        value={clarificationResponse}
                        onChange={(e) => setClarificationResponse(e.target.value)}
                        placeholder="Type resident answer here (e.g. 'It is a kitchen leak')"
                        className="flex-1 bg-gray-950 border border-amber-800/50 rounded-lg p-2 text-xs text-gray-200 focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400"
                      />
                      <button
                        onClick={handleSendClarification}
                        aria-label="Send clarification details"
                        className="bg-amber-500 hover:bg-amber-400 text-black px-3 rounded-lg flex items-center justify-center transition focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:ring-offset-2 focus:ring-offset-gray-950"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* AI Text Extractor Outputs */}
                {aiExtraction ? (
                  <div className="bg-gray-900/60 border border-gray-800/80 rounded-2xl p-5 flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                      <span className="text-xs font-mono text-teal-400">AI EXTRACTOR CONFIDENCE: {(aiExtraction.confidenceScore * 100).toFixed(0)}%</span>
                      <span className="text-[10px] bg-teal-950/40 text-teal-400 px-2 py-0.5 rounded border border-teal-900">EXTRACTED</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-[10px] text-gray-500 block uppercase font-mono">Category</span>
                        <span className="text-sm font-semibold text-white">{aiExtraction.category}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block uppercase font-mono">Intent</span>
                        <span className="text-sm font-semibold text-white">{aiExtraction.intent}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block uppercase font-mono">Priority</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded inline-block mt-1 ${
                          aiExtraction.priority === 'URGENT'
                            ? 'bg-rose-950 text-rose-400 border border-rose-900'
                            : 'bg-amber-950 text-amber-400 border border-amber-900'
                        }`}>
                          {aiExtraction.priority}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block uppercase font-mono">Customer Sentiment</span>
                        <span className={`text-sm font-semibold ${aiExtraction.sentiment === 'Angry' ? 'text-rose-400' : 'text-gray-300'}`}>
                          {aiExtraction.sentiment}
                        </span>
                      </div>
                    </div>

                    {visionAnalysis && (
                      <div className="border-t border-gray-800/80 pt-4 flex flex-col gap-2">
                        <span className="text-[10px] text-gray-500 uppercase font-mono">AI Vision Image Analyzer Output</span>
                        <div className="bg-gray-950/60 p-3 rounded-lg border border-gray-800/50">
                          <div className="flex justify-between items-center mb-1.5">
                            <span className="text-xs font-semibold text-indigo-400">{visionAnalysis.defectType} Detected</span>
                            <span className="text-[10px] text-gray-500">Confidence {visionAnalysis.confidence * 100}%</span>
                          </div>
                          <p className="text-xs text-gray-400 italic">"{visionAnalysis.findings}"</p>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-gray-900/20 border border-dashed border-gray-800 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
                    <Sparkles className="h-8 w-8 text-gray-600 mb-2 animate-pulse" />
                    <span className="text-sm text-gray-500">Ready for AI Intake Simulation</span>
                    <p className="text-xs text-gray-600 mt-1">Configure inputs and execute analysis to view AI extraction metrics.</p>
                  </div>
                )}

                {/* Auto-Dispatched Work Order Card */}
                {assignedWorkOrder && (
                  <div className="bg-gradient-to-br from-teal-950/20 to-gray-900 border border-teal-900/60 rounded-2xl p-5 flex flex-col gap-4 shadow-xl">
                    <div className="flex items-center justify-between border-b border-teal-900/30 pb-3">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle className="h-4.5 w-4.5 text-emerald-400" />
                        <span className="text-sm font-semibold text-white">Work Order Generated</span>
                      </div>
                      <span className="text-xs font-mono text-teal-400 font-bold">{assignedWorkOrder.id}</span>
                    </div>

                    {/* REPEAT FAILURE ALERT */}
                    {assignedWorkOrder.isRepeatFailure && (
                      <div className="bg-red-950/40 border border-red-900/60 rounded-xl p-3 flex flex-col gap-1.5">
                        <div className="flex items-center gap-1.5 text-red-400">
                          <AlertTriangle className="h-4.5 w-4.5" />
                          <span className="text-xs font-bold font-mono">REPEAT FAILURE DETECTED (14-30d Rule)</span>
                        </div>
                        <p className="text-[11px] text-gray-300 leading-relaxed font-sans">{assignedWorkOrder.recommendation}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-[10px] text-gray-500 block font-mono">AUTONOMOUS DISPATCH</span>
                        <span className="text-white font-medium">{assignedWorkOrder.assignedTeam}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block font-mono">MAPPED SKILLS REQ</span>
                        <span className="text-white font-medium">{assignedWorkOrder.skillsNeeded}</span>
                      </div>
                    </div>

                    <div className="border-t border-teal-900/30 pt-3 flex items-center justify-between">
                      <span className="text-[11px] text-gray-400 flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-teal-500" />
                        SLA Due Window:
                      </span>
                      <span className="text-xs font-bold text-teal-400">{assignedWorkOrder.slaDueAt}</span>
                    </div>
                  </div>
                )}

              </div>

            </div>
          )}

          {/* TAB 2: KNOWLEDGE GRAPH VIEW */}
          {activeTab === 'graph' && (
            <div className="bg-gray-900/60 border border-gray-800/80 rounded-2xl p-6 flex flex-col gap-6">
              <div>
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Layers className="h-5 w-5 text-teal-400" />
                  Eltizam-Tech Enterprise Knowledge Graph
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  Everything is a node. Relationships are configurable edges. Multi-company relationships are cross-boundary, ownership remains single.
                </p>
              </div>

              {/* Graphic schema view */}
              <div className="bg-gray-950 border border-gray-800 rounded-xl p-8 min-h-[300px] flex flex-col items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-40"></div>

                {/* Node mesh simulation */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-2xl w-full z-10">
                  <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-col items-center text-center shadow-lg">
                    <span className="text-[9px] font-mono text-teal-400 uppercase tracking-widest block mb-1">Company Node</span>
                    <span className="text-xs font-bold text-white font-sans">Dubai Properties</span>
                  </div>

                  <div className="flex items-center justify-center text-gray-600">
                    <ArrowRight className="h-6 w-6 animate-pulse" />
                    <span className="text-[10px] font-mono mx-1">Owns</span>
                  </div>

                  <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-col items-center text-center shadow-lg">
                    <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-widest block mb-1">Property Node</span>
                    <span className="text-xs font-bold text-white font-sans">Tower A (Dubai Marina)</span>
                  </div>

                  <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-col items-center text-center shadow-lg">
                    <span className="text-[9px] font-mono text-purple-400 uppercase tracking-widest block mb-1">Asset Node</span>
                    <span className="text-xs font-bold text-white font-sans">Chiller Unit-09</span>
                  </div>

                  <div className="flex items-center justify-center text-gray-600">
                    <ArrowRight className="h-6 w-6 animate-pulse" />
                    <span className="text-[10px] font-mono mx-1">Maintained By</span>
                  </div>

                  <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-col items-center text-center shadow-lg">
                    <span className="text-[9px] font-mono text-emerald-400 uppercase tracking-widest block mb-1">Team Node</span>
                    <span className="text-xs font-bold text-white font-sans">Residential HVAC Team Alpha</span>
                  </div>
                </div>
              </div>

              {/* Data list view of metadata model */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                <div className="bg-gray-950 p-4 rounded-xl border border-gray-800/80">
                  <span className="text-xs font-bold text-teal-400 block mb-3 font-mono">GRAPH NODES</span>
                  <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto">
                    {graphNodes.map(node => (
                      <div key={node.id} className="flex justify-between items-center text-xs p-2.5 bg-gray-900/60 rounded border border-gray-800">
                        <div>
                          <span className="text-white font-medium">{node.name}</span>
                          <span className="text-[9px] text-gray-500 block font-mono">ID: {node.id}</span>
                        </div>
                        <span className="bg-gray-800 text-gray-400 px-2 py-0.5 rounded text-[10px] font-mono">{node.type}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gray-950 p-4 rounded-xl border border-gray-800/80">
                  <span className="text-xs font-bold text-indigo-400 block mb-3 font-mono">CONFIGURABLE RELATIONSHIP EDGES</span>
                  <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto">
                    {graphEdges.map((edge, idx) => (
                      <div key={idx} className="flex justify-between items-center text-xs p-2.5 bg-gray-900/60 rounded border border-gray-800">
                        <span className="text-gray-300 font-mono text-[11px]">{edge.source}</span>
                        <div className="flex flex-col items-center">
                          <span className="text-[10px] bg-indigo-950 text-indigo-400 px-2 py-0.5 rounded border border-indigo-900 font-semibold">{edge.type}</span>
                          <span className="text-[8px] text-gray-600 font-mono">Graph Edge</span>
                        </div>
                        <span className="text-gray-300 font-mono text-[11px]">{edge.target}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: OPERATIONS CONSOLE (SLA & Transitions controller) */}
          {activeTab === 'orders' && (
            <div className="bg-gray-900/60 border border-gray-800/80 rounded-2xl p-6 flex flex-col gap-6">
              <div>
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Activity className="h-5 w-5 text-teal-400" />
                  Eltizam-Tech Core Operations & Lifecycle Console
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  Manage live state transitions, review automated SLA escalations, and audit task completions.
                </p>
              </div>

              {assignedWorkOrder ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Left: transitions & workflow */}
                  <div className="lg:col-span-7 flex flex-col gap-6">
                    <div className="bg-gray-950 p-6 rounded-xl border border-gray-800">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-4">
                        State Transition Controller (Configurable Workflow Engine)
                      </span>

                      {/* Current state badge */}
                      <div className="flex items-center gap-3 mb-6 bg-gray-900 p-4 rounded-xl border border-gray-800">
                        <div>
                          <span className="text-[10px] font-mono text-gray-500 block">CURRENT STATUS</span>
                          <span className="text-sm font-bold text-white tracking-wider">{woStatus}</span>
                        </div>
                        {woStatus === 'CLOSED' && (
                          <div className="ml-auto bg-rose-950/40 text-rose-400 border border-rose-900 px-3 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 animate-pulse">
                            <AlertTriangle className="h-4 w-4" />
                            COMPLIANCE LOCKED
                          </div>
                        )}
                      </div>

                      {/* Transition actions */}
                      <span className="text-xs text-gray-500 font-medium block mb-2">Available State Transitions:</span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleTransitionState('ACCEPTED')}
                          className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-xl text-xs font-semibold transition"
                        >
                          Accept Task
                        </button>
                        <button
                          onClick={() => handleTransitionState('IN_PROGRESS')}
                          className="bg-teal-500 hover:bg-teal-400 text-black px-4 py-2 rounded-xl text-xs font-semibold transition"
                        >
                          Set In Progress
                        </button>
                        <button
                          onClick={() => handleTransitionState('SUPERVISOR_REVIEW')}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-xs font-semibold transition"
                        >
                          Request Supervisor Review
                        </button>
                        <button
                          onClick={() => handleTransitionState('APPROVED')}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-semibold transition"
                        >
                          Approve Completion
                        </button>
                        <button
                          onClick={() => handleTransitionState('CLOSED')}
                          className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 rounded-xl text-xs font-semibold transition"
                        >
                          Close Work Order (Lock)
                        </button>
                      </div>

                      <p className="text-[11px] text-gray-500 mt-4 leading-relaxed font-sans">
                        Notice: Compliance policies dictate that once a state progresses to <span className="text-rose-400 font-bold">CLOSED</span>, it is structurally locked. No edits, modifications, or transitions can occur. Subsequent faults require creating a linked Work Order.
                      </p>
                    </div>
                  </div>

                  {/* Right: SLA escalations */}
                  <div className="lg:col-span-5 flex flex-col gap-6">
                    <div className="bg-gray-950 p-6 rounded-xl border border-gray-800 flex flex-col gap-4">
                      <span className="text-xs font-bold text-teal-400 uppercase tracking-widest block font-mono">
                        SLA Milestone & Escalations Monitor
                      </span>

                      <div className="bg-gray-900 p-4 rounded-xl border border-gray-800 flex justify-between items-center">
                        <div>
                          <span className="text-[9px] text-gray-500 font-mono uppercase block">SLA status</span>
                          <span className={`text-xs font-bold ${isSlaBreached ? 'text-red-400' : 'text-emerald-400'}`}>
                            {isSlaBreached ? 'SLA BREACHED' : 'IN COMPLIANCE'}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-white font-mono">{slaTimeRemaining}</span>
                      </div>

                      {/* Escalation Level indicator */}
                      <div>
                        <span className="text-[10px] text-gray-500 block uppercase font-mono mb-2">Escalation Level: Level {escalationLevel}</span>
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4, 5].map(lvl => (
                            <div
                              key={lvl}
                              className={`flex-1 h-2.5 rounded-full transition-all ${
                                escalationLevel >= lvl
                                  ? 'bg-rose-500 shadow shadow-rose-500/20'
                                  : 'bg-gray-800'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="text-[11px] text-gray-400 leading-relaxed bg-gray-900/40 p-3 rounded-lg border border-gray-800/60">
                        {escalationLevel === 0 && <span className="font-mono">No escalation active. Work Order is inside standard responder times.</span>}
                        {escalationLevel === 1 && <span className="font-mono text-rose-400">Escalated to Supervisor (Sarah Al-Mansoori)</span>}
                        {escalationLevel === 2 && <span className="font-mono text-rose-400">Escalated to Project Manager (David Miller)</span>}
                        {escalationLevel === 3 && <span className="font-mono text-rose-400">Escalated to Area Manager (Fatima Al-Suwaidi)</span>}
                        {escalationLevel === 4 && <span className="font-mono text-rose-400">Escalated to Operations Director (Mohammed)</span>}
                        {escalationLevel === 5 && <span className="font-mono text-rose-400 font-bold">CRITICAL: Escalated to Executive Platform Office</span>}
                      </div>

                      <button
                        onClick={triggerSLABreach}
                        disabled={escalationLevel >= 5}
                        className="w-full bg-red-950/60 hover:bg-red-900/40 border border-red-800/80 text-red-400 font-semibold rounded-xl py-3 text-xs transition disabled:opacity-50"
                      >
                        Simulate SLA Timeout (Auto-escalate level)
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-gray-950 border border-dashed border-gray-800 rounded-xl p-12 text-center flex flex-col items-center justify-center">
                  <Activity className="h-8 w-8 text-gray-600 mb-2" />
                  <span className="text-sm text-gray-500">No active Work Order found</span>
                  <p className="text-xs text-gray-600 mt-1">Please go to AI Intake Simulator, paste a request, and run the analysis to generate work orders.</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: METADATA DRIVEN CONFIGS (Configuration over Customization proof) */}
          {activeTab === 'config' && (
            <div className="bg-gray-900/60 border border-gray-800/80 rounded-2xl p-6 flex flex-col gap-6">
              <div>
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Settings className="h-5 w-5 text-teal-400" />
                  Platform Metadata & Config-over-Customization Configs
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  Configure terminology, custom attributes, AI models, prompts, and SLA timers. Zero hardcoded business logic.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* SLA Matrix settings */}
                <div className="bg-gray-950 p-5 rounded-xl border border-gray-800 flex flex-col gap-3">
                  <span className="text-xs font-bold text-white font-mono border-b border-gray-800 pb-2">SLA TIMEOUT MATRIX</span>
                  <div className="flex flex-col gap-2.5 text-xs text-gray-300">
                    <div className="flex justify-between">
                      <span>Response SLA (Urgent)</span>
                      <span className="font-mono text-teal-400">15 minutes</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Attendance SLA (High)</span>
                      <span className="font-mono text-teal-400">45 minutes</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Resolution SLA (Medium/Low)</span>
                      <span className="font-mono text-teal-400">180 minutes</span>
                    </div>
                  </div>
                </div>

                {/* AI Prompt parameters settings */}
                <div className="bg-gray-950 p-5 rounded-xl border border-gray-800 flex flex-col gap-3">
                  <span className="text-xs font-bold text-white font-mono border-b border-gray-800 pb-2">AI CONFIGURABLE INTEGRATION</span>
                  <div className="flex flex-col gap-2.5 text-xs text-gray-300">
                    <div className="flex justify-between">
                      <span>Active Provider Abstraction</span>
                      <span className="font-mono text-indigo-400">OpenAI / GPT-4o</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Image defect models</span>
                      <span className="font-mono text-indigo-400">GPT-4-Vision</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Prompt Templates state</span>
                      <span className="font-mono text-indigo-400">Seeded / Modifiable</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* Chronological IMMUTABLE audit timeline logs (Shared across everything) */}
          <div className="bg-gray-900/60 border border-gray-800/80 rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex justify-between items-center border-b border-gray-800 pb-3">
              <span className="text-xs font-bold text-white uppercase tracking-widest flex items-center gap-2">
                <FileText className="h-4 w-4 text-teal-400" />
                Immutable Platform Event Store Timeline (Audit Log)
              </span>
              <span className="text-[10px] bg-emerald-950/40 text-emerald-400 px-2.5 py-0.5 rounded border border-emerald-900 font-bold font-mono">
                IMMUTABLE HISTORICAL TRAIL
              </span>
            </div>

            <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto">
              {timelineEvents.map((ev, index) => (
                <div key={index} className="flex gap-4 items-start bg-gray-950/50 p-3 rounded-lg border border-gray-800/40 hover:border-gray-800 transition">
                  <span className="text-[10px] font-mono text-gray-500 bg-gray-900 px-2 py-1 rounded mt-0.5">{ev.time}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{ev.action}</span>
                      <span className={`text-[8px] font-mono px-1.5 py-0.2 rounded ${
                        ev.type === 'AI'
                          ? 'bg-purple-950/60 text-purple-400 border border-purple-900'
                          : ev.type === 'DISPATCH'
                          ? 'bg-blue-950/60 text-blue-400 border border-blue-900'
                          : ev.type === 'SLA'
                          ? 'bg-red-950/60 text-red-400 border border-red-900'
                          : 'bg-gray-950 text-gray-400 border border-gray-800'
                      }`}>
                        {ev.type}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1 leading-relaxed font-sans">{ev.payload}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </main>
      </div>
    </div>
  );
}
