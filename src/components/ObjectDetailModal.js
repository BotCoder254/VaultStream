import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Eye,
  Info,
  Activity,
  Download,
  Share2,
  Lock,
  Globe,
  Calendar,
  FileText,
  HardDrive,
  Hash,
  User,
  Image,
  Video,
  Music,
  Archive,
  Code,
  File,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Copy,
  Check,
  Upload,
  Terminal,
  History,
  RotateCcw,
  Trash2,
  Clock
} from 'lucide-react';
import { useObjectDetails, useObjectVersions } from '../services/queries';
import { storageAPI } from '../services/api';
import { formatDate, formatFileSize, getFileType } from '../utils/helpers';

const ObjectDetailModal = ({ isOpen, onClose, bucketName, objectKey, object }) => {
  const [activeTab, setActiveTab] = useState('preview');
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewError, setPreviewError] = useState(false);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const { data: detailsData, isLoading: detailsLoading } = useObjectDetails(bucketName, objectKey);
  const { data: versionsData } = useObjectVersions(bucketName, objectKey);

  const details = detailsData?.success ? detailsData.data : null;
  const versions = versionsData?.success ? versionsData.data.versions : [];

  const fileType = object ? getFileType(object.key) : 'unknown';

  useEffect(() => {
    if (isOpen && bucketName && objectKey) {
      loadPreview();
    }
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [isOpen, bucketName, objectKey]);

  const loadPreview = async () => {
    if (!bucketName || !objectKey) return;
    
    setIsGeneratingPreview(true);
    setPreviewError(false);
    
    try {
      const blob = await storageAPI.getObjectPreview(bucketName, objectKey);
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
    } catch (error) {
      console.error('Failed to load preview:', error);
      setPreviewError(true);
    } finally {
      setIsGeneratingPreview(false);
    }
  };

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
      image: 'text-green-600 dark:text-green-400',
      video: 'text-purple-600 dark:text-purple-400',
      audio: 'text-blue-600 dark:text-blue-400',
      document: 'text-red-600 dark:text-red-400',
      code: 'text-yellow-600 dark:text-yellow-400',
      archive: 'text-orange-600 dark:text-orange-400',
      file: 'text-secondary-600 dark:text-secondary-400',
      unknown: 'text-secondary-600 dark:text-secondary-400',
    };
    return colorMap[type] || colorMap.file;
  };

  const copyToClipboard = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  const handleDownload = async () => {
    if (!bucketName || !objectKey) return;
    
    try {
      const blob = await storageAPI.getObject(bucketName, objectKey);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = objectKey.split('/').pop();
      document.body.appendChild(a);
      a.click();
      URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const renderPreview = () => {
    if (isGeneratingPreview) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-secondary-600 dark:text-secondary-400">Generating preview...</p>
          </div>
        </div>
      );
    }

    if (previewError) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-16 h-16 bg-secondary-100 dark:bg-secondary-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <File className="w-8 h-8 text-secondary-400" />
            </div>
            <p className="text-secondary-600 dark:text-secondary-400 mb-2">Preview not available</p>
            <button
              onClick={loadPreview}
              className="text-primary-600 dark:text-primary-400 hover:underline"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }

    if (!previewUrl) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-16 h-16 bg-secondary-100 dark:bg-secondary-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <File className="w-8 h-8 text-secondary-400" />
            </div>
            <p className="text-secondary-600 dark:text-secondary-400">No preview available</p>
          </div>
        </div>
      );
    }

    // Render different previews based on file type
    if (fileType === 'image') {
      return (
        <div className="flex items-center justify-center p-4">
          <img
            src={previewUrl}
            alt={objectKey}
            className="max-w-full max-h-96 rounded-lg shadow-lg"
            onError={() => setPreviewError(true)}
          />
        </div>
      );
    }

    if (fileType === 'video') {
      return (
        <div className="p-4">
          <video
            src={previewUrl}
            controls
            className="w-full max-h-96 rounded-lg shadow-lg"
            onError={() => setPreviewError(true)}
          >
            Your browser does not support the video tag.
          </video>
        </div>
      );
    }

    if (fileType === 'audio') {
      return (
        <div className="p-4">
          <div className="bg-primary-600 dark:bg-primary-500 rounded-lg p-8 text-white text-center mb-4">
            <Music className="w-16 h-16 mx-auto mb-4 opacity-80" />
            <h3 className="text-lg font-semibold">{objectKey.split('/').pop()}</h3>
          </div>
          <audio
            src={previewUrl}
            controls
            className="w-full"
            onError={() => setPreviewError(true)}
          >
            Your browser does not support the audio tag.
          </audio>
        </div>
      );
    }

    if (fileType === 'document' || fileType === 'code') {
      return (
        <div className="p-4">
          <div className="bg-secondary-50 dark:bg-secondary-800 rounded-lg p-4 max-h-96 overflow-auto">
            <pre className="text-sm text-secondary-900 dark:text-secondary-100 whitespace-pre-wrap">
              {/* Text content would be loaded here */}
              <div className="text-center text-secondary-500 dark:text-secondary-400">
                Text preview loading...
              </div>
            </pre>
          </div>
        </div>
      );
    }

    // Default preview for other file types
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className={`w-16 h-16 bg-secondary-100 dark:bg-secondary-800 rounded-full flex items-center justify-center mx-auto mb-4`}>
            {React.createElement(getFileIcon(objectKey), { 
              className: `w-8 h-8 ${getFileColor(objectKey)}` 
            })}
          </div>
          <p className="text-secondary-600 dark:text-secondary-400 mb-2">{objectKey.split('/').pop()}</p>
          <p className="text-sm text-secondary-500 dark:text-secondary-500">
            {object ? formatFileSize(object.size) : 'Loading...'}
          </p>
        </div>
      </div>
    );
  };

  const renderDetails = () => {
    if (detailsLoading) {
      return (
        <div className="p-6 space-y-4">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="animate-pulse">
              <div className="h-4 bg-secondary-200 dark:bg-secondary-700 rounded w-1/3 mb-2"></div>
              <div className="h-6 bg-secondary-200 dark:bg-secondary-700 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      );
    }

    const displayDetails = details || object;
    if (!displayDetails) return null;

    const detailFields = [
      {
        icon: FileText,
        label: 'Name',
        value: displayDetails.key?.split('/').pop() || displayDetails.name,
        copyable: true
      },
      {
        icon: HardDrive,
        label: 'Size',
        value: formatFileSize(displayDetails.size),
        color: 'text-secondary-500 dark:text-secondary-400'
      },
      {
        icon: FileText,
        label: 'Type',
        value: displayDetails.content_type || `${fileType} file`,
      },
      {
        icon: Calendar,
        label: 'Modified',
        value: formatDate(displayDetails.last_modified || displayDetails.lastModified),
      },
      {
        icon: Calendar,
        label: 'Created',
        value: displayDetails.created_at ? formatDate(displayDetails.created_at) : 'N/A',
      },
      {
        icon: Hash,
        label: 'Checksum',
        value: displayDetails.checksum || displayDetails.etag || 'N/A',
        copyable: true,
        className: 'font-mono text-sm'
      },
      {
        icon: User,
        label: 'Owner',
        value: displayDetails.owner || 'system',
      }
    ];

    return (
      <div className="p-6 space-y-6">
        {/* Basic Details */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
            Object Details
          </h3>
          
          {detailFields.map((field, index) => (
            <div key={index} className="flex items-center justify-between py-2 border-b border-secondary-100 dark:border-secondary-700 last:border-b-0">
              <div className="flex items-center space-x-3">
                <field.icon className={`w-4 h-4 ${field.color || 'text-secondary-600 dark:text-secondary-400'}`} />
                <span className="text-sm font-medium text-secondary-700 dark:text-secondary-300">
                  {field.label}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <span className={`text-sm text-secondary-900 dark:text-white ${field.className || ''}`}>
                  {field.value}
                </span>
                {field.copyable && (
                  <button
                    onClick={() => copyToClipboard(field.value, field.label)}
                    className="p-1 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-300 rounded"
                    title={`Copy ${field.label}`}
                  >
                    {copiedField === field.label ? (
                      <Check className="w-3 h-3 text-green-500" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* ACL Controls */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
            Access Control
          </h3>
          
          <div className="flex items-center justify-between py-3 px-4 bg-secondary-50 dark:bg-secondary-800 rounded-lg">
            <div className="flex items-center space-x-3">
              <Lock className="w-4 h-4 text-secondary-600 dark:text-secondary-400" />
              <span className="text-sm font-medium text-secondary-700 dark:text-secondary-300">
                Visibility
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-secondary-900 dark:text-white">
                {displayDetails.is_public ? 'Public' : 'Private'}
              </span>
              <div className={`w-2 h-2 rounded-full ${displayDetails.is_public ? 'bg-green-500' : 'bg-orange-500'}`}></div>
            </div>
          </div>

          <button className="w-full flex items-center justify-center space-x-2 py-2 px-4 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors">
            <Share2 className="w-4 h-4" />
            <span>Generate Share Link</span>
          </button>
        </div>
      </div>
    );
  };

  const renderActivity = () => {
    return (
      <div className="p-6">
        <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
          Activity Log
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-start space-x-3 p-3 bg-secondary-50 dark:bg-secondary-800 rounded-lg">
            <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
              <Upload className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-secondary-900 dark:text-white">
                Object uploaded
              </p>
              <p className="text-xs text-secondary-600 dark:text-secondary-400">
                {object ? formatDate(object.last_modified) : 'Recently'}
              </p>
            </div>
          </div>

          {versions.length > 1 && versions.slice(1).map((version, index) => (
            <div key={version.version_id} className="flex items-start space-x-3 p-3 bg-secondary-50 dark:bg-secondary-800 rounded-lg">
              <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-secondary-900 dark:text-white">
                  Version {version.version_id}
                </p>
                <p className="text-xs text-secondary-600 dark:text-secondary-400">
                  {formatDate(version.last_modified)}
                </p>
              </div>
            </div>
          ))}

          {versions.length <= 1 && (
            <div className="text-center py-8">
              <Activity className="w-12 h-12 text-secondary-300 dark:text-secondary-600 mx-auto mb-3" />
              <p className="text-secondary-600 dark:text-secondary-400">No additional activity</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderVersions = () => {
    const handleRestoreVersion = (version) => {
      setSelectedVersion(version);
      setShowRestoreModal(true);
    };

    const confirmRestore = async () => {
      if (!selectedVersion) return;
      
      setIsRestoring(true);
      try {
        await storageAPI.restoreObjectVersion(bucketName, objectKey, selectedVersion.version_id);
        // Refresh data
        window.location.reload(); // Simple refresh - you could use query invalidation instead
      } catch (error) {
        console.error('Failed to restore version:', error);
        alert('Failed to restore version. Please try again.');
      } finally {
        setIsRestoring(false);
        setShowRestoreModal(false);
        setSelectedVersion(null);
      }
    };

    const handleDeleteVersion = async (versionId) => {
      if (!window.confirm('Are you sure you want to delete this version? This action cannot be undone.')) {
        return;
      }
      
      try {
        await storageAPI.deleteObjectVersion(bucketName, objectKey, versionId);
        // Refresh data
        window.location.reload(); // Simple refresh - you could use query invalidation instead
      } catch (error) {
        console.error('Failed to delete version:', error);
        alert('Failed to delete version. Please try again.');
      }
    };

    if (!versions || versions.length === 0) {
      return (
        <div className="p-6">
          <div className="text-center py-8">
            <History className="w-12 h-12 text-secondary-300 dark:text-secondary-600 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-2">No Versions</h3>
            <p className="text-secondary-600 dark:text-secondary-400">This object has no version history</p>
          </div>
        </div>
      );
    }

    return (
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-secondary-900 dark:text-white">
            Version History
          </h3>
          <div className="text-sm text-secondary-600 dark:text-secondary-400">
            {versions.length} version{versions.length !== 1 ? 's' : ''}
          </div>
        </div>
        
        <div className="space-y-3">
          {versions.map((version, index) => (
            <div key={version.version_id} className={`p-4 rounded-lg border transition-all ${
              index === 0 
                ? 'border-primary-200 dark:border-primary-800 bg-primary-50/50 dark:bg-primary-900/20' 
                : 'border-secondary-200 dark:border-secondary-700 bg-white dark:bg-secondary-800'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    index === 0 
                      ? 'bg-primary-100 dark:bg-primary-900/50' 
                      : 'bg-secondary-100 dark:bg-secondary-700'
                  }`}>
                    {index === 0 ? (
                      <Eye className={`w-5 h-5 text-primary-600 dark:text-primary-400`} />
                    ) : (
                      <Clock className={`w-5 h-5 text-secondary-600 dark:text-secondary-400`} />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="font-medium text-secondary-900 dark:text-white">
                        Version {version.version_id}
                      </h4>
                      {index === 0 && (
                        <span className="px-2 py-1 text-xs bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300 rounded-full">
                          Current
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-secondary-600 dark:text-secondary-400">
                      <span className="flex items-center space-x-1">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDate(version.last_modified)}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <HardDrive className="w-4 h-4" />
                        <span>{formatFileSize(version.size)}</span>
                      </span>
                      {version.uploader && (
                        <span className="flex items-center space-x-1">
                          <User className="w-4 h-4" />
                          <span>{version.uploader}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => storageAPI.downloadObjectVersion(bucketName, objectKey, version.version_id)}
                    className="p-2 text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
                    title="Download this version"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  
                  {index !== 0 && (
                    <>
                      <button
                        onClick={() => handleRestoreVersion(version)}
                        className="p-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                        title="Restore this version"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      
                      <button
                        onClick={() => handleDeleteVersion(version.version_id)}
                        className="p-2 text-error-600 dark:text-error-400 hover:text-error-700 dark:hover:text-error-300 rounded-lg hover:bg-error-50 dark:hover:bg-error-900/20 transition-colors"
                        title="Delete this version"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
              
              {/* Content diff preview for text files */}
              {version.content_preview && fileType === 'document' && (
                <div className="mt-3 p-3 bg-secondary-50 dark:bg-secondary-700 rounded border">
                  <div className="text-xs text-secondary-600 dark:text-secondary-400 mb-2">Content Preview:</div>
                  <div className="text-sm text-secondary-900 dark:text-white font-mono whitespace-pre-wrap">
                    {version.content_preview.substring(0, 200)}
                    {version.content_preview.length > 200 && '...'}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Restore Confirmation Modal */}
        {showRestoreModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white dark:bg-secondary-800 rounded-xl shadow-xl max-w-md w-full p-6"
            >
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                  <RotateCcw className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-secondary-900 dark:text-white">
                    Restore Version
                  </h3>
                  <p className="text-sm text-secondary-600 dark:text-secondary-400">
                    Version {selectedVersion?.version_id}
                  </p>
                </div>
              </div>

              <div className="mb-6">
                <p className="text-secondary-700 dark:text-secondary-300 mb-4">
                  Are you sure you want to restore this version? This will create a new version with the restored content.
                </p>
                
                {selectedVersion && (
                  <div className="p-3 bg-secondary-50 dark:bg-secondary-700 rounded-lg">
                    <div className="text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="text-secondary-600 dark:text-secondary-400">Date:</span>
                        <span className="text-secondary-900 dark:text-white">{formatDate(selectedVersion.last_modified)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-secondary-600 dark:text-secondary-400">Size:</span>
                        <span className="text-secondary-900 dark:text-white">{formatFileSize(selectedVersion.size)}</span>
                      </div>
                      {selectedVersion.uploader && (
                        <div className="flex justify-between">
                          <span className="text-secondary-600 dark:text-secondary-400">Uploader:</span>
                          <span className="text-secondary-900 dark:text-white">{selectedVersion.uploader}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setShowRestoreModal(false)}
                  disabled={isRestoring}
                  className="flex-1 px-4 py-2 text-secondary-700 dark:text-secondary-300 bg-secondary-100 dark:bg-secondary-700 rounded-lg hover:bg-secondary-200 dark:hover:bg-secondary-600 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmRestore}
                  disabled={isRestoring}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isRestoring ? 'Restoring...' : 'Restore Version'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    );
  };

  const renderApiExamples = () => {
    const baseUrl = `${window.location.origin}/api`;
    const objectName = objectKey?.split('/').pop() || 'filename.jpg';
    
    const examples = [
      {
        title: 'Fetch Object Details',
        description: 'Get object metadata and information',
        code: `const axios = require('axios');

async function getObjectDetails() {
  try {
    const response = await axios.get('${baseUrl}/buckets/${bucketName}/objects/${encodeURIComponent(objectKey)}/details', {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN'
      }
    });
    
    console.log('Object Details:', response.data.data);
    return response.data.data;
  } catch (error) {
    console.error('Error fetching object details:', error.response?.data?.message);
  }
}`
      },
      {
        title: 'Download Object',
        description: 'Download the object file',
        code: `const axios = require('axios');
const fs = require('fs');

async function downloadObject() {
  try {
    const response = await axios.get('${baseUrl}/buckets/${bucketName}/objects/${encodeURIComponent(objectKey)}', {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN'
      },
      responseType: 'stream'
    });
    
    const writer = fs.createWriteStream('${objectName}');
    response.data.pipe(writer);
    
    writer.on('finish', () => {
      console.log('File downloaded successfully!');
    });
    
    writer.on('error', (error) => {
      console.error('Error downloading file:', error);
    });
  } catch (error) {
    console.error('Error downloading object:', error.response?.data?.message);
  }
}`
      },
      {
        title: 'Get Object Preview',
        description: 'Fetch preview/thumbnail of the object',
        code: `const axios = require('axios');
const fs = require('fs');

async function getObjectPreview() {
  try {
    const response = await axios.get('${baseUrl}/buckets/${bucketName}/objects/${encodeURIComponent(objectKey)}/preview', {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN'
      },
      responseType: 'stream'
    });
    
    const writer = fs.createWriteStream('preview_${objectName}');
    response.data.pipe(writer);
    
    writer.on('finish', () => {
      console.log('Preview downloaded successfully!');
    });
    
  } catch (error) {
    console.error('Error fetching preview:', error.response?.data?.message);
  }
}`
      },
      {
        title: 'Upload New Version',
        description: 'Upload a new version of the object',
        code: `const axios = require('axios');
const fs = require('fs');

async function uploadObject() {
  try {
    const fileData = fs.readFileSync('path/to/your/file.jpg');
    
    const response = await axios.put('${baseUrl}/buckets/${bucketName}/objects/${encodeURIComponent(objectKey)}', fileData, {
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN',
        'Content-Type': 'image/jpeg' // Adjust based on your file type
      }
    });
    
    console.log('Upload successful:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error uploading object:', error.response?.data?.message);
  }
}`
      }
    ];

    return (
      <div className="p-6">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-2">
            API Examples
          </h3>
          <p className="text-sm text-secondary-600 dark:text-secondary-400">
            Node.js code examples for interacting with this object via API
          </p>
        </div>
        
        <div className="space-y-6">
          {examples.map((example, index) => (
            <div key={index} className="border border-secondary-200 dark:border-secondary-700 rounded-lg overflow-hidden">
              <div className="p-4 bg-secondary-50 dark:bg-secondary-800 border-b border-secondary-200 dark:border-secondary-700">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-secondary-900 dark:text-white">
                      {example.title}
                    </h4>
                    <p className="text-xs text-secondary-600 dark:text-secondary-400 mt-1">
                      {example.description}
                    </p>
                  </div>
                  <button
                    onClick={() => copyToClipboard(example.code, `api-${index}`)}
                    className="p-2 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-300 rounded transition-colors"
                    title="Copy code"
                  >
                    {copiedField === `api-${index}` ? (
                      <Check className="w-4 h-4 text-green-500" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
              <div className="p-4 bg-secondary-900 dark:bg-secondary-950">
                <pre className="text-sm text-green-400 dark:text-green-300 overflow-x-auto">
                  <code>{example.code}</code>
                </pre>
              </div>
            </div>
          ))}
          
          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">
              Authentication Required
            </h4>
            <p className="text-xs text-blue-800 dark:text-blue-200">
              All API requests require a valid JWT token in the Authorization header. 
              Get your token by logging in through the API or use your existing session token.
            </p>
          </div>
        </div>
      </div>
    );
  };

  const tabs = [
    { id: 'preview', label: 'Preview', icon: Eye },
    { id: 'details', label: 'Details', icon: Info },
    { id: 'versions', label: 'Versions', icon: History },
    { id: 'activity', label: 'Activity', icon: Activity },
    { id: 'api', label: 'API Example', icon: Terminal }
  ];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/50"
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="relative w-full max-w-2xl bg-white dark:bg-secondary-900 shadow-2xl flex flex-col h-full"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-secondary-200 dark:border-secondary-700">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-lg bg-secondary-100 dark:bg-secondary-800`}>
                {React.createElement(getFileIcon(objectKey), { 
                  className: `w-5 h-5 ${getFileColor(objectKey)}` 
                })}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-secondary-900 dark:text-white truncate">
                  {objectKey?.split('/').pop() || 'Object Details'}
                </h2>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">
                  {bucketName} / {objectKey?.split('/').slice(0, -1).join('/') || ''}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={handleDownload}
                className="p-2 text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
                title="Download"
              >
                <Download className="w-5 h-5" />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-secondary-200 dark:border-secondary-700">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400'
                    : 'text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === 'preview' && renderPreview()}
                {activeTab === 'details' && renderDetails()}
                {activeTab === 'versions' && renderVersions()}
                {activeTab === 'activity' && renderActivity()}
                {activeTab === 'api' && renderApiExamples()}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ObjectDetailModal;