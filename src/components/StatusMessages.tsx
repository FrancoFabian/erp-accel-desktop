import React, { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, CheckCircle, AlertCircle, XCircle, Info } from 'lucide-react';
import { SyncProgressMessage } from '../types/sync.types';

interface StatusMessagesProps {
  messages: SyncProgressMessage[];
  maxHeight?: string;
}

export const StatusMessages: React.FC<StatusMessagesProps> = ({
  messages,
  maxHeight = 'max-h-64',
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle size={16} className="text-green-500" />;
      case 'ERROR':
        return <XCircle size={16} className="text-red-500" />;
      case 'STARTED':
      case 'CATEGORY_STARTED':
        return <Info size={16} className="text-blue-500" />;
      default:
        return <Clock size={16} className="text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'border-l-green-500 bg-green-50 dark:bg-green-900/20';
      case 'ERROR':
        return 'border-l-red-500 bg-red-50 dark:bg-red-900/20';
      case 'STARTED':
      case 'CATEGORY_STARTED':
        return 'border-l-blue-500 bg-blue-50 dark:bg-blue-900/20';
      default:
        return 'border-l-gray-500 bg-gray-50 dark:bg-gray-800/50';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div className="bg-white dark:bg-activityDark rounded-lg border border-gray-200 dark:border-gray-900 shadow-sm">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Registro de Actividad
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {messages.length} mensajes
        </p>
      </div>
      
      <div className={`overflow-y-auto ${maxHeight} p-4 space-y-2`}>
        <AnimatePresence>
          {messages.map((message, index) => (
            <motion.div
              key={`${message.timestamp}-${index}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className={`border-l-4 p-3 rounded-r-lg ${getStatusColor(message.status)}`}
            >
              <div className="flex items-start gap-3">
                {getStatusIcon(message.status)}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {message.status.replace(/_/g, ' ')}
                    </p>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatTimestamp(message.timestamp)}
                    </span>
                  </div>
                  
                  {message.message && (
                    <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                      {message.message}
                    </p>
                  )}
                  
                  {message.error && (
                    <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                      Error: {message.error}
                    </p>
                  )}
                  
                  {message.currentCategoryName && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      Categoría: {message.currentCategoryName}
                    </p>
                  )}
                  
                  {message.percentage !== undefined && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      Progreso: {Math.round(message.percentage)}%
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>
      
      {messages.length === 0 && (
        <div className="p-8 text-center text-gray-500 dark:text-gray-400">
          <Clock size={32} className="mx-auto mb-2 opacity-50" />
          <p>No hay mensajes aún</p>
        </div>
      )}
    </div>
  );
};