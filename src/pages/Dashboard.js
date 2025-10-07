import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  HardDrive, 
  Plus, 
  Upload, 
  Grid, 
  List,
  RefreshCw,
  Eye,
  Activity,
  TrendingUp,
  Database
} from 'lucide-react';
import { useAuth } from '../services/AuthContext';
import { useBuckets, useDemoBuckets } from '../services/queries';
import { formatDate, formatFileSize } from '../utils/helpers';
import DashboardLayout from '../components/DashboardLayout';
import BucketList from '../components/BucketList';
import ObjectList from '../components/ObjectList';
import CreateBucketModal from '../components/CreateBucketModal';
import UploadModal from '../components/UploadModal';
import DemoSection from '../components/DemoSection';

const Dashboard = () => {
  const { user } = useAuth();
  const [selectedBucket, setSelectedBucket] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateBucketModal, setShowCreateBucketModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDemoSection, setShowDemoSection] = useState(false);

  const { data: bucketsData, isLoading: bucketsLoading, refetch: refetchBuckets } = useBuckets();
  const { data: demoBucketsData } = useDemoBuckets();

  const buckets = bucketsData?.success ? (Array.isArray(bucketsData.data) ? bucketsData.data : []) : [];
  const demoBuckets = demoBucketsData?.success ? demoBucketsData.data.buckets : [];

  // Calculate statistics
  const totalBuckets = buckets.length;
  const totalObjects = buckets.reduce((sum, bucket) => sum + (bucket.object_count || 0), 0);
  const totalSize = buckets.reduce((sum, bucket) => sum + (bucket.size || 0), 0);

  return (
    <DashboardLayout>
      {selectedBucket ? (
        <ObjectList bucket={selectedBucket} onBack={() => setSelectedBucket(null)} />
      ) : (
        <div className="space-y-6">
          {/* Welcome Section */}
          <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Welcome back, {user?.username || 'User'}!
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  Here's your storage overview and recent activity.
                </p>
              </div>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowDemoSection(!showDemoSection)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  showDemoSection
                    ? 'bg-accent-100 dark:bg-accent-900/30 text-accent-700 dark:text-accent-300'
                    : 'bg-gray-100 dark:bg-secondary-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-secondary-600'
                }`}
              >
                <Eye className="w-4 h-4 inline mr-2" />
                {showDemoSection ? 'Hide Demo' : 'View Demo'}
              </motion.button>
            </div>
          </div>

          {showDemoSection ? (
            <DemoSection onClose={() => setShowDemoSection(false)} />
          ) : (
            <>
              {/* Statistics Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-white dark:bg-secondary-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Buckets</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-white">{totalBuckets}</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                      <Database className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-white dark:bg-secondary-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Objects</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-white">{totalObjects}</p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                      <Upload className="w-6 h-6 text-green-600 dark:text-green-400" />
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="bg-white dark:bg-secondary-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Storage</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        {formatFileSize(totalSize)}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                      <HardDrive className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="bg-white dark:bg-secondary-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Activity</p>
                      <p className="text-3xl font-bold text-gray-900 dark:text-white">
                        <TrendingUp className="w-8 h-8 text-green-500" />
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
                      <Activity className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h2>
                <div className="flex flex-wrap gap-4">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowCreateBucketModal(true)}
                    className="flex items-center space-x-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Bucket</span>
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowUploadModal(true)}
                    className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Files</span>
                  </motion.button>

                  <motion.button
                    whileHover={{ rotate: 180 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => refetchBuckets()}
                    className="flex items-center space-x-2 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Refresh</span>
                  </motion.button>
                </div>
              </div>

              {/* View Mode Controls */}
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Your Buckets</h2>
                <div className="flex items-center space-x-4">
                  {/* Search Bar */}
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search buckets..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-64 px-4 py-2 border border-gray-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-700 text-secondary-900 dark:text-white placeholder-secondary-500 dark:placeholder-secondary-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  
                  <div className="flex rounded-lg border border-gray-300 dark:border-secondary-600 overflow-hidden">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-2 ${viewMode === 'grid' 
                        ? 'bg-primary-500 text-white' 
                        : 'bg-white dark:bg-secondary-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-secondary-600'
                      } transition-colors`}
                    >
                      <Grid className="w-4 h-4" />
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

              {/* Buckets List */}
              <BucketList
                buckets={buckets}
                loading={bucketsLoading}
                viewMode={viewMode}
                searchQuery={searchQuery}
                onSelectBucket={setSelectedBucket}
              />
            </>
          )}
        </div>
      )}

      {/* Modals */}
      <CreateBucketModal
        isOpen={showCreateBucketModal}
        onClose={() => setShowCreateBucketModal(false)}
        onSuccess={() => {
          setShowCreateBucketModal(false);
          refetchBuckets();
        }}
      />

      <UploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        buckets={buckets}
        onSuccess={() => {
          setShowUploadModal(false);
          refetchBuckets();
        }}
      />
    </DashboardLayout>
  );
};

export default Dashboard;