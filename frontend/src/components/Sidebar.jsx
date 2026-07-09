import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import {
  LayoutDashboard,
  Users,
  UploadCloud,
  Layers,
  Cpu,
  Sliders,
  Activity,
  Settings,
  User,
  FileSpreadsheet,
  History,
  LogOut,
  Sparkles,
  Sun,
  Moon
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const adminLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'User Management', path: '/admin/users', icon: Users },
    { name: 'Knowledge Base Ingest', path: '/admin/kb', icon: UploadCloud },
    { name: 'Batch Management', path: '/admin/batches', icon: Layers },
    { name: 'Prompt Engine', path: '/admin/prompts', icon: Cpu },
    { name: 'AI Provider Config', path: '/admin/ai-config', icon: Sliders },
    { name: 'AI Activity', path: '/admin/activity', icon: Activity },
    { name: 'Settings', path: '/admin/settings', icon: Settings },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  const teamLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Generate Proposal', path: '/generate-proposal', icon: FileSpreadsheet },
    { name: 'Proposal History', path: '/proposal-history', icon: History },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  const links = user?.role === 'admin' ? adminLinks : teamLinks;

  return (
    <aside className="w-64 border-r border-dark-border bg-dark-card flex flex-col h-screen sticky top-0 shrink-0">
      {/* Brand Header */}
      <div className="h-16 px-6 border-b border-dark-border flex items-center gap-2.5">
        <div className="p-1.5 rounded-lg bg-gradient-to-tr from-brand-purple to-brand-pink text-white">
          <Sparkles className="w-5 h-5" />
        </div>
        <span className="font-semibold text-lg bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
          BidAgent AI
        </span>
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-purple/10 border border-brand-purple/20 text-purple-400 font-medium ml-auto uppercase tracking-wide">
          v1.0
        </span>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 overflow-y-auto space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.name}
            to={link.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-brand-purple/10 border border-brand-purple/20 text-white shadow-[0_0_15px_-3px_rgba(139,92,246,0.1)]'
                  : 'text-gray-400 hover:text-white hover:bg-dark-hover border border-transparent'
              }`
            }
          >
            <link.icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{link.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer Profile & Controls */}
      <div className="p-4 border-t border-dark-border space-y-4">
        {/* Toggle Theme / Profile Quick Info */}
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-brand-purple/20 border border-brand-purple/30 flex items-center justify-center text-white text-xs font-semibold uppercase">
              {user?.username?.substring(0, 2) || 'US'}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-white truncate max-w-[100px]">
                {user?.username}
              </span>
              <span className="text-[10px] text-gray-500 capitalize">{user?.role}</span>
            </div>
          </div>
          
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-lg border border-dark-border text-gray-400 hover:text-white hover:bg-dark-hover transition-colors"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Logout Button */}
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-rose-400 hover:text-white bg-rose-500/5 hover:bg-rose-500 border border-rose-500/20 hover:border-rose-500 rounded-lg transition-all duration-300"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
