import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, File, CheckCircle, AlertCircle, Trash2 } from 'lucide-react';
import { useUploadObject } from '../services/queries';
import { formatFileSize, getFileType } from '../utils/helpers';

const UploadModal = ({ isOpen, buckets = [], onClose, onSuccess }) => {
  const [files, setFiles] = useState([]);
  const [selectedBucket, setSelectedBucket] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadResults, setUploadResults] = useState([]);
  const fileInputRef = useRef(null);
  const uploadMutation = useUploadObject();
  
  // Set default bucket when buckets change
  React.useEffect(() => {
    if (buckets.length > 0 && !selectedBucket) {
      setSelectedBucket(buckets[0].name);
    }
  }, [buckets, selectedBucket]);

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
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const handleFiles = (newFiles) => {
    const processedFiles = newFiles.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      size: file.size,
      type: getFileType(file.name),
      progress: 0,
      status: 'pending', // pending, uploading, success, error
      error: null
    }));
    
    setFiles(prev => [...prev, ...processedFiles]);
  };

  const removeFile = (fileId) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const uploadFiles = async () => {
    if (files.length === 0 || !selectedBucket) return;
    
    setUploading(true);
    const results = [];

    for (const fileItem of files) {
      try {
        setFiles(prev => prev.map(f => 
          f.id === fileItem.id 
            ? { ...f, status: 'uploading', progress: 0 }
            : f
        ));

        // Simulate progress updates
        const progressInterval = setInterval(() => {
          setFiles(prev => prev.map(f => 
            f.id === fileItem.id 
              ? { ...f, progress: Math.min(f.progress + 10, 90) }
              : f
          ));
        }, 100);

        await uploadMutation.mutateAsync({
          bucketName: selectedBucket,
          objectKey: fileItem.name,
          file: fileItem.file
        });

        clearInterval(progressInterval);
        
        setFiles(prev => prev.map(f => 
          f.id === fileItem.id 
            ? { ...f, status: 'success', progress: 100 }
            : f
        ));

        results.push({ ...fileItem, status: 'success' });
      } catch (error) {
        setFiles(prev => prev.map(f => 
          f.id === fileItem.id 
            ? { ...f, status: 'error', error: error.message }
            : f
        ));
        
        results.push({ ...fileItem, status: 'error', error: error.message });
      }
    }

    setUploadResults(results);
    setUploading(false);
    
    // Check if all uploads were successful
    const successfulUploads = results.filter(r => r.status === 'success');
    if (successfulUploads.length > 0 && onSuccess) {
      onSuccess();
    }
  };

  const resetModal = () => {
    setFiles([]);
    setUploadResults([]);
    setUploading(false);
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-success-600" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-error-600" />;
      case 'uploading':
        return <div className="w-5 h-5 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />;
      default:
        return <File className="w-5 h-5 text-secondary-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success':
        return 'border-success-200 bg-success-50 dark:border-success-800 dark:bg-success-900/20';
      case 'error':
        return 'border-error-200 bg-error-50 dark:border-error-800 dark:bg-error-900/20';
      case 'uploading':
        return 'border-primary-200 bg-primary-50 dark:border-primary-800 dark:bg-primary-900/20';
      default:
        return 'border-secondary-200 bg-white dark:border-secondary-700 dark:bg-secondary-800';
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleBackdropClick}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl bg-white dark:bg-secondary-800 rounded-xl shadow-2xl max-h-[90vh] flex flex-col"
          >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-secondary-200 dark:border-secondary-700">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center">
                <Upload className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
                  Upload Files
                </h2>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">
                  Upload files to your bucket
                </p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="p-2 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-300 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 p-6 overflow-y-auto">
            {/* Bucket Selection */}
            {buckets.length > 0 && (
              <div className="mb-6">
                <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                  Select Bucket
                </label>
                <select
                  value={selectedBucket}
                  onChange={(e) => setSelectedBucket(e.target.value)}
                  className="w-full px-3 py-2 border border-secondary-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-700 text-secondary-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  {buckets.map((bucket) => (
                    <option key={bucket.name} value={bucket.name}>
                      {bucket.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            
            {files.length === 0 ? (
              /* Drop Zone */
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                  dragActive
                    ? 'border-primary-400 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-secondary-300 dark:border-secondary-600 hover:border-primary-400 dark:hover:border-primary-500'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleFileInput}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                
                <div className="space-y-4">
                  <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto">
                    <Upload className="w-8 h-8 text-primary-600 dark:text-primary-400" />
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-2">
                      Choose files or drag them here
                    </h3>
                    <p className="text-secondary-600 dark:text-secondary-400 mb-4">
                      Select multiple files to upload to your bucket
                    </p>
                    
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
                    >
                      Browse Files
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* File List */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-secondary-900 dark:text-white">
                    Files to Upload ({files.length})
                  </h3>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
                  >
                    Add More Files
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    onChange={handleFileInput}
                    className="hidden"
                  />
                </div>

                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {files.map((fileItem) => (
                    <motion.div
                      key={fileItem.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`border rounded-lg p-4 ${getStatusColor(fileItem.status)}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3 flex-1 min-w-0">
                          {getStatusIcon(fileItem.status)}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-secondary-900 dark:text-white truncate">
                              {fileItem.name}
                            </p>
                            <p className="text-sm text-secondary-600 dark:text-secondary-400">
                              {formatFileSize(fileItem.size)} • {fileItem.type}
                            </p>
                          </div>
                        </div>
                        
                        {fileItem.status === 'pending' && (
                          <button
                            onClick={() => removeFile(fileItem.id)}
                            className="p-1 text-secondary-400 hover:text-error-600 dark:hover:text-error-400 rounded transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      
                      {fileItem.status === 'uploading' && (
                        <div className="mt-3">
                          <div className="w-full bg-secondary-200 dark:bg-secondary-700 rounded-full h-2">
                            <div 
                              className="bg-primary-600 h-2 rounded-full transition-all duration-300" 
                              style={{ width: `${fileItem.progress}%` }}
                            />
                          </div>
                          <p className="text-xs text-secondary-600 dark:text-secondary-400 mt-1">
                            {fileItem.progress}% uploaded
                          </p>
                        </div>
                      )}
                      
                      {fileItem.status === 'error' && fileItem.error && (
                        <p className="text-sm text-error-600 dark:text-error-400 mt-2">
                          {fileItem.error}
                        </p>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          {files.length > 0 && (
            <div className="flex items-center justify-between p-6 border-t border-secondary-200 dark:border-secondary-700">
              <div className="flex items-center space-x-4">
                <button
                  onClick={resetModal}
                  disabled={uploading}
                  className="text-sm text-secondary-600 dark:text-secondary-400 hover:text-secondary-800 dark:hover:text-secondary-200 disabled:opacity-50"
                >
                  Clear All
                </button>
                <span className="text-sm text-secondary-600 dark:text-secondary-400">
                  Total: {formatFileSize(files.reduce((sum, f) => sum + f.size, 0))}
                </span>
              </div>
              
              <div className="flex items-center space-x-3">
                <button
                  onClick={onClose}
                  disabled={uploading}
                  className="px-4 py-2 text-secondary-700 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-700 disabled:opacity-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={uploadFiles}
                  disabled={uploading || files.length === 0}
                  className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors flex items-center space-x-2"
                >
                  {uploading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>Upload Files</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default UploadModal;