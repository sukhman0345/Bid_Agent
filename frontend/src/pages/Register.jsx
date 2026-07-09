import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Sparkles, User, Mail, Lock, UserPlus, ArrowLeft } from 'lucide-react';

const Register = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('team'); // default role is 'team'
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signup } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const executeSignup = async (code) => {
    setIsSubmitting(true);
    try {
      await signup(username, email, password, confirmPassword, role, code);
      addToast('Account created successfully! Please log in.', 'success');
      setShowCodeModal(false);
      navigate('/login');
    } catch (err) {
      const errorMsg = err.response?.data?.detail || err.message || 'Registration failed';
      addToast(errorMsg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !email || !password || !confirmPassword) {
      addToast('Please fill in all fields', 'warning');
      return;
    }

    if (password !== confirmPassword) {
      addToast('Passwords do not match', 'error');
      return;
    }

    if (password.length < 6) {
      addToast('Password must be at least 6 characters long', 'warning');
      return;
    }

    if (role === 'admin') {
      setShowCodeModal(true);
    } else {
      await executeSignup(null);
    }
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!adminCode) {
      addToast('Please enter the registration code', 'warning');
      return;
    }
    await executeSignup(adminCode);
  };

  return (
    <div className="min-h-screen w-screen bg-dark-bg flex items-center justify-center relative overflow-hidden bg-grid-pattern px-4">
      {/* Background Gradient Blobs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[35rem] h-[35rem] bg-brand-purple/10 rounded-full blur-[120px] pointer-events-none animate-pulse-slow"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-[30rem] h-[30rem] bg-brand-pink/10 rounded-full blur-[100px] pointer-events-none animate-pulse-slow"></div>

      {/* Card Wrapper */}
      <div className="w-full max-w-md rounded-2xl glass-panel shadow-2xl border border-dark-border/60 p-8 relative z-10 hover:border-brand-purple/20 transition-all duration-300">
        
        {/* Branding header */}
        <div className="flex flex-col items-center mb-6">
          <div className="p-3 rounded-2xl bg-gradient-to-tr from-brand-purple to-brand-pink text-white shadow-lg shadow-brand-purple/20 mb-4">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white m-0">Create your account</h2>
          <p className="text-sm text-gray-400 mt-2 text-center">
            Sign up to start building tailored AI bid cover letters
          </p>
        </div>

        {/* Signup Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
              Username
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="johndoe"
                className="w-full pl-10 pr-4 py-2 bg-dark-bg border border-dark-border hover:border-gray-700 focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white placeholder-gray-500 transition-all duration-300"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2 bg-dark-bg border border-dark-border hover:border-gray-700 focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white placeholder-gray-500 transition-all duration-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2 bg-dark-bg border border-dark-border hover:border-gray-700 focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white placeholder-gray-500 transition-all duration-300"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                Confirm
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2 bg-dark-bg border border-dark-border hover:border-gray-700 focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white placeholder-gray-500 transition-all duration-300"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
              Account Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 bg-dark-bg border border-dark-border hover:border-gray-700 focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all duration-300"
            >
              <option value="team">Team Member (Proposals Only)</option>
              <option value="admin">Administrator (Full Access)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full glow-btn flex items-center justify-center gap-2 py-2.5 mt-2 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-brand-purple to-brand-pink hover:opacity-90 disabled:opacity-50 transition-all duration-300 shadow-lg shadow-brand-purple/20 cursor-pointer"
          >
            {isSubmitting ? (
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                Create Account
              </>
            )}
          </button>
        </form>

        {/* Redirect button to login */}
        <div className="mt-6 text-center border-t border-dark-border/40 pt-4">
          <Link
            to="/login"
            className="text-gray-400 hover:text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Sign In
          </Link>
        </div>
      </div>

      {/* Admin Registration Code Modal */}
      {showCodeModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-[fade-in_0.2s_ease-out]">
          <div className="w-full max-w-sm rounded-2xl border border-dark-border bg-dark-card p-6 shadow-2xl space-y-4 relative">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="p-3 rounded-2xl bg-brand-purple/10 text-brand-purple border border-brand-purple/20">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Admin Verification</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Please enter the Admin Registration Verification Code configured on the server.
              </p>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <input
                  type="password"
                  required
                  placeholder="Verification Code"
                  value={adminCode}
                  onChange={(e) => setAdminCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-center text-white placeholder-gray-600 transition-all font-mono"
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowCodeModal(false); setAdminCode(''); }}
                  className="w-1/2 py-2.5 text-xs font-semibold text-gray-400 hover:text-white rounded-lg border border-dark-border bg-transparent hover:bg-white/5 transition-all"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-1/2 py-2.5 text-xs font-semibold text-white rounded-lg bg-gradient-to-r from-brand-purple to-brand-pink hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer flex items-center justify-center"
                >
                  {isSubmitting ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  ) : (
                    'Verify & Register'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Register;
