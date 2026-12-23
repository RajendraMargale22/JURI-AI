import axios from 'axios';

const base = (process.env.REACT_APP_API_URL || '').trim().replace(/\/+$/, '');
export const apiBaseUrl = base.endsWith('/api') ? base : base + '/api';

export const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  allowAbsoluteUrls: false
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Only the readiness guard returns this header, before credentials are processed.
api.interceptors.response.use(undefined, async error => {
  const config = error.config;
  if (error.response?.status === 503 && error.response.headers['retry-after'] === '5' &&
      ['/auth/settings', '/auth/profile', '/auth/login'].includes(config?.url) && !config.retriedStartup) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    config.retriedStartup = true;
    return api.request(config);
  }
  throw error;
});
