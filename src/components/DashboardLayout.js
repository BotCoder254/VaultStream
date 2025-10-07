import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  FolderOpen,
  Upload,
  Activity,
  HelpCircle,
  Search,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  Moon,
  Sun
} from 'lucide-react';
import { useAuth } from '../services/AuthContext';
import { useDarkMode } from '../hooks';
import SearchModal from './SearchModal';

const DashboardLayout = ({ children, breadcrumb = [] }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [isDark, toggleDarkMode] = useDarkMode();
  
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Keyboard shortcut for search
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowSearchModal(true);
      }
      if (e.key === 'Escape') {
        setShowSearchModal(false);
        setUserDropdownOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navItems = [
    {
      icon: LayoutDashboard,
      label: 'Dashboard',
      path: '/dashboard',
      color: 'text-blue-500'
    },
    {
      icon: FolderOpen,
      label: 'Buckets',
      path: '/dashboard/buckets',
      color: 'text-green-500'
    },
    {
      icon: Upload,
      label: 'Upload',
      path: '/dashboard/upload',
      color: 'text-purple-500'
    },
    {
      icon: Activity,
      label: 'Activity',
      path: '/dashboard/activity',
      color: 'text-orange-500'
    },
    {
      icon: HelpCircle,
      label: 'Help',
      path: '/dashboard/help',
      color: 'text-gray-500'
    }
  ];

  const handleLogout = async () => {
    try {
      await logout();
      // Navigation is handled by logout function through window.location.replace
    } catch (error) {
      console.error('Logout error:', error);
      // Force navigation even if logout fails
      navigate('/');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setShowSearchModal(true);
  };

  const handleObjectSelect = (object) => {
    // Navigate to the bucket and select the object
    const bucketName = object.metadata?.bucket || object.bucket;
    if (bucketName) {
      navigate(`/dashboard/buckets/${bucketName}`, { 
        state: { selectedObject: object.key } 
      });
    }
  };

  const isActive = (path) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-secondary-900 flex">
      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{
          width: sidebarCollapsed ? '4rem' : '16rem'
        }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="fixed left-0 top-0 h-full bg-white dark:bg-secondary-800 border-r border-gray-200 dark:border-secondary-700 flex flex-col shadow-lg z-30"
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-200 dark:border-secondary-700">
          <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
            {!sidebarCollapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex items-center space-x-2"
              >
                <div className="w-8 h-8 bg-primary-600 dark:bg-primary-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">VS</span>
                </div>
                <span className="font-semibold text-gray-900 dark:text-white">VaultStream</span>
              </motion.div>
            )}
            
            {sidebarCollapsed && (
              <div className="w-8 h-8 bg-primary-600 dark:bg-primary-500 rounded-lg flex items-center justify-center mb-2">
                <span className="text-white font-bold text-sm">VS</span>
              </div>
            )}
            
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className={`p-2 hover:bg-gray-100 dark:hover:bg-secondary-700 rounded-lg transition-colors ${sidebarCollapsed ? 'mt-2' : ''}`}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? (
                <Menu className="w-6 h-6 text-gray-500" />
              ) : (
                <ChevronLeft className="w-5 h-5 text-gray-500" />
              )}
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`
                  relative flex items-center ${sidebarCollapsed ? 'justify-center' : 'space-x-3'} px-3 py-3 rounded-lg text-sm font-medium transition-all duration-200
                  ${active 
                    ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400' 
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-secondary-700 hover:text-gray-900 dark:hover:text-white'
                  }
                `}
                title={sidebarCollapsed ? item.label : ''}
              >
                <Icon className={`${sidebarCollapsed ? 'w-6 h-6' : 'w-5 h-5'} ${active ? item.color : ''}`} />
                {!sidebarCollapsed && (
                  <motion.span
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    {item.label}
                  </motion.span>
                )}
                
                {/* Active indicator */}
                {active && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute left-0 w-1 h-8 bg-primary-500 rounded-r-full"
                  />
                )}
              </Link>
            );
          })}
        </nav>
        
        {/* Sidebar Footer with Logout */}
        <div className="p-4 border-t border-gray-200 dark:border-secondary-700">
          <button
            onClick={handleLogout}
            className={`
              w-full relative flex items-center ${sidebarCollapsed ? 'justify-center' : 'space-x-3'} px-3 py-3 rounded-lg text-sm font-medium transition-all duration-200
              text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20
            `}
            title={sidebarCollapsed ? 'Sign out' : ''}
          >
            <LogOut className={`${sidebarCollapsed ? 'w-6 h-6' : 'w-5 h-5'}`} />
            {!sidebarCollapsed && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
              >
                Sign out
              </motion.span>
            )}
          </button>
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <div 
        className="flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out"
        style={{ marginLeft: sidebarCollapsed ? '4rem' : '16rem' }}
      >
        {/* Top Header */}
        <header className="bg-white dark:bg-secondary-800 border-b border-gray-200 dark:border-secondary-700 px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Search Bar */}
            <div className="flex-1 max-w-xl">
              <button 
                onClick={() => setShowSearchModal(true)}
                className="relative w-full text-left"
              >
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <div className="w-full pl-10 pr-4 py-2.5 bg-gray-100 dark:bg-secondary-700 border-0 rounded-lg text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-secondary-600 transition-colors">
                  Search objects, buckets... ⌘K
                </div>
              </button>
            </div>

            {/* Right side controls */}
            <div className="flex items-center space-x-4">
              {/* Upload Button */}
              <Link
                to="/dashboard/upload"
                className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
              >
                <Upload className="w-4 h-4" />
                <span>Upload</span>
              </Link>

              {/* Dark mode toggle */}
              <button
                onClick={toggleDarkMode}
                className="p-2.5 hover:bg-gray-100 dark:hover:bg-secondary-700 rounded-lg transition-colors"
              >
                {isDark ? (
                  <Sun className="w-5 h-5 text-gray-500" />
                ) : (
                  <Moon className="w-5 h-5 text-gray-500" />
                )}
              </button>

              {/* User Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center space-x-2 p-2 hover:bg-gray-100 dark:hover:bg-secondary-700 rounded-lg transition-colors"
                >
                  <div className="w-8 h-8 bg-primary-600 dark:bg-primary-500 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {user?.username || 'User'}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {user?.email || 'user@example.com'}
                    </div>
                  </div>
                </button>

                {/* User Dropdown Menu */}
                <AnimatePresence>
                  {userDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="absolute right-0 mt-2 w-56 bg-white dark:bg-secondary-800 rounded-lg shadow-lg border border-gray-200 dark:border-secondary-700 py-2 z-50"
                    >
                      <div className="px-4 py-2 border-b border-gray-200 dark:border-secondary-700">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {user?.username || 'User'}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {user?.email || 'user@example.com'}
                        </div>
                      </div>
                      
                      <Link
                        to="/dashboard/settings"
                        className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-secondary-700"
                        onClick={() => setUserDropdownOpen(false)}
                      >
                        <Settings className="w-4 h-4" />
                        <span>Settings</span>
                      </Link>
                      
                      <button
                        onClick={handleLogout}
                        className="flex items-center space-x-2 w-full px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-secondary-700"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign out</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Breadcrumb */}
          {breadcrumb.length > 0 && (
            <div className="flex items-center space-x-2 mt-4 text-sm text-gray-500 dark:text-gray-400">
              <Link to="/dashboard" className="hover:text-gray-700 dark:hover:text-gray-300">
                Dashboard
              </Link>
              {breadcrumb.map((item, index) => (
                <React.Fragment key={index}>
                  <span>/</span>
                  {item.href ? (
                    <Link to={item.href} className="hover:text-gray-700 dark:hover:text-gray-300">
                      {item.label}
                    </Link>
                  ) : (
                    <span className="text-gray-900 dark:text-white font-medium">
                      {item.label}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>

      {/* Click outside to close dropdowns */}
      {userDropdownOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setUserDropdownOpen(false)}
        />
      )}

      {/* Search Modal */}
      <SearchModal
        isOpen={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        onObjectSelect={handleObjectSelect}
      />
    </div>
  );
};

export default DashboardLayout;