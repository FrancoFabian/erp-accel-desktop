import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Monitor, Settings, Activity, ChevronDown, ChevronUp } from 'lucide-react';
import { HealthIndicator } from './HealthIndicator';
import { SSLConfigPanel } from './SSLConfigPanel';

interface SystemMonitoringPanelProps {
  className?: string;
}

export const SystemMonitoringPanel: React.FC<SystemMonitoringPanelProps> = ({ className = '' }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'health' | 'ssl'>('health');

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden ${className}`}
    >
      {/* Header */}
      <div 
        className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white cursor-pointer"
        onClick={toggleExpanded}
      >
        <div className="flex items-center">
          <Monitor className="h-6 w-6" />
          <h3 className="ml-2 text-lg font-semibold">
            Monitoreo del Sistema
          </h3>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-sm opacity-75">
            {isExpanded ? 'Ocultar' : 'Mostrar'} detalles
          </span>
          {isExpanded ? (
            <ChevronUp className="h-5 w-5" />
          ) : (
            <ChevronDown className="h-5 w-5" />
          )}
        </div>
      </div>

      {/* Content */}
      <motion.div
        initial={false}
        animate={{
          height: isExpanded ? 'auto' : 0,
          opacity: isExpanded ? 1 : 0
        }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="overflow-hidden"
      >
        <div className="p-6">
          {/* Tab Navigation */}
          <div className="flex space-x-1 mb-6 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={() => setActiveTab('health')}
              className={`flex-1 flex items-center justify-center py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'health'
                  ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <Activity className="h-4 w-4 mr-2" />
              Estado del Sistema
            </button>
            <button
              onClick={() => setActiveTab('ssl')}
              className={`flex-1 flex items-center justify-center py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'ssl'
                  ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <Settings className="h-4 w-4 mr-2" />
              Configuración SSL
            </button>
          </div>

          {/* Tab Content */}
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'health' && (
              <HealthIndicator 
                refreshInterval={30000}
                showDetails={true}
              />
            )}
            
            {activeTab === 'ssl' && (
              <SSLConfigPanel />
            )}
          </motion.div>
        </div>
      </motion.div>

      {/* Compact View - Always visible */}
      {!isExpanded && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-4 border-t border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-300">
            <span>Sistema funcionando</span>
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                <span>Online</span>
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                <span>SSL Permisivo</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}; 