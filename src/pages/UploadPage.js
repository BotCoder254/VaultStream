import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Upload as UploadIcon, 
  File, 
  FolderPlus, 
  Image, 
  Video, 
  Music, 
  Archive,
  FileText,
  Code,
  X,
  Check,
  AlertCircle,
  Cloud
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { useBuckets, useUploadObject } from '../services/queries';
import { formatFileSize, getFileType } from '../utils/helpers';
import toast from 'react-hot-toast';

const UploadPage = () => {
  const [selectedBucket, setSelectedBucket] = useState('');
  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});

  const { data: bucketsData, isLoading: bucketsLoading, error: bucketsError } = useBuckets();
  const uploadMutation = useUploadObject();

  // Safe extraction of buckets data
  const buckets = useMemo(() => {
    if (!bucketsData || !bucketsData.success) return [];
    if (!bucketsData.data) return [];
    return Array.isArray(bucketsData.data) ? bucketsData.data : [];
  }, [bucketsData]);

  const getFileIcon = (filename) => {
    const type = getFileType(filename);
    const iconMap = {
      image: Image,
      video: Video,
      audio: Music,
      document: FileText,
      code: Code,
      archive: Archive,
      file: File,
      unknown: File,
    };
    return iconMap[type] || File;
  };

  const getFileColor = (filename) => {
    const type = getFileType(filename);
    const colorMap = {
      image: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20',
      video: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20',
      audio: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20',
      document: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20',
      code: 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20',
      archive: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20',
      file: 'text-secondary-600 dark:text-secondary-400 bg-secondary-50 dark:bg-secondary-800',
      unknown: 'text-secondary-600 dark:text-secondary-400 bg-secondary-50 dark:bg-secondary-800',
    };
    return colorMap[type] || colorMap.file;
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    addFiles(droppedFiles);
  };

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files);
    addFiles(selectedFiles);
  };

  const addFiles = (newFiles) => {
    const filesWithId = newFiles.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      status: 'pending' // pending, uploading, completed, error
    }));
    setFiles(prev => [...prev, ...filesWithId]);
  };

  const removeFile = (fileId) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
    setUploadProgress(prev => {
      const newProgress = { ...prev };
      delete newProgress[fileId];
      return newProgress;
    });
  };

  const uploadFiles = async () => {
    if (!selectedBucket) {
      toast.error('Please select a bucket first');
      return;
    }

    const pendingFiles = files.filter(f => f.status === 'pending');
    if (pendingFiles.length === 0) {
      toast.error('No files to upload');
      return;
    }

    for (const fileItem of pendingFiles) {
      try {
        // Update file status
        setFiles(prev => prev.map(f => 
          f.id === fileItem.id ? { ...f, status: 'uploading' } : f
        ));

        // Upload file with progress tracking
        await uploadMutation.mutateAsync({
          bucketName: selectedBucket,
          file: fileItem.file,
          onProgress: (progressEvent) => {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setUploadProgress(prev => ({
              ...prev,
              [fileItem.id]: percentCompleted
            }));
          }
        });

        // Mark as completed
        setFiles(prev => prev.map(f => 
          f.id === fileItem.id ? { ...f, status: 'completed' } : f
        ));
        toast.success(`${fileItem.file.name} uploaded successfully`);

      } catch (error) {
        setFiles(prev => prev.map(f => 
          f.id === fileItem.id ? { ...f, status: 'error' } : f
        ));
        toast.error(`Failed to upload ${fileItem.file.name}`);
      }
    }
  };

  const clearCompleted = () => {
    setFiles(prev => prev.filter(f => f.status !== 'completed'));
  };

  const clearAll = () => {
    setFiles([]);
    setUploadProgress({});
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-secondary-900 dark:text-white">
              Upload Files
            </h1>
            <p className="text-secondary-600 dark:text-secondary-400 mt-1">
              Upload files to your storage buckets
            </p>
          </div>
        </div>

        {/* Bucket Selection */}
        <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
            Select Destination Bucket
          </h2>
          
          {bucketsLoading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-secondary-600 dark:text-secondary-400">Loading buckets...</p>
            </div>
          ) : bucketsError ? (
            <div className="text-center py-8">
              <AlertCircle className="w-12 h-12 text-error-400 mx-auto mb-4" />
              <p className="text-error-600 dark:text-error-400 mb-2">Failed to load buckets</p>
              <button
                onClick={() => window.location.reload()}
                className="text-primary-600 dark:text-primary-400 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : buckets.length === 0 ? (
            <div className="text-center py-8">
              <FolderPlus className="w-12 h-12 text-secondary-400 mx-auto mb-4" />
              <p className="text-secondary-600 dark:text-secondary-400">
                No buckets available. Create a bucket first to upload files.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {buckets.map((bucket) => (
                <motion.button
                  key={bucket.name}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedBucket(bucket.name)}
                  className={`p-4 rounded-lg border-2 transition-all text-left ${
                    selectedBucket === bucket.name
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-secondary-200 dark:border-secondary-600 hover:border-primary-300 dark:hover:border-primary-600'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center">
                      <FolderPlus className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                      <h3 className="font-medium text-secondary-900 dark:text-white">
                        {bucket.name}
                      </h3>
                      <p className="text-sm text-secondary-600 dark:text-secondary-400">
                        {bucket.object_count || 0} objects
                      </p>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>

        {/* File Upload Area */}
        <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
            Upload Files
          </h2>

          {/* Drop Zone */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
              dragActive
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'border-secondary-300 dark:border-secondary-600 hover:border-primary-400 dark:hover:border-primary-500'
            }`}
          >
            <input
              type="file"
              multiple
              onChange={handleFileSelect}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={!selectedBucket}
            />
            
            <Cloud className={`w-16 h-16 mx-auto mb-4 ${
              dragActive ? 'text-primary-500' : 'text-secondary-400'
            }`} />
            
            <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-2">
              {dragActive ? 'Drop files here' : 'Drag & drop files here'}
            </h3>
            <p className="text-secondary-600 dark:text-secondary-400 mb-4">
              or click to browse files
            </p>
            
            {!selectedBucket && (
              <div className="flex items-center justify-center space-x-2 text-orange-600 dark:text-orange-400">
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm">Please select a bucket first</span>
              </div>
            )}
          </div>

          {/* File List */}
          {files.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-secondary-900 dark:text-white">
                  Files ({files.length})
                </h3>
                <div className="flex space-x-2">
                  <button
                    onClick={clearCompleted}
                    className="text-sm text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white"
                  >
                    Clear Completed
                  </button>
                  <button
                    onClick={clearAll}
                    className="text-sm text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar">
                {files.map((fileItem) => {
                  const IconComponent = getFileIcon(fileItem.file.name);
                  const progress = uploadProgress[fileItem.id] || 0;
                  
                  return (
                    <div
                      key={fileItem.id}
                      className="flex items-center space-x-3 p-3 bg-secondary-50 dark:bg-secondary-700 rounded-lg"
                    >
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getFileColor(fileItem.file.name)}`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-secondary-900 dark:text-white truncate">
                          {fileItem.file.name}
                        </h4>
                        <p className="text-sm text-secondary-600 dark:text-secondary-400">
                          {formatFileSize(fileItem.file.size)}
                        </p>
                        
                        {fileItem.status === 'uploading' && (
                          <div className="mt-1">
                            <div className="w-full bg-secondary-200 dark:bg-secondary-600 rounded-full h-2">
                              <div
                                className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <p className="text-xs text-secondary-500 dark:text-secondary-400 mt-1">
                              {progress}% uploaded
                            </p>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        {fileItem.status === 'completed' && (
                          <Check className="w-5 h-5 text-green-500" />
                        )}
                        {fileItem.status === 'error' && (
                          <AlertCircle className="w-5 h-5 text-red-500" />
                        )}
                        
                        <button
                          onClick={() => removeFile(fileItem.id)}
                          className="p-1 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-300"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex justify-end">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={uploadFiles}
                  disabled={!selectedBucket || files.filter(f => f.status === 'pending').length === 0}
                  className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors flex items-center space-x-2"
                >
                  <UploadIcon className="w-4 h-4" />
                  <span>Upload Files</span>
                </motion.button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default UploadPage;