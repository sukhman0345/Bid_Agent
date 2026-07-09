import React, { useState } from 'react';
import Layout from '../components/Layout';
import kbService from '../services/kbService';
import { useToast } from '../hooks/useToast';
import {
  UploadCloud,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Loader,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

const KBManagement = () => {
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  
  const { addToast } = useToast();

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.name.toLowerCase().endsWith('.csv')) {
        setFile(droppedFile);
        setUploadResult(null);
      } else {
        addToast('Only CSV files (.csv) are supported!', 'error');
      }
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.name.toLowerCase().endsWith('.csv')) {
        setFile(selectedFile);
        setUploadResult(null);
      } else {
        addToast('Only CSV files (.csv) are supported!', 'error');
      }
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      addToast('Please select a CSV file first', 'warning');
      return;
    }

    setIsUploading(true);
    setUploadResult(null);
    try {
      const res = await kbService.uploadCSV(file);
      addToast('CSV Knowledge Base imported successfully!', 'success');
      setUploadResult(res); // { message, batch_id, total_records }
      setFile(null);
    } catch (err) {
      const errorMsg = err.response?.data?.detail || err.message || 'File ingestion failed';
      addToast(errorMsg, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Layout title="Knowledge Base Ingestion">
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload column (left) */}
        <div className="lg:col-span-2 space-y-6">
          
          <div className="glass-panel border border-dark-border/60 rounded-2xl p-8 space-y-6">
            <h3 className="text-base font-bold text-white m-0">Upload Projects CSV</h3>
            <p className="text-sm text-gray-400">
              Upload spreadsheets containing historical project completions. The system will slice the records,
              generate vector embeddings locally on the server using SentenceTransformers, and load them into Qdrant.
            </p>

            {/* Drag & Drop Box */}
            <form 
              onSubmit={handleUpload}
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`relative border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 min-h-[220px] ${
                dragActive 
                  ? 'border-brand-purple bg-brand-purple/5' 
                  : file 
                  ? 'border-brand-purple/40 bg-brand-purple/5' 
                  : 'border-dark-border hover:border-gray-700 hover:bg-dark-hover/10'
              }`}
            >
              <input
                type="file"
                id="csv-file-input"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
                disabled={isUploading}
              />
              
              <label htmlFor="csv-file-input" className="cursor-pointer flex flex-col items-center justify-center space-y-4 w-full h-full">
                <div className={`p-4 rounded-full ${file ? 'bg-brand-purple/20 text-brand-purple' : 'bg-dark-bg/60 text-gray-400 border border-dark-border'}`}>
                  <UploadCloud className={`w-8 h-8 ${isUploading ? 'animate-bounce' : ''}`} />
                </div>

                {file ? (
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-white block">{file.name}</span>
                    <span className="text-xs text-gray-500 font-mono block">
                      {(file.size / 1024).toFixed(2)} KB • Click to change
                    </span>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-white block">
                      Drag & drop your CSV file here, or <span className="text-brand-purple hover:underline">browse</span>
                    </span>
                    <span className="text-xs text-gray-500 block">
                      Supports standard comma-separated values (.csv) only
                    </span>
                  </div>
                )}
              </label>
            </form>

            {/* Actions */}
            {file && (
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-dark-border/40 animate-[fade-in_0.2s_ease-out]">
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white rounded-lg border border-dark-border hover:bg-white/5 transition-all"
                  disabled={isUploading}
                >
                  Clear Selection
                </button>
                <button
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="glow-btn px-5 py-2.5 rounded-lg bg-gradient-to-r from-brand-purple to-brand-pink text-white font-semibold text-xs shadow-lg shadow-brand-purple/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isUploading ? (
                    <>
                      <Loader className="w-3.5 h-3.5 animate-spin" />
                      Computing Embeddings...
                    </>
                  ) : (
                    'Ingest Into Database'
                  )}
                </button>
              </div>
            )}

            {/* Upload Result Output banner */}
            {uploadResult && (
              <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-950/10 space-y-3 animate-[fade-in_0.3s_ease-out]">
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span className="text-sm font-bold">Ingestion Completed successfully!</span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-xs font-medium pl-7 text-gray-300">
                  <div>
                    <span className="text-gray-500 uppercase block tracking-wider">Batch ID</span>
                    <code className="text-white block font-mono text-[10px] bg-dark-bg px-2 py-1 rounded border border-dark-border mt-1 truncate">
                      {uploadResult.batch_id}
                    </code>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase block tracking-wider">Total Rows Saved</span>
                    <span className="text-white text-base font-bold block mt-1">
                      {uploadResult.total_records} projects
                    </span>
                  </div>
                </div>
                
                <div className="pt-2 pl-7 flex">
                  <Link
                    to="/admin/batches"
                    className="text-xs font-bold text-brand-purple hover:text-purple-400 flex items-center gap-1.5"
                  >
                    View Batch Logs
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Instructions / Validation Column (right) */}
        <div className="space-y-6">
          <div className="glass-panel border border-dark-border/60 rounded-2xl p-6 space-y-6">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-brand-purple" />
              <h3 className="text-sm font-semibold text-white">CSV Schema Requirements</h3>
            </div>

            <p className="text-xs text-gray-400 leading-relaxed">
              To import records, your CSV spreadsheet must have headers matching the following columns (case-insensitive):
            </p>

            <div className="space-y-3">
              <div className="p-2.5 rounded-lg bg-dark-bg border border-dark-border">
                <span className="text-[11px] font-bold text-white block">Project Title</span>
                <span className="text-[10px] text-gray-500 block mt-0.5">Title representing the project</span>
              </div>
              <div className="p-2.5 rounded-lg bg-dark-bg border border-dark-border">
                <span className="text-[11px] font-bold text-white block">Tech Stack</span>
                <span className="text-[10px] text-gray-500 block mt-0.5">Comma-separated programming list</span>
              </div>
              <div className="p-2.5 rounded-lg bg-dark-bg border border-dark-border">
                <span className="text-[11px] font-bold text-white block">Problem Statement</span>
                <span className="text-[10px] text-gray-500 block mt-0.5">Detail what problem was solved</span>
              </div>
              <div className="p-2.5 rounded-lg bg-dark-bg border border-dark-border">
                <span className="text-[11px] font-bold text-white block">Solution Summary</span>
                <span className="text-[10px] text-gray-500 block mt-0.5">Overview of implemented solution</span>
              </div>
              <div className="p-2.5 rounded-lg bg-dark-bg border border-dark-border">
                <span className="text-[11px] font-bold text-white block">Outcome</span>
                <span className="text-[10px] text-gray-500 block mt-0.5">Quantified success and values</span>
              </div>
            </div>

            <div className="p-3 bg-brand-purple/5 border border-brand-purple/20 rounded-xl flex gap-3 text-xs">
              <AlertCircle className="w-4 h-4 text-brand-purple shrink-0 mt-0.5" />
              <div className="space-y-1.5 text-gray-300">
                <strong className="text-white">Validation Alert</strong>
                <p className="leading-normal">
                  If the required columns are missing, the server will block the upload and rollback the transaction.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

    </Layout>
  );
};

export default KBManagement;
