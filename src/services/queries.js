import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authAPI, healthAPI, storageAPI, demoAPI } from './api';
import toast from 'react-hot-toast';

// Query Keys
export const queryKeys = {
  health: ['health'],
  user: ['user'],
  buckets: ['buckets'],
  bucket: (name) => ['bucket', name],
  objects: (bucketName, params) => ['objects', bucketName, params],
  object: (bucketName, key) => ['object', bucketName, key],
  demo: {
    buckets: ['demo', 'buckets'],
    objects: (bucketName, params) => ['demo', 'objects', bucketName, params],
    object: (bucketName, key) => ['demo', 'object', bucketName, key],
  },
};

// Health Hooks
export const useHealth = () => {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: healthAPI.checkHealth,
    staleTime: 30000, // 30 seconds
  });
};

// Auth Hooks
export const useLogin = () => {
  return useMutation({
    mutationFn: authAPI.login,
    onSuccess: (data) => {
      if (data.success && data.data.token) {
        localStorage.setItem('auth_token', data.data.token);
        toast.success('Login successful!');
      }
    },
    onError: (error) => {
      const message = error.response?.data?.error || 'Login failed';
      toast.error(message);
    },
  });
};

export const useRegister = () => {
  return useMutation({
    mutationFn: authAPI.register,
    onSuccess: (data) => {
      if (data.success && data.data.token) {
        localStorage.setItem('auth_token', data.data.token);
        toast.success('Registration successful!');
      }
    },
    onError: (error) => {
      const message = error.response?.data?.error || 'Registration failed';
      toast.error(message);
    },
  });
};

export const useCurrentUser = () => {
  return useQuery({
    queryKey: queryKeys.user,
    queryFn: authAPI.getCurrentUser,
    retry: false,
    staleTime: 300000, // 5 minutes
  });
};

// Bucket Hooks
export const useBuckets = () => {
  return useQuery({
    queryKey: queryKeys.buckets,
    queryFn: storageAPI.listBuckets,
    staleTime: 30000, // 30 seconds
  });
};

export const useCreateBucket = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: storageAPI.createBucket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.buckets });
      toast.success('Bucket created successfully!');
    },
    onError: (error) => {
      const message = error.response?.data?.error || 'Failed to create bucket';
      toast.error(message);
    },
  });
};

export const useDeleteBucket = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: storageAPI.deleteBucket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.buckets });
      toast.success('Bucket deleted successfully!');
    },
    onError: (error) => {
      const message = error.response?.data?.error || 'Failed to delete bucket';
      toast.error(message);
    },
  });
};

export const useObjects = (bucketName, params = {}) => {
  return useQuery({
    queryKey: queryKeys.objects(bucketName, params),
    queryFn: () => storageAPI.listObjects(bucketName, params),
    enabled: !!bucketName,
    staleTime: 30000, // 30 seconds
  });
};

export const useUploadObject = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ bucketName, objectKey, file }) => storageAPI.putObject(bucketName, objectKey, file),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: queryKeys.objects(variables.bucketName) 
      });
      toast.success('File uploaded successfully!');
    },
    onError: (error) => {
      const message = error.response?.data?.error || 'Failed to upload file';
      toast.error(message);
    },
  });
};

export const useDeleteObject = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ bucketName, objectKey }) => storageAPI.deleteObject(bucketName, objectKey),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: queryKeys.objects(variables.bucketName) 
      });
      toast.success('Object deleted successfully!');
    },
    onError: (error) => {
      const message = error.response?.data?.error || 'Failed to delete object';
      toast.error(message);
    },
  });
};

export const useObjectDetails = (bucketName, objectKey) => {
  return useQuery({
    queryKey: queryKeys.object(bucketName, objectKey),
    queryFn: () => storageAPI.getObjectDetails(bucketName, objectKey),
    enabled: !!bucketName && !!objectKey,
    staleTime: 300000, // 5 minutes
  });
};

export const useObjectVersions = (bucketName, objectKey) => {
  return useQuery({
    queryKey: [...queryKeys.object(bucketName, objectKey), 'versions'],
    queryFn: () => storageAPI.getObjectVersions(bucketName, objectKey),
    enabled: !!bucketName && !!objectKey,
    staleTime: 300000, // 5 minutes
  });
};

// Search Hooks
export const useSearchObjects = (query, filters) => {
  return useQuery({
    queryKey: ['search', 'objects', query, filters],
    queryFn: () => storageAPI.searchObjects(query, filters),
    enabled: !!query && query.trim().length > 0,
    staleTime: 60000, // 1 minute for search results
  });
};

// Demo Hooks
export const useDemoBuckets = () => {
  return useQuery({
    queryKey: queryKeys.demo.buckets,
    queryFn: demoAPI.listBuckets,
    staleTime: 300000, // 5 minutes
  });
};

export const useDemoObjects = (bucketName, params = {}) => {
  return useQuery({
    queryKey: queryKeys.demo.objects(bucketName, params),
    queryFn: () => demoAPI.listObjects(bucketName, params),
    enabled: !!bucketName,
    staleTime: 300000, // 5 minutes
  });
};

export const useDemoObject = (bucketName, objectKey) => {
  return useQuery({
    queryKey: queryKeys.demo.object(bucketName, objectKey),
    queryFn: () => demoAPI.getObject(bucketName, objectKey),
    enabled: !!(bucketName && objectKey),
    staleTime: 300000, // 5 minutes
  });
};

export const useCreateSignedURL = () => {
  return useMutation({
    mutationFn: ({ bucketName, objectKey, options }) => storageAPI.createSignedURL(bucketName, objectKey, options),
    onSuccess: () => {
      toast.success('Share link generated successfully!');
    },
    onError: (error) => {
      const message = error.response?.data?.error || 'Failed to generate share link';
      toast.error(message);
    },
  });
};

export const useDownloadObject = () => {
  return useMutation({
    mutationFn: ({ bucketName, objectKey, onProgress }) => storageAPI.downloadObject(bucketName, objectKey, onProgress),
    onError: (error) => {
      const message = error.response?.data?.error || 'Download failed';
      toast.error(message);
    },
  });
};