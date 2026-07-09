import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { 
  User, 
  Mail, 
  ShieldCheck, 
  Calendar,
  Lock,
  FileText,
  Activity,
  AlertCircle
} from 'lucide-react';

const Profile = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [proposalsCount, setProposalsCount] = useState(0);

  useEffect(() => {
    try {
      const savedProposals = JSON.parse(localStorage.getItem('generated_proposals') || '[]');
      const userProposals = savedProposals.filter((p) => p.userEmail === user?.email);
      setProposalsCount(userProposals.length);
    } catch (err) {
      console.error(err);
    }
  }, [user]);

  return (
    <Layout title="User Profile">
      
      <div className="max-w-3xl mx-auto space-y-6">
        
        {/* Profile Card */}
        <div className="glass-panel border border-dark-border/60 rounded-3xl p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-[15rem] h-[15rem] bg-brand-purple/10 rounded-full blur-[70px] pointer-events-none"></div>
          
          <div className="flex flex-col sm:flex-row items-center gap-6 relative z-10">
            {/* Avatar */}
            <div className="w-24 h-24 rounded-full bg-brand-purple/15 border-2 border-brand-purple/30 flex items-center justify-center text-brand-purple text-3xl font-extrabold uppercase shadow-lg shadow-brand-purple/10">
              {user?.username?.substring(0, 2) || 'US'}
            </div>

            {/* Info */}
            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-center sm:justify-start">
                <h2 className="text-2xl font-bold text-white leading-none">{user?.username}</h2>
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider border self-center ${
                  user?.role === 'admin' 
                    ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' 
                    : 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                }`}>
                  {user?.role}
                </span>
              </div>
              <p className="text-sm text-gray-400 font-mono leading-none">{user?.email}</p>
              <div className="flex items-center gap-4 text-xs text-gray-500 justify-center sm:justify-start pt-1.5">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Account Active
                </span>
                <span className="w-1 h-1 rounded-full bg-gray-600"></span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Standard Login
                </span>
              </div>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-4 mt-8 pt-8 border-t border-dark-border/40 relative z-10">
            <div className="bg-dark-bg/60 border border-dark-border/80 p-4 rounded-2xl flex items-center gap-4">
              <div className="p-3 rounded-xl bg-brand-purple/10 text-brand-purple">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-gray-500 block">Proposals Created</span>
                <span className="text-xl font-bold text-white block mt-0.5">{proposalsCount} generated</span>
              </div>
            </div>

            <div className="bg-dark-bg/60 border border-dark-border/80 p-4 rounded-2xl flex items-center gap-4">
              <div className="p-3 rounded-xl bg-pink-500/10 text-pink-400">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-gray-500 block">Role Clearance</span>
                <span className="text-xl font-bold text-white block mt-0.5 capitalize">{user?.role} access</span>
              </div>
            </div>
          </div>
        </div>

        {/* Security Warning */}
        <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl flex gap-3 text-xs leading-normal">
          <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-gray-300 space-y-1">
            <strong className="text-white">Security & Permissions Notice</strong>
            <p>
              Your account details are maintained in MongoDB. To request a username, email, or role elevation change, please contact your systems administrator who can modify your record from the Admin User Management panel.
            </p>
          </div>
        </div>

      </div>

    </Layout>
  );
};

export default Profile;
