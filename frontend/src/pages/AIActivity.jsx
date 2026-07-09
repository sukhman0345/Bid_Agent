import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { useToast } from '../hooks/useToast';
import {
  Activity,
  User,
  Sliders,
  Calendar,
  Clock,
  Eye,
  Trash2,
  Search,
  RefreshCw,
  FileText,
  TrendingUp,
  X
} from 'lucide-react';

const AIActivity = () => {
  const [activities, setActivities] = useState([]);
  const [filteredActivities, setFilteredActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUserFilter, setSelectedUserFilter] = useState('all');
  const [selectedToneFilter, setSelectedToneFilter] = useState('all');
  
  // Drawer/Modal inspector
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);

  const { addToast } = useToast();

  const fetchActivities = () => {
    setLoading(true);
    try {
      const logs = JSON.parse(localStorage.getItem('generated_proposals') || '[]');
      // Sort chronologically desc
      const sorted = logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setActivities(sorted);
      setFilteredActivities(sorted);
    } catch (err) {
      addToast('Failed to load proposal activity logs', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, []);

  useEffect(() => {
    let results = [...activities];

    if (searchTerm) {
      results = results.filter((act) => 
        act.leadText.toLowerCase().includes(searchTerm.toLowerCase()) ||
        act.coverLetter.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedUserFilter !== 'all') {
      results = results.filter((act) => act.userEmail === selectedUserFilter);
    }

    if (selectedToneFilter !== 'all') {
      results = results.filter((act) => act.tone === selectedToneFilter);
    }

    setFilteredActivities(results);
  }, [searchTerm, selectedUserFilter, selectedToneFilter, activities]);

  // Extract unique users for filters
  const uniqueUsers = Array.from(new Set(activities.map((act) => act.userEmail)));

  const handleClearAllLogs = () => {
    if (!window.confirm('Are you sure you want to clear all proposal generation activity logs on this client? This cannot be undone.')) return;
    localStorage.removeItem('generated_proposals');
    setActivities([]);
    setFilteredActivities([]);
    addToast('All activity logs cleared successfully', 'success');
  };

  const handleOpenInspector = (log) => {
    setSelectedLog(log);
    setInspectorOpen(true);
  };

  return (
    <Layout title="AI Activity Log">
      
      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="glass-panel rounded-2xl p-5 border border-dark-border/60">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Total API Generations</span>
          <span className="text-2xl font-bold text-white mt-2 block">{activities.length} calls</span>
        </div>
        <div className="glass-panel rounded-2xl p-5 border border-dark-border/60">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Unique Users Active</span>
          <span className="text-2xl font-bold text-white mt-2 block">{uniqueUsers.length} users</span>
        </div>
        <div className="glass-panel rounded-2xl p-5 border border-dark-border/60">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Average Retrieval Depth</span>
          <span className="text-2xl font-bold text-white mt-2 block">
            {activities.length > 0
              ? Math.round(activities.reduce((acc, curr) => acc + (curr.retrievedProjects?.length || 0), 0) / activities.length)
              : 0}{' '}
            references/call
          </span>
        </div>
      </div>

      {/* Filter and controls bar */}
      <div className="flex flex-col xl:flex-row items-center justify-between gap-4">
        
        {/* Search */}
        <div className="relative w-full xl:max-w-xs">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search generated text..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-dark-card border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white placeholder-gray-500 transition-all duration-300"
          />
        </div>

        {/* Dynamic Filters */}
        <div className="w-full flex flex-col sm:flex-row items-center gap-3">
          
          <div className="w-full sm:w-auto flex items-center gap-2">
            <span className="text-xs text-gray-500 shrink-0 uppercase font-semibold">User:</span>
            <select
              value={selectedUserFilter}
              onChange={(e) => setSelectedUserFilter(e.target.value)}
              className="w-full sm:w-44 px-3 py-2 bg-dark-card border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-xs text-white"
            >
              <option value="all">All Users</option>
              {uniqueUsers.map((email) => (
                <option key={email} value={email}>{email}</option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <span className="text-xs text-gray-500 shrink-0 uppercase font-semibold">Tone:</span>
            <select
              value={selectedToneFilter}
              onChange={(e) => setSelectedToneFilter(e.target.value)}
              className="w-full sm:w-36 px-3 py-2 bg-dark-card border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-xs text-white"
            >
              <option value="all">All Tones</option>
              <option value="professional">Professional</option>
              <option value="friendly">Friendly</option>
              <option value="direct">Direct</option>
              <option value="qa">Q&A Outline</option>
              <option value="polish">Polish Text</option>
            </select>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 sm:ml-auto w-full sm:w-auto">
            <button
              onClick={fetchActivities}
              className="p-2.5 rounded-xl border border-dark-border bg-dark-card hover:bg-dark-hover text-gray-400 hover:text-white transition-colors cursor-pointer"
              title="Refresh log"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleClearAllLogs}
              disabled={activities.length === 0}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500 text-xs font-semibold text-rose-400 hover:text-white disabled:opacity-50 transition-all duration-350 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Activity Logs
            </button>
          </div>

        </div>

      </div>

      {/* Logs Table */}
      <div className="glass-panel border border-dark-border/60 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="py-20 text-center">
            <div className="animate-spin rounded-full h-7 w-7 border-2 border-brand-purple border-t-transparent mx-auto"></div>
            <p className="text-sm text-gray-500 mt-4">Loading generation records...</p>
          </div>
        ) : filteredActivities.length === 0 ? (
          <div className="py-20 text-center">
            <Activity className="w-12 h-12 text-gray-600 mx-auto" />
            <p className="text-sm text-gray-400 mt-4">No AI generation log entries found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-dark-border bg-dark-card/30">
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Timestamp</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">User Account</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Query Snippet</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Tone Type</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Source References</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/40 text-sm">
                {filteredActivities.map((act) => (
                  <tr key={act.id} className="hover:bg-dark-hover/10 transition-colors">
                    <td className="p-4 text-gray-400 font-mono text-xs">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-gray-500" />
                        <span>{new Date(act.timestamp).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-brand-purple/15 text-purple-400 flex items-center justify-center text-[10px] font-bold uppercase">
                          {act.userEmail.substring(0, 2)}
                        </div>
                        <span className="text-xs font-semibold text-white">{act.userEmail}</span>
                      </div>
                    </td>
                    <td className="p-4 max-w-xs truncate text-gray-300">
                      {act.leadText}
                    </td>
                    <td className="p-4">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider bg-brand-purple/10 border border-brand-purple/20 text-purple-400">
                        {act.tone}
                      </span>
                    </td>
                    <td className="p-4 text-gray-400">
                      <span className="font-semibold text-white">
                        {act.retrievedProjects?.length || 0}
                      </span>{' '}
                      matched
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleOpenInspector(act)}
                        className="p-1.5 rounded hover:bg-white/5 border border-transparent hover:border-dark-border text-gray-400 hover:text-white transition-all cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Drawer Activity Inspector */}
      {inspectorOpen && selectedLog && (
        <div className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl bg-dark-card border-l border-dark-border shadow-2xl p-6 overflow-y-auto space-y-6 animate-[slide-in-right_0.3s_cubic-bezier(0.16,1,0.3,1)]">
          <div className="flex items-center justify-between border-b border-dark-border/40 pb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-purple" />
              <h3 className="text-base font-bold text-white">API Call Payload Audit</h3>
            </div>
            <button
              onClick={() => setInspectorOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-all"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          <div className="space-y-6">
            
            {/* Metadata grid */}
            <div className="grid grid-cols-2 gap-4 bg-dark-bg/60 border border-dark-border p-4 rounded-xl text-xs">
              <div>
                <span className="text-gray-500 uppercase tracking-wider block">Timestamp</span>
                <span className="text-white block mt-1 font-mono">{new Date(selectedLog.timestamp).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-gray-500 uppercase tracking-wider block">Triggering User</span>
                <span className="text-white block mt-1 font-semibold">{selectedLog.userEmail}</span>
              </div>
              <div>
                <span className="text-gray-500 uppercase tracking-wider block">Tone Setting</span>
                <span className="text-purple-400 block mt-1 font-semibold capitalize">{selectedLog.tone}</span>
              </div>
              <div>
                <span className="text-gray-500 uppercase tracking-wider block">Call Reference Code</span>
                <span className="text-gray-400 font-mono block mt-1 truncate">{selectedLog.id}</span>
              </div>
            </div>

            {/* Submitted description */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">User Input (Job Post/Lead)</span>
              <div className="bg-dark-bg border border-dark-border p-4 rounded-xl text-sm leading-relaxed text-gray-300 whitespace-pre-wrap max-h-40 overflow-y-auto">
                {selectedLog.leadText}
              </div>
            </div>

            {/* Retrieved projects */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-400 uppercase tracking-wider">
                <span>Retrieved Context projects ({selectedLog.retrievedProjects?.length || 0})</span>
                <span className="text-emerald-400 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Qdrant Dense Match
                </span>
              </div>
              
              <div className="space-y-3">
                {selectedLog.retrievedProjects?.map((proj, idx) => (
                  <div key={idx} className="p-4 bg-dark-bg/40 border border-dark-border rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-white">{proj.project_title}</h4>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        Score: {Math.round(proj.score * 100)}%
                      </span>
                    </div>
                    <div className="text-[10px] text-gray-400 leading-normal">
                      <span className="text-gray-500 uppercase block font-semibold">Tech Stack:</span>
                      <span className="text-gray-300 font-mono block">{proj.tech_stack}</span>
                    </div>
                    <div className="text-[11px] text-gray-400 leading-normal">
                      <span className="text-gray-500 font-semibold block uppercase">Solution implementation:</span>
                      <p className="text-gray-300 block line-clamp-3 mt-0.5">{proj.solution_summary}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* LLM Completions output */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Generated cover Letter</span>
              <div className="bg-dark-bg border border-dark-border p-4 rounded-xl text-xs font-mono leading-relaxed text-gray-300 whitespace-pre-wrap">
                {selectedLog.coverLetter}
              </div>
            </div>

          </div>
        </div>
      )}

    </Layout>
  );
};

export default AIActivity;
