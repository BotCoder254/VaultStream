import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Activity as ActivityIcon, 
  Upload, 
  Download, 
  Trash2, 
  Eye, 
  Clock, 
  User, 
  Filter,
  Calendar,
  MoreHorizontal
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { formatDate } from '../utils/helpers';

const ActivityPage = () => {
  const [filterType, setFilterType] = useState('all');
  const [timeRange, setTimeRange] = useState('today');

  // Mock activity data - in real app this would come from API
  const activities = [
    {
      id: 1,
      type: 'upload',
      action: 'Uploaded file',
      target: 'documents/report.pdf',
      bucket: 'work-documents',
      timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
      user: 'You',
      status: 'completed'
    },
    {
      id: 2,
      type: 'download',
      action: 'Downloaded file',
      target: 'images/logo.png',
      bucket: 'assets',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
      user: 'You',
      status: 'completed'
    },
    {
      id: 3,
      type: 'delete',
      action: 'Deleted file',
      target: 'temp/old-backup.zip',
      bucket: 'backups',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4), // 4 hours ago
      user: 'You',
      status: 'completed'
    },
    {
      id: 4,
      type: 'view',
      action: 'Viewed file',
      target: 'videos/demo.mp4',
      bucket: 'media',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6), // 6 hours ago
      user: 'You',
      status: 'completed'
    },
    {
      id: 5,
      type: 'upload',
      action: 'Upload failed',
      target: 'large-file.zip',
      bucket: 'uploads',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
      user: 'You',
      status: 'error'
    }
  ];

  const getActivityIcon = (type) => {
    const iconMap = {
      upload: Upload,
      download: Download,
      delete: Trash2,
      view: Eye,
    };
    return iconMap[type] || ActivityIcon;
  };

  const getActivityColor = (type, status) => {
    if (status === 'error') {
      return 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20';
    }
    
    const colorMap = {
      upload: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20',
      download: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20',
      delete: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20',
      view: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20',
    };
    return colorMap[type] || 'text-secondary-600 dark:text-secondary-400 bg-secondary-50 dark:bg-secondary-800';
  };

  const filteredActivities = activities.filter(activity => {
    if (filterType === 'all') return true;
    return activity.type === filterType;
  });

  const filterOptions = [
    { value: 'all', label: 'All Activity' },
    { value: 'upload', label: 'Uploads' },
    { value: 'download', label: 'Downloads' },
    { value: 'delete', label: 'Deletions' },
    { value: 'view', label: 'Views' }
  ];

  const timeRangeOptions = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' },
    { value: 'all', label: 'All Time' }
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-secondary-900 dark:text-white">
              Activity Log
            </h1>
            <p className="text-secondary-600 dark:text-secondary-400 mt-1">
              Track all actions and events in your storage system
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                Activity Type
              </label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full px-3 py-2 border border-secondary-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-700 text-secondary-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                {filterOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="flex-1">
              <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
                Time Range
              </label>
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="w-full px-3 py-2 border border-secondary-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-700 text-secondary-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                {timeRangeOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Activity Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-green-50 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                <Upload className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-secondary-900 dark:text-white">24</p>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">Uploads</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                <Download className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-secondary-900 dark:text-white">18</p>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">Downloads</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-purple-50 dark:bg-purple-900/20 rounded-lg flex items-center justify-center">
                <Eye className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-secondary-900 dark:text-white">156</p>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">Views</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-red-50 dark:bg-red-900/20 rounded-lg flex items-center justify-center">
                <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-secondary-900 dark:text-white">7</p>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">Deletions</p>
              </div>
            </div>
          </div>
        </div>

        {/* Activity List */}
        <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700">
          <div className="p-6 border-b border-secondary-200 dark:border-secondary-700">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">
              Recent Activity
            </h2>
          </div>
          
          <div className="divide-y divide-secondary-200 dark:divide-secondary-700">
            {filteredActivities.length === 0 ? (
              <div className="p-8 text-center">
                <ActivityIcon className="w-12 h-12 text-secondary-400 mx-auto mb-4" />
                <p className="text-secondary-600 dark:text-secondary-400">
                  No activity found for the selected filters
                </p>
              </div>
            ) : (
              filteredActivities.map((activity) => {
                const IconComponent = getActivityIcon(activity.type);
                
                return (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-6 hover:bg-secondary-50 dark:hover:bg-secondary-700/50 transition-colors"
                  >
                    <div className="flex items-start space-x-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${getActivityColor(activity.type, activity.status)}`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <p className="font-medium text-secondary-900 dark:text-white">
                            {activity.action}
                          </p>
                          {activity.status === 'error' && (
                            <span className="px-2 py-1 text-xs font-medium bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-full">
                              Failed
                            </span>
                          )}
                        </div>
                        
                        <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-1">
                          <span className="font-medium">{activity.target}</span> in <span className="font-medium">{activity.bucket}</span>
                        </p>
                        
                        <div className="flex items-center space-x-4 text-xs text-secondary-500 dark:text-secondary-400">
                          <div className="flex items-center space-x-1">
                            <User className="w-3 h-3" />
                            <span>{activity.user}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>{formatDate(activity.timestamp)}</span>
                          </div>
                        </div>
                      </div>
                      
                      <button className="p-1 text-secondary-400 hover:text-secondary-600 dark:hover:text-secondary-300 opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ActivityPage;