import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Activity, 
  Database, 
  Wifi, 
  WifiOff, 
  Shield, 
  ShieldAlert,
  MemoryStick,
  RefreshCw,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { healthService, HealthStatus } from '../services/healthService';

interface HealthIndicatorProps {
  refreshInterval?: number;
  showDetails?: boolean;
}

export const HealthIndicator: React.FC<HealthIndicatorProps> = ({ 
  refreshInterval = 30000,
  showDetails = true 
}) => {
  const [healthStatus, setHealthStatus] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const fetchHealthStatus = async () => {
    try {
      setLoading(true);
      const status = await healthService.getDetailedHealth();
      setHealthStatus(status);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Error fetching health status:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealthStatus();
    const interval = setInterval(fetchHealthStatus, refreshInterval);
    return () => clearInterval(interval);
  }, [refreshInterval]);

  const getStatusColor = (status: string) => {
    switch (status.toUpperCase()) {
      case 'UP':
      case 'HEALTHY':
        return 'text-green-600 bg-green-100';
      case 'DOWN':
      case 'ERROR':
        return 'text-red-600 bg-red-100';
      case 'UNKNOWN':
      case 'WARNING':
        return 'text-yellow-600 bg-yellow-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const formatMemoryUsage = (memory?: { used: number; max: number; percentage: number }) => {
    if (!memory) return 'N/A';
    return `${Math.round(memory.percentage)}% (${Math.round(memory.used / 1024 / 1024)}MB / ${Math.round(memory.max / 1024 / 1024)}MB)`;
  };

  const formatResponseTime = (time?: number) => {
    if (time === undefined || time < 0) return 'N/A';
    return `${time}ms`;
  };

  if (loading && !healthStatus) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4"
      >
        <div className="flex items-center justify-center">
          <RefreshCw className="animate-spin h-6 w-6 text-blue-600" />
          <span className="ml-2 text-gray-600 dark:text-gray-300">Verificando estado del sistema...</span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          {healthStatus?.status === 'UP' ? (
            <CheckCircle className="h-6 w-6 text-green-600" />
          ) : (
            <AlertCircle className="h-6 w-6 text-red-600" />
          )}
          <h3 className="ml-2 text-lg font-semibold text-gray-900 dark:text-white">
            Estado del Sistema
          </h3>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(healthStatus?.status || 'UNKNOWN')}`}>
            {healthStatus?.status || 'UNKNOWN'}
          </span>
          <button
            onClick={fetchHealthStatus}
            disabled={loading}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Details */}
      {showDetails && healthStatus?.details && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Database Status */}
          <div className="flex items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <Database className="h-5 w-5 text-blue-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900 dark:text-white">Base de Datos</p>
              <p className={`text-xs ${getStatusColor(healthStatus.details.database?.status || 'UNKNOWN').split(' ')[0]}`}>
                {healthStatus.details.database?.status || 'UNKNOWN'}
                {healthStatus.details.database?.responseTime && (
                  <span className="ml-2 text-gray-500">
                    ({formatResponseTime(healthStatus.details.database.responseTime)})
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Memory Usage */}
          <div className="flex items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <MemoryStick className="h-5 w-5 text-purple-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900 dark:text-white">Memoria</p>
              <p className="text-xs text-gray-500">
                {formatMemoryUsage(healthStatus.details.memory)}
              </p>
            </div>
          </div>

          {/* SSL Status */}
          <div className="flex items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            {healthStatus.details.ssl?.valid ? (
              <Shield className="h-5 w-5 text-green-600" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-yellow-600" />
            )}
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900 dark:text-white">SSL</p>
              <p className="text-xs text-gray-500">
                {healthStatus.details.ssl?.valid ? 'Válido' : 'Permisivo'} 
                <span className="ml-1">({healthStatus.details.ssl?.mode})</span>
              </p>
            </div>
          </div>

          {/* External APIs */}
          <div className="flex items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            {healthStatus.details.externalAPIs && Object.values(healthStatus.details.externalAPIs).some(api => api.status === 'UP') ? (
              <Wifi className="h-5 w-5 text-green-600" />
            ) : (
              <WifiOff className="h-5 w-5 text-red-600" />
            )}
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900 dark:text-white">APIs Externas</p>
              <div className="text-xs text-gray-500">
                {healthStatus.details.externalAPIs && Object.entries(healthStatus.details.externalAPIs).map(([name, api]) => (
                  <div key={name} className="flex justify-between">
                    <span>{name}:</span>
                    <span className={getStatusColor(api.status).split(' ')[0]}>
                      {api.status} {api.responseTime && `(${formatResponseTime(api.responseTime)})`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Last Update */}
      <div className="mt-4 text-xs text-gray-500 text-center">
        Última actualización: {lastUpdate.toLocaleTimeString()}
      </div>
    </motion.div>
  );
}; 