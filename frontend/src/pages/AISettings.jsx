import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import promptService from '../services/promptService';
import { useToast } from '../hooks/useToast';
import {
  Sliders,
  Cpu,
  Save,
  Plus,
  Edit2,
  Trash2,
  Check,
  Globe,
  Key,
  SlidersHorizontal,
  Zap,
  Clock,
  RefreshCw,
  AlertCircle
} from 'lucide-react';

const POPULAR_PROVIDERS = ['Groq', 'OpenAI', 'Gemini', 'DeepSeek', 'Anthropic', 'Custom'];

const POPULAR_MODELS = {
  Groq: [
    { name: 'Llama 3.3 70B Versatile', id: 'llama-3.3-70b-versatile' },
    { name: 'Llama 3.1 8B Instant', id: 'llama-3.1-8b-instant' },
    { name: 'DeepSeek R1 Distill Llama 70B', id: 'deepseek-r1-distill-llama-70b' }
  ],
  OpenAI: [
    { name: 'GPT-4o', id: 'gpt-4o' },
    { name: 'GPT-4o Mini', id: 'gpt-4o-mini' },
    { name: 'GPT-4 Turbo', id: 'gpt-4-turbo' },
    { name: 'GPT-3.5 Turbo', id: 'gpt-3.5-turbo' }
  ],
  Gemini: [
    { name: 'Gemini 1.5 Pro', id: 'gemini-1.5-pro' },
    { name: 'Gemini 1.5 Flash', id: 'gemini-1.5-flash' },
    { name: 'Gemini 2.0 Flash Exp', id: 'gemini-2.0-flash-exp' }
  ],
  DeepSeek: [
    { name: 'DeepSeek Chat (V3)', id: 'deepseek-chat' },
    { name: 'DeepSeek Reasoner (R1)', id: 'deepseek-reasoner' }
  ],
  Anthropic: [
    { name: 'Claude 3.5 Sonnet', id: 'claude-3-5-sonnet-latest' },
    { name: 'Claude 3.5 Haiku', id: 'claude-3-5-haiku-latest' },
    { name: 'Claude 3 Opus', id: 'claude-3-opus-latest' }
  ]
};

