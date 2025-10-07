import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  File,
  Image,
  Video,
  Music,
  Archive,
  FileText,
  Code,
  Clock,
  HardDrive,
  Tag,
  ArrowRight,
  Loader
} from 'lucide-react';
import { useSearchObjects } from '../services/queries';
import { formatFileSize, formatDate, getFileType } from '../utils/helpers';
import { useDebounce } from '../hooks/useDebounce';

const SearchModal = ({ isOpen, onClose, onObjectSelect }) => {
  const [query, setQuery] = useState('');
  const [selectedFilters, setSelectedFilters] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const inputRef = useRef(null);
  
  const debouncedQuery = useDebounce(query, 300);
  
  const { 
    data: searchResults, 
    isLoading: isSearching,
    error: searchError 
  } = useSearchObjects(debouncedQuery, selectedFilters);

  const results = searchResults?.success ? searchResults.data : [];

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recent_searches');
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved));
      } catch (e) {
        setRecentSearches([]);
      }
    }
  }, []);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  }, [isOpen]);

  // Clear search when modal closes
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedFilters([]);
    }
  }, [isOpen]);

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

  const filters = [
    { id: 'image', label: 'Images', icon: Image },
    { id: 'video', label: 'Videos', icon: Video },
    { id: 'audio', label: 'Audio', icon: Music },
    { id: 'document', label: 'Documents', icon: FileText },
    { id: 'code', label: 'Code', icon: Code },
    { id: 'archive', label: 'Archives', icon: Archive },
  ];

  const toggleFilter = (filterId) => {
    setSelectedFilters(prev => 
      prev.includes(filterId) 
        ? prev.filter(f => f !== filterId)
        : [...prev, filterId]
    );
  };

  const clearFilters = () => {
    setSelectedFilters([]);
  };

  const saveSearch = (searchQuery) => {
    if (!searchQuery.trim()) return;
    
    const newSearch = {
      query: searchQuery,
      timestamp: Date.now()
    };
    
    const updated = [newSearch, ...recentSearches.filter(s => s.query !== searchQuery)]
      .slice(0, 10); // Keep only 10 recent searches
    
    setRecentSearches(updated);
    localStorage.setItem('recent_searches', JSON.stringify(updated));
  };

  const handleObjectClick = (object) => {
    saveSearch(query);
    onObjectSelect(object);
    onClose();
  };

  const handleRecentSearchClick = (searchQuery) => {
    setQuery(searchQuery);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="absolute top-16 left-1/2 transform -translate-x-1/2 w-full max-w-3xl mx-4"
        >
          <div className="bg-white dark:bg-secondary-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-secondary-700 overflow-hidden">
            
            {/* Search Header */}
            <div className="p-6 border-b border-secondary-200 dark:border-secondary-700">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-secondary-400" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search objects, files, and content..."
                  className="w-full pl-12 pr-12 py-4 bg-secondary-50 dark:bg-secondary-700 border-0 rounded-xl text-lg text-secondary-900 dark:text-white placeholder-secondary-500 focus:ring-2 focus:ring-primary-500 focus:bg-white dark:focus:bg-secondary-600 transition-colors"
                />
                <button
                  onClick={onClose}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 p-1 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-300 rounded"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap gap-2 mt-4">
                {filters.map((filter) => {
                  const Icon = filter.icon;
                  const isActive = selectedFilters.includes(filter.id);
                  return (
                    <button
                      key={filter.id}
                      onClick={() => toggleFilter(filter.id)}
                      className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800'
                          : 'bg-secondary-100 dark:bg-secondary-700 text-secondary-700 dark:text-secondary-300 border border-transparent hover:bg-secondary-200 dark:hover:bg-secondary-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{filter.label}</span>
                    </button>
                  );
                })}
                
                {selectedFilters.length > 0 && (
                  <button
                    onClick={clearFilters}
                    className="px-3 py-2 text-sm font-medium text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>

            {/* Results */}
            <div className="max-h-96 overflow-y-auto">
              {!query.trim() && recentSearches.length > 0 && (
                <div className="p-6">
                  <h3 className="text-sm font-semibold text-secondary-900 dark:text-white mb-3 flex items-center">
                    <Clock className="w-4 h-4 mr-2" />
                    Recent Searches
                  </h3>
                  <div className="space-y-2">
                    {recentSearches.slice(0, 5).map((search, index) => (
                      <button
                        key={index}
                        onClick={() => handleRecentSearchClick(search.query)}
                        className="w-full text-left px-3 py-2 text-secondary-700 dark:text-secondary-300 hover:bg-secondary-50 dark:hover:bg-secondary-700 rounded-lg transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span>{search.query}</span>
                          <span className="text-xs text-secondary-500 dark:text-secondary-400">
                            {formatDate(new Date(search.timestamp))}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {query.trim() && (
                <div className="p-6">
                  {isSearching ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader className="w-6 h-6 animate-spin text-primary-600 mr-3" />
                      <span className="text-secondary-600 dark:text-secondary-400">
                        Searching across buckets...
                      </span>
                    </div>
                  ) : searchError ? (
                    <div className="text-center py-8">
                      <p className="text-error-600 dark:text-error-400">
                        Failed to search. Please try again.
                      </p>
                    </div>
                  ) : results.length === 0 ? (
                    <div className="text-center py-8">
                      <Search className="w-12 h-12 text-secondary-300 dark:text-secondary-600 mx-auto mb-3" />
                      <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-2">
                        No results found
                      </h3>
                      <p className="text-secondary-600 dark:text-secondary-400">
                        Try adjusting your search terms or filters
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-secondary-900 dark:text-white">
                          Search Results ({results.length})
                        </h3>
                        {results.partial && (
                          <span className="text-xs text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20 px-2 py-1 rounded">
                            Partial results - scanning continues
                          </span>
                        )}
                      </div>
                      
                      <div className="space-y-2">
                        {results.map((object, index) => {
                          const Icon = getFileIcon(object.key);
                          return (
                            <button
                              key={`${object.bucket}-${object.key}-${index}`}
                              onClick={() => handleObjectClick(object)}
                              className="w-full text-left p-4 hover:bg-secondary-50 dark:hover:bg-secondary-700 rounded-lg transition-colors group"
                            >
                              <div className="flex items-center space-x-4">
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getFileColor(object.key)} bg-current bg-opacity-10`}>
                                  <Icon className="w-5 h-5" />
                                </div>
                                
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center space-x-2 mb-1">
                                    <h4 className="font-medium text-secondary-900 dark:text-white truncate">
                                      {object.key.split('/').pop()}
                                    </h4>
                                    {object.tags && object.tags.length > 0 && (
                                      <div className="flex items-center space-x-1">
                                        <Tag className="w-3 h-3 text-secondary-400" />
                                        <span className="text-xs text-secondary-500 dark:text-secondary-400">
                                          {object.tags.slice(0, 2).join(', ')}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                  
                                  <div className="flex items-center space-x-4 text-xs text-secondary-600 dark:text-secondary-400">
                                    <div className="flex items-center space-x-1">
                                      <HardDrive className="w-3 h-3" />
                                      <span>{object.bucket}</span>
                                    </div>
                                    <span>{formatFileSize(object.size)}</span>
                                    <span>{formatDate(object.last_modified)}</span>
                                  </div>
                                  
                                  {object.key.includes('/') && (
                                    <p className="text-xs text-secondary-500 dark:text-secondary-400 truncate mt-1">
                                      {object.key.split('/').slice(0, -1).join('/')}
                                    </p>
                                  )}
                                </div>
                                
                                <ArrowRight className="w-4 h-4 text-secondary-400 group-hover:text-secondary-600 dark:group-hover:text-secondary-300 opacity-0 group-hover:opacity-100 transition-all" />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 bg-secondary-50 dark:bg-secondary-700/50 border-t border-secondary-200 dark:border-secondary-600">
              <div className="flex items-center justify-between text-xs text-secondary-600 dark:text-secondary-400">
                <div className="flex items-center space-x-4">
                  <span>Press ESC to close</span>
                  <span>↑↓ to navigate</span>
                  <span>Enter to select</span>
                </div>
                {query.trim() && (
                  <span>
                    {isSearching ? 'Searching...' : `${results.length} results`}
                  </span>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default SearchModal;