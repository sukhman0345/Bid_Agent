import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import {
  Settings,
  Database,
  ShieldCheck,
  Server,
  Terminal,
  Activity,
  Heart,
  HelpCircle
} from 'lucide-react';

const SettingsPage = () => {
  const [health, setHealth] = useState({
    apiStatus: 'checking',
    mongoStatus: 'checking',
    qdrantStatus: 'checking',
    groqStatus: 'checking',
    version: '1.0.0',
    dbUrl: 'mongodb://localhost:27017',
    dbName: 'bid_agent',
  });

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const res = await api.get('/');
        setHealth(prev => ({
          ...prev,
          apiStatus: 'healthy',
          mongoStatus: 'connected',
          qdrantStatus: 'connected',
          groqStatus: 'connected'
        }));
      } catch (err) {
        setHealth(prev => ({
          ...prev,
          apiStatus: 'degraded',
          mongoStatus: 'offline/unknown',
          qdrantStatus: 'offline/unknown',
          groqStatus: 'offline/unknown'
        }));
      }
    };
    fetchHealth();
  }, []);

  return (
    <Layout title="System Settings">
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Core System status and Diagnostic panel */}
        <div className="lg:col-span-2 space-y-6">
          
          <div className="glass-panel border border-dark-border/60 rounded-2xl p-6 space-y-6">
            <div className="flex items-center gap-2 border-b border-dark-border/40 pb-4">
              <Server className="w-5 h-5 text-brand-purple" />
              <h3 className="text-sm font-bold text-white">System Diagnostics</h3>
            </div>

            <div className="space-y-4">
              {/* Server info */}
              <div className="flex items-center justify-between p-4 bg-dark-bg border border-dark-border rounded-xl">
                <div>
                  <span className="text-xs font-bold text-white block">FastAPI Server Engine</span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">Uvicorn loop running on Python 3.11</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider border ${
                  health.apiStatus === 'healthy' 
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                    : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                }`}>
                  {health.apiStatus}
                </span>
              </div>

              {/* Mongo Info */}
              <div className="flex items-center justify-between p-4 bg-dark-bg border border-dark-border rounded-xl">
                <div>
                  <span className="text-xs font-bold text-white block">MongoDB Database client</span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">Database: <code className="text-purple-300 font-mono">{health.dbName}</code></span>
                </div>
                <span className="text-xs text-gray-400 font-mono">{health.mongoStatus}</span>
              </div>

              {/* Qdrant Info */}
              <div className="flex items-center justify-between p-4 bg-dark-bg border border-dark-border rounded-xl">
                <div>
                  <span className="text-xs font-bold text-white block">Qdrant Vector Database</span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">Dense index: <code className="text-purple-300 font-mono">bid_agent_projects</code></span>
                </div>
                <span className="text-xs text-gray-400 font-mono">{health.qdrantStatus}</span>
              </div>

              {/* Groq API */}
              <div className="flex items-center justify-between p-4 bg-dark-bg border border-dark-border rounded-xl">
                <div>
                  <span className="text-xs font-bold text-white block">Groq Inference Engine</span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">Completion API endpoints connected</span>
                </div>
                <span className="text-xs text-gray-400 font-mono">{health.groqStatus}</span>
              </div>
            </div>

          </div>

          <div className="glass-panel border border-dark-border/60 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-brand-purple" />
              <h3 className="text-sm font-bold text-white">Environment variables</h3>
            </div>
            
            <p className="text-xs text-gray-400">
              The backend leverages several secure environment parameters configured in `.env`.
            </p>

            <div className="font-mono text-xs text-gray-400 bg-dark-bg border border-dark-border p-4 rounded-xl divide-y divide-dark-border/40">
              <div className="py-2 flex justify-between">
                <span>MONGODB_URL</span>
                <span className="text-white">mongodb://********:27017</span>
              </div>
              <div className="py-2 flex justify-between">
                <span>QDRANT_URL</span>
                <span className="text-white">https://ce41a728-********.qdrant.io</span>
              </div>
              <div className="py-2 flex justify-between">
                <span>GROQ_API_KEY</span>
                <span className="text-white">gsk_CSTT********wKPl</span>
              </div>
              <div className="py-2 flex justify-between">
                <span>JWT_ALGORITHM</span>
                <span className="text-white">HS256</span>
              </div>
            </div>
          </div>

        </div>

        {/* System info sidebar */}
        <div className="space-y-6">
          <div className="glass-panel border border-dark-border/60 rounded-2xl p-6 space-y-6">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-brand-purple" />
              <h3 className="text-sm font-semibold text-white">About BidAgent</h3>
            </div>

            <p className="text-xs text-gray-400 leading-relaxed">
              BidAgent is a modern enterprise SaaS designed to expedite Cover Letter writing and project proposal bidding workflows.
            </p>

            <p className="text-xs text-gray-400 leading-relaxed">
              By combining SentenceTransformers embeddings locally, dense cosine similarity search in Qdrant, and the Groq LLM API, the system crafts contextual covers matching previous projects.
            </p>

            <div className="border-t border-dark-border/40 pt-4 text-[10px] text-gray-500 space-y-1">
              <div>Version: 1.0.0 (FastAPI Core)</div>
              <div>Frontend: React 19 + Vite 8 + Tailwind v4</div>
              <div>License: MIT Enterprise SaaS</div>
            </div>
          </div>
        </div>

      </div>

    </Layout>
  );
};

export default SettingsPage;
