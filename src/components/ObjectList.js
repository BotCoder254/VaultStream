import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  File, 
  Image, 
  Video, 
  Music, 
  Archive, 
  Code,
  FileText,
  Download,
  Trash2,
  MoreVertical,
  Eye,
  Share2,
  Grid3X3,
  List,
  ArrowLeft,
  Search,
  Filter,
  SortAsc,
  SortDesc,
  ChevronDown,
  X,
  Loader
} from 'lucide-react';
import { useObjects, useDeleteObject, useDownloadObject } from '../services/queries';
import { formatDate, formatFileSize, getFileType } from '../utils/helpers';
import { storageAPI } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import ObjectDetailModal from './ObjectDetailModal';
import ShareModal from './ShareModal';
import DownloadProgress from './DownloadProgress';

const ObjectList = ({ bucket, onBack }) => {
  const [selectedObjects, setSelectedObjects] = useState([]);
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [filterType, setFilterType] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(0);
  const [selectedObjectForDetails, setSelectedObjectForDetails] = useState(null);
  const [showObjectDetails, setShowObjectDetails] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedObjectForShare, setSelectedObjectForShare] = useState(null);
  const [downloadProgress, setDownloadProgress] = useState({
    isVisible: false,
    fileName: '',
    progress: 0,
    status: 'downloading', // 'downloading', 'paused', 'completed', 'error'
    downloadedSize: 0,
    totalSize: 0
  });
  
  const debouncedSearch = useDebounce(searchQuery, 300);
  
  const queryParams = useMemo(() => ({
    search: debouncedSearch,
    sort_by: sortBy,
    sort_order: sortOrder,
    filter_type: filterType,
    start: page * 50,
    limit: 50
  }), [debouncedSearch, sortBy, sortOrder, filterType, page]);
  
  const { data: objectsData, isLoading, error } = useObjects(bucket.name || bucket, queryParams);
  const deleteObjectMutation = useDeleteObject();
  const downloadObjectMutation = useDownloadObject();

  const objects = objectsData?.success ? (objectsData.data.objects || []) : [];
  const totalObjects = objectsData?.success ? objectsData.data.total : 0;
  const hasMore = objectsData?.success ? objectsData.data.has_more : false;

  const filterOptions = [
    { value: '', label: 'All Files' },
    { value: 'image', label: 'Images' },
    { value: 'video', label: 'Videos' },
    { value: 'archive', label: 'Archives' },
    { value: 'document', label: 'Documents' }
  ];

  const sortOptions = [
    { value: 'name', label: 'Name' },
    { value: 'size', label: 'Size' },
    { value: 'modified', label: 'Modified' },
    { value: 'type', label: 'Type' }
  ];

  const handleSortChange = (newSortBy) => {
    if (newSortBy === sortBy) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder('asc');
    }
    setPage(0);
  };

  const handleFilterChange = (newFilter) => {
    setFilterType(newFilter);
    setPage(0);
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setPage(0);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setFilterType('');
    setSortBy('name');
    setSortOrder('asc');
    setPage(0);
  };

  const toggleObjectSelection = (objectKey) => {
    setSelectedObjects(prev => 
      prev.includes(objectKey)
        ? prev.filter(key => key !== objectKey)
        : [...prev, objectKey]
    );
  };

  const toggleAllSelection = () => {
    if (selectedObjects.length === objects.length) {
      setSelectedObjects([]);
    } else {
      setSelectedObjects(objects.map(obj => obj.key));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedObjects.length === 0) return;
    
    const confirmMessage = `Are you sure you want to delete ${selectedObjects.length} object${selectedObjects.length > 1 ? 's' : ''}?`;
    if (!window.confirm(confirmMessage)) return;

    try {
      for (const objectKey of selectedObjects) {
        await deleteObjectMutation.mutateAsync({ bucketName: bucket.name || bucket, objectKey });
      }
      setSelectedObjects([]);
    } catch (error) {
      console.error('Bulk delete failed:', error);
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
      image: 'text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30',
      video: 'text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30',
      audio: 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30',
      document: 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30',
      code: 'text-yellow-600 dark:text-yellow-400 bg-yellow-100 dark:bg-yellow-900/30',
      archive: 'text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-900/30',
      file: 'text-secondary-600 dark:text-secondary-400 bg-secondary-100 dark:bg-secondary-700',
      unknown: 'text-secondary-600 dark:text-secondary-400 bg-secondary-100 dark:bg-secondary-700',
    };
    return colorMap[type] || colorMap.file;
  };

  const handleDownload = async (objectKey, e) => {

    e.stopPropagation();
    setDownloadProgress({
      isVisible: true,
      fileName: objectKey.split('/').pop(),
      progress: 0,
      status: 'downloading',
      downloadedSize: 0,
      totalSize: 0
    });

    try {
      await downloadObjectMutation.mutateAsync({
        bucketName: bucket.name || bucket,
        objectKey,
        onProgress: (event) => {
          const percent = event.total ? (event.loaded / event.total) * 100 : 0;
          setDownloadProgress((prev) => ({
            ...prev,
            progress: percent,
            downloadedSize: event.loaded,
            totalSize: event.total || prev.totalSize
          }));
        }
      });
      setDownloadProgress((prev) => ({ ...prev, status: 'completed', progress: 100 }));
      setTimeout(() => setDownloadProgress((prev) => ({ ...prev, isVisible: false })), 2000);
    } catch (error) {
      setDownloadProgress((prev) => ({ ...prev, status: 'error' }));
      setTimeout(() => setDownloadProgress((prev) => ({ ...prev, isVisible: false })), 2000);
    }
  };

  const handleShare = (object, e) => {
    e.stopPropagation();
    setSelectedObjectForShare(object);
    setShareModalOpen(true);
  };

  const handleDelete = async (objectKey, e) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete "${objectKey}"?`)) {
      await deleteObjectMutation.mutateAsync({ bucketName: bucket.name || bucket, objectKey });
    }
  };

  const handleObjectClick = (object) => {
    setSelectedObjectForDetails(object);
    setShowObjectDetails(true);
  };

  const handleCloseObjectDetails = () => {
    setShowObjectDetails(false);
    setSelectedObjectForDetails(null);
  };

  const renderHeader = () => (
    <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6 mb-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <button
            onClick={onBack}
            className="p-2 text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
              {bucket.name || bucket}
            </h1>
            <p className="text-secondary-600 dark:text-secondary-400">
              {totalObjects} object{totalObjects !== 1 ? 's' : ''} • {objects.length} shown
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          {selectedObjects.length > 0 && (
            <div className="flex items-center space-x-2">
              <span className="text-sm text-secondary-600 dark:text-secondary-400">
                {selectedObjects.length} selected
              </span>
              <button
                onClick={handleBulkDelete}
                className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4 inline mr-2" />
                Delete
              </button>
            </div>
          )}
          
          <div className="flex rounded-lg border border-gray-300 dark:border-secondary-600 overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 ${viewMode === 'grid' 
                ? 'bg-primary-500 text-white' 
                : 'bg-white dark:bg-secondary-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-secondary-600'
              } transition-colors`}
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 ${viewMode === 'list' 
                ? 'bg-primary-500 text-white' 
                : 'bg-white dark:bg-secondary-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-secondary-600'
              } transition-colors`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
      
      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-secondary-400" />
            <input
              type="text"
              placeholder="Search objects..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-700 text-secondary-900 dark:text-white placeholder-secondary-500 dark:placeholder-secondary-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            {searchQuery && (
              <button
                onClick={() => handleSearchChange('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-secondary-400 hover:text-secondary-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-colors ${
              showFilters || filterType || sortBy !== 'name' || sortOrder !== 'asc'
                ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800 text-primary-700 dark:text-primary-300'
                : 'bg-white dark:bg-secondary-700 border-gray-300 dark:border-secondary-600 text-secondary-700 dark:text-secondary-300 hover:bg-gray-50 dark:hover:bg-secondary-600'
            }`}
          >
            <Filter className="w-4 h-4" />
            <span>Filters</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-wrap items-center gap-4 p-4 bg-gray-50 dark:bg-secondary-700/50 rounded-lg"
            >
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium text-secondary-700 dark:text-secondary-300">Type:</span>
                <select
                  value={filterType}
                  onChange={(e) => handleFilterChange(e.target.value)}
                  className="px-3 py-1 text-sm border border-gray-300 dark:border-secondary-600 rounded bg-white dark:bg-secondary-700 text-secondary-900 dark:text-white"
                >
                  {filterOptions.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium text-secondary-700 dark:text-secondary-300">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="px-3 py-1 text-sm border border-gray-300 dark:border-secondary-600 rounded bg-white dark:bg-secondary-700 text-secondary-900 dark:text-white"
                >
                  {sortOptions.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <button
                  onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                  className="p-1 text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white rounded"
                >
                  {sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
                </button>
              </div>

              {(searchQuery || filterType || sortBy !== 'name' || sortOrder !== 'asc') && (
                <button
                  onClick={clearFilters}
                  className="flex items-center space-x-1 px-3 py-1 text-sm text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white rounded border border-secondary-300 dark:border-secondary-600 hover:bg-secondary-50 dark:hover:bg-secondary-600"
                >
                  <X className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {/* Object Detail Modal */}
      <ObjectDetailModal
        isOpen={showObjectDetails}
        onClose={handleCloseObjectDetails}
        bucketName={bucket.name || bucket}
        objectKey={selectedObjectForDetails?.key}
        object={selectedObjectForDetails}
      />
      {/* Share Modal */}
      <ShareModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        bucketName={bucket.name || bucket}
        objectKey={selectedObjectForShare?.key}
        objectName={selectedObjectForShare?.key?.split('/').pop()}
      />
      {/* Download Progress */}
      <DownloadProgress
        isVisible={downloadProgress.isVisible}
        fileName={downloadProgress.fileName}
        progress={downloadProgress.progress}
        status={downloadProgress.status}
        downloadedSize={downloadProgress.downloadedSize}
        totalSize={downloadProgress.totalSize}
        onPause={null}
        onResume={null}
        onCancel={() => setDownloadProgress((prev) => ({ ...prev, isVisible: false }))}
      />
    </div>
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        {renderHeader()}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-secondary-800 rounded-xl shadow-soft p-4">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-8 h-8 bg-secondary-200 dark:bg-secondary-700 rounded-lg" />
                <div className="h-4 bg-secondary-200 dark:bg-secondary-700 rounded flex-1" />
              </div>
              <div className="space-y-2">
                <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-full" />
                <div className="h-3 bg-secondary-200 dark:bg-secondary-700 rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        {renderHeader()}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-12"
        >
          <div className="w-16 h-16 bg-error-100 dark:bg-error-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <File className="w-8 h-8 text-error-600 dark:text-error-400" />
          </div>
          <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-2">
            Failed to load objects
          </h3>
          <p className="text-secondary-600 dark:text-secondary-400">
            There was an error loading the objects in this bucket.
          </p>
        </motion.div>
      </div>
    );
  }

  if (objects.length === 0) {
    return (
      <div className="space-y-6">
        {renderHeader()}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-12"
        >
          <div className="w-16 h-16 bg-secondary-100 dark:bg-secondary-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <File className="w-8 h-8 text-secondary-400" />
          </div>
          <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-2">
            {searchQuery ? 'No matching objects' : 'No objects yet'}
          </h3>
          <p className="text-secondary-600 dark:text-secondary-400 max-w-md mx-auto">
            {searchQuery 
              ? `No objects match "${searchQuery}". Try a different search term.`
              : 'Upload your first file to this bucket to get started.'
            }
          </p>
        </motion.div>
      </div>
    );
  }

  // List view
  if (viewMode === 'list') {
    return (
      <div className="space-y-6">
        {renderHeader()}
        <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 overflow-hidden">
          {/* Table Header */}
          <div className="border-b border-gray-200 dark:border-secondary-700 bg-gray-50 dark:bg-secondary-700/50">
            <div className="grid grid-cols-12 gap-4 px-6 py-3 text-sm font-medium text-secondary-600 dark:text-secondary-400">
              <div className="col-span-1">
                <input
                  type="checkbox"
                  checked={selectedObjects.length === objects.length && objects.length > 0}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedObjects(objects.map(obj => obj.key));
                    } else {
                      setSelectedObjects([]);
                    }
                  }}
                  className="rounded border-gray-300 dark:border-secondary-600 text-primary-600 focus:ring-primary-500"
                />
              </div>
              <div className="col-span-5">
                <button
                  onClick={() => handleSortChange('name')}
                  className="flex items-center space-x-1 hover:text-secondary-900 dark:hover:text-white"
                >
                  <span>Name</span>
                  {sortBy === 'name' && (
                    sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />
                  )}
                </button>
              </div>
              <div className="col-span-2">
                <button
                  onClick={() => handleSortChange('size')}
                  className="flex items-center space-x-1 hover:text-secondary-900 dark:hover:text-white"
                >
                  <span>Size</span>
                  {sortBy === 'size' && (
                    sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />
                  )}
                </button>
              </div>
              <div className="col-span-2">
                <button
                  onClick={() => handleSortChange('type')}
                  className="flex items-center space-x-1 hover:text-secondary-900 dark:hover:text-white"
                >
                  <span>Type</span>
                  {sortBy === 'type' && (
                    sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />
                  )}
                </button>
              </div>
              <div className="col-span-2">
                <button
                  onClick={() => handleSortChange('modified')}
                  className="flex items-center space-x-1 hover:text-secondary-900 dark:hover:text-white"
                >
                  <span>Modified</span>
                  {sortBy === 'modified' && (
                    sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-gray-200 dark:divide-secondary-700">
            {objects.map((object, index) => {
              const IconComponent = getFileIcon(object.key);
              const colorClasses = getFileColor(object.key);
              const isSelected = selectedObjects.includes(object.key);
              
              return (
                <motion.div
                  key={object.key}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.02 }}
                  className={`grid grid-cols-12 gap-4 px-6 py-4 hover:bg-gray-50 dark:hover:bg-secondary-700/50 transition-colors cursor-pointer ${
                    isSelected ? 'bg-primary-50 dark:bg-primary-900/20' : ''
                  }`}
                  onClick={() => handleObjectClick(object)}
                >
                  <div className="col-span-1 flex items-center">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        e.stopPropagation();
                        toggleObjectSelection(object.key);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="rounded border-gray-300 dark:border-secondary-600 text-primary-600 focus:ring-primary-500"
                    />
                  </div>
                  
                  <div className="col-span-5 flex items-center space-x-3">
                    <div className={`p-2 rounded-lg ${colorClasses.bg}`}>
                      <IconComponent className={`w-5 h-5 ${colorClasses.icon}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-secondary-900 dark:text-white truncate">
                        {object.key}
                      </p>
                    </div>
                  </div>
                  
                  <div className="col-span-2 flex items-center">
                    <span className="text-sm text-secondary-600 dark:text-secondary-400">
                      {formatFileSize(object.size)}
                    </span>
                  </div>
                  
                  <div className="col-span-2 flex items-center">
                    <span className="text-sm text-secondary-600 dark:text-secondary-400 capitalize">
                      {getFileType(object.key)}
                    </span>
                  </div>
                  
                  <div className="col-span-2 flex items-center justify-between">
                    <span className="text-sm text-secondary-600 dark:text-secondary-400">
                      {formatDate(object.last_modified)}
                    </span>
                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownload(object.key, e);
                        }}
                        className="p-1.5 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-300 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-600 transition-colors"
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => handleShare(object, e)}
                        className="p-1.5 text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-600 transition-colors"
                        title="Share"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(object.key, e);
                        }}
                        className="p-1.5 text-secondary-400 hover:text-error-600 dark:hover:text-error-400 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-600 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-300 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-600 transition-colors"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
        
        {/* Pagination */}
        {(totalObjects > 50 || page > 0) && (
          <div className="flex items-center justify-between bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-4">
            <div className="text-sm text-secondary-600 dark:text-secondary-400">
              Showing {page * 50 + 1}-{Math.min((page + 1) * 50, totalObjects)} of {totalObjects} objects
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className="px-3 py-2 text-sm bg-secondary-100 dark:bg-secondary-700 text-secondary-700 dark:text-secondary-300 rounded-lg hover:bg-secondary-200 dark:hover:bg-secondary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
              
              <span className="px-3 py-2 text-sm text-secondary-700 dark:text-secondary-300">
                Page {page + 1}
              </span>
              
              <button
                onClick={() => setPage(page + 1)}
                disabled={!hasMore}
                className="px-3 py-2 text-sm bg-secondary-100 dark:bg-secondary-700 text-secondary-700 dark:text-secondary-300 rounded-lg hover:bg-secondary-200 dark:hover:bg-secondary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Grid view
  return (
    <div className="space-y-6">
      {renderHeader()}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {objects.map((object, index) => {
          const IconComponent = getFileIcon(object.key);
          const colorClasses = getFileColor(object.key);
          const isSelected = selectedObjects.includes(object.key);
          
          return (
            <motion.div
              key={object.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
              whileHover={{ y: -2 }}
              className={`group bg-white dark:bg-secondary-800 rounded-xl shadow-soft hover:shadow-lg transition-all duration-200 cursor-pointer border ${
                isSelected ? 'border-primary-500 ring-2 ring-primary-200 dark:ring-primary-800' : 'border-transparent hover:border-primary-200 dark:hover:border-primary-800'
              }`}
              onClick={() => handleObjectClick(object)}
            >
              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => {
                      e.stopPropagation();
                      toggleObjectSelection(object.key);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-4 h-4 text-primary-600 bg-gray-100 border-gray-300 rounded focus:ring-primary-500 dark:focus:ring-primary-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                  />
                  <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-300 rounded">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex justify-center mb-3">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${colorClasses}`}>
                    <IconComponent className="w-6 h-6" />
                  </div>
                </div>

                <div className="text-center space-y-1">
                  <h3 className="font-medium text-secondary-900 dark:text-white text-sm truncate group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors" title={object.key}>
                    {object.key.split('/').pop()}
                  </h3>
                  <p className="text-xs text-secondary-600 dark:text-secondary-400">
                    {formatFileSize(object.size)}
                  </p>
                  <p className="text-xs text-secondary-500 dark:text-secondary-500">
                    {formatDate(object.last_modified)}
                  </p>
                </div>

                <div className="flex items-center justify-center space-x-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownload(object.key, e);
                    }}
                    className="p-1.5 text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-600 transition-colors"
                    title="Download"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleObjectClick(object);
                    }}
                    className="p-1.5 text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-600 transition-colors"
                    title="Preview"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                    className="p-1.5 text-secondary-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-600 transition-colors"
                    title="Share"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(object.key, e);
                    }}
                    className="p-1.5 text-secondary-400 hover:text-error-600 dark:hover:text-error-400 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-600 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
      
      {/* Pagination */}
      {(totalObjects > 50 || page > 0) && (
        <div className="flex items-center justify-between bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-4">
          <div className="text-sm text-secondary-600 dark:text-secondary-400">
            Showing {page * 50 + 1}-{Math.min((page + 1) * 50, totalObjects)} of {totalObjects} objects
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPage(Math.max(0, page - 1))}
              disabled={page === 0}
              className="px-3 py-2 text-sm bg-secondary-100 dark:bg-secondary-700 text-secondary-700 dark:text-secondary-300 rounded-lg hover:bg-secondary-200 dark:hover:bg-secondary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            
            <span className="px-3 py-2 text-sm text-secondary-700 dark:text-secondary-300">
              Page {page + 1}
            </span>
            
            <button
              onClick={() => setPage(page + 1)}
              disabled={!hasMore}
              className="px-3 py-2 text-sm bg-secondary-100 dark:bg-secondary-700 text-secondary-700 dark:text-secondary-300 rounded-lg hover:bg-secondary-200 dark:hover:bg-secondary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Object Detail Modal */}
      <ObjectDetailModal
        isOpen={showObjectDetails}
        onClose={handleCloseObjectDetails}
        bucketName={bucket.name || bucket}
        objectKey={selectedObjectForDetails?.key}
        object={selectedObjectForDetails}
      />
    </div>
  );
};

export default ObjectList;