const AISettings = () => {
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [configs, setConfigs] = useState([]);
  const { addToast } = useToast();

  // Form states
  const [editingId, setEditingId] = useState(null);
  const [providerName, setProviderName] = useState('Groq');
  const [customProviderName, setCustomProviderName] = useState('');
  const [modelSelection, setModelSelection] = useState('llama-3.3-70b-versatile');
  const [modelName, setModelName] = useState('Llama 3.3 70B Versatile');
  const [modelId, setModelId] = useState('llama-3.3-70b-versatile');
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2048);
  const [timeoutSec, setTimeoutSec] = useState(30);

  const fetchConfigs = async () => {
    setLoading(true);
    try {
      const data = await promptService.getAIProviderConfigs();
      setConfigs(data || []);
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to fetch AI provider configurations', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfigs();
  }, []);

  // Sync model selection with details
  const handleProviderChange = (prov) => {
    setProviderName(prov);
    if (prov === 'Custom') {
      setModelSelection('custom');
      setModelName('');
      setModelId('');
      setBaseUrl('');
    } else {
      const defaults = POPULAR_MODELS[prov] || [];
      if (defaults.length > 0) {
        setModelSelection(defaults[0].id);
        setModelName(defaults[0].name);
        setModelId(defaults[0].id);
      } else {
        setModelSelection('custom');
        setModelName('');
        setModelId('');
      }
      setBaseUrl('');
    }
  };

  const handleModelSelectionChange = (sel) => {
    setModelSelection(sel);
    if (sel === 'custom') {
      setModelName('');
      setModelId('');
    } else {
      const defaults = POPULAR_MODELS[providerName] || [];
      const matched = defaults.find(m => m.id === sel);
      if (matched) {
        setModelName(matched.name);
        setModelId(matched.id);
      }
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setProviderName('Groq');
    setCustomProviderName('');
    setModelSelection('llama-3.3-70b-versatile');
    setModelName('Llama 3.3 70B Versatile');
    setModelId('llama-3.3-70b-versatile');
    setApiKey('');
    setBaseUrl('');
    setTemperature(0.7);
    setMaxTokens(2048);
    setTimeoutSec(30);
  };

  const handleEditClick = (config) => {
    setEditingId(config.id);
    setProviderName(config.is_custom && !POPULAR_PROVIDERS.includes(config.provider_name) ? 'Custom' : config.provider_name);
    setCustomProviderName(config.provider_name);
    
    // Check if model matches standard ones
    const isStandardProv = POPULAR_PROVIDERS.includes(config.provider_name);
    const standardModels = isStandardProv ? (POPULAR_MODELS[config.provider_name] || []) : [];
    const isStandardModel = standardModels.some(m => m.id === config.model_id);
    
    if (isStandardModel) {
      setModelSelection(config.model_id);
    } else {
      setModelSelection('custom');
    }
    
    setModelName(config.model_name);
    setModelId(config.model_id);
    setApiKey(config.api_key || ''); // Masked key
    setBaseUrl(config.base_url || '');
    setTemperature(config.temperature);
    setMaxTokens(config.max_tokens);
    setTimeoutSec(config.timeout);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    const finalProviderName = providerName === 'Custom' ? customProviderName.trim() : providerName;
    if (!finalProviderName) {
      addToast('Provider name is required', 'error');
      setIsSaving(false);
      return;
    }

    if (!modelName.trim() || !modelId.trim()) {
      addToast('Model Name and Model API ID are required', 'error');
      setIsSaving(false);
      return;
    }

    const payload = {
      provider_name: finalProviderName,
      model_name: modelName.trim(),
      model_id: modelId.trim(),
      api_key: apiKey,
      base_url: baseUrl.trim() || null,
      temperature,
      max_tokens: maxTokens,
      timeout: timeoutSec
    };

    try {
      if (editingId) {
        await promptService.updateAIProviderConfig(editingId, payload);
        addToast('Configuration updated successfully', 'success');
      } else {
        await promptService.createAIProviderConfig(payload);
        addToast('Configuration registered successfully', 'success');
      }
      resetForm();
      fetchConfigs();
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to save configuration', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleActivate = async (id) => {
    try {
      await promptService.activateAIProviderConfig(id);
      addToast('Model activated for cover letter generation', 'success');
      fetchConfigs();
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to activate model', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this configuration?')) return;
    try {
      await promptService.deleteAIProviderConfig(id);
      addToast('Configuration deleted successfully', 'success');
      fetchConfigs();
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to delete configuration', 'error');
    }
  };

  return (
    <Layout title="AI Provider Configurations">
      <div className="space-y-2 mb-6">
        <p className="text-sm text-gray-400">
          Manage AI providers, API keys, and inference parameters. The active configuration is dynamically resolved for all cover letter generation requests.
        </p>
      </div>

      {loading ? (
        <div className="py-24 text-center glass-panel border border-dark-border/60 rounded-2xl">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-purple border-t-transparent mx-auto"></div>
          <p className="text-sm text-gray-500 mt-4">Loading configurations...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Configs List (col-span-2) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-panel border border-dark-border/60 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-dark-border/40 pb-4">
                <div className="flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-brand-purple" />
                  <h3 className="text-sm font-bold text-white font-outfit">Configured LLM Models</h3>
                </div>
                <button
                  onClick={resetForm}
                  className="px-3 py-1.5 bg-brand-purple/10 hover:bg-brand-purple/20 text-brand-purple border border-brand-purple/20 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add New Config
                </button>
              </div>

              {configs.length === 0 ? (
                <div className="py-12 text-center">
                  <AlertCircle className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                  <p className="text-sm text-gray-400">No AI provider configurations registered.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-300">
                    <thead>
                      <tr className="border-b border-dark-border/40 text-[10px] uppercase font-bold text-gray-500 tracking-wider">
                        <th className="py-3 px-2">Provider / Model</th>
                        <th className="py-3 px-2">API Identifier</th>
                        <th className="py-3 px-2">API Key</th>
                        <th className="py-3 px-2">Status</th>
                        <th className="py-3 px-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dark-border/20">
                      {configs.map((config) => (
                        <tr
                          key={config.id}
                          className={`hover:bg-white/5 transition-all ${
                            config.is_active ? 'bg-brand-purple/5' : ''
                          }`}
                        >
                          <td className="py-3.5 px-2">
                            <div className="font-semibold text-white">{config.model_name}</div>
                            <div className="text-[10px] text-gray-400 capitalize flex items-center gap-1">
                              {config.provider_name}
                              {config.is_custom && (
                                <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1 py-0.2 rounded text-[8px] font-semibold uppercase">
                                  Custom
                                </span>
                              )}
                              {!config.is_custom && (
                                <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 px-1 py-0.2 rounded text-[8px] font-semibold uppercase">
                                  Pre-seeded
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-2 font-mono text-xs text-gray-400">
                            {config.model_id}
                          </td>
                          <td className="py-3.5 px-2 font-mono text-xs">
                            {config.api_key ? (
                              <span className="text-green-400 font-bold flex items-center gap-1.5">
                                <Key className="w-3.5 h-3.5" />
                                {config.api_key}
                              </span>
                            ) : (
                              <span className="text-red-400 flex items-center gap-1.5">
                                <Key className="w-3.5 h-3.5 opacity-60" />
                                Missing
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-2">
                            {config.is_active ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-green-500/10 border border-green-500/20 text-green-400 text-[10px] font-bold rounded-full uppercase tracking-wide">
                                <Check className="w-3 h-3" /> Active
                              </span>
                            ) : (
                              <button
                                onClick={() => handleActivate(config.id)}
                                className="px-2.5 py-1 text-gray-400 hover:text-white bg-dark-bg hover:bg-white/5 border border-dark-border hover:border-gray-500 rounded-full text-[10px] font-semibold uppercase transition-all"
                              >
                                Activate
                              </button>
                            )}
                          </td>
                          <td className="py-3.5 px-2 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleEditClick(config)}
                                title="Edit Configuration"
                                className="p-1.5 hover:bg-white/5 hover:text-white rounded-lg text-gray-400 transition-all cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              {config.is_custom && (
                                <button
                                  onClick={() => handleDelete(config.id)}
                                  title="Delete Configuration"
                                  className="p-1.5 hover:bg-red-500/10 hover:text-red-400 rounded-lg text-gray-400 transition-all cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Form Panel (col-span-1) */}
          <div className="space-y-6">
            <form onSubmit={handleSave} className="glass-panel border border-dark-border/60 rounded-2xl p-6 space-y-6">
              <div className="flex items-center gap-2 border-b border-dark-border/40 pb-4">
                <Sliders className="w-5 h-5 text-brand-purple" />
                <h3 className="text-sm font-bold text-white font-outfit">
                  {editingId ? 'Edit Configuration' : 'Add AI Provider Config'}
                </h3>
              </div>

              {/* Provider Field */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                  AI Provider
                </label>
                <select
                  value={providerName}
                  onChange={(e) => handleProviderChange(e.target.value)}
                  className="w-full px-3 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all"
                >
                  {POPULAR_PROVIDERS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              {/* Custom Provider Name field */}
              {providerName === 'Custom' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                    Custom Provider Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. OpenRouter, Ollama"
                    value={customProviderName}
                    onChange={(e) => setCustomProviderName(e.target.value)}
                    className="w-full px-3 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all font-outfit"
                  />
                </div>
              )}

              {/* Model selection dropdown */}
              {providerName !== 'Custom' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                    Popular Models
                  </label>
                  <select
                    value={modelSelection}
                    onChange={(e) => handleModelSelectionChange(e.target.value)}
                    className="w-full px-3 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all"
                  >
                    {(POPULAR_MODELS[providerName] || []).map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                    <option value="custom">-- Custom Model --</option>
                  </select>
                </div>
              )}

              {/* Custom Model details fields */}
              {modelSelection === 'custom' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                      Model Display Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Claude 3.5 Sonnet (New)"
                      value={modelName}
                      onChange={(e) => setModelName(e.target.value)}
                      className="w-full px-3 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all font-outfit"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                      Model API ID (Identifier)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. claude-3-5-sonnet-20241022"
                      value={modelId}
                      onChange={(e) => setModelId(e.target.value)}
                      className="w-full px-3 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white font-mono transition-all"
                    />
                  </div>
                </>
              )}

              {/* API Key field */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                  API Key
                </label>
                <div className="relative">
                  <input
                    type="password"
                    placeholder={editingId ? '•••••••• (Unchanged)' : 'Enter API Key...'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white font-mono transition-all"
                  />
                  <Key className="w-4 h-4 text-gray-500 absolute left-3 top-3.5" />
                </div>
              </div>

              {/* Base URL (custom endpoints) */}
              {(providerName === 'Custom' || modelSelection === 'custom') && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                    Custom Base URL (Optional)
                  </label>
                  <div className="relative">
                    <input
                      type="url"
                      placeholder="e.g. https://openrouter.ai/api/v1"
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white font-mono transition-all"
                    />
                    <Globe className="w-4 h-4 text-gray-500 absolute left-3 top-3.5" />
                  </div>
                  <span className="text-[10px] text-gray-500">
                    Provide if using custom integrations (OpenRouter, local Ollama, etc.)
                  </span>
                </div>
              )}

              {/* Parameters details */}
              <div className="border-t border-dark-border/40 pt-4 space-y-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <SlidersHorizontal className="w-4 h-4 text-brand-purple" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">Inference Parameters</span>
                </div>

                {/* Temperature slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-gray-400">Temperature</span>
                    <span className="text-brand-purple font-mono">{temperature}</span>
                  </div>
                  <input
                    type="range"
                    min="0.0"
                    max="1.5"
                    step="0.05"
                    value={temperature}
                    onChange={(e) => setTemperature(parseFloat(e.target.value))}
                    className="w-full accent-brand-purple bg-dark-bg h-1.5 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                {/* Max Tokens input */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                      Max Tokens
                    </label>
                    <Zap className="w-3.5 h-3.5 text-gray-500" />
                  </div>
                  <input
                    type="number"
                    required
                    min="1"
                    max="16384"
                    value={maxTokens}
                    onChange={(e) => setMaxTokens(parseInt(e.target.value) || 2048)}
                    className="w-full px-3 py-2 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white font-mono transition-all"
                  />
                </div>

                {/* Timeout duration */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                      Timeout (sec)
                    </label>
                    <Clock className="w-3.5 h-3.5 text-gray-500" />
                  </div>
                  <input
                    type="number"
                    required
                    min="1"
                    max="120"
                    value={timeoutSec}
                    onChange={(e) => setTimeoutSec(parseInt(e.target.value) || 30)}
                    className="w-full px-3 py-2 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white font-mono transition-all"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-dark-border/40">
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white rounded-lg border border-dark-border bg-transparent hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSaving}
                  className="glow-btn px-5 py-2.5 rounded-lg bg-gradient-to-r from-brand-purple to-brand-pink text-white font-semibold text-xs shadow-lg shadow-brand-purple/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSaving ? 'Saving...' : editingId ? 'Update Config' : 'Save Config'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default AISettings;
