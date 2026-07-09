import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { exportToPdf, exportToDocx } from '../utils/export';
import {
  History,
  Search,
  Sliders,
  Calendar,
  Clock,
  Eye,
  Trash2,
  X,
  Clipboard,
  FileDown,
  FileText,
  TrendingUp,
  FileSpreadsheet
} from 'lucide-react';

const ProposalHistory = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [proposals, setProposals] = useState([]);
  const [filteredProposals, setFilteredProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [toneFilter, setToneFilter] = useState('all');

  // Preview Modal
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState(null);

  const fetchHistory = () => {
    setLoading(true);
    try {
      const saved = JSON.parse(localStorage.getItem('generated_proposals') || '[]');
      // Filter proposals specifically matching logged-in user email
      const userProposals = saved.filter((p) => p.userEmail === user?.email);
      setProposals(userProposals);
      setFilteredProposals(userProposals);
    } catch (err) {
      addToast('Failed to load proposal history log', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [user]);

  useEffect(() => {
    let results = [...proposals];

    if (searchTerm) {
      results = results.filter((p) => 
        p.leadText.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.coverLetter.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (toneFilter !== 'all') {
      results = results.filter((p) => p.tone === toneFilter);
    }

    setFilteredProposals(results);
  }, [searchTerm, toneFilter, proposals]);

  const handleDelete = (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this proposal from your local client logs?')) return;

    try {
      const saved = JSON.parse(localStorage.getItem('generated_proposals') || '[]');
      const updated = saved.filter((p) => p.id !== id);
      localStorage.setItem('generated_proposals', JSON.stringify(updated));
      addToast('Proposal deleted from logs', 'success');
      
      setProposals(prev => prev.filter((p) => p.id !== id));
    } catch (err) {
      addToast('Failed to delete proposal record', 'error');
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    addToast('Content copied to clipboard!', 'success');
  };

  return (
    <Layout title="Proposal History">
      
      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search within generated proposal texts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-dark-card border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white placeholder-gray-500 transition-all duration-300"
          />
        </div>

        <div className="w-full sm:w-auto flex items-center gap-3">
          <span className="text-xs text-gray-500 shrink-0 uppercase font-semibold">Filter Tone:</span>
          <select
            value={toneFilter}
            onChange={(e) => setToneFilter(e.target.value)}
            className="w-full sm:w-44 px-3 py-2 bg-dark-card border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-xs text-white"
          >
            <option value="all">All Styles</option>
            <option value="professional">Professional</option>
            <option value="friendly">Friendly</option>
            <option value="direct">Direct</option>
            <option value="qa">Q&A Outline</option>
            <option value="polish">Polish Text</option>
          </select>
        </div>
      </div>

      {/* History List Table */}
      <div className="glass-panel border border-dark-border/60 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="py-20 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-purple border-t-transparent mx-auto"></div>
            <p className="text-sm text-gray-500 mt-4">Loading your proposal history...</p>
          </div>
        ) : filteredProposals.length === 0 ? (
          <div className="py-20 text-center">
            <History className="w-12 h-12 text-gray-600 mx-auto" />
            <p className="text-sm text-gray-400 mt-4">No historical proposals found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-dark-border bg-dark-card/30">
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Date & Time</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Job description Snippet</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Tone Style</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Matches depth</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/40 text-sm">
                {filteredProposals.map((prop) => (
                  <tr key={prop.id} className="hover:bg-dark-hover/10 transition-colors">
                    <td className="p-4 text-gray-400 font-mono text-xs">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-gray-500" />
                        <span>{new Date(prop.timestamp).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="p-4 max-w-sm truncate text-gray-300">
                      {prop.leadText}
                    </td>
                    <td className="p-4">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider bg-brand-purple/10 border border-brand-purple/20 text-purple-400">
                        {prop.tone}
                      </span>
                    </td>
                    <td className="p-4 text-gray-400">
                      <span className="font-semibold text-white">
                        {prop.retrievedProjects?.length || 0}
                      </span>{' '}
                      matched
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => { setSelectedProposal(prop); setIsPreviewOpen(true); }}
                          className="p-1.5 rounded hover:bg-white/5 border border-transparent hover:border-dark-border text-gray-400 hover:text-white transition-all cursor-pointer"
                          title="Open Preview"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(prop.id, e)}
                          className="p-1.5 rounded hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 text-gray-500 hover:text-rose-400 transition-all cursor-pointer"
                          title="Delete record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {isPreviewOpen && selectedProposal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-[fade-in_0.2s_ease-out]">
          <div className="w-full max-w-4xl max-h-[90vh] rounded-2xl border border-dark-border bg-dark-card shadow-2xl flex flex-col overflow-hidden relative">
            
            {/* Header */}
            <div className="p-5 border-b border-dark-border/40 bg-dark-card/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-brand-purple" />
                <div>
                  <h3 className="text-sm font-bold text-white block">Proposal View</h3>
                  <span className="text-[10px] text-gray-500 block">
                    ID: {selectedProposal.id} • Created on {new Date(selectedProposal.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pr-6">
                <button
                  onClick={() => handleCopy(selectedProposal.coverLetter)}
                  className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
                  title="Copy cover letter"
                >
                  <Clipboard className="w-4 h-4" />
                </button>
                <button
                  onClick={() => exportToPdf(`Proposal - ${selectedProposal.id}`, selectedProposal.coverLetter)}
                  className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
                  title="Download PDF"
                >
                  <FileDown className="w-4 h-4 text-emerald-400" />
                </button>
                <button
                  onClick={() => exportToDocx(`Proposal - ${selectedProposal.id}`, selectedProposal.coverLetter)}
                  className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
                  title="Download DOCX"
                >
                  <FileText className="w-4 h-4 text-blue-400" />
                </button>
              </div>

              <button
                onClick={() => setIsPreviewOpen(false)}
                className="absolute right-4 p-1.5 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-all"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Scrollable Split Panels */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 bg-dark-bg/20">
              
              {/* Left Column: Job Spec & Sources */}
              <div className="space-y-6">
                
                {/* Job description */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Job Post Requirements</span>
                  <div className="bg-dark-bg border border-dark-border p-4 rounded-xl text-xs leading-relaxed text-gray-300 max-h-48 overflow-y-auto whitespace-pre-wrap">
                    {selectedProposal.leadText}
                  </div>
                </div>

                {/* Sources list */}
                <div className="space-y-3">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">RAG Sources Matched</span>
                  
                  <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                    {selectedProposal.retrievedProjects?.length === 0 ? (
                      <p className="text-xs text-gray-500 py-4 text-center">No projects matched</p>
                    ) : (
                      selectedProposal.retrievedProjects?.map((proj, idx) => (
                        <div key={idx} className="p-3.5 bg-dark-bg/40 border border-dark-border rounded-xl space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <strong className="text-white font-bold">{proj.project_title}</strong>
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center gap-0.5">
                              <TrendingUp className="w-2.5 h-2.5" />
                              Match: {Math.round(proj.score * 100)}%
                            </span>
                          </div>
                          
                          <div className="text-[10px] text-gray-500">
                            <strong>Tech Stack:</strong> <code className="text-gray-300 font-mono text-[9px]">{proj.tech_stack}</code>
                          </div>

                          <div className="text-[11px] text-gray-400 mt-1 line-clamp-2">
                            <strong>Solution summary:</strong> {proj.solution_summary}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>

              {/* Right Column: Letter View */}
              <div className="flex flex-col h-full space-y-2">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Cover Letter Content</span>
                <div className="flex-1 bg-dark-bg border border-dark-border p-5 rounded-xl text-xs font-mono leading-relaxed text-gray-300 whitespace-pre-wrap overflow-y-auto max-h-[460px]">
                  {selectedProposal.coverLetter}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

    </Layout>
  );
};

export default ProposalHistory;
