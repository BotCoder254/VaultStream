import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Link,
  Clock,
  Shield,
  Download,
  Copy,
  Check,
  Calendar,
  Settings,
  AlertTriangle
} from 'lucide-react';
import { storageAPI } from '../services/api';
import toast from 'react-hot-toast';

const ShareModal = ({ isOpen, onClose, bucketName, objectKey, objectName }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedLink, setGeneratedLink] = useState(null);
  const [copied, setCopied] = useState(false);
  const [options, setOptions] = useState({
    expiryHours: 24,
    readOnly: true,
    maxDownloads: 0
  });

  const expiryOptions = [
    { value: 1, label: '1 Hour' },
    { value: 6, label: '6 Hours' },
    { value: 24, label: '24 Hours' },
    { value: 72, label: '3 Days' },
    { value: 168, label: '1 Week' }
  ];

  const handleGenerateLink = async () => {
    setIsGenerating(true);
    try {
      const response = await storageAPI.createSignedURL(bucketName, objectKey, {
        expiry_hours: options.expiryHours,
        read_only: options.readOnly,
        max_downloads: options.maxDownloads
      });

      if (response.success) {
        setGeneratedLink(response.data);
        toast.success('Share link generated successfully!');
      } else {
        toast.error('Failed to generate share link');
      }
    } catch (error) {
      console.error('Error generating share link:', error);
      toast.error('Failed to generate share link');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyLink = async () => {
    if (!generatedLink?.signed_url) return;

    try {
      await navigator.clipboard.writeText(generatedLink.signed_url);
      setCopied(true);
      toast.success('Link copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy link:', error);
      toast.error('Failed to copy link');
    }
  };

  const formatExpiryDate = (expiresAt) => {
    return new Date(expiresAt).toLocaleString();
  };

  const handleClose = () => {
    setGeneratedLink(null);
    setCopied(false);
    setOptions({ expiryHours: 24, readOnly: true, maxDownloads: 0 });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/50"
          onClick={handleClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="relative w-full max-w-md bg-white dark:bg-secondary-900 rounded-xl shadow-2xl border border-secondary-200 dark:border-secondary-700 m-4"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-secondary-200 dark:border-secondary-700">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
                <Link className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-secondary-900 dark:text-white">
                  Share File
                </h3>
                <p className="text-sm text-secondary-600 dark:text-secondary-400 truncate">
                  {objectName}
                </p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="p-2 text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6">
            {!generatedLink ? (
              /* Share Options */
              <div className="space-y-6">
                {/* Expiry Time */}
                <div>
                  <label className="flex items-center space-x-2 text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-3">
                    <Clock className="w-4 h-4" />
                    <span>Link Expiry</span>
                  </label>
                  <select
                    value={options.expiryHours}
                    onChange={(e) => setOptions({ ...options, expiryHours: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-secondary-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    {expiryOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Access Control */}
                <div>
                  <label className="flex items-center space-x-2 text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-3">
                    <Shield className="w-4 h-4" />
                    <span>Access Control</span>
                  </label>
                  <div className="space-y-3">
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={options.readOnly}
                        onChange={(e) => setOptions({ ...options, readOnly: e.target.checked })}
                        className="w-4 h-4 text-primary-600 bg-white dark:bg-secondary-800 border-secondary-300 dark:border-secondary-600 rounded focus:ring-primary-500 focus:ring-2"
                      />
                      <span className="text-sm text-secondary-700 dark:text-secondary-300">
                        Read-only access
                      </span>
                    </label>
                  </div>
                </div>

                {/* Download Limit */}
                <div>
                  <label className="flex items-center space-x-2 text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-3">
                    <Download className="w-4 h-4" />
                    <span>Download Limit</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="1000"
                    value={options.maxDownloads}
                    onChange={(e) => setOptions({ ...options, maxDownloads: parseInt(e.target.value) || 0 })}
                    placeholder="0 = unlimited"
                    className="w-full px-3 py-2 border border-secondary-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                  <p className="text-xs text-secondary-500 dark:text-secondary-400 mt-1">
                    Leave as 0 for unlimited downloads
                  </p>
                </div>

                {/* Generate Button */}
                <button
                  onClick={handleGenerateLink}
                  disabled={isGenerating}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-300 text-white rounded-lg font-medium transition-colors"
                >
                  {isGenerating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Generating...</span>
                    </>
                  ) : (
                    <>
                      <Link className="w-4 h-4" />
                      <span>Generate Share Link</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              /* Generated Link */
              <div className="space-y-6">
                {/* Success Message */}
                <div className="flex items-start space-x-3 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                  <Check className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-medium text-green-800 dark:text-green-200">
                      Share link generated successfully!
                    </h4>
                    <p className="text-sm text-green-600 dark:text-green-300 mt-1">
                      Anyone with this link can download the file until it expires.
                    </p>
                  </div>
                </div>

                {/* Link Display */}
                <div>
                  <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2 block">
                    Share Link
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={generatedLink.signed_url}
                      readOnly
                      className="flex-1 px-3 py-2 border border-secondary-300 dark:border-secondary-600 rounded-lg bg-secondary-50 dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm font-mono"
                    />
                    <button
                      onClick={handleCopyLink}
                      className="p-2 text-secondary-600 dark:text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
                      title="Copy link"
                    >
                      {copied ? (
                        <Check className="w-4 h-4 text-green-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Link Details */}
                <div className="space-y-3 p-4 bg-secondary-50 dark:bg-secondary-800 rounded-lg">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-secondary-600 dark:text-secondary-400">Expires:</span>
                    <span className="text-secondary-900 dark:text-white font-medium">
                      {formatExpiryDate(generatedLink.expires_at)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-secondary-600 dark:text-secondary-400">Access:</span>
                    <span className="text-secondary-900 dark:text-white font-medium">
                      {generatedLink.read_only ? 'Read-only' : 'Full access'}
                    </span>
                  </div>
                  {generatedLink.max_downloads > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-secondary-600 dark:text-secondary-400">Download limit:</span>
                      <span className="text-secondary-900 dark:text-white font-medium">
                        {generatedLink.max_downloads} downloads
                      </span>
                    </div>
                  )}
                </div>

                {/* Warning */}
                <div className="flex items-start space-x-3 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-medium text-amber-800 dark:text-amber-200">
                      Keep this link secure
                    </h4>
                    <p className="text-sm text-amber-600 dark:text-amber-300 mt-1">
                      Anyone with this link can access the file. Share only with trusted recipients.
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex space-x-3">
                  <button
                    onClick={() => setGeneratedLink(null)}
                    className="flex-1 px-4 py-2 border border-secondary-300 dark:border-secondary-600 text-secondary-700 dark:text-secondary-300 rounded-lg hover:bg-secondary-50 dark:hover:bg-secondary-800 transition-colors"
                  >
                    Generate New Link
                  </button>
                  <button
                    onClick={handleClose}
                    className="flex-1 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ShareModal;