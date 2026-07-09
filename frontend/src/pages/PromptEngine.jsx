import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import promptService from '../services/promptService';
import { useToast } from '../hooks/useToast';
import {
  Cpu,
  Save,
  Info,
  RefreshCw,
  Sliders,
  Code,
  FileText,
  AlertTriangle
} from 'lucide-react';

const PromptEngine = () => {
  const [prompts, setPrompts] = useState([]);
  const [selectedPrompt, setSelectedPrompt] = useState(null);
  
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  // Edit States
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editVersion, setEditVersion] = useState('1.0.0');
  const [editActive, setEditActive] = useState(true);

  const { addToast } = useToast();

  const fetchPrompts = async () => {
    setLoading(true);
    try {
      const data = await promptService.getPrompts();
      setPrompts(data);
      if (data.length > 0) {
        // select first prompt by default
        selectPrompt(data[0]);
      }
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to fetch prompt templates', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrompts();
  }, []);

  const selectPrompt = (p) => {
    setSelectedPrompt(p);
    setEditName(p.name);
    setEditDescription(p.description);
    setEditContent(p.prompt_content);
    setEditVersion(p.version);
    setEditActive(p.is_active);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editName || !editContent) {
      addToast('Name and Content are required', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      const payload = [{
        type: selectedPrompt.type,
        name: editName,
        description: editDescription,
        prompt_content: editContent,
        version: editVersion,
        is_active: editActive
      }];
      
      const res = await promptService.updatePrompts(payload);
      addToast('Prompt template updated successfully!', 'success');
      
      // Update local state
      setPrompts(prev => prev.map((p) => p.type === selectedPrompt.type ? { ...p, ...payload[0] } : p));
      setSelectedPrompt(prev => ({ ...prev, ...payload[0] }));
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to update prompt template', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Layout title="Prompt Engine Configuration">
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Prompts list column (left) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Templates in MongoDB</span>
            <button
              onClick={fetchPrompts}
              className="p-1.5 rounded-lg border border-dark-border bg-dark-card hover:bg-dark-hover text-gray-400 hover:text-white transition-colors cursor-pointer"
              title="Refresh templates"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="py-12 text-center glass-panel border border-dark-border rounded-xl">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-brand-purple border-t-transparent mx-auto"></div>
              <p className="text-xs text-gray-500 mt-2">Loading templates...</p>
            </div>
          ) : (
            <div className="space-y-3">
              {prompts.map((p) => (
                <button
                  key={p.id}
                  onClick={() => selectPrompt(p)}
                  className={`w-full text-left p-4 rounded-xl border transition-all duration-300 ${
                    selectedPrompt?.type === p.type
                      ? 'border-brand-purple bg-brand-purple/5 shadow-[0_0_15px_-3px_rgba(139,92,246,0.15)]'
                      : 'border-dark-border bg-dark-card/40 hover:bg-dark-hover'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white truncate max-w-[150px]">
                      {p.name}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-500/10 border border-gray-500/20 text-gray-400 font-bold uppercase">
                      {p.type}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-2 mt-1.5">
                    {p.description}
                  </p>
                  <div className="flex items-center justify-between mt-3 text-[10px] text-gray-500">
                    <span>Version: {p.version}</span>
                    <span className={p.is_active ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                      {p.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Prompt editor column (right) */}
        <div className="lg:col-span-2">
          {selectedPrompt ? (
            <div className="glass-panel border border-dark-border/60 rounded-2xl p-6 space-y-6">
              
              <div className="flex items-center justify-between border-b border-dark-border/40 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded bg-brand-purple/10 text-brand-purple">
                    <FileText className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white block">Template Editor</h3>
                    <span className="text-[10px] text-gray-500 block capitalize">Type: {selectedPrompt.type}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Status:</span>
                  <button
                    onClick={() => setEditActive(!editActive)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-all ${
                      editActive 
                        ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' 
                        : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                    }`}
                  >
                    {editActive ? 'Active' : 'Disabled'}
                  </button>
                </div>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                      Template Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3 py-2 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                      Template Version
                    </label>
                    <input
                      type="text"
                      required
                      value={editVersion}
                      onChange={(e) => setEditVersion(e.target.value)}
                      className="w-full px-3 py-2 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                    Description / Purpose
                  </label>
                  <input
                    type="text"
                    required
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                      Prompt Template Content
                    </label>
                    <span className="text-[10px] text-gray-500 font-mono flex items-center gap-1">
                      <Code className="w-3.5 h-3.5" />
                      Dynamic tags allowed
                    </span>
                  </div>
                  
                  <textarea
                    required
                    rows="14"
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full px-4 py-3 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-xs text-white font-mono leading-relaxed placeholder-gray-600 transition-all focus:ring-1 focus:ring-brand-purple"
                  />
                </div>

                {/* Info and Save */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-dark-border/40">
                  <div className="flex items-center gap-2 text-[10px] text-gray-400 leading-normal max-w-sm">
                    <Info className="w-4 h-4 text-brand-purple shrink-0" />
                    <span>
                      Variables like <code className="text-purple-300 font-mono">{`{retrieved_projects_context}`}</code> and <code className="text-purple-300 font-mono">{`{lead_description}`}</code> are dynamically substituted during execution.
                    </span>
                  </div>
                  
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="glow-btn px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-purple to-brand-pink text-white font-semibold text-xs shadow-lg shadow-brand-purple/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {isSaving ? 'Saving Template...' : 'Save Template Changes'}
                  </button>
                </div>
              </form>

            </div>
          ) : (
            <div className="glass-panel border border-dark-border/60 rounded-2xl py-24 text-center">
              <Cpu className="w-12 h-12 text-gray-600 mx-auto" />
              <p className="text-sm text-gray-400 mt-4">Select a prompt template to start editing</p>
            </div>
          )}
        </div>

      </div>

    </Layout>
  );
};

export default PromptEngine;
