import React from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  Pause,
  Play,
  X,
  Check,
  AlertTriangle
} from 'lucide-react';

const DownloadProgress = ({ 
  isVisible, 
  fileName, 
  progress, 
  status, // 'downloading', 'paused', 'completed', 'error'
  downloadedSize, 
  totalSize, 
  onPause, 
  onResume, 
  onCancel 
}) => {
  const formatSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'downloading':
        return <Download className="w-4 h-4 text-blue-500 animate-bounce" />;
      case 'paused':
        return <Pause className="w-4 h-4 text-amber-500" />;
      case 'completed':
        return <Check className="w-4 h-4 text-green-500" />;
      case 'error':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      default:
        return <Download className="w-4 h-4 text-secondary-500" />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'downloading':
        return 'Downloading...';
      case 'paused':
        return 'Paused';
      case 'completed':
        return 'Download completed';
      case 'error':
        return 'Download failed';
      default:
        return 'Preparing...';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'downloading':
        return 'text-blue-600 dark:text-blue-400';
      case 'paused':
        return 'text-amber-600 dark:text-amber-400';
      case 'completed':
        return 'text-green-600 dark:text-green-400';
      case 'error':
        return 'text-red-600 dark:text-red-400';
      default:
        return 'text-secondary-600 dark:text-secondary-400';
    }
  };

  if (!isVisible) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className="fixed bottom-4 right-4 z-50 w-80 bg-white dark:bg-secondary-900 rounded-lg shadow-lg border border-secondary-200 dark:border-secondary-700 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-secondary-200 dark:border-secondary-700">
        <div className="flex items-center space-x-3">
          {getStatusIcon()}
          <div>
            <h4 className="text-sm font-medium text-secondary-900 dark:text-white truncate">
              {fileName}
            </h4>
            <p className={`text-xs ${getStatusColor()}`}>
              {getStatusText()}
            </p>
          </div>
        </div>
        <button
          onClick={onCancel}
          className="p-1 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-300 rounded"
          title="Cancel download"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Progress */}
      <div className="p-4">
        {/* Progress Bar */}
        <div className="mb-3">
          <div className="flex justify-between text-xs text-secondary-600 dark:text-secondary-400 mb-1">
            <span>{Math.round(progress)}%</span>
            <span>
              {formatSize(downloadedSize)} / {formatSize(totalSize)}
            </span>
          </div>
          <div className="w-full bg-secondary-200 dark:bg-secondary-700 rounded-full h-2">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
              className={`h-2 rounded-full ${
                status === 'completed' 
                  ? 'bg-green-500' 
                  : status === 'error'
                  ? 'bg-red-500'
                  : status === 'paused'
                  ? 'bg-amber-500'
                  : 'bg-blue-500'
              }`}
            />
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center space-x-2">
          {status === 'downloading' && onPause && (
            <button
              onClick={onPause}
              className="flex items-center space-x-1 px-3 py-1.5 text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-md hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors"
            >
              <Pause className="w-3 h-3" />
              <span>Pause</span>
            </button>
          )}
          
          {status === 'paused' && onResume && (
            <button
              onClick={onResume}
              className="flex items-center space-x-1 px-3 py-1.5 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-md hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
            >
              <Play className="w-3 h-3" />
              <span>Resume</span>
            </button>
          )}

          {(status === 'error' || status === 'completed') && (
            <button
              onClick={onCancel}
              className="flex items-center space-x-1 px-3 py-1.5 text-xs bg-secondary-100 dark:bg-secondary-800 text-secondary-700 dark:text-secondary-300 rounded-md hover:bg-secondary-200 dark:hover:bg-secondary-700 transition-colors"
            >
              <X className="w-3 h-3" />
              <span>Close</span>
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default DownloadProgress;