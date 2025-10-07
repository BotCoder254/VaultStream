import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Grid, List, Search, Filter, RefreshCw, ArrowLeft } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import BucketList from '../components/BucketList';
import ObjectList from '../components/ObjectList';
import CreateBucketModal from '../components/CreateBucketModal';
import { useBuckets } from '../services/queries';

const BucketsPage = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedBucket, setSelectedBucket] = useState(null);

  const { data: bucketsData, isLoading: bucketsLoading, refetch } = useBuckets();
  const buckets = bucketsData?.success ? (Array.isArray(bucketsData.data) ? bucketsData.data : []) : [];

  const handleRefresh = () => {
    refetch();
  };

  const handleSelectBucket = (bucketName) => {
    setSelectedBucket(bucketName);
  };

  const handleBackToBuckets = () => {
    setSelectedBucket(null);
  };

  // If a bucket is selected, show its contents
  if (selectedBucket) {
    return (
      <DashboardLayout>
        <ObjectList 
          bucket={selectedBucket} 
          onBack={handleBackToBuckets}
        />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-secondary-900 dark:text-white">
              Storage Buckets
            </h1>
            <p className="text-secondary-600 dark:text-secondary-400 mt-1">
              Manage your object storage buckets and their contents
            </p>
          </div>
          
          <div className="flex items-center space-x-3">
            <button
              onClick={handleRefresh}
              disabled={bucketsLoading}
              className="p-2 text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white hover:bg-secondary-100 dark:hover:bg-secondary-700 rounded-lg transition-colors"
              title="Refresh"
            >
              <RefreshCw className={`w-5 h-5 ${bucketsLoading ? 'animate-spin' : ''}`} />
            </button>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowCreateModal(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create Bucket</span>
            </motion.button>
          </div>
        </div>

        {/* Controls Section */}
        <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-secondary-400" />
              <input
                type="text"
                placeholder="Search buckets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-secondary-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-700 text-secondary-900 dark:text-white placeholder-secondary-500 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            {/* View Mode Toggle */}
            <div className="flex rounded-lg border border-secondary-300 dark:border-secondary-600 overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' 
                  ? 'bg-primary-500 text-white' 
                  : 'bg-white dark:bg-secondary-700 text-secondary-600 dark:text-secondary-400 hover:bg-secondary-50 dark:hover:bg-secondary-600'
                } transition-colors`}
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 ${viewMode === 'list' 
                  ? 'bg-primary-500 text-white' 
                  : 'bg-white dark:bg-secondary-700 text-secondary-600 dark:text-secondary-400 hover:bg-secondary-50 dark:hover:bg-secondary-600'
                } transition-colors`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stats */}
          {buckets.length > 0 && (
            <div className="mt-4 pt-4 border-t border-secondary-200 dark:border-secondary-700">
              <div className="flex items-center space-x-6 text-sm text-secondary-600 dark:text-secondary-400">
                <span>{buckets.length} bucket{buckets.length !== 1 ? 's' : ''}</span>
                <span>{buckets.reduce((sum, bucket) => sum + (bucket.object_count || 0), 0)} total objects</span>
                <span>{buckets.reduce((sum, bucket) => sum + (bucket.size || 0), 0)} bytes used</span>
              </div>
            </div>
          )}
        </div>

        {/* Bucket List */}
        <BucketList 
          buckets={buckets}
          loading={bucketsLoading}
          viewMode={viewMode}
          searchQuery={searchQuery}
          onSelectBucket={handleSelectBucket}
        />

        {/* Create Bucket Modal */}
        <CreateBucketModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
        />
      </div>
    </DashboardLayout>
  );
};

export default BucketsPage;