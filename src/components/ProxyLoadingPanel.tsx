import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  RefreshCw, 
  Wifi, 
  WifiOff, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Download,
  Server,
  Activity,
  Clock
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useProxyLoadingWebSocket } from '../hooks/useProxyLoadingWebSocket';
import { useProxyApi } from '../hooks/useProxyApi';
import { ProgressBar } from './ProgressBar';
import { ConnectionStatus } from './ConnectionStatus';
import { formatDuration, formatTimeEstimate } from '../utils/websocket.utils';

export const ProxyLoadingPanel: React.FC = () => {
  const {
    connectionState,
    proxyLoadingState,
    messages,
    stats,
    currentMessage,
    isConnecting,
    connect,
    disconnect,
    clearMessages,
    resetStats,
    canReconnect,
  } = useProxyLoadingWebSocket();

  const {
    refreshProxies,
    loading: refreshing,
    error: refreshError,
  } = useProxyApi();

  const [isExpanded, setIsExpanded] = useState(false);
  const [autoConnect, setAutoConnect] = useState(false); // Desactivar auto-connect

  // Auto-connect WebSocket on mount - DESACTIVADO para evitar conexiones innecesarias
  // useEffect(() => {
  //   if (autoConnect && connectionState === 'DISCONNECTED') {
  //     connect();
  //   }
  // }, [autoConnect, connectionState, connect]);

  // Handle refresh error
  useEffect(() => {
    if (refreshError) {
      toast.error(`Error al actualizar proxies: ${refreshError}`);
    }
  }, [refreshError]);

  const handleRefreshProxies = async () => {
    try {
      resetStats();
      const response = await refreshProxies();
      toast.success(response.message || 'Actualización de proxies iniciada');
      
      // Ensure WebSocket is connected to receive updates
      if (connectionState !== 'CONNECTED') {
        connect();
      }
    } catch (error) {
      // Error is already handled by useProxyApi
      console.error('Error refreshing proxies:', error);
    }
  };

  const getStatusIcon = () => {
    switch (proxyLoadingState) {
      case 'LOADING':
        return <RefreshCw className="w-5 h-5 animate-spin text-blue-500" />;
      case 'COMPLETED':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'ERROR':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Server className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusText = () => {
    switch (proxyLoadingState) {
      case 'LOADING':
        return 'Cargando proxies...';
      case 'COMPLETED':
        return 'Carga completada';
      case 'ERROR':
        return 'Error en la carga';
      default:
        return 'Proxies listos';
    }
  };

  const getStatusColor = () => {
    switch (proxyLoadingState) {
      case 'LOADING':
        return 'bg-blue-50 border-blue-200';
      case 'COMPLETED':
        return 'bg-green-50 border-green-200';
      case 'ERROR':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div 
        className={`p-4 cursor-pointer transition-colors duration-200 ${getStatusColor()}`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {getStatusIcon()}
            <div>
              <h3 className="text-lg font-medium text-gray-900">
                Proxy Loading
              </h3>
              <p className="text-sm text-gray-600">{getStatusText()}</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <ConnectionStatus 
              connectionState={connectionState}
              isConnecting={isConnecting}
              size="sm"
            />
            <motion.div
              animate={{ rotate: isExpanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <AlertCircle className="w-5 h-5 text-gray-400" />
            </motion.div>
          </div>
        </div>

        {(proxyLoadingState === 'LOADING' || proxyLoadingState === 'COMPLETED') && (
          <div className="mt-3">
            <ProgressBar 
              percentage={stats.percentage}
              showText={true}
              className="h-2"
            />
            <div className="mt-2 flex justify-between text-sm text-gray-600">
              <span>
                {stats.completedSources}/{stats.totalSources} fuentes completadas
              </span>
              <span>
                {stats.loadedProxies} proxies cargados
              </span>
            </div>
          </div>
        )}

        {currentMessage && (
          <div className="mt-2 text-sm text-gray-700 bg-white/50 rounded px-2 py-1">
            {currentMessage}
          </div>
        )}
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 border-t border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-medium text-gray-900">
                  Control de Proxies
                </h4>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleRefreshProxies}
                    disabled={refreshing || proxyLoadingState === 'LOADING'}
                    className="flex items-center space-x-2 px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {refreshing ? 'Iniciando...' : 'Actualizar Proxies'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {stats.totalSources}
                  </div>
                  <div className="text-sm text-gray-600">Fuentes</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {stats.completedSources}
                  </div>
                  <div className="text-sm text-gray-600">Completadas</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {stats.loadedProxies}
                  </div>
                  <div className="text-sm text-gray-600">Proxies</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">
                    {stats.percentage.toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-600">Progreso</div>
                </div>
              </div>

              {/* Duration */}
              {stats.duration && (
                <div className="flex items-center justify-center space-x-2 text-sm text-gray-600 mb-4">
                  <Clock className="w-4 h-4" />
                  <span>Duración: {formatDuration(stats.duration)}</span>
                </div>
              )}

              {/* WebSocket Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={autoConnect}
                      onChange={(e) => setAutoConnect(e.target.checked)}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-600">Auto-conectar</span>
                  </label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={clearMessages}
                    className="text-sm text-gray-600 hover:text-gray-800"
                  >
                    Limpiar mensajes
                  </button>
                  
                  {connectionState === 'CONNECTED' ? (
                    <button
                      onClick={disconnect}
                      className="flex items-center space-x-1 text-sm text-red-600 hover:text-red-800"
                    >
                      <WifiOff className="w-4 h-4" />
                      <span>Desconectar</span>
                    </button>
                  ) : (
                    <button
                      onClick={connect}
                      disabled={!canReconnect}
                      className="flex items-center space-x-1 text-sm text-green-600 hover:text-green-800 disabled:opacity-50"
                    >
                      <Wifi className="w-4 h-4" />
                      <span>Conectar</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Recent Messages */}
              {messages.length > 0 && (
                <div className="mt-4">
                  <h5 className="text-sm font-medium text-gray-900 mb-2">
                    Mensajes recientes
                  </h5>
                  <div className="bg-white rounded border max-h-32 overflow-y-auto">
                    {messages.slice(-5).map((message, index) => (
                      <div key={index} className="p-2 text-sm border-b border-gray-100 last:border-b-0">
                        <div className="flex items-center justify-between">
                          <span className="text-gray-700">{message.message}</span>
                          <span className="text-xs text-gray-500">
                            {new Date(message.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}; 