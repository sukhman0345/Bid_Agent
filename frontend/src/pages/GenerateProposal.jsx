import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import ErrorBoundary from '../components/ErrorBoundary';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import ragService from '../services/ragService';
import { exportToPdf, exportToDocx } from '../utils/export';
import {
  FileText,
  Sliders,
  Sparkles,
  Clipboard,
  FileDown,
  RefreshCw,
  UploadCloud,
  File,
  TrendingUp,
  Brain,
  Layers,
  Heart,
  X,
  Check,
  AlertCircle,
  Cpu
} from 'lucide-react';

const GenerateProposal = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  // Inputs
  const [leadText, setLeadText] = useState('');
  const [tone, setTone] = useState('professional');
  const [topK, setTopK] = useState(5);
  const [attachedFile, setAttachedFile] = useState(null);

  // States
  const [isGenerating, setIsGenerating] = useState(false);
  const [thinkingStep, setThinkingStep] = useState(0);
  const [proposalResult, setProposalResult] = useState(null);
  const [editedLetter, setEditedLetter] = useState('');
  const [activeTab, setActiveTab] = useState('letter'); // 'letter' or 'sources'

  // Model Config State
  const [activeConfig, setActiveConfig] = useState(null);

  const fetchActiveConfig = async () => {
    try {
      const data = await ragService.getActiveAIModel();
      setActiveConfig(data || null);
    } catch (err) {
      console.error('Failed to fetch active config:', err);
    }
  };

  useEffect(() => {
    fetchActiveConfig();
  }, []);

  // Thinking steps strings
  const thinkingMessages = [
    'Parsing lead description and parameters...',
    'Quering local SentenceTransformers model for dense vectors...',
    'Performing cosine distance matching against Qdrant collection...',
    'Retrieving top active historical projects matching tech stack...',
    'Structuring context and invoking configured Groq LLM model...',
    'Synthesizing tailored proposal cover letter...',
    'Polishing prose and adjusting to requested tone...'
  ];

  // Rotate thinking messages during loading
  useEffect(() => {
    let interval;
    if (isGenerating) {
      interval = setInterval(() => {
        setThinkingStep((prev) => (prev + 1) % thinkingMessages.length);
      }, 2500);
    } else {
      setThinkingStep(0);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  // Handle local file text parsing
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Support txt, md, json, csv
    const validExtensions = ['.txt', '.md', '.json', '.csv'];
    const hasValidExt = validExtensions.some(ext => file.name.toLowerCase().endsWith(ext));

    if (!hasValidExt) {
      addToast('Please upload a text-based file (.txt, .md, .csv, .json)', 'error');
      return;
    }

    setAttachedFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      setLeadText(event.target.result);
      addToast(`Successfully imported text from ${file.name}`, 'success');
    };
    reader.readAsText(file);
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!leadText || leadText.trim().length < 5) {
      addToast('Please input a lead/job description (minimum 5 characters)', 'warning');
      return;
    }

    // Refresh active config dynamically right before generation starts
    let provName = "Unknown";
    let modelName = "Unable to determine active model";
    let fetchFailed = false;
    try {
      const data = await ragService.getActiveAIModel();
      if (data && data.provider_name && data.model_name) {
        setActiveConfig(data);
        provName = data.provider_name;
        modelName = data.model_name;
      } else {
        fetchFailed = true;
      }
    } catch (err) {
      console.warn("Could not refresh active configuration", err);
      fetchFailed = true;
    }

    // Immediately trigger a toast at the top of the screen before the API request runs
    if (fetchFailed) {
      addToast("Warning: Unable to determine active model. Check AI Settings config.", "warning", 6000);
    } else {
      addToast(`Generating with ${provName} — ${modelName}`, 'info', 6000);
    }

    setIsGenerating(true);
    setProposalResult(null);
    setActiveTab('letter');

    try {
      const data = await ragService.generateCoverLetter(leadText, topK, tone);
      setProposalResult(data);
      setEditedLetter(data.cover_letter);
      
      // Save locally to history
      const savedProposals = JSON.parse(localStorage.getItem('generated_proposals') || '[]');
      const proposalObj = {
        id: Math.random().toString(36).substring(2, 9).toUpperCase(),
        userEmail: user.email,
        timestamp: new Date().toISOString(),
        leadText: leadText,
        tone: tone,
        coverLetter: data.cover_letter,
        retrievedProjects: data.retrieved_projects,
      };
      
      localStorage.setItem('generated_proposals', JSON.stringify([proposalObj, ...savedProposals]));
      addToast('Cover letter generated and saved to history!', 'success');
    } catch (err) {
      const errorMsg = err.response?.data?.detail || err.message || 'Generation failed';
      addToast(errorMsg, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!editedLetter) return;
    navigator.clipboard.writeText(editedLetter);
    addToast('Cover letter copied to clipboard!', 'success');
  };

  const handleDownloadPdf = () => {
    if (!editedLetter) return;
    exportToPdf(`Tailored Cover Letter - ${tone}`, editedLetter);
    addToast('PDF download generated!', 'success');
  };

  const handleDownloadDocx = () => {
    if (!editedLetter) return;
    exportToDocx(`Tailored Cover Letter - ${tone}`, editedLetter);
    addToast('DOCX download generated!', 'success');
  };

  return (
    <Layout title="Generate Bid Proposal">
      <ErrorBoundary onReset={fetchActiveConfig}>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">
        
        {/* Left Input Form Panel */}
        <div className="glass-panel border border-dark-border/60 rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-2 border-b border-dark-border/40 pb-4">
            <Sparkles className="w-5 h-5 text-brand-purple" />
            <h3 className="text-sm font-bold text-white">Generation Parameters</h3>
          </div>

          <form onSubmit={handleGenerate} className="space-y-6">
            
            {/* Job Description Textarea */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                Job Description / Lead Text
              </label>
              <textarea
                required
                rows="9"
                value={leadText}
                onChange={(e) => setLeadText(e.target.value)}
                placeholder="Paste the Upwork job description, client email inquiry, or Request For Proposal (RFP) requirements here..."
                className="w-full px-4 py-3 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white leading-relaxed placeholder-gray-600 transition-all focus:ring-1 focus:ring-brand-purple"
                disabled={isGenerating}
              />
            </div>

            {/* Local File Attachment */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                Or Attach job Specification File
              </label>
              
              <div className="relative">
                <input
                  type="file"
                  id="job-file-upload"
                  accept=".txt,.md,.csv,.json"
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={isGenerating}
                />
                
                <label 
                  htmlFor="job-file-upload"
                  className="w-full flex items-center justify-between p-3 bg-dark-bg border border-dark-border rounded-xl text-xs cursor-pointer hover:bg-dark-hover/40 transition-colors"
                >
                  <div className="flex items-center gap-2 text-gray-400">
                    <UploadCloud className="w-4.5 h-4.5 text-brand-purple" />
                    {attachedFile ? (
                      <span className="text-white font-semibold">{attachedFile.name}</span>
                    ) : (
                      <span>Upload job spec file (.txt, .md) to auto-fill text</span>
                    )}
                  </div>
                  {attachedFile && (
                    <button 
                      type="button" 
                      onClick={(e) => { e.preventDefault(); setAttachedFile(null); setLeadText(''); }}
                      className="text-xs text-rose-400 hover:text-rose-300 font-semibold"
                    >
                      Clear
                    </button>
                  )}
                </label>
              </div>
            </div>

            {/* Grid for Parameters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              {/* Tone dropdown */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                  Proposal Tone & Style
                </label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full px-3 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white capitalize transition-all"
                  disabled={isGenerating}
                >
                  <option value="professional">Professional</option>
                  <option value="friendly">Friendly</option>
                  <option value="direct">Direct</option>
                  <option value="qa">Q&A Outline</option>
                  <option value="polish">Polish Text</option>
                </select>
              </div>

              {/* Top K slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-gray-400">Context References (K)</span>
                  <span className="text-brand-purple font-mono">{topK} projects</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="15"
                  step="1"
                  value={topK}
                  onChange={(e) => setTopK(parseInt(e.target.value))}
                  className="w-full accent-brand-purple bg-dark-bg h-1.5 rounded-lg appearance-none cursor-pointer"
                  disabled={isGenerating}
                />
                <div className="flex justify-between text-[9px] text-gray-500 font-mono">
                  <span>K=1 (Strict context)</span>
                  <span>K=15 (Broad context)</span>
                </div>
              </div>

            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isGenerating || !leadText.trim()}
              className="w-full glow-btn flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-brand-purple to-brand-pink hover:opacity-90 disabled:opacity-50 transition-all duration-300 shadow-lg shadow-brand-purple/20 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Generating cover Letter...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Cover Letter
                </>
              )}
            </button>

          </form>
        </div>

        {/* Right Output Panel */}
        <div className="h-full min-h-[500px]">
          <div className="glass-panel border border-dark-border/60 rounded-2xl flex flex-col h-[525px] overflow-hidden shadow-2xl">
            
            {/* Active Model Indicator Header Bar */}
            {activeConfig && (
              <div className="px-4 py-2.5 bg-dark-bg/40 border-b border-dark-border flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5 text-brand-purple animate-pulse" />
                  <span className="text-gray-400 font-semibold uppercase tracking-wider text-[9px] font-outfit">Active Generation Model</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="bg-brand-purple/10 text-brand-purple border border-brand-purple/20 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider">
                    {activeConfig.provider_name}
                  </span>
                  <span className="text-gray-300 font-mono text-[10px]">
                    {activeConfig.model_name}
                  </span>
                  {isGenerating && (
                    <span className="flex items-center gap-1 text-[9px] text-brand-pink font-semibold ml-2 animate-pulse uppercase tracking-wider">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-pink animate-ping"></span>
                      Generating...
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Inner Content Area */}
            <div className="flex-1 flex flex-col overflow-hidden relative">
              {isGenerating ? (
                /* AI Thinking Loader card */
                <div className="p-8 flex flex-col items-center justify-center text-center h-full animate-pulse-slow relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-[20rem] h-[20rem] bg-brand-purple/10 rounded-full blur-[80px] pointer-events-none"></div>
                  
                  <div className="relative flex items-center justify-center mb-6">
                    <div className="absolute rounded-full h-20 w-20 border-t-2 border-brand-purple animate-spin"></div>
                    <div className="absolute rounded-full h-16 w-16 border-t-2 border-brand-pink animate-[spin_3s_linear_infinite_reverse]"></div>
                    <Brain className="w-8 h-8 text-purple-400 animate-[bounce_2s_infinite]" />
                  </div>
                  
                  <h4 className="text-sm font-bold text-white tracking-wide">RAG Retrieval In Progress</h4>
                  
                  {/* Dynamic thinking steps */}
                  <div className="mt-4 px-6 py-2.5 rounded-xl bg-dark-bg/60 border border-dark-border text-xs text-brand-purple font-mono max-w-sm w-full truncate">
                    {thinkingMessages[thinkingStep]}
                  </div>
                  
                  <p className="text-[11px] text-gray-500 mt-6 max-w-xs leading-normal">
                    This takes a few seconds while SentenceTransformer computes descriptions on the GPU/CPU and formats context prompts.
                  </p>
                </div>
              ) : proposalResult ? (
                /* Output Panel Content */
                <div className="flex flex-col h-full overflow-hidden">
                  
                  {/* Tabs header */}
                  <div className="flex border-b border-dark-border bg-dark-card/30 justify-between items-center px-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setActiveTab('letter')}
                        className={`py-4 px-3 border-b-2 text-xs font-semibold transition-all cursor-pointer ${
                          activeTab === 'letter' 
                            ? 'border-brand-purple text-white' 
                            : 'border-transparent text-gray-400 hover:text-white'
                        }`}
                      >
                        Cover Letter
                      </button>
                      <button
                        onClick={() => setActiveTab('sources')}
                        className={`py-4 px-3 border-b-2 text-xs font-semibold transition-all cursor-pointer ${
                          activeTab === 'sources' 
                            ? 'border-brand-purple text-white' 
                            : 'border-transparent text-gray-400 hover:text-white'
                        }`}
                      >
                        Retrieved Context ({proposalResult.retrieved_projects?.length || 0})
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCopy}
                        className="p-2 rounded-lg hover:bg-white/5 border border-transparent hover:border-dark-border text-gray-400 hover:text-white transition-colors"
                        title="Copy letter"
                      >
                        <Clipboard className="w-4 h-4" />
                      </button>
                      <button
                        onClick={handleDownloadPdf}
                        className="p-2 rounded-lg hover:bg-white/5 border border-transparent hover:border-dark-border text-gray-400 hover:text-white transition-colors"
                        title="Export PDF"
                      >
                        <FileDown className="w-4 h-4 text-emerald-400" />
                      </button>
                      <button
                        onClick={handleDownloadDocx}
                        className="p-2 rounded-lg hover:bg-white/5 border border-transparent hover:border-dark-border text-gray-400 hover:text-white transition-colors"
                        title="Export DOCX"
                      >
                        <FileText className="w-4 h-4 text-blue-400" />
                      </button>
                    </div>
                  </div>

                  {/* Tab Workspace content */}
                  <div className="flex-1 overflow-y-auto p-5 bg-dark-bg/20">
                    {activeTab === 'letter' ? (
                      <textarea
                        value={editedLetter}
                        onChange={(e) => setEditedLetter(e.target.value)}
                        className="w-full h-full bg-transparent text-sm leading-relaxed text-gray-300 resize-none focus:outline-none font-sans"
                        placeholder="Generated cover letter content..."
                      />
                    ) : (
                      /* Sources Tab list */
                      <div className="space-y-4">
                        {!proposalResult.retrieved_projects || proposalResult.retrieved_projects.length === 0 ? (
                          <p className="text-xs text-gray-500 text-center py-10">No active context found in database</p>
                        ) : (
                          (proposalResult.retrieved_projects || []).map((proj, idx) => (
                            <div key={idx} className="p-4 bg-dark-bg/60 border border-dark-border rounded-xl space-y-3">
                              <div className="flex items-center justify-between">
                                <h4 className="text-xs font-bold text-white">{proj.project_title}</h4>
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center gap-1">
                                  <TrendingUp className="w-3 h-3" />
                                  Match: {Math.round(proj.score * 100)}%
                                </span>
                              </div>
                              
                              <div className="text-[10px] text-gray-400 leading-normal">
                                <span className="text-gray-500 font-semibold block uppercase">Tech Stack:</span>
                                <span className="text-purple-300 font-mono block mt-0.5">{proj.tech_stack}</span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] leading-relaxed text-gray-400">
                                <div>
                                  <strong className="text-gray-500 uppercase block text-[9px] tracking-wide">Problem:</strong>
                                  <p className="line-clamp-3 text-gray-300 mt-0.5">{proj.problem_statement}</p>
                                </div>
                                <div>
                                  <strong className="text-gray-500 uppercase block text-[9px] tracking-wide">Outcome:</strong>
                                  <p className="line-clamp-3 text-gray-300 mt-0.5">{proj.outcome}</p>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>

                </div>
              ) : (
                /* Empty output panel */
                <div className="p-8 flex flex-col items-center justify-center text-center h-[460px]">
                  <Brain className="w-12 h-12 text-gray-600 mb-4 animate-pulse" />
                  <h4 className="text-sm font-semibold text-white tracking-wide">Ready for Inferences</h4>
                  <p className="text-xs text-gray-500 mt-2 max-w-xs leading-normal">
                    Input your client proposal post requirements on the left, adjust parameters, and trigger the RAG pipeline to review suggestions.
                  </p>
                </div>
              )}
            </div>

          </div>
        </div>

      </div>
      </ErrorBoundary>

    </Layout>
  );
};

export default GenerateProposal;
