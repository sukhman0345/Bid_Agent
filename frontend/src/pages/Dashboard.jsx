import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import userService from '../services/userService';
import kbService from '../services/kbService';
import promptService from '../services/promptService';
import {
  Users,
  Database,
  Sliders,
  FileText,
  Clock,
  Zap,
  TrendingUp,
  ShieldCheck,
  ChevronRight,
  Cpu
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  
  // States for Admin stats
  const [adminStats, setAdminStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalBatches: 0,
    activeBatches: 0,
    totalRecords: 0,
    activeProvider: '',
    activeModel: '',
  });

  // States for Team/Proposal stats
  const [teamStats, setTeamStats] = useState({
    totalProposals: 0,
    avgScore: 0,
    popularTone: 'N/A',
    recentProposals: [],
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Load localStorage proposals (both admin and team might have them)
        const savedProposals = JSON.parse(localStorage.getItem('generated_proposals') || '[]');
        const userProposals = savedProposals.filter((p) => p.userEmail === user.email);

        // Compute local stats
        let avgScore = 0;
        let popularTone = 'N/A';
        
        if (userProposals.length > 0) {
          let totalScore = 0;
          let scoreCount = 0;
          const toneCounts = {};

          userProposals.forEach((p) => {
            if (p.retrievedProjects && p.retrievedProjects.length > 0) {
              p.retrievedProjects.forEach((proj) => {
                totalScore += (proj.score || 0);
                scoreCount++;
              });
            }
            toneCounts[p.tone] = (toneCounts[p.tone] || 0) + 1;
          });

          avgScore = scoreCount > 0 ? (totalScore / scoreCount) * 100 : 0;
          
          let maxCount = 0;
          Object.keys(toneCounts).forEach((tone) => {
            if (toneCounts[tone] > maxCount) {
              maxCount = toneCounts[tone];
              popularTone = tone;
            }
          });
        }

        setTeamStats({
          totalProposals: userProposals.length,
          avgScore: Math.round(avgScore),
          popularTone: popularTone.charAt(0).toUpperCase() + popularTone.slice(1),
          recentProposals: userProposals.slice(0, 4),
        });

        // Load admin specific DB data
        if (user.role === 'admin') {
          const [usersRes, batchesRes, aiSettingsRes] = await Promise.all([
            userService.getAllUsers().catch(() => []),
            kbService.getBatches().catch(() => []),
            promptService.getAISettings().catch(() => null),
          ]);

          const totalRecords = batchesRes.reduce((acc, curr) => acc + (curr.total_records || 0), 0);

          setAdminStats({
            totalUsers: usersRes.length,
            activeUsers: usersRes.filter((u) => u.is_active).length,
            totalBatches: batchesRes.length,
            activeBatches: batchesRes.filter((b) => b.is_active).length,
            totalRecords: totalRecords,
            activeProvider: aiSettingsRes?.active_provider || 'groq',
            activeModel: aiSettingsRes?.active_model || 'llama-3.3-70b-versatile',
          });
        }
      } catch (err) {
        console.error('Error fetching dashboard statistics:', err);
        addToast('Failed to load dashboard statistics', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, addToast]);

  if (loading) {
    return (
      <Layout title="Dashboard">
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-dark-card border border-dark-border rounded-2xl animate-pulse"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 h-96 bg-dark-card border border-dark-border rounded-2xl animate-pulse"></div>
            <div className="h-96 bg-dark-card border border-dark-border rounded-2xl animate-pulse"></div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={`${user?.role === 'admin' ? 'Admin' : 'Team'} Dashboard`}>
      
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-brand-purple/20 bg-brand-purple/5 p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="absolute top-0 right-0 w-[20rem] h-[20rem] bg-brand-purple/10 rounded-full blur-[80px] pointer-events-none"></div>
        <div className="space-y-2 relative z-10">
          <h2 className="text-xl font-bold text-white">Welcome back, {user?.username}!</h2>
          <p className="text-sm text-gray-400 max-w-xl">
            You are signed in as an <strong className="text-brand-purple capitalize">{user?.role}</strong>. 
            {user?.role === 'admin' 
              ? ' Manage users, update context sources, configure models, and view system pipelines.'
              : ' Leverage historical projects retrieval to write outstanding client proposals.'
            }
          </p>
        </div>
        
        {user?.role === 'team' ? (
          <Link
            to="/generate-proposal"
            className="glow-btn px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-purple to-brand-pink text-white font-semibold text-sm shadow-lg shadow-brand-purple/20 relative z-10 cursor-pointer shrink-0"
          >
            Create New Proposal
          </Link>
        ) : (
          <Link
            to="/admin/kb"
            className="glow-btn px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-purple to-brand-pink text-white font-semibold text-sm shadow-lg shadow-brand-purple/20 relative z-10 cursor-pointer shrink-0"
          >
            Upload Ingest CSV
          </Link>
        )}
      </div>

      {/* Admin Stat Grid */}
      {user?.role === 'admin' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: Users */}
          <div className="glass-panel rounded-2xl p-6 border border-dark-border/60 hover:border-brand-purple/20 transition-all duration-300">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Registered Users</span>
              <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white">{adminStats.totalUsers}</span>
              <span className="text-xs text-emerald-400 font-semibold">{adminStats.activeUsers} Active</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">Accounts available on system</p>
          </div>

          {/* Card 2: Batches */}
          <div className="glass-panel rounded-2xl p-6 border border-dark-border/60 hover:border-brand-purple/20 transition-all duration-300">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">CSV Batches</span>
              <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                <Database className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white">{adminStats.totalBatches}</span>
              <span className="text-xs text-purple-400 font-semibold">{adminStats.activeBatches} Enabled</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">Historically uploaded files</p>
          </div>

          {/* Card 3: Total Vector Records */}
          <div className="glass-panel rounded-2xl p-6 border border-dark-border/60 hover:border-brand-purple/20 transition-all duration-300">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Knowledge Records</span>
              <div className="p-2 rounded-lg bg-pink-500/10 text-pink-400">
                <Zap className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white">{adminStats.totalRecords}</span>
              <span className="text-xs text-gray-400">Vectors in Qdrant</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">Active historical project rows</p>
          </div>

          {/* Card 4: AI Settings */}
          <div className="glass-panel rounded-2xl p-6 border border-dark-border/60 hover:border-brand-purple/20 transition-all duration-300">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Active LLM Provider</span>
              <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                <Sliders className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex flex-col justify-start">
              <span className="text-lg font-bold text-white uppercase">{adminStats.activeProvider}</span>
              <span className="text-xs text-gray-400 truncate max-w-full font-mono mt-0.5">{adminStats.activeModel}</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">Default prompt completer</p>
          </div>
        </div>
      )}

      {/* Team / Proposal Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Proposal Statistics column (left) */}
        <div className="md:col-span-2 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="glass-panel rounded-2xl p-6 border border-dark-border/60">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Generated proposals</span>
              <div className="flex items-center gap-3 mt-4">
                <div className="p-2 rounded-lg bg-brand-purple/10 text-brand-purple">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="text-3xl font-bold text-white">{teamStats.totalProposals}</span>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6 border border-dark-border/60">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Avg Similarity Score</span>
              <div className="flex items-center gap-3 mt-4">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <span className="text-3xl font-bold text-white">{teamStats.avgScore}%</span>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6 border border-dark-border/60">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Dominant Tone</span>
              <div className="flex items-center gap-3 mt-4">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                  <Sliders className="w-5 h-5" />
                </div>
                <span className="text-xl font-bold text-white truncate max-w-full">{teamStats.popularTone}</span>
              </div>
            </div>
          </div>

          {/* Recent Proposal Activity Log */}
          <div className="glass-panel rounded-2xl border border-dark-border/60 overflow-hidden">
            <div className="p-6 border-b border-dark-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-400" />
                <h3 className="text-sm font-semibold text-white">Your Recent Proposals</h3>
              </div>
              {teamStats.totalProposals > 0 && (
                <Link
                  to={user?.role === 'admin' ? '/admin/activity' : '/proposal-history'}
                  className="text-xs font-semibold text-brand-purple hover:text-purple-400 inline-flex items-center gap-0.5"
                >
                  View All
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
            
            {teamStats.recentProposals.length === 0 ? (
              <div className="p-8 text-center text-gray-500 text-sm">
                No cover letters generated yet. Navigate to the generator page to get started.
              </div>
            ) : (
              <div className="divide-y divide-dark-border/40">
                {teamStats.recentProposals.map((proposal) => (
                  <div key={proposal.id} className="p-5 flex items-center justify-between hover:bg-dark-hover/40 transition-colors">
                    <div className="min-w-0 pr-4">
                      <span className="text-xs text-gray-500 block">
                        {new Date(proposal.timestamp).toLocaleString()}
                      </span>
                      <p className="text-sm font-semibold text-white truncate mt-1 max-w-lg">
                        {proposal.leadText}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-purple/10 border border-brand-purple/20 text-purple-400 font-semibold capitalize">
                          Tone: {proposal.tone}
                        </span>
                        {proposal.retrievedProjects && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-500/10 border border-gray-500/20 text-gray-400 font-semibold">
                            {proposal.retrievedProjects.length} references matched
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <Link
                      to={user?.role === 'admin' ? `/admin/activity` : `/proposal-history`}
                      className="p-2 rounded-lg bg-dark-bg hover:bg-white/5 border border-dark-border text-gray-400 hover:text-white transition-all duration-200"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Config status card */}
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl p-6 border border-dark-border/60 h-full flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-brand-purple" />
                <h3 className="text-sm font-semibold text-white">RAG Pipe Health</h3>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-dark-bg border border-dark-border rounded-xl">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                    <span className="text-xs font-semibold text-white">SentenceTransformer</span>
                  </div>
                  <span className="text-[10px] text-gray-500 uppercase font-semibold">all-MiniLM-L6-v2</span>
                </div>

                <div className="flex items-center justify-between p-3 bg-dark-bg border border-dark-border rounded-xl">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                    <span className="text-xs font-semibold text-white">Qdrant Service</span>
                  </div>
                  <span className="text-[10px] text-gray-500 uppercase font-semibold">Cloud Online</span>
                </div>

                <div className="flex items-center justify-between p-3 bg-dark-bg border border-dark-border rounded-xl">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                    <span className="text-xs font-semibold text-white">MongoDB Status</span>
                  </div>
                  <span className="text-[10px] text-gray-500 uppercase font-semibold">Connected</span>
                </div>
              </div>
            </div>

            <div className="mt-8 border-t border-dark-border/40 pt-6">
              <div className="flex items-center gap-2 p-3 bg-brand-purple/5 border border-brand-purple/10 rounded-xl">
                <ShieldCheck className="w-4 h-4 text-brand-purple" />
                <span className="text-[10px] text-purple-300 font-semibold tracking-wide uppercase">
                  Role: {user.role} Access active
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>

    </Layout>
  );
};

export default Dashboard;
