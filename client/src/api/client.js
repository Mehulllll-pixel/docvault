import axios from 'axios';

// All requests go to /api, and Vite forwards them to the backend
const api = axios.create({ baseURL: '/api' });

// Attach the login token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turn any API error into one readable message
export function getErrorMessage(err) {
  const data = err.response?.data;
  if (data?.details) return Object.values(data.details).join(', ');
  return data?.message || err.message || 'Something went wrong';
}

export default api;