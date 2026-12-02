import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ai_usage_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token on unauthorized if not on login
      if (!window.location.pathname.includes('login')) {
        localStorage.removeItem('ai_usage_token');
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data),
  getUserStats: () => api.get('/auth/user-stats'),
};

export const adminAPI = {
  listUsers: () => api.get('/admin/users'),
  createUser: (data) => api.post('/admin/users', data),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getSystemStats: () => api.get('/admin/system-stats'),
};

export const dashboardAPI = {
  getSummary: () => api.get('/dashboard/summary'),
  getUsageChart: (days = 30, groupBy = 'day', providerId = null) => {
    const params = { days, group_by: groupBy };
    if (providerId) params.provider_id = providerId;
    return api.get('/dashboard/usage-chart', { params });
  },
  getCostChart: (days = 30) => api.get('/dashboard/cost-chart', { params: { days } }),
};

export const providersAPI = {
  list: () => api.get('/providers'),
  create: (data) => api.post('/providers', data),
  update: (id, data) => api.put(`/providers/${id}`, data),
  getUsage: (id) => api.get(`/providers/${id}/usage`),
};

export const analyticsAPI = {
  getTokens: (filters = {}) => api.get('/analytics/tokens', { params: filters }),
  getDaily: (days = 30, providerId = null) => {
    const params = { days };
    if (providerId) params.provider_id = providerId;
    return api.get('/analytics/daily', { params });
  },
  getMonthly: (months = 12) => api.get('/analytics/monthly', { params: { months } }),
  getBreakdown: (dimension = 'provider') => api.get('/analytics/breakdown', { params: { dimension } }),
};

export const costAPI = {
  getSummary: (days = 30) => api.get('/cost/summary', { params: { days } }),
  getByProvider: (days = 30) => api.get('/cost/provider', { params: { days } }),
  getByModel: (days = 30) => api.get('/cost/model', { params: { days } }),
  estimate: (payload) => api.post('/cost/estimate', null, { params: payload }),
};

export const comparisonAPI = {
  getComparison: (providers = null) => {
    const params = providers ? { providers } : {};
    return api.get('/comparison', { params });
  },
};

export const projectsAPI = {
  list: () => api.get('/projects'),
  create: (data) => api.post('/projects', data),
  getAnalytics: (id) => api.get(`/projects/${id}/analytics`),
};

export const sessionsAPI = {
  list: (params = {}) => api.get('/sessions', { params }),
  create: (data) => api.post('/sessions', data),
  getDetail: (id) => api.get(`/sessions/${id}`),
};

export const importAPI = {
  importCSV: (formData) => api.post('/import/csv', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  importJSON: (formData) => api.post('/import/json', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  manualUsage: (data) => api.post('/import/manual', data),
  scanLogs: (formData) => api.post('/import/scan-logs', formData),
  getHistory: () => api.get('/import/history'),
};

export const reportsAPI = {
  getMonthly: (year, month) => api.get('/reports/monthly', { params: { year, month } }),
  getExportUrl: (format = 'csv', days = 30) => `/api/reports/export?format=${format}&days=${days}`,
};

export const alertsAPI = {
  listAlerts: (status) => api.get('/alerts', { params: status ? { status_filter: status } : {} }),
  markRead: (id) => api.put(`/alerts/${id}/read`),
  dismiss: (id) => api.delete(`/alerts/${id}`),
  listBudgets: () => api.get('/budgets'),
  createBudget: (data) => api.post('/budgets', data),
  deleteBudget: (id) => api.delete(`/budgets/${id}`),
};

export const pricingAPI = {
  list: () => api.get('/pricing'),
  createOrUpdate: (data) => api.post('/pricing', data),
};

export default api;
