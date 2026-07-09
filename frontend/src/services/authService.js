import api from './api';

const authService = {
  login: async (email, password) => {
    const response = await api.post('/signin', { email, password });
    return response.data; // { access_token, refresh_token, token_type, role }
  },

  register: async (username, email, password, confirmPassword, role = 'team', adminRegistrationCode = null) => {
    const payload = {
      username,
      email,
      password,
      confirm_password: confirmPassword,
      role,
    };
    if (role === 'admin' && adminRegistrationCode) {
      payload.admin_registration_code = adminRegistrationCode;
    }
    const response = await api.post('/signup', payload);
    return response.data;
  },

  forgotPassword: async (email) => {
    const response = await api.post('/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (token, password, confirmPassword) => {
    const response = await api.post('/reset-password', {
      token,
      password,
      confirm_password: confirmPassword,
    });
    return response.data;
  },

  getCurrentUser: async () => {
    const response = await api.get('/me');
    return response.data; // { id, username, email, role, is_admin, is_active }
  },

  testAdminOnly: async () => {
    const response = await api.get('/admin-only');
    return response.data;
  },

  testTeamOnly: async () => {
    const response = await api.get('/team-only');
    return response.data;
  },
};

export default authService;
