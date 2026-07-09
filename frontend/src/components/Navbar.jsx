import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';

const Navbar = ({ title }) => {
  const { user } = useAuth();
  const [dbHealthy, setDbHealthy] = useState(true);

  useEffect(() => {
    // Quick health check on mount
    const checkHealth = async () => {
      try {
        await api.get('/');
        setDbHealthy(true);
      } catch (err) {
        setDbHealthy(false);
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="h-16 px-8 border-b border-dark-border bg-dark-card/50 backdrop-blur-md flex items-center justify-between sticky top-0 z-30">
      {/* Title / Breadcrumbs */}
      <div>
        <h1 className="text-sm font-semibold text-white tracking-wide uppercase m-0 leading-none">
          {title || 'Dashboard'}
        </h1>
      </div>

      {/* Right Side Controls */}
      <div className="flex items-center gap-6">
        {/* API / System Status Indicator */}
        <div className="flex items-center gap-2">
          {dbHealthy ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/5 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-3 h-3 animate-pulse" />
              API Connect: Active
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/5 border border-rose-500/20 text-rose-400 text-xs font-semibold">
              <AlertCircle className="w-3 h-3 animate-bounce" />
              API Connect: Offline
            </div>
          )}
        </div>

        {/* User Role Badge */}
        <div className="flex items-center gap-2 border-l border-dark-border pl-6">
          <div className="flex flex-col text-right">
            <span className="text-xs font-semibold text-white leading-3">
              {user?.username}
            </span>
            <span className="text-[10px] text-gray-500 capitalize mt-0.5">
              {user?.email}
            </span>
          </div>
          <div className="p-1 rounded bg-brand-purple/10 border border-brand-purple/20 text-brand-purple">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
