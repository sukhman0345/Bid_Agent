import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';

// Protected Route Wrappers
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import UserManagement from './pages/UserManagement';
import KBManagement from './pages/KBManagement';
import BatchManagement from './pages/BatchManagement';
import PromptEngine from './pages/PromptEngine';
import AISettings from './pages/AISettings';
import AIActivity from './pages/AIActivity';
import SettingsPage from './pages/Settings';
import Profile from './pages/Profile';
import GenerateProposal from './pages/GenerateProposal';
import ProposalHistory from './pages/ProposalHistory';

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Authenticated-Redirect Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />

              {/* Protected Workspace Area */}
              <Route element={<ProtectedRoute />}>
                
                {/* Dashboard & Profile (Admin and Team) */}
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<Profile />} />

                {/* Team proposal generation workflow (Both Team and Admin allowed for testing) */}
                <Route element={<RoleRoute allowedRoles={['team', 'admin']} />}>
                  <Route path="/generate-proposal" element={<GenerateProposal />} />
                  <Route path="/proposal-history" element={<ProposalHistory />} />
                </Route>

                {/* Admin Management Panel */}
                <Route element={<RoleRoute allowedRoles={['admin']} />}>
                  <Route path="/admin/users" element={<UserManagement />} />
                  <Route path="/admin/kb" element={<KBManagement />} />
                  <Route path="/admin/batches" element={<BatchManagement />} />
                  <Route path="/admin/prompts" element={<PromptEngine />} />
                  <Route path="/admin/ai-config" element={<AISettings />} />
                  <Route path="/admin/activity" element={<AIActivity />} />
                  <Route path="/admin/settings" element={<SettingsPage />} />
                </Route>
                
              </Route>

              {/* Default fallbacks */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
