import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Play, 
  Folder, 
  File, 
  Eye, 
  Download,
  Shield,
  Clock,
  Database,
  ArrowRight,
  Image,
  Video,
  Music,
  FileText,
  Code,
  Archive,
  FileIcon
} from 'lucide-react';
import { useDemoBuckets, useDemoObjects, useDemoObject } from '../services/queries';
import { formatDate, formatFileSize, getFileType } from '../utils/helpers';

const DemoSection = () => {
  const [selectedBucket, setSelectedBucket] = useState(null);
  const [selectedObject, setSelectedObject] = useState(null);
  
  const { data: demoBucketsData, isLoading: bucketsLoading } = useDemoBuckets();
  const { data: demoObjectsData, isLoading: objectsLoading } = useDemoObjects(selectedBucket);
  const { data: demoObjectContent } = useDemoObject(selectedBucket, selectedObject);

  const demoBuckets = demoBucketsData?.success ? demoBucketsData.data.buckets : [];
  const demoObjects = demoObjectsData?.success ? demoObjectsData.data.objects : [];

  const getFileIcon = (filename) => {
    const type = getFileType(filename);
    const iconMap = {
      image: Image,
      video: Video,
      audio: Music,
      document: FileText,
      code: Code,
      archive: Archive,
      file: Folder,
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

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="text-center mb-8"
      >
        <div className="flex items-center justify-center space-x-3 mb-4">
          <div className="w-12 h-12 bg-accent-100 dark:bg-accent-900/30 rounded-xl flex items-center justify-center">
            <Play className="w-6 h-6 text-accent-600 dark:text-accent-400" />
          </div>
          <h1 className="text-3xl font-bold text-secondary-900 dark:text-white">
            Demo Mode
          </h1>
        </div>
        <p className="text-lg text-secondary-600 dark:text-secondary-400 max-w-2xl mx-auto">
          Explore CloudVault's features with read-only demo data. Sign in to access full functionality.
        </p>
      </motion.div>

      {/* Demo Notice */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="bg-accent-50 dark:bg-accent-900/20 border border-accent-200 dark:border-accent-800 rounded-xl p-6 mb-8"
      >
        <div className="flex items-start space-x-4">
          <Shield className="w-6 h-6 text-accent-600 dark:text-accent-400 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-accent-800 dark:text-accent-200 mb-2">
              Demo Environment
            </h3>
            <p className="text-accent-700 dark:text-accent-300 mb-3">
              You're viewing sample data in read-only mode. This demonstrates CloudVault's object storage capabilities without requiring authentication.
            </p>
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center space-x-2 text-accent-600 dark:text-accent-400">
                <Eye className="w-4 h-4" />
                <span>Browse buckets and objects</span>
              </div>
              <div className="flex items-center space-x-2 text-accent-600 dark:text-accent-400">
                <Download className="w-4 h-4" />
                <span>View file contents</span>
              </div>
              <div className="flex items-center space-x-2 text-accent-600 dark:text-accent-400">
                <Database className="w-4 h-4" />
                <span>S3-compatible API</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Buckets List */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-1"
        >
          <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-soft">
            <div className="p-6 border-b border-secondary-200 dark:border-secondary-700">
              <h2 className="text-xl font-semibold text-secondary-900 dark:text-white flex items-center space-x-2">
                <Folder className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                <span>Demo Buckets</span>
              </h2>
              <p className="text-sm text-secondary-600 dark:text-secondary-400 mt-1">
                {demoBuckets.length} sample buckets
              </p>
            </div>
            
            <div className="p-4">
              {bucketsLoading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse flex items-center space-x-3 p-3">
                      <div className="w-10 h-10 bg-secondary-200 dark:bg-secondary-700 rounded-lg" />
                      <div className="flex-1">
                        <div className="h-4 bg-secondary-200 dark:bg-secondary-700 rounded w-3/4 mb-2" />
                        <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {demoBuckets.map((bucket, index) => (
                    <motion.button
                      key={bucket.name}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => {
                        setSelectedBucket(bucket.name);
                        setSelectedObject(null);
                      }}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        selectedBucket === bucket.name
                          ? 'bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800'
                          : 'hover:bg-secondary-50 dark:hover:bg-secondary-700'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center">
                          <Folder className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-secondary-900 dark:text-white truncate">
                            {bucket.name}
                          </h3>
                          <p className="text-sm text-secondary-600 dark:text-secondary-400">
                            {bucket.object_count} objects • {formatFileSize(bucket.total_size)}
                          </p>
                        </div>
                        {selectedBucket === bucket.name && (
                          <ArrowRight className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                        )}
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Objects List */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-1"
        >
          <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-soft">
            <div className="p-6 border-b border-secondary-200 dark:border-secondary-700">
              <h2 className="text-xl font-semibold text-secondary-900 dark:text-white flex items-center space-x-2">
                <File className="w-5 h-5 text-accent-600 dark:text-accent-400" />
                <span>Objects</span>
              </h2>
              <p className="text-sm text-secondary-600 dark:text-secondary-400 mt-1">
                {selectedBucket ? `Files in ${selectedBucket}` : 'Select a bucket to view objects'}
              </p>
            </div>
            
            <div className="p-4">
              {!selectedBucket ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-secondary-100 dark:bg-secondary-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    <File className="w-8 h-8 text-secondary-400" />
                  </div>
                  <p className="text-secondary-600 dark:text-secondary-400">
                    Select a bucket to view its objects
                  </p>
                </div>
              ) : objectsLoading ? (
                <div className="space-y-3">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="animate-pulse flex items-center space-x-3 p-3">
                      <div className="w-8 h-8 bg-secondary-200 dark:bg-secondary-700 rounded-lg" />
                      <div className="flex-1">
                        <div className="h-4 bg-secondary-200 dark:bg-secondary-700 rounded w-3/4 mb-2" />
                        <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : demoObjects.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-secondary-100 dark:bg-secondary-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    <File className="w-8 h-8 text-secondary-400" />
                  </div>
                  <p className="text-secondary-600 dark:text-secondary-400">
                    No objects in this bucket
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {demoObjects.map((object, index) => (
                    <motion.button
                      key={object.key}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => setSelectedObject(object.key)}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        selectedObject === object.key
                          ? 'bg-accent-50 dark:bg-accent-900/20 border border-accent-200 dark:border-accent-800'
                          : 'hover:bg-secondary-50 dark:hover:bg-secondary-700'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 flex items-center justify-center ${getFileColor(object.key)}`}>
                          {React.createElement(getFileIcon(object.key), { className: 'w-5 h-5' })}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-secondary-900 dark:text-white truncate">
                            {object.key.split('/').pop()}
                          </h3>
                          <p className="text-sm text-secondary-600 dark:text-secondary-400">
                            {formatFileSize(object.size)} • {formatDate(object.last_modified)}
                          </p>
                          {object.key.includes('/') && (
                            <p className="text-xs text-secondary-500 dark:text-secondary-400 truncate">
                              {object.key.split('/').slice(0, -1).join('/')}
                            </p>
                          )}
                        </div>
                        {selectedObject === object.key && (
                          <Eye className="w-4 h-4 text-accent-600 dark:text-accent-400" />
                        )}
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Object Preview */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-1"
        >
          <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-soft">
            <div className="p-6 border-b border-secondary-200 dark:border-secondary-700">
              <h2 className="text-xl font-semibold text-secondary-900 dark:text-white flex items-center space-x-2">
                <Eye className="w-5 h-5 text-success-600 dark:text-success-400" />
                <span>Preview</span>
              </h2>
              <p className="text-sm text-secondary-600 dark:text-secondary-400 mt-1">
                {selectedObject ? `Viewing ${selectedObject}` : 'Select an object to preview'}
              </p>
            </div>
            
            <div className="p-4">
              {!selectedObject ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-secondary-100 dark:bg-secondary-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Eye className="w-8 h-8 text-secondary-400" />
                  </div>
                  <p className="text-secondary-600 dark:text-secondary-400">
                    Select an object to view its content
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Object Info */}
                  <div className="bg-secondary-50 dark:bg-secondary-700 rounded-lg p-4">
                    <h3 className="font-medium text-secondary-900 dark:text-white mb-3">
                      Object Information
                    </h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-secondary-600 dark:text-secondary-400">Key:</span>
                        <span className="text-secondary-900 dark:text-white font-mono text-xs">
                          {selectedObject}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-secondary-600 dark:text-secondary-400">Type:</span>
                        <span className="text-secondary-900 dark:text-white capitalize">
                          {getFileType(selectedObject)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-secondary-600 dark:text-secondary-400">Size:</span>
                        <span className="text-secondary-900 dark:text-white">
                          {formatFileSize(demoObjects.find(o => o.key === selectedObject)?.size || 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Content Preview */}
                  <div className="bg-secondary-50 dark:bg-secondary-700 rounded-lg p-4">
                    <h3 className="font-medium text-secondary-900 dark:text-white mb-3">
                      Content Preview
                    </h3>
                    <div className="bg-white dark:bg-secondary-800 rounded border p-4 text-sm">
                      <pre className="text-secondary-700 dark:text-secondary-300 whitespace-pre-wrap font-mono text-xs">
                        {demoObjectContent || 'Loading content...'}
                      </pre>
                    </div>
                  </div>

                  {/* Demo API Example */}
                  <div className="bg-primary-50 dark:bg-primary-900/20 rounded-lg p-4 border border-primary-200 dark:border-primary-800">
                    <h3 className="font-medium text-primary-800 dark:text-primary-200 mb-3">
                      API Example
                    </h3>
                    <div className="bg-primary-100 dark:bg-primary-900/30 rounded p-3">
                      <code className="text-xs text-primary-700 dark:text-primary-300 font-mono">
                        GET /api/demo/buckets/{selectedBucket}/objects/{selectedObject}
                      </code>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default DemoSection;