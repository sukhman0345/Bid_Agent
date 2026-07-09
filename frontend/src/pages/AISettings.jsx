import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import promptService from '../services/promptService';
import { useToast } from '../hooks/useToast';
import {
  Sliders,
  Cpu,
  Save,
  RefreshCw,
  SlidersHorizontal,
  Zap,
  Clock,
  Settings
} from 'lucide-react';

const AISettings = () => {
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { addToast } = useToast();

  // Supported states
  const [providers, setProviders] = useState([]);
  const [modelsByProvider, setModelsByProvider] = useState({});

  // Active AI settings
  const [activeProvider, setActiveProvider] = useState('groq');
  const [activeModel, setActiveModel] = useState('llama-3.3-70b-versatile');
  const [activeSystemPromptType, setActiveSystemPromptType] = useState('system');
  const [activeUserPromptType, setActiveUserPromptType] = useState('professional');
  const [providerConfigs, setProviderConfigs] = useState({
    groq: { temperature: 0.7, max_tokens: 2048, timeout: 30.0 },
    openai: { temperature: 0.7, max_tokens: 2048, timeout: 30.0 },
    gemini: { temperature: 0.7, max_tokens: 2048, timeout: 30.0 }
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [settings, supportedProviders, supportedModels] = await Promise.all([
        promptService.getAISettings(),
        promptService.getSupportedProviders(),
        promptService.getSupportedModels()
      ]);

      setProviders(supportedProviders.providers || ['groq', 'openai', 'gemini']);
      setModelsByProvider(supportedModels.models || {
        groq: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
        openai: ['gpt-4o', 'gpt-4o-mini'],
        gemini: ['gemini-1.5-pro', 'gemini-1.5-flash']
      });

      if (settings) {
        setActiveProvider(settings.active_provider);
        setActiveModel(settings.active_model);
        setActiveSystemPromptType(settings.active_system_prompt_type);
        setActiveUserPromptType(settings.active_user_prompt_type);
        if (settings.providers) {
          setProviderConfigs(settings.providers);
        }
      }
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to fetch AI configuration', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Update active model list when provider changes
  useEffect(() => {
    const models = modelsByProvider[activeProvider] || [];
    if (models.length > 0 && !models.includes(activeModel)) {
      setActiveModel(models[0]);
    }
  }, [activeProvider, modelsByProvider]);

  const handleConfigChange = (provider, field, value) => {
    setProviderConfigs(prev => ({
      ...prev,
      [provider]: {
        ...prev[provider],
        [field]: value
      }
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        active_provider: activeProvider,
        active_model: activeModel,
        active_system_prompt_type: activeSystemPromptType,
        active_user_prompt_type: activeUserPromptType,
        providers: providerConfigs
      };
      
      const res = await promptService.updateAISettings(payload);
      addToast('AI configuration saved successfully', 'success');
      
      setActiveProvider(res.active_provider);
      setActiveModel(res.active_model);
      setActiveSystemPromptType(res.active_system_prompt_type);
      setActiveUserPromptType(res.active_user_prompt_type);
      if (res.providers) {
        setProviderConfigs(res.providers);
      }
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to save settings', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Layout title="AI Provider & Model Configuration">
      
      {loading ? (
        <div className="py-24 text-center glass-panel border border-dark-border/60 rounded-2xl">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-purple border-t-transparent mx-auto"></div>
          <p className="text-sm text-gray-500 mt-4">Loading model configurations...</p>
        </div>
      ) : (
        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Provider Settings (left) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-panel border border-dark-border/60 rounded-2xl p-6 space-y-6">
              
              <div className="flex items-center gap-2 border-b border-dark-border/40 pb-4">
                <Cpu className="w-5 h-5 text-brand-purple" />
                <h3 className="text-sm font-bold text-white">Active LLM Settings</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                
                {/* Provider Select */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                    LLM Provider
                  </label>
                  <select
                    value={activeProvider}
                    onChange={(e) => setActiveProvider(e.target.value)}
                    className="w-full px-3 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white capitalize transition-all"
                  >
                    {providers.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                {/* Model Select */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                    Model Identifier
                  </label>
                  <select
                    value={activeModel}
                    onChange={(e) => setActiveModel(e.target.value)}
                    className="w-full px-3 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white font-mono transition-all"
                  >
                    {(modelsByProvider[activeProvider] || []).map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                {/* System Prompt Type select */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                    Active System Prompt Type
                  </label>
                  <select
                    value={activeSystemPromptType}
                    onChange={(e) => setActiveSystemPromptType(e.target.value)}
                    className="w-full px-3 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all"
                  >
                    <option value="system">Default System Prompt</option>
                  </select>
                </div>

                {/* User Prompt Type select */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                    Active User/Tone Prompt Type
                  </label>
                  <select
                    value={activeUserPromptType}
                    onChange={(e) => setActiveUserPromptType(e.target.value)}
                    className="w-full px-3 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all"
                  >
                    <option value="professional">Professional</option>
                    <option value="friendly">Friendly</option>
                    <option value="direct">Direct</option>
                    <option value="qa">Q&A Outline</option>
                    <option value="polish">Polish Text</option>
                  </select>
                </div>

              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-dark-border/40">
                <button
                  type="button"
                  onClick={fetchData}
                  className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white rounded-lg border border-dark-border bg-transparent hover:bg-white/5 transition-all"
                >
                  Discard Changes
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="glow-btn px-5 py-2.5 rounded-lg bg-gradient-to-r from-brand-purple to-brand-pink text-white font-semibold text-xs shadow-lg shadow-brand-purple/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSaving ? 'Saving Configurations...' : 'Save AI Configuration'}
                </button>
              </div>

            </div>
          </div>

          {/* Hyperparameters Settings (right) */}
          <div className="space-y-6">
            <div className="glass-panel border border-dark-border/60 rounded-2xl p-6 space-y-6">
              
              <div className="flex items-center gap-2 border-b border-dark-border/40 pb-4">
                <SlidersHorizontal className="w-5 h-5 text-brand-purple" />
                <h3 className="text-sm font-bold text-white">Active Hyperparameters</h3>
              </div>

              {activeProvider && providerConfigs[activeProvider] && (
                <div className="space-y-6">
                  
                  {/* Temperature slider */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-gray-400">Temperature</span>
                      <span className="text-brand-purple font-mono">{providerConfigs[activeProvider].temperature}</span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="1.5"
                      step="0.05"
                      value={providerConfigs[activeProvider].temperature}
                      onChange={(e) => handleConfigChange(activeProvider, 'temperature', parseFloat(e.target.value))}
                      className="w-full accent-brand-purple bg-dark-bg h-1.5 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] text-gray-500 font-mono">
                      <span>0.0 (Deterministic)</span>
                      <span>1.5 (Creative)</span>
                    </div>
                  </div>

                  {/* Max Tokens input */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                        Max Generation Tokens
                      </label>
                      <Zap className="w-3.5 h-3.5 text-gray-500" />
                    </div>
                    <input
                      type="number"
                      required
                      min="1"
                      max="8192"
                      value={providerConfigs[activeProvider].max_tokens}
                      onChange={(e) => handleConfigChange(activeProvider, 'max_tokens', parseInt(e.target.value) || 2048)}
                      className="w-full px-3 py-2 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white font-mono transition-all"
                    />
                  </div>

                  {/* Timeout parameter */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                        Timeout Duration (sec)
                      </label>
                      <Clock className="w-3.5 h-3.5 text-gray-500" />
                    </div>
                    <input
                      type="number"
                      required
                      min="1"
                      max="120"
                      step="1"
                      value={providerConfigs[activeProvider].timeout}
                      onChange={(e) => handleConfigChange(activeProvider, 'timeout', parseFloat(e.target.value) || 30.0)}
                      className="w-full px-3 py-2 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white font-mono transition-all"
                    />
                  </div>

                </div>
              )}

            </div>
          </div>

        </form>
      )}

    </Layout>
  );
};

export default AISettings;
