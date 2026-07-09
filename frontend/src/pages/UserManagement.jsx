import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import userService from '../services/userService';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';
import { 
  Users, 
  UserX, 
  Check, 
  Trash2, 
  Edit3, 
  ShieldAlert, 
  Search, 
  RefreshCw,
  X
} from 'lucide-react';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { current_user } = useAuth(); // current logged-in user
  const { addToast } = useToast();

  // Edit modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editUsername, setEditUsername] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState('team');
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await userService.getAllUsers();
      setUsers(data);
      setFilteredUsers(data);
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to load users list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Filter users based on search
  useEffect(() => {
    const results = users.filter(u => 
      u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.role.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredUsers(results);
  }, [searchTerm, users]);

  // Activate user
  const handleActivate = async (userId) => {
    try {
      await userService.activateUser(userId);
      addToast('User activated successfully', 'success');
      // Refresh list
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_active: true } : u));
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to activate user', 'error');
    }
  };

  // Deactivate user
  const handleDeactivate = async (userId) => {
    try {
      await userService.deactivateUser(userId);
      addToast('User deactivated successfully', 'success');
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_active: false } : u));
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to deactivate user', 'error');
    }
  };

  // Delete user
  const handleDelete = async (userId) => {
    if (!window.confirm('Are you sure you want to permanently delete this user?')) return;
    try {
      await userService.deleteUser(userId);
      addToast('User deleted successfully', 'success');
      setUsers(prev => prev.filter(u => u.id !== userId));
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to delete user', 'error');
    }
  };

  // Open edit modal
  const openEditModal = (userObj) => {
    setSelectedUser(userObj);
    setEditUsername(userObj.username);
    setEditEmail(userObj.email);
    setEditRole(userObj.role);
    setIsEditModalOpen(true);
  };

  // Submit edits
  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!editUsername || !editEmail) {
      addToast('Username and Email are required', 'warning');
      return;
    }

    setIsUpdating(true);
    try {
      const updated = await userService.updateUser(selectedUser.id, {
        username: editUsername,
        email: editEmail,
        role: editRole
      });
      addToast('User updated successfully', 'success');
      setUsers(prev => prev.map(u => u.id === selectedUser.id ? { ...u, ...updated } : u));
      setIsEditModalOpen(false);
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to update user details', 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Layout title="User Management">
      
      {/* Action Header bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search users by name, email, or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-dark-card border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white placeholder-gray-500 transition-all duration-300"
          />
        </div>

        <button
          onClick={fetchUsers}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dark-border bg-dark-card hover:bg-dark-hover text-sm font-semibold text-gray-300 hover:text-white transition-all cursor-pointer shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh List
        </button>
      </div>

      {/* Users Table */}
      <div className="glass-panel border border-dark-border/60 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="py-24 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-purple border-t-transparent mx-auto"></div>
            <p className="text-sm text-gray-500 mt-4">Loading user directory...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-24 text-center">
            <UserX className="w-12 h-12 text-gray-600 mx-auto" />
            <p className="text-sm text-gray-400 mt-4">No users found matching query</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-dark-border bg-dark-card/30">
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">User Info</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Email Address</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">System Role</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Account Status</th>
                  <th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/40">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-dark-hover/10 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-brand-purple/10 border border-brand-purple/20 flex items-center justify-center text-brand-purple text-xs font-bold uppercase">
                          {u.username.substring(0, 2)}
                        </div>
                        <span className="text-sm font-semibold text-white">{u.username}</span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-gray-400">{u.email}</td>
                    <td className="p-4">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider border ${
                        u.role === 'admin' 
                          ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' 
                          : 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        u.is_active ? 'text-emerald-400' : 'text-rose-400'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Toggle Activate/Deactivate */}
                        {u.is_active ? (
                          <button
                            onClick={() => handleDeactivate(u.id)}
                            className="p-1.5 rounded hover:bg-rose-500/10 text-gray-500 hover:text-rose-400 border border-transparent hover:border-rose-500/20 transition-all"
                            title="Deactivate Account"
                          >
                            <UserX className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleActivate(u.id)}
                            className="p-1.5 rounded hover:bg-emerald-500/10 text-gray-500 hover:text-emerald-400 border border-transparent hover:border-emerald-500/20 transition-all"
                            title="Activate Account"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}

                        {/* Edit Action */}
                        <button
                          onClick={() => openEditModal(u)}
                          className="p-1.5 rounded hover:bg-white/5 text-gray-500 hover:text-white border border-transparent hover:border-dark-border transition-all"
                          title="Edit User Details"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {/* Delete Action */}
                        <button
                          onClick={() => handleDelete(u.id)}
                          className="p-1.5 rounded hover:bg-rose-500/10 text-gray-500 hover:text-rose-400 border border-transparent hover:border-rose-500/20 transition-all"
                          title="Permanently Delete User"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit User Modal Dialog */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-[fade-in_0.2s_ease-out]">
          <div className="w-full max-w-md rounded-2xl border border-dark-border bg-dark-card p-6 shadow-2xl space-y-6 relative">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-dark-border/40 pb-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-brand-purple" />
                <h3 className="text-base font-bold text-white">Edit User Settings</h3>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleUpdateUser} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="w-full px-3 py-2 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                  Assign User Role
                </label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full px-3 py-2 bg-dark-bg border border-dark-border focus:border-brand-purple focus:outline-none rounded-xl text-sm text-white transition-all"
                >
                  <option value="team">Team Member</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-dark-border/40">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white rounded-lg border border-dark-border bg-transparent hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-4 py-2 text-xs font-semibold text-white rounded-lg bg-gradient-to-r from-brand-purple to-brand-pink hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {isUpdating ? 'Saving...' : 'Apply Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </Layout>
  );
};

export default UserManagement;
