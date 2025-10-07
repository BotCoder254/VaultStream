import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  HardDrive, 
  Shield, 
  Zap, 
  Globe, 
  ArrowRight, 
  Play,
  CheckCircle,
  Sun,
  Moon,
  Code,
  Database,
  Lock
} from 'lucide-react';
import { useHealth } from '../services/queries';
import { useDarkMode } from '../hooks';
import LoadingScreen from '../components/LoadingScreen';
import DemoSection from '../components/DemoSection';

const LandingPage = () => {
  const [isDark, toggleDarkMode] = useDarkMode();
  const { data: healthData, isLoading: healthLoading, error: healthError } = useHealth();
  const [isRetrying, setIsRetrying] = useState(false);

  const retryHealthCheck = async () => {
    setIsRetrying(true);
    // Refetch will happen automatically due to React Query
    setTimeout(() => setIsRetrying(false), 1000);
  };

  if (healthLoading && !healthData) {
    return <LoadingScreen message="Checking server status..." />;
  }

  return (
    <div className="min-h-screen bg-white dark:bg-secondary-900 text-secondary-900 dark:text-white">
      {/* Header */}
      <motion.header
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="absolute top-0 left-0 right-0 z-50 p-6"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <motion.div
              whileHover={{ rotate: 180 }}
              transition={{ duration: 0.3 }}
            >
              <HardDrive className="w-8 h-8 text-primary-600 dark:text-primary-400" />
            </motion.div>
            <span className="text-xl font-bold">VaultStream</span>
          </div>

          <div className="flex items-center space-x-4">
            {/* Dark Mode Toggle */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={toggleDarkMode}
              className="p-2 rounded-lg bg-secondary-100 dark:bg-secondary-800 hover:bg-secondary-200 dark:hover:bg-secondary-700 transition-colors"
            >
              {isDark ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </motion.button>

            <Link
              to="/login"
              className="px-4 py-2 text-secondary-700 dark:text-secondary-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </motion.header>

      {/* Hero Section */}
      <section className="min-h-screen flex items-center justify-center px-6 pt-20 relative overflow-hidden bg-cover bg-center bg-no-repeat" style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1518709268805-4e9042af2176?ixlib=rb-4.0.3&auto=format&fit=crop&w=2025&q=80")' }}>
        {/* Background overlay */}
        <div className="absolute inset-0 bg-white/90 dark:bg-secondary-900/90 backdrop-blur-sm"></div>
        
        <div className="relative z-10 max-w-4xl mx-auto text-center">
          {/* Animated Logo */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.8, type: 'spring', stiffness: 100 }}
            className="mb-8"
          >
            <div className="relative mx-auto w-24 h-24">
              <motion.div
                animate={{ 
                  boxShadow: [
                    '0 0 20px rgba(59, 130, 246, 0.3)',
                    '0 0 40px rgba(59, 130, 246, 0.6)',
                    '0 0 20px rgba(59, 130, 246, 0.3)'
                  ]
                }}
                transition={{ duration: 3, repeat: Infinity }}
                className="w-full h-full bg-primary-600 dark:bg-primary-500 rounded-2xl flex items-center justify-center"
              >
                <HardDrive className="w-12 h-12 text-white" />
              </motion.div>
            </div>
          </motion.div>

          {/* Main Heading */}
          <motion.h1
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="text-5xl md:text-7xl font-bold mb-6 text-primary-600 dark:text-primary-400"
          >
            VaultStream
          </motion.h1>

          {/* Tagline */}
          <motion.p
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.8 }}
            className="text-xl md:text-2xl text-secondary-600 dark:text-secondary-400 mb-4 font-light"
          >
            Fast local object storage with S3-compatible API
          </motion.p>

          <motion.p
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.7, duration: 0.8 }}
            className="text-lg text-secondary-500 dark:text-secondary-500 mb-12 max-w-2xl mx-auto"
          >
            Professional-grade object storage built with Go and React. 
            Secure, scalable, and lightning-fast file management at your fingertips.
          </motion.p>

          {/* Server Status */}
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.9, duration: 0.8 }}
            className="mb-12"
          >
            {healthError ? (
              <div className="bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-lg p-4 max-w-md mx-auto">
                <div className="flex items-center justify-center space-x-2 text-error-600 dark:text-error-400 mb-2">
                  <div className="w-2 h-2 bg-error-500 rounded-full" />
                  <span className="font-medium">Server Offline</span>
                </div>
                <p className="text-sm text-error-600 dark:text-error-400 mb-3">
                  Unable to connect to VaultStream server
                </p>
                <button
                  onClick={retryHealthCheck}
                  disabled={isRetrying}
                  className="px-4 py-2 bg-error-600 hover:bg-error-700 disabled:opacity-50 text-white rounded-lg text-sm transition-colors"
                >
                  {isRetrying ? 'Retrying...' : 'Retry Connection'}
                </button>
              </div>
            ) : (
              <div className="bg-success-50 dark:bg-success-900/20 border border-success-200 dark:border-success-800 rounded-lg p-4 max-w-md mx-auto">
                <div className="flex items-center justify-center space-x-2 text-success-600 dark:text-success-400 mb-2">
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="w-2 h-2 bg-success-500 rounded-full"
                  />
                  <span className="font-medium">Server Online</span>
                </div>
                <p className="text-sm text-success-600 dark:text-success-400">
                  VaultStream v{healthData?.data?.version || '1.0.0'} ready
                </p>
              </div>
            )}
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 1.1, duration: 0.8 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Link to="/login">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="group px-8 py-4 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center space-x-2"
              >
                <span>Sign In</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </motion.button>
            </Link>

            <Link to="/demo">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="group px-8 py-4 bg-white dark:bg-secondary-800 border-2 border-secondary-200 dark:border-secondary-700 hover:border-primary-300 dark:hover:border-primary-600 text-secondary-900 dark:text-white rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center space-x-2"
              >
                <Play className="w-5 h-5" />
                <span>Explore Demo</span>
              </motion.button>
            </Link>
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-6 h-10 border-2 border-secondary-300 dark:border-secondary-600 rounded-full flex justify-center"
          >
            <div className="w-1 h-3 bg-secondary-300 dark:bg-secondary-600 rounded-full mt-2" />
          </motion.div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6 bg-secondary-50 dark:bg-secondary-800/50">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold mb-4">Why Choose VaultStream?</h2>
            <p className="text-xl text-secondary-600 dark:text-secondary-400 max-w-3xl mx-auto">
              Built for developers and teams who need reliable, fast, and secure object storage 
              with modern tooling and S3-compatible APIs.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Zap,
                title: 'Lightning Fast',
                description: 'Built with Go for maximum performance. Local filesystem storage ensures minimal latency.',
                color: 'text-warning-500',
              },
              {
                icon: Shield,
                title: 'Secure by Default',
                description: 'JWT authentication, secure cookies, and proper access controls protect your data.',
                color: 'text-success-500',
              },
              {
                icon: Code,
                title: 'S3 Compatible',
                description: 'Drop-in replacement for S3 with REST API. Use existing tools and SDKs.',
                color: 'text-primary-500',
              },
              {
                icon: Database,
                title: 'Local Storage',
                description: 'Your data stays on your infrastructure. No vendor lock-in, full control.',
                color: 'text-accent-500',
              },
              {
                icon: Globe,
                title: 'Modern UI',
                description: 'Beautiful React interface with dark mode, animations, and responsive design.',
                color: 'text-primary-500',
              },
              {
                icon: Lock,
                title: 'Enterprise Ready',
                description: 'Built for production with proper logging, monitoring, and scalability in mind.',
                color: 'text-secondary-500',
              },
            ].map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ y: 50, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.8, delay: index * 0.1 }}
                viewport={{ once: true }}
                whileHover={{ y: -5 }}
                className="bg-white dark:bg-secondary-800 rounded-xl p-8 shadow-soft hover:shadow-lg transition-all duration-300"
              >
                <div className={`w-12 h-12 ${feature.color} mb-4`}>
                  <feature.icon className="w-full h-full" />
                </div>
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-secondary-600 dark:text-secondary-400 leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack Section */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold mb-4">Built with Modern Technology</h2>
            <p className="text-xl text-secondary-600 dark:text-secondary-400 mb-12">
              VaultStream leverages the best tools and frameworks for reliability and performance.
            </p>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { name: 'Go', desc: 'Backend API' },
              { name: 'React', desc: 'Frontend UI' },
              { name: 'Tailwind', desc: 'Styling' },
              { name: 'Framer Motion', desc: 'Animations' },
            ].map((tech, index) => (
              <motion.div
                key={tech.name}
                initial={{ scale: 0, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                whileHover={{ scale: 1.1 }}
                className="p-6 bg-white dark:bg-secondary-800 rounded-xl shadow-soft hover:shadow-lg transition-all duration-300"
              >
                <div className="text-2xl font-bold text-primary-600 dark:text-primary-400 mb-2">
                  {tech.name}
                </div>
                <div className="text-sm text-secondary-600 dark:text-secondary-400">
                  {tech.desc}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Demo Section */}
      <section className="py-20 px-6 bg-white dark:bg-secondary-900">
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <DemoSection />
        </motion.div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 bg-primary-600 dark:bg-primary-700 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold mb-4">Ready to Get Started?</h2>
            <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
              Join thousands of developers already using VaultStream for their object storage needs.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link to="/register">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-8 py-4 bg-white text-primary-600 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  Create Account
                </motion.button>
              </Link>

              <Link to="/demo">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-8 py-4 border-2 border-white text-white hover:bg-white hover:text-primary-600 rounded-xl font-semibold text-lg transition-all duration-200"
                >
                  Try Demo
                </motion.button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 bg-secondary-900 dark:bg-secondary-950 text-secondary-400">
        <div className="max-w-6xl mx-auto text-center">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <HardDrive className="w-6 h-6 text-primary-400" />
            <span className="text-lg font-semibold text-white">VaultStream</span>
          </div>
          <p className="text-sm">
            © 2024 VaultStream. Professional object storage solution.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;