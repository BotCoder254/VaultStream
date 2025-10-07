import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderPlus, X, AlertCircle } from 'lucide-react';
import { useCreateBucket } from '../services/queries';

const CreateBucketModal = ({ isOpen, onClose, onSuccess }) => {
  const [bucketName, setBucketName] = useState('');
  const [error, setError] = useState('');
  const createBucketMutation = useCreateBucket();

  const validateBucketName = (name) => {
    if (!name) return 'Bucket name is required';
    if (name.length < 3) return 'Bucket name must be at least 3 characters';
    if (name.length > 63) return 'Bucket name must be less than 63 characters';
    if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(name)) {
      return 'Bucket name can only contain lowercase letters, numbers, and hyphens';
    }
    if (name.includes('--')) return 'Bucket name cannot contain consecutive hyphens';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const validationError = validateBucketName(bucketName);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      await createBucketMutation.mutateAsync(bucketName);
      onSuccess?.();
      handleClose();
    } catch (error) {
      // Error handled by mutation
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
    setBucketName(value);
    if (error) setError('');
  };

  const handleClose = () => {
    setBucketName('');
    setError('');
    onClose();
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      handleClose();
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
            className="relative w-full max-w-md bg-white dark:bg-secondary-800 rounded-xl shadow-2xl"
          >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-secondary-200 dark:border-secondary-700">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center">
                <FolderPlus className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
                  Create New Bucket
                </h2>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">
                  Create a new bucket to store your files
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
          <form onSubmit={handleSubmit} className="p-6">
            <div className="mb-6">
              <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                Bucket Name
              </label>
              <input
                type="text"
                value={bucketName}
                onChange={handleInputChange}
                placeholder="my-awesome-bucket"
                className={`w-full px-4 py-3 bg-white dark:bg-secondary-800 border ${
                  error 
                    ? 'border-error-300 focus:border-error-500 focus:ring-error-500' 
                    : 'border-secondary-300 dark:border-secondary-600 focus:border-primary-500 focus:ring-primary-500'
                } rounded-lg focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-colors`}
                maxLength={63}
                required
              />
              
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 flex items-center space-x-2 text-error-600 dark:text-error-400"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span className="text-sm">{error}</span>
                </motion.div>
              )}

              {/* Guidelines */}
              <div className="mt-3 text-xs text-secondary-500 dark:text-secondary-400 space-y-1">
                <p>Bucket naming guidelines:</p>
                <ul className="list-disc list-inside space-y-0.5 ml-2">
                  <li>3-63 characters long</li>
                  <li>Lowercase letters, numbers, and hyphens only</li>
                  <li>Start and end with letter or number</li>
                  <li>No consecutive hyphens</li>
                </ul>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-secondary-700 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createBucketMutation.isPending || !bucketName}
                className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors flex items-center space-x-2"
              >
                {createBucketMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <FolderPlus className="w-4 h-4" />
                    <span>Create Bucket</span>
                  </>
                )}
              </button>
            </div>
          </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default CreateBucketModal;