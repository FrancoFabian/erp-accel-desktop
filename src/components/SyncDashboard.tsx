import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Play, Square, RefreshCw, Database, Activity, Clock, Users, Box } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useSyncApi } from '../hooks/useSyncApi';
import { useSyncWebSocket } from '../hooks/useSyncWebSocket';
import { ConnectionStatus } from './ConnectionStatus';
import { ProgressBar } from './ProgressBar';
import { StatusMessages } from './StatusMessages';
import { SystemMonitoringPanel } from './SystemMonitoringPanel';
import { ProxyLoadingPanel } from './ProxyLoadingPanel';
import { SyncState, SyncStats, SyncProgressMessage } from '../types/sync.types';
import { formatTimeEstimate, formatDuration } from '../utils/websocket.utils';

export const SyncDashboard: React.FC = () => {
  const [syncState, setSyncState] = useState<SyncState>('IDLE');
  const [syncStats, setSyncStats] = useState<SyncStats>({
    totalCategories: 0,
    completedCategories: 0,
    totalProducts: 0,
    processedProducts: 0,
    percentage: 0,
  });
  const [currentOperation, setCurrentOperation] = useState<string>('');
  const [estimatedTimeRemaining, setEstimatedTimeRemaining] = useState<number | undefined>();

  const { startSync, stopSync, getSyncStatus, loading: apiLoading } = useSyncApi();
  const { 
    connectionState, 
    messages, 
    isConnecting, 
    connect, 
    disconnect, 
    clearMessages,
    canReconnect 
  } = useSyncWebSocket();

  // Load persisted state from localStorage
  useEffect(() => {
    const savedState = localStorage.getItem('syscom-sync-state');
    if (savedState) {
      try {
        const { syncState: savedSyncState, syncStats: savedStats } = JSON.parse(savedState);
        setSyncState(savedSyncState);
        setSyncStats(savedStats);
      } catch (error) {
        console.error('Error loading saved state:', error);
      }
    }
  }, []);

  // Persist state to localStorage
  useEffect(() => {
    localStorage.setItem('syscom-sync-state', JSON.stringify({
      syncState,
      syncStats,
    }));
  }, [syncState, syncStats]);

  // Handle WebSocket messages
  useEffect(() => {
    const latestMessage = messages[messages.length - 1];
    if (!latestMessage) return;

    handleProgressMessage(latestMessage);
  }, [messages]);

  const handleProgressMessage = useCallback((message: SyncProgressMessage) => {
    switch (message.status) {
      case 'STARTED':
        setSyncState('SYNCING');
        setSyncStats(prev => ({
          ...prev,
          startTime: new Date(),
          totalCategories: message.totalCategories || 0,
          totalProducts: message.totalProducts || 0,
        }));
        setCurrentOperation('Iniciando sincronización...');
        toast.success('Sincronización iniciada');
        break;

      case 'CATEGORY_STARTED':
        setCurrentOperation(
          `Procesando categoría ${message.currentCategory}/${message.totalCategories}: ${message.currentCategoryName}`
        );
        setSyncStats(prev => ({
          ...prev,
          currentCategory: message.currentCategory || 0,
          totalCategories: message.totalCategories || prev.totalCategories,
        }));
        break;

      case 'PAGE_PROGRESS':
        setCurrentOperation(
          `Página ${message.currentPage}/${message.totalPages} - ${message.currentCategoryName}`
        );
        setSyncStats(prev => ({
          ...prev,
          currentPage: message.currentPage || 0,
          totalPages: message.totalPages || 0,
          processedProducts: message.processedProducts || prev.processedProducts,
          percentage: message.percentage || prev.percentage,
        }));
        setEstimatedTimeRemaining(message.estimatedTimeRemaining);
        break;

      case 'CATEGORY_COMPLETED':
        setSyncStats(prev => ({
          ...prev,
          completedCategories: message.currentCategory || prev.completedCategories,
        }));
        toast.success(`Categoría completada: ${message.currentCategoryName}`);
        break;

      case 'COMPLETED':
        setSyncState('COMPLETED');
        setSyncStats(prev => ({
          ...prev,
          endTime: new Date(),
          percentage: 100,
          duration: prev.startTime ? (Date.now() - prev.startTime.getTime()) / 1000 : 0,
        }));
        setCurrentOperation('Sincronización completada');
        setEstimatedTimeRemaining(undefined);
        toast.success('Sincronización completada exitosamente');
        break;

      case 'ERROR':
        setSyncState('ERROR');
        setCurrentOperation(`Error: ${message.error || 'Error desconocido'}`);
        setEstimatedTimeRemaining(undefined);
        toast.error(`Error en sincronización: ${message.error}`);
        break;
    }
  }, []);

  const handleStartSync = async () => {
    try {
      setSyncState('STARTING');
      setCurrentOperation('Preparando sincronización...');
      clearMessages();
      
      // Connect WebSocket first
      connect();
      
      // Start sync via API
      await startSync();
      toast.success('Sincronización iniciada');
    } catch (error) {
      setSyncState('ERROR');
      setCurrentOperation('Error al iniciar sincronización');
      toast.error('Error al iniciar sincronización');
      console.error('Error starting sync:', error);
    }
  };

  const handleStopSync = async () => {
    try {
      await stopSync();
      setSyncState('STOPPED');
      setCurrentOperation('Sincronización detenida por el usuario');
      setEstimatedTimeRemaining(undefined);
      disconnect();
      toast.success('Sincronización detenida');
    } catch (error) {
      toast.error('Error al detener sincronización');
      console.error('Error stopping sync:', error);
    }
  };

  const handleReset = () => {
    setSyncState('IDLE');
    setSyncStats({
      totalCategories: 0,
      completedCategories: 0,
      totalProducts: 0,
      processedProducts: 0,
      percentage: 0,
    });
    setCurrentOperation('');
    setEstimatedTimeRemaining(undefined);
    clearMessages();
    disconnect();
  };

  const canStartSync = syncState === 'IDLE' || syncState === 'COMPLETED' || syncState === 'ERROR' || syncState === 'STOPPED';
  const canStopSync = syncState === 'SYNCING' || syncState === 'STARTING';
  const showProgress = syncState === 'SYNCING' || syncState === 'STARTING' || syncState === 'COMPLETED';

  return (
    <div className="min-h-screen bg-backgroundBodyDark from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Toaster position="top-right" />
      
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            SyscomAPI Sync
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Control de sincronización de productos en tiempo real
          </p>
        </motion.div>

        {/* Connection Status */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex justify-center mb-6"
        >
          <ConnectionStatus
            connectionState={connectionState}
            isConnecting={isConnecting}
            onReconnect={connect}
            canReconnect={canReconnect}
          />
        </motion.div>

        {/* Control Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-carddark rounded-2xl shadow-xl p-8 mb-8"
        >
          <div className="flex flex-col md:flex-row gap-6 items-center justify-between">
            <div className="text-center md:text-left">
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                Control de Sincronización
              </h2>
              <p className="text-gray-600 dark:text-gray-300">
                Estado actual: <span className="font-medium text-etiquetaSuccess bg-etiquetaSuccess/15 border border-etiquetaSuccess rounded-lg px-2 py-1 text-sm">{syncState}</span>
              </p>
              {currentOperation && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {currentOperation}
                </p>
              )}
            </div>

            <div className="flex gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleStartSync}
                disabled={!canStartSync || apiLoading}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  canStartSync && !apiLoading
                    ? 'bg-backgroundBodyDark border border-etiquetaSuccess hover:bg-emerald-950 text-white shadow-lg'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <Play size={20} className='text-etiquetaSuccess'/>
                Iniciar Sync
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleStopSync}
                disabled={!canStopSync || apiLoading}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                  canStopSync && !apiLoading
                    ? 'bg-backgroundBodyDark border border-stopDark hover:bg-stopDark/80 text-white shadow-lg'
                    : 'bg-stopDark/15 border border-stopDark/40 text-gray-600 cursor-not-allowed'
                }`}
              >
                <Square size={20} className='text-stopDark' />
                Detener
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleReset}
                disabled={syncState === 'SYNCING' || syncState === 'STARTING'}
                className="flex items-center gap-2 px-6 py-3 rounded-lg font-medium bg-backgroundBodyDark border border-resetDark hover:bg-resetDark/30 text-white shadow-lg disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed transition-all"
              >
                <RefreshCw size={20} className='text-resetDark'/>
                Reset
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Progress Section */}
        {showProgress && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8"
          >
            {/* Progress Details */}
            <div className="bg-white dark:bg-carddark rounded-2xl shadow-xl p-6">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                <Activity size={24} />
                Progreso de Sincronización
              </h3>

              <div className="space-y-6">
                {/* Overall Progress */}
                <div>
                  <ProgressBar
                    percentage={syncStats.percentage}
                    label="Progreso General"
                    size="md"
                    gradient={true}
                  />
                </div>

                {/* Category Progress */}
                {syncStats.totalCategories > 0 && (
                  <div>
                    <ProgressBar
                      percentage={(syncStats.completedCategories / syncStats.totalCategories) * 100}
                      label={`Categorías (${syncStats.completedCategories}/${syncStats.totalCategories})`}
                      size="md"
                      gradient={false}
                    />
                  </div>
                )}

                {/* Time Information */}
                {estimatedTimeRemaining !== undefined && (
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                    <Clock size={16} />
                    <span>{formatTimeEstimate(estimatedTimeRemaining)}</span>
                  </div>
                )}

                {syncStats.duration && (
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                    <Clock size={16} />
                    <span>Duración: {formatDuration(syncStats.duration)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white dark:bg-resetDark/10 border border-resetDark/30 rounded-xl shadow-lg p-4">
                <div className="flex items-center gap-3">
                  <Database className="text-blue-500" size={24} />
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Categorías</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {syncStats.completedCategories}/{syncStats.totalCategories}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-orange-500/10 border border-orange-500/30 rounded-xl shadow-lg p-4">
                <div className="flex items-center gap-3">
                  <Box className="text-orange-500" size={24} />
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Productos</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {syncStats.processedProducts.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-indigo-600/10 border border-indigo-600/30 rounded-xl shadow-lg p-4">
                <div className="flex items-center gap-3">
                  <Activity className="text-indigo-600" size={24} />
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Progreso</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {Math.round(syncStats.percentage)}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-etiquetaSuccess/5 border border-etiquetaSuccess rounded-xl shadow-lg p-4">
                <div className="flex items-center gap-3">
                  <Clock className="text-etiquetaSuccess" size={24} />
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Estado</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-white">
                      {syncState}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Status Messages */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <StatusMessages messages={messages} maxHeight="max-h-96" />
        </motion.div>

        {/* System Monitoring Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <SystemMonitoringPanel className="mt-8" />
        </motion.div>

        {/* Proxy Loading Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-8"
        >
          <ProxyLoadingPanel />
        </motion.div>
      </div>
    </div>
  );
};