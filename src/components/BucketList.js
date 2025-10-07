import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Folder, 
  MoreVertical, 
  Calendar, 
  HardDrive,
  Trash2,
  Eye,
  Share2,
  Settings,
  FolderOpen,
  Lock,
  Globe
} from 'lucide-react';
import { formatDate, formatFileSize } from '../utils/helpers';
import { useDeleteBucket } from '../services/queries';

const BucketList = ({ buckets = [], loading, viewMode = 'grid', searchQuery = '', onSelectBucket }) => {
  const deleteBucketMutation = useDeleteBucket();
  const [showActions, setShowActions] = useState(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setShowActions(null);
    };
    
    if (showActions) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showActions]);

  // Get bucket type (private/public) - for demo purposes, every 3rd bucket is public
  const getBucketType = (bucketName) => {
    return bucketName && bucketName.length % 3 === 0 ? 'public' : 'private';
  };

  const getBucketAccentColor = (type) => {
    return type === 'public' 
      ? 'border-l-blue-500 bg-blue-50/50 dark:bg-blue-900/20'
      : 'border-l-green-500 bg-green-50/50 dark:bg-green-900/20';
  };

  // Safe filtering with proper null checks
  const safeSearchQuery = searchQuery || '';
  const filteredBuckets = (buckets || []).filter(bucket => {
    if (!bucket || !bucket.name) return false;
    return bucket.name.toLowerCase().includes(safeSearchQuery.toLowerCase());
  });

  const handleDeleteBucket = async (bucketName, e) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete bucket "${bucketName}"? This action cannot be undone.`)) {
      await deleteBucketMutation.mutateAsync(bucketName);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-white dark:bg-secondary-800 rounded-xl shadow-soft p-6">
            <div className="animate-pulse">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-secondary-200 dark:bg-secondary-700 rounded-lg" />
                <div className="h-4 bg-secondary-200 dark:bg-secondary-700 rounded w-24" />
              </div>
              <div className="space-y-2">
                <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-full" />
                <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-2/3" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (filteredBuckets.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center py-12"
      >
        <div className="w-16 h-16 bg-secondary-100 dark:bg-secondary-800 rounded-full flex items-center justify-center mx-auto mb-4">
          <Folder className="w-8 h-8 text-secondary-400" />
        </div>
        <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-2">
          {searchQuery ? 'No matching buckets' : 'No buckets yet'}
        </h3>
        <p className="text-secondary-600 dark:text-secondary-400 max-w-md mx-auto">
          {searchQuery 
            ? `No buckets match "${searchQuery}". Try a different search term.`
            : 'Create your first bucket to start storing objects.'
          }
        </p>
      </motion.div>
    );
  }

  if (viewMode === 'list') {
    return (
      <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-soft overflow-hidden">
        <div className="px-6 py-4 border-b border-secondary-200 dark:border-secondary-700">
          <div className="grid grid-cols-5 gap-4 text-sm font-medium text-secondary-500 dark:text-secondary-400">
            <div>Name</div>
            <div>Objects</div>
            <div>Size</div>
            <div>Created</div>
            <div></div>
          </div>
        </div>
        <div className="divide-y divide-secondary-200 dark:divide-secondary-700">
          {filteredBuckets.map((bucket, index) => (
            <motion.div
              key={bucket.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => onSelectBucket(bucket.name)}
              className="grid grid-cols-5 gap-4 px-6 py-4 hover:bg-secondary-50 dark:hover:bg-secondary-700/50 cursor-pointer transition-colors group"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center">
                  <Folder className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                </div>
                <span className="font-medium text-secondary-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                  {bucket.name}
                </span>
              </div>
              <div className="flex items-center text-secondary-600 dark:text-secondary-400">
                {bucket.object_count || 0}
              </div>
              <div className="flex items-center text-secondary-600 dark:text-secondary-400">
                {formatFileSize(bucket.total_size || 0)}
              </div>
              <div className="flex items-center text-secondary-600 dark:text-secondary-400">
                {formatDate(bucket.created_at)}
              </div>
              <div className="flex items-center justify-end">
                <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectBucket(bucket.name);
                    }}
                    className="p-1.5 text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-600 transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => handleDeleteBucket(bucket.name, e)}
                    className="p-1.5 text-secondary-400 hover:text-error-600 dark:hover:text-error-400 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {filteredBuckets.map((bucket, index) => {
        const bucketType = getBucketType(bucket.name);
        const accentColor = getBucketAccentColor(bucketType);
        
        return (
          <motion.div
            key={bucket.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            whileHover={{ y: -2 }}
            className={`group bg-white dark:bg-secondary-800 rounded-xl shadow-soft hover:shadow-lg transition-all duration-200 cursor-pointer border-l-4 ${accentColor} border-r border-t border-b border-gray-200 dark:border-secondary-700 hover:border-primary-200 dark:hover:border-primary-800`}
          >
            <div className="p-6">
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center group-hover:bg-primary-200 dark:group-hover:bg-primary-900/50 transition-colors">
                    {bucketType === 'public' ? (
                      <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    ) : (
                      <Lock className="w-5 h-5 text-green-600 dark:text-green-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-secondary-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                      {bucket.name}
                    </h3>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      bucketType === 'public' 
                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                        : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                    }`}>
                      {bucketType}
                    </span>
                  </div>
                </div>
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowActions(showActions === bucket.name ? null : bucket.name);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-opacity p-2 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-300 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  
                  {/* Quick Actions Dropdown */}
                  {showActions === bucket.name && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-secondary-800 rounded-lg shadow-lg border border-gray-200 dark:border-secondary-700 z-10"
                    >
                      <div className="p-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectBucket(bucket.name);
                            setShowActions(null);
                          }}
                          className="w-full flex items-center space-x-3 px-3 py-2 text-left text-sm text-secondary-700 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-700 rounded-lg transition-colors"
                        >
                          <FolderOpen className="w-4 h-4" />
                          <span>Open</span>
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            // TODO: Implement share functionality
                            setShowActions(null);
                          }}
                          className="w-full flex items-center space-x-3 px-3 py-2 text-left text-sm text-secondary-700 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-700 rounded-lg transition-colors"
                        >
                          <Share2 className="w-4 h-4" />
                          <span>Share</span>
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            // TODO: Implement settings functionality
                            setShowActions(null);
                          }}
                          className="w-full flex items-center space-x-3 px-3 py-2 text-left text-sm text-secondary-700 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-700 rounded-lg transition-colors"
                        >
                          <Settings className="w-4 h-4" />
                          <span>Settings</span>
                        </button>
                        <div className="border-t border-gray-200 dark:border-secondary-600 my-2" />
                        <button
                          onClick={(e) => {
                            handleDeleteBucket(bucket.name, e);
                            setShowActions(null);
                          }}
                          className="w-full flex items-center space-x-3 px-3 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Stats */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-secondary-600 dark:text-secondary-400">Objects</span>
                  <span className="font-semibold text-secondary-900 dark:text-white">
                    {bucket.object_count || 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-secondary-600 dark:text-secondary-400">Total Size</span>
                  <span className="font-semibold text-secondary-900 dark:text-white">
                    {formatFileSize(bucket.total_size || 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-secondary-600 dark:text-secondary-400">Created</span>
                  <span className="text-sm text-secondary-600 dark:text-secondary-400">
                    {formatDate(bucket.created_at)}
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-secondary-500 dark:text-secondary-400">Storage Usage</span>
                  <span className="text-xs text-secondary-500 dark:text-secondary-400">
                    {((bucket.total_size || 0) / (1024 * 1024 * 100) * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-secondary-200 dark:bg-secondary-700 rounded-full h-2">
                  <div 
                    className="bg-primary-600 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${Math.min(((bucket.total_size || 0) / (1024 * 1024 * 100) * 100), 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

export default BucketList;