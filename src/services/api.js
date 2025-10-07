import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Include cookies in requests
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Track if we're currently refreshing to prevent multiple simultaneous refresh attempts
let isRefreshing = false;
let isLoggingOut = false; // Flag to prevent refresh during logout
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  
  failedQueue = [];
};

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry && !isLoggingOut) {
      if (isRefreshing) {
        // If we're already refreshing, queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => {
          return api(originalRequest);
        }).catch(err => {
          return Promise.reject(err);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Try to refresh token
        await refreshToken();
        processQueue(null);
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, clear token and redirect
        processQueue(refreshError, null);
        localStorage.removeItem('auth_token');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: async (userData) => {
    const response = await api.post('/auth/login', {
      email: userData.email,
      password: userData.password,
      remember: userData.remember || false,
    });
    
    if (response.data.success && response.data.data.token) {
      localStorage.setItem('auth_token', response.data.data.token);
    }
    
    return response.data;
  },

  register: async (userData) => {
    const response = await api.post('/auth/register', {
      email: userData.email,
      username: userData.username,
      password: userData.password,
    });
    
    if (response.data.success && response.data.data.token) {
      localStorage.setItem('auth_token', response.data.data.token);
    }
    
    return response.data;
  },

  logout: async () => {
    // Set logout flag to prevent token refresh during logout
    isLoggingOut = true;
    
    try {
      // Call backend logout endpoint to clear server-side cookie
      await api.post('/auth/logout');
    } catch (error) {
      // Continue with local cleanup even if backend fails
      console.warn('Backend logout failed:', error);
    }
    
    // Always clear local storage
    localStorage.removeItem('auth_token');
    
    // Reset logout flag after a short delay to allow cleanup
    setTimeout(() => {
      isLoggingOut = false;
    }, 1000);
  },

  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  refreshToken: async () => {
    const response = await api.post('/auth/refresh');
    if (response.data.success && response.data.data.token) {
      localStorage.setItem('auth_token', response.data.data.token);
    }
    return response.data;
  },
};

// Health API
export const healthAPI = {
  checkHealth: async () => {
    const response = await axios.get(`${API_BASE_URL}/health`);
    return response.data;
  },
};

// Storage API
export const storageAPI = {
  // Bucket operations
  listBuckets: async () => {
    const response = await api.get('/buckets');
    return response.data;
  },

  createBucket: async (name) => {
    const response = await api.post('/buckets', { name });
    return response.data;
  },

  getBucket: async (bucketName) => {
    const response = await api.get(`/buckets/${bucketName}`);
    return response.data;
  },

  deleteBucket: async (bucketName) => {
    const response = await api.delete(`/buckets/${bucketName}`);
    return response.data;
  },

  // Object operations
  listObjects: async (bucketName, params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const url = `/buckets/${bucketName}/objects${queryParams ? `?${queryParams}` : ''}`;
    const response = await api.get(url);
    return response.data;
  },

  getObject: async (bucketName, objectKey) => {
    const response = await api.get(`/buckets/${encodeURIComponent(bucketName)}/objects/${encodeURIComponent(objectKey)}`, {
      responseType: 'blob',
    });
    return response.data;
  },

  putObject: async (bucketName, objectKey, file) => {
    const response = await api.put(`/buckets/${encodeURIComponent(bucketName)}/objects/${encodeURIComponent(objectKey)}`, file, {
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
      },
    });
    return response.data;
  },

  deleteObject: async (bucketName, objectKey) => {
    const response = await api.delete(`/buckets/${encodeURIComponent(bucketName)}/objects/${encodeURIComponent(objectKey)}`);
    return response.data;
  },

  getObjectDetails: async (bucketName, objectKey) => {
    const response = await api.get(`/buckets/${encodeURIComponent(bucketName)}/objects/${encodeURIComponent(objectKey)}/details`);
    return response.data;
  },

  getObjectPreview: async (bucketName, objectKey) => {
    const response = await api.get(`/buckets/${encodeURIComponent(bucketName)}/objects/${encodeURIComponent(objectKey)}/preview`, {
      responseType: 'blob',
    });
    return response.data;
  },

  getObjectVersions: async (bucketName, objectKey) => {
    const response = await api.get(`/buckets/${encodeURIComponent(bucketName)}/objects/${encodeURIComponent(objectKey)}/versions`);
    return response.data;
  },

  createSignedURL: async (bucketName, objectKey, options = {}) => {
    const response = await api.post(`/buckets/${encodeURIComponent(bucketName)}/objects/${encodeURIComponent(objectKey)}/share`, options);
    return response.data;
  },

  downloadObject: async (bucketName, objectKey, onProgress) => {
    const response = await api.get(`/buckets/${encodeURIComponent(bucketName)}/objects/${encodeURIComponent(objectKey)}`, {
      responseType: 'blob',
      onDownloadProgress: onProgress,
    });
    return response.data;
  },

  downloadFromSignedURL: async (signedURL, onProgress) => {
    const response = await axios.get(signedURL, {
      responseType: 'blob',
      onDownloadProgress: onProgress,
    });
    return response.data;
  },

  // Versioning operations
  getObjectVersions: async (bucketName, objectKey) => {
    const response = await api.get(`/buckets/${encodeURIComponent(bucketName)}/objects/${encodeURIComponent(objectKey)}/versions`);
    return response.data;
  },

  restoreObjectVersion: async (bucketName, objectKey, versionId) => {
    const response = await api.post(`/buckets/${encodeURIComponent(bucketName)}/objects/${encodeURIComponent(objectKey)}/versions/${versionId}/restore`);
    return response.data;
  },

  deleteObjectVersion: async (bucketName, objectKey, versionId) => {
    const response = await api.delete(`/buckets/${encodeURIComponent(bucketName)}/objects/${encodeURIComponent(objectKey)}/versions/${versionId}`);
    return response.data;
  },

  downloadObjectVersion: async (bucketName, objectKey, versionId) => {
    const response = await api.get(`/buckets/${encodeURIComponent(bucketName)}/objects/${encodeURIComponent(objectKey)}/versions/${versionId}`, {
      responseType: 'blob',
    });
    
    // Create download link
    const url = window.URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${objectKey.split('/').pop()}_v${versionId}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    
    return response.data;
  },

  // Search operations
  searchObjects: async (query, filters = []) => {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (filters.length > 0) params.append('filters', filters.join(','));
    
    const response = await api.get(`/search/objects?${params.toString()}`);
    return response.data;
  },
};

// Demo API
export const demoAPI = {
  listBuckets: async () => {
    const response = await axios.get(`${API_BASE_URL}/demo/buckets`);
    return response.data;
  },

  listObjects: async (bucketName, params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const url = `/demo/buckets/${bucketName}/objects${queryParams ? `?${queryParams}` : ''}`;
    const response = await axios.get(`${API_BASE_URL}${url}`);
    return response.data;
  },

  getObject: async (bucketName, objectKey) => {
    const response = await axios.get(`${API_BASE_URL}/demo/buckets/${bucketName}/objects/${objectKey}`, {
      responseType: 'text',
    });
    return response.data;
  },
};

// Helper function for refresh token
const refreshToken = async () => {
  return authAPI.refreshToken();
};

export default api;