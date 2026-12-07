import axios from 'axios';
import toast from 'react-hot-toast';

const DEFAULT_LOCAL_API_URL = 'http://localhost:5003/api';
const DEFAULT_PROD_API_URL = 'https://collegeerp.thedigicoders.com/api';

export const getApiBaseUrl = () => {
  const envUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';
  const isEnvLocal = envUrl.includes('localhost') || envUrl.includes('127.0.0.1');

  if (isLocalHost) {
    return envUrl || DEFAULT_LOCAL_API_URL;
  }
  return envUrl && !isEnvLocal ? envUrl : DEFAULT_PROD_API_URL;
};

const axiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
});

export const getAssetUrl = (path) => {
  if (!path) return '';
  const base = getApiBaseUrl().replace(/\/api\/?$/, '');
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:') || path.startsWith('blob:')) {
    if ((path.includes('localhost:') || path.includes('127.0.0.1:')) && path.includes('/uploads/')) {
      return `${base}${path.substring(path.indexOf('/uploads/'))}`;
    }
    return path;
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
};

// Request interceptor to add token to headers
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle 401 errors (invalid/expired token)
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token is invalid or expired
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_info');
      
      // Only redirect if not already on login page
      if (window.location.pathname !== '/login') {
        toast.error('Session expired. Please login again.');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
