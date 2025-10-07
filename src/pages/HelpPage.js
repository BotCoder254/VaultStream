import React from 'react';
import { motion } from 'framer-motion';
import { 
  HelpCircle, 
  Book, 
  MessageCircle, 
  Mail, 
  ExternalLink,
  Code,
  Zap,
  Shield,
  Database
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';

const HelpPage = () => {
  const faqItems = [
    {
      question: "How do I create a new bucket?",
      answer: "Navigate to the Buckets page and click the 'Create Bucket' button. Enter a unique bucket name and configure your settings. Bucket names must be globally unique and follow S3 naming conventions."
    },
    {
      question: "What file types can I upload?",
      answer: "VaultStream supports all file types. Common formats like images, videos, documents, and archives are automatically recognized with appropriate icons and previews."
    },
    {
      question: "How do I share files with others?",
      answer: "Click the share button on any file to generate a secure, time-limited link. You can set expiration times and access controls for shared links."
    },
    {
      question: "Is my data secure?",
      answer: "Yes, VaultStream uses industry-standard encryption for data at rest and in transit. All access is authenticated and logged for security auditing."
    },
    {
      question: "Can I use the S3 API?",
      answer: "Absolutely! VaultStream is fully compatible with the Amazon S3 API, so you can use any S3-compatible tools and SDKs."
    }
  ];

  const features = [
    {
      icon: Database,
      title: "S3-Compatible API",
      description: "Full compatibility with Amazon S3 API for seamless integration with existing tools and workflows."
    },
    {
      icon: Shield,
      title: "Security First",
      description: "Enterprise-grade security with encryption, access controls, and comprehensive audit logging."
    },
    {
      icon: Zap,
      title: "High Performance",
      description: "Optimized for speed with efficient storage, caching, and streaming capabilities."
    },
    {
      icon: Code,
      title: "Developer Friendly",
      description: "RESTful API, SDKs, and comprehensive documentation for easy integration."
    }
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-secondary-900 dark:text-white">
              Help & Support
            </h1>
            <p className="text-secondary-600 dark:text-secondary-400 mt-1">
              Get help with VaultStream features and functionality
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6 cursor-pointer"
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                <Book className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold text-secondary-900 dark:text-white">
                  Documentation
                </h3>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">
                  Complete API reference and guides
                </p>
              </div>
              <ExternalLink className="w-4 h-4 text-secondary-400" />
            </div>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6 cursor-pointer"
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-green-50 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                <MessageCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h3 className="font-semibold text-secondary-900 dark:text-white">
                  Community Forum
                </h3>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">
                  Connect with other users
                </p>
              </div>
              <ExternalLink className="w-4 h-4 text-secondary-400" />
            </div>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6 cursor-pointer"
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-purple-50 dark:bg-purple-900/20 rounded-lg flex items-center justify-center">
                <Mail className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h3 className="font-semibold text-secondary-900 dark:text-white">
                  Contact Support
                </h3>
                <p className="text-sm text-secondary-600 dark:text-secondary-400">
                  Get direct help from our team
                </p>
              </div>
              <ExternalLink className="w-4 h-4 text-secondary-400" />
            </div>
          </motion.div>
        </div>

        {/* Features Overview */}
        <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
          <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-6">
            Key Features
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((feature, index) => {
              const IconComponent = feature.icon;
              
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-start space-x-4"
                >
                  <div className="w-10 h-10 bg-primary-50 dark:bg-primary-900/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <IconComponent className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-secondary-900 dark:text-white mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-secondary-600 dark:text-secondary-400">
                      {feature.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
          <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-6">
            Frequently Asked Questions
          </h2>
          
          <div className="space-y-6">
            {faqItems.map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="border-l-4 border-primary-500 pl-4"
              >
                <h3 className="font-semibold text-secondary-900 dark:text-white mb-2">
                  {item.question}
                </h3>
                <p className="text-secondary-600 dark:text-secondary-400 leading-relaxed">
                  {item.answer}
                </p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* API Information */}
        <div className="bg-white dark:bg-secondary-800 rounded-xl shadow-sm border border-gray-200 dark:border-secondary-700 p-6">
          <h2 className="text-xl font-semibold text-secondary-900 dark:text-white mb-4">
            API Information
          </h2>
          
          <div className="bg-secondary-50 dark:bg-secondary-700 rounded-lg p-4 mb-4">
            <h3 className="font-semibold text-secondary-900 dark:text-white mb-2">
              Base URL
            </h3>
            <code className="text-sm font-mono text-primary-600 dark:text-primary-400">
              http://localhost:8080/api
            </code>
          </div>

          <div className="bg-secondary-50 dark:bg-secondary-700 rounded-lg p-4">
            <h3 className="font-semibold text-secondary-900 dark:text-white mb-2">
              Authentication
            </h3>
            <p className="text-sm text-secondary-600 dark:text-secondary-400 mb-2">
              Include your auth token in the Authorization header:
            </p>
            <code className="text-sm font-mono text-primary-600 dark:text-primary-400">
              Authorization: Bearer YOUR_TOKEN_HERE
            </code>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default HelpPage;