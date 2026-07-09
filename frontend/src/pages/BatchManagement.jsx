import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import kbService from '../services/kbService';
import { useToast } from '../hooks/useToast';
import {
  Layers,
  Database,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Calendar,
  User,
  Search,
  RefreshCw,
  AlertCircle
} from 'lucide-react';

const BatchManagement = () => {
  const [batches, setBatches] = useState([]);
  const [filteredBatches, setFilteredBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const { addToast } = useToast();

  const fetchBatches = async () => {
    setLoading(true);
    try {
      const data = await kbService.getBatches();
      setBatches(data);
      setFilteredBatches(data);
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to load batch list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, []);

  useEffect(() => {
    const filtered = batches.filter((b) => 
      b.filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.uploaded_by.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredBatches(filtered);
  }, [searchTerm, batches]);

  const handleToggle = async (batchId) => {
    try {
      const updated = await kbService.toggleBatch(batchId);
      addToast(`Batch ${updated.is_active ? 'enabled' : 'disabled'} successfully`, 'success');
      setBatches(prev => prev.map((b) => b.id === batchId ? { ...b, is_active: updated.is_active } : b));
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to toggle batch status', 'error');
    }
  };

  const handleDelete = async (batchId) => {
    if (!window.confirm('Deleting this batch will permanently remove its metadata and ALL associated vectors in Qdrant. Proceed?')) return;
    
    try {
      await kbService.deleteBatch(batchId);
      addToast('Batch deleted successfully', 'success');
      setBatches(prev => prev.filter((b) => b.id !== batchId));
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to delete batch', 'error');
    }
  };

  return (
    <Layout title="Batch Management">
      
      {/* Filters & Refresh */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search batches by file name or uploader ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-dark-card border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white placeholder-gray-500 transition-all duration-300"
          />
        </div>

        <button
          onClick={fetchBatches}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dark-border bg-dark-card hover:bg-dark-hover text-sm font-semibold text-gray-300 hover:text-white transition-all cursor-pointer shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh Batches
        </button>
      </div>

      {/* Batches Table */}
      <div className="glass-panel border border-dark-border/60 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="py-24 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-purple border-t-transparent mx-auto"></div>
            <p className="text-sm text-gray-500 mt-4">Loading ingestion batches...</p>
          </div>
        ) : filteredBatches.length === 0 ? (
          <div className="py-24 text-center">
            <Layers className="w-12 h-12 text-gray-600 mx-auto" />
            <p className="text-sm text-gray-400 mt-4">No CSV batches registered</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-dark-border bg-dark-card/30">
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">CSV Filename</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Record Count</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Uploaded At</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Uploaded By</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Search Status</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/40">
                {filteredBatches.map((b) => (
                  <tr key={b.id} className="hover:bg-dark-hover/10 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                          <Database className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-sm font-semibold text-white block">{b.filename}</span>
                          <span className="text-[10px] text-gray-500 font-mono block mt-0.5">{b.id}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-sm font-bold text-white">
                        {b.total_records} rows
                      </span>
                    </td>
                    <td className="p-4 text-sm text-gray-400">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-gray-500" />
                        <span>{new Date(b.uploaded_at).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-gray-400">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-gray-500" />
                        <span className="truncate max-w-[120px] font-mono text-xs">{b.uploaded_by}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => handleToggle(b.id)}
                        className={`inline-flex items-center gap-1.5 text-xs font-bold transition-all px-2.5 py-1 rounded-full border ${
                          b.is_active 
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20' 
                            : 'bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500/20'
                        }`}
                      >
                        {b.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleDelete(b.id)}
                        className="p-1.5 rounded hover:bg-rose-500/10 text-gray-500 hover:text-rose-400 border border-transparent hover:border-rose-500/20 transition-all"
                        title="Delete Batch Data"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* RAG pipeline context info box */}
      <div className="p-4 bg-brand-purple/5 border border-brand-purple/20 rounded-xl flex gap-3 text-xs">
        <AlertCircle className="w-4 h-4 text-brand-purple shrink-0 mt-0.5" />
        <div className="space-y-1.5 text-gray-300">
          <strong className="text-white">Active context filtering is enabled</strong>
          <p className="leading-normal">
            When users submit a job description on the Generate Proposal screen, the dense vector similarity search in Qdrant will only run against vectors that belong to <span className="text-emerald-400 font-bold">Active</span> batches. Toggling a batch to <span className="text-rose-400 font-bold">Inactive</span> temporary disables its references from generating templates without deleting the vector records.
          </p>
        </div>
      </div>

    </Layout>
  );
};

export default BatchManagement;
