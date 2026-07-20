import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { AIService } from '../services/aiService';
import type { AIRecommendation } from '../services/aiService';
import { ObjectService } from '../services/objectService';
import {
  Sparkles,
  Bot,
  HelpCircle,
  ShieldCheck,
  Check,
  UserCheck,
  BrainCircuit,
  MessageSquare
} from 'lucide-react';

export const AIPanel: React.FC = () => {
  const { focusedObjectId, focusedObjectType } = useApp();
  const [summary, setSummary] = useState<string>('');
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([]);
  const [approvedRecs, setApprovedRecs] = useState<Record<string, boolean>>({});
  const [explanationActive, setExplanationActive] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState<{ sender: 'user' | 'assistant'; text: string }[]>([]);

  useEffect(() => {
    if (focusedObjectId && focusedObjectType) {
      const obj = ObjectService.getObject(focusedObjectId);
      if (obj) {
        const textSum = AIService.getObjectSummary(focusedObjectId, focusedObjectType, obj.properties);
        setSummary(textSum);
        const recs = AIService.getRecommendations(focusedObjectId);
        setRecommendations(recs);
        setApprovedRecs({});
        setExplanationActive(false);
        setChatLog([
          {
            sender: 'assistant',
            text: `Hello! I am your Eltizam Ambient Assistant. I am focused on ${focusedObjectType} ${focusedObjectId}. Ask me to explain the object, summarize history, or draft a recommended command.`
          }
        ]);
      }
    } else {
      setSummary('No active object in viewport. Select an asset or work ticket to invoke contextual intelligence.');
      setRecommendations([]);
      setChatLog([
        {
          sender: 'assistant',
          text: 'Hello! Focus on any Business Object (e.g. Carrier Chiller) to activate ambient contextual recommendations.'
        }
      ]);
    }
  }, [focusedObjectId, focusedObjectType]);

  const handleApproveAction = (rec: AIRecommendation) => {
    // Simulated Human in the loop action approval (Conforming to Tier 2 AI safeguards)
    try {
      if (focusedObjectId) {
        ObjectService.executeTransition(
          focusedObjectId,
          rec.commandName,
          'AI Assistant (Approved by Human Operator)',
          rec.suggestedValue
        );
        setApprovedRecs(prev => ({ ...prev, [rec.id]: true }));
      }
    } catch (err: any) {
      alert(err.message || 'Workflow violation.');
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userText = chatInput;
    setChatLog(prev => [...prev, { sender: 'user', text: userText }]);
    setChatInput('');

    // Generate responsive context-rich mock replies
    setTimeout(() => {
      let reply = "I understand your query. Based on the metadata policies of Eltizam-Tech, this action is permitted only under strict supervisor review.";
      if (userText.toLowerCase().includes('explain')) {
        reply = `Detailing object ${focusedObjectId || 'undefined'}: It targets Carrier Centrifugal Chiller. Standard operating threshold requires preventative logs every 14 days. Current lifecycle status is in-sync.`;
      } else if (userText.toLowerCase().includes('priority') || userText.toLowerCase().includes('urgent')) {
        reply = "Priority overrides can be executed using the 'dispatch' or 'reportFailure' commands from the Property grid controls.";
      }
      setChatLog(prev => [...prev, { sender: 'assistant', text: reply }]);
    }, 600);
  };

  return (
    <div className="bg-slate-900 text-slate-100 flex flex-col h-full border-l border-slate-850">

      {/* Header */}
      <div className="p-4 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Sparkles className="h-5 w-5 text-emerald-400 animate-pulse" />
          <div>
            <h3 className="font-bold text-sm tracking-wide">Context Assistant</h3>
            <span className="text-[9px] uppercase font-mono text-emerald-500 font-bold">Tier 1 & 2 AI Safeguards</span>
          </div>
        </div>
        <Bot className="h-5 w-5 text-slate-500" />
      </div>

      {/* Body scroll */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">

        {/* Context Summary widget */}
        <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/60 space-y-2">
          <div className="flex items-center space-x-1.5 text-xs text-slate-400 font-bold uppercase tracking-wider">
            <BrainCircuit className="h-4 w-4 text-emerald-400" />
            <span>Ambient Object Summary</span>
          </div>
          <p className="text-xs text-slate-300 leading-normal">{summary}</p>
          {focusedObjectId && (
            <button
              onClick={() => setExplanationActive(!explanationActive)}
              className="text-[10px] text-emerald-400 font-bold hover:underline flex items-center"
            >
              <HelpCircle className="h-3 w-3 mr-1" /> {explanationActive ? 'Hide decision trace' : 'Explain policy trace'}
            </button>
          )}

          {explanationActive && (
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 text-[10px] text-slate-400 font-mono space-y-1 mt-2 leading-relaxed">
              <div>[TRACE_ID: {Math.random().toString(36).substring(7)}]</div>
              <div>&gt; Loading metadata schema for {focusedObjectType}</div>
              <div>&gt; Evaluating tenant RLS rule: company_id matches 'eltizam-holding'</div>
              <div>&gt; Policy check: active role is permitted to execute operations: PASS</div>
            </div>
          )}
        </div>

        {/* Tactical AI Recommendations */}
        {recommendations.length > 0 && (
          <div className="space-y-3">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">AI-Suggested Next Actions</span>
            {recommendations.map(rec => (
              <div key={rec.id} className="bg-gradient-to-br from-emerald-950/30 to-slate-950/40 p-4 rounded-xl border border-emerald-900/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider font-bold">{rec.tier}</span>
                  <span className="text-xs font-mono font-bold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">{rec.confidence}% confidence</span>
                </div>
                <h4 className="font-bold text-xs text-slate-200">Recommended Transition: {rec.commandName}</h4>
                <p className="text-xs text-slate-400 leading-normal">{rec.reasoning}</p>

                {approvedRecs[rec.id] ? (
                  <div className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2 flex items-center justify-center">
                    <Check className="h-4 w-4 mr-1.5" /> Action Authorized & Completed
                  </div>
                ) : (
                  <button
                    onClick={() => handleApproveAction(rec)}
                    className="w-full text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg py-2 flex items-center justify-center transition"
                  >
                    <UserCheck className="h-4 w-4 mr-1.5" /> Approve & Execute Command
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Ambient chat panel */}
        <div className="bg-slate-950/20 rounded-xl border border-slate-800 flex flex-col h-64 overflow-hidden">
          <div className="p-3 bg-slate-950/40 border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center">
            <MessageSquare className="h-3.5 w-3.5 mr-1.5 text-slate-500" />
            <span>Interactive Assistant Terminal</span>
          </div>
          <div className="flex-1 p-3 overflow-y-auto space-y-2.5">
            {chatLog.map((chat, idx) => (
              <div key={idx} className={`max-w-[85%] rounded-xl p-2.5 text-xs ${
                chat.sender === 'user'
                  ? 'bg-emerald-600 text-white ml-auto rounded-tr-none'
                  : 'bg-slate-800 text-slate-300 mr-auto rounded-tl-none border border-slate-700/50'
              }`}>
                {chat.text}
              </div>
            ))}
          </div>
          <form onSubmit={handleChatSubmit} className="p-2 border-t border-slate-800 bg-slate-950/30 flex space-x-2">
            <input
              type="text"
              placeholder="Ask a question about this chiller/ticket..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition"
            >
              Send
            </button>
          </form>
        </div>

      </div>

      {/* Safety Compliance check bar */}
      <div className="p-3 bg-slate-950 border-t border-slate-850 text-[10px] font-semibold text-slate-500 flex items-center justify-center">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600/60 mr-1.5" />
        <span>Compliance Policy Enforced Automatically</span>
      </div>

    </div>
  );
};
