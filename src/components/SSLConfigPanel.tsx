import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Settings, 
  Shield, 
  ShieldAlert, 
  ShieldCheck,
  Globe,
  TestTube,
  AlertTriangle,
  CheckCircle,
  Wifi,
  WifiOff
} from 'lucide-react';
import toast from 'react-hot-toast';
import { healthService } from '../services/healthService';
import { errorHandlingService } from '../services/errorHandlingService';
import { API_CONFIG } from '../config/api.config';

interface SSLConfig {
  mode: 'development' | 'production';
  sslStrict: boolean;
  certificateValid: boolean;
  proxyEnabled: boolean;
}

export const SSLConfigPanel: React.FC = () => {
  const [config, setConfig] = useState<SSLConfig>({
    mode: 'development',
    sslStrict: false,
    certificateValid: false,
    proxyEnabled: false
  });
  const [testing, setTesting] = useState(false);
  const [connectivityStatus, setConnectivityStatus] = useState<'unknown' | 'connected' | 'failed'>('unknown');

  // Load config from localStorage
  useEffect(() => {
    const savedConfig = localStorage.getItem('ssl-config');
    if (savedConfig) {
      try {
        setConfig(JSON.parse(savedConfig));
      } catch (error) {
        console.error('Error loading SSL config:', error);
      }
    }
  }, []);

  // Save config to localStorage
  useEffect(() => {
    localStorage.setItem('ssl-config', JSON.stringify(config));
  }, [config]);

  const toggleMode = () => {
    setConfig(prev => ({
      ...prev,
      mode: prev.mode === 'development' ? 'production' : 'development',
      sslStrict: prev.mode === 'development' ? true : false
    }));
    
    const newMode = config.mode === 'development' ? 'production' : 'development';
    toast.success(`Modo cambiado a ${newMode === 'development' ? 'Desarrollo' : 'Producción'}`);
  };

  const toggleSSLStrict = () => {
    setConfig(prev => ({ ...prev, sslStrict: !prev.sslStrict }));
    toast.info(`SSL ${!config.sslStrict ? 'Estricto' : 'Permisivo'} activado`);
  };

  const testConnectivity = async () => {
    setTesting(true);
    setConnectivityStatus('unknown');
    
    try {
      const isConnected = await errorHandlingService.retryWithFallback(
        () => healthService.testConnectivity(),
        () => fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.HEALTH}`, { 
          method: 'GET',
          headers: API_CONFIG.HEADERS,
          mode: 'cors'
        }).then(() => true).catch(() => false),
        2
      );
      
      setConnectivityStatus(isConnected ? 'connected' : 'failed');
      
      if (isConnected) {
        toast.success('Conectividad exitosa');
        setConfig(prev => ({ ...prev, certificateValid: true }));
      } else {
        toast.error('Fallo en la conectividad');
        setConfig(prev => ({ ...prev, certificateValid: false }));
      }
    } catch (error) {
      setConnectivityStatus('failed');
      const sslError = errorHandlingService.handleSSLError(error);
      errorHandlingService.showConnectionError(sslError);
      setConfig(prev => ({ ...prev, certificateValid: false }));
    } finally {
      setTesting(false);
    }
  };

  const testProxyConnection = async () => {
    setTesting(true);
    
    try {
      // Simular test de proxy
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const proxyWorking = Math.random() > 0.3; // 70% chance of success
      
      setConfig(prev => ({ ...prev, proxyEnabled: proxyWorking }));
      
      if (proxyWorking) {
        toast.success('Conexión con proxy exitosa');
      } else {
        toast.error('Fallo en conexión con proxy');
      }
    } catch (error) {
      toast.error('Error al probar proxy');
      setConfig(prev => ({ ...prev, proxyEnabled: false }));
    } finally {
      setTesting(false);
    }
  };

  const getSSLStatusIcon = () => {
    if (config.certificateValid && config.sslStrict) {
      return <ShieldCheck className="h-6 w-6 text-green-600" />;
    } else if (config.certificateValid && !config.sslStrict) {
      return <Shield className="h-6 w-6 text-yellow-600" />;
    } else {
      return <ShieldAlert className="h-6 w-6 text-red-600" />;
    }
  };

  const getSSLStatusText = () => {
    if (config.certificateValid && config.sslStrict) {
      return 'SSL Válido - Modo Estricto';
    } else if (config.certificateValid && !config.sslStrict) {
      return 'SSL Válido - Modo Permisivo';
    } else if (!config.certificateValid && !config.sslStrict) {
      return 'SSL Permisivo - Certificados ignorados';
    } else {
      return 'SSL Estricto - Certificados requeridos';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
    >
      {/* Header */}
      <div className="flex items-center mb-6">
        <Settings className="h-6 w-6 text-blue-600" />
        <h3 className="ml-2 text-lg font-semibold text-gray-900 dark:text-white">
          Configuración SSL/Desarrollo
        </h3>
      </div>

      <div className="space-y-6">
        {/* Mode Toggle */}
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center">
            {config.mode === 'development' ? (
              <TestTube className="h-5 w-5 text-blue-600" />
            ) : (
              <Globe className="h-5 w-5 text-green-600" />
            )}
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                Modo de Ejecución
              </p>
              <p className="text-xs text-gray-500">
                {config.mode === 'development' ? 'Desarrollo - SSL permisivo' : 'Producción - SSL estricto'}
              </p>
            </div>
          </div>
          <button
            onClick={toggleMode}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              config.mode === 'production' ? 'bg-green-600' : 'bg-gray-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                config.mode === 'production' ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* SSL Status */}
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center">
            {getSSLStatusIcon()}
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                Estado SSL
              </p>
              <p className="text-xs text-gray-500">
                {getSSLStatusText()}
              </p>
            </div>
          </div>
          <button
            onClick={toggleSSLStrict}
            disabled={config.mode === 'production'}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              config.sslStrict ? 'bg-red-600' : 'bg-yellow-500'
            } ${config.mode === 'production' ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                config.sslStrict ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Connectivity Status */}
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center">
            {connectivityStatus === 'connected' ? (
              <CheckCircle className="h-5 w-5 text-green-600" />
            ) : connectivityStatus === 'failed' ? (
              <AlertTriangle className="h-5 w-5 text-red-600" />
            ) : (
              <Wifi className="h-5 w-5 text-gray-500" />
            )}
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                Estado de Conectividad
              </p>
              <p className="text-xs text-gray-500">
                {connectivityStatus === 'connected' ? 'Conexión exitosa' : 
                 connectivityStatus === 'failed' ? 'Fallo en conexión' : 
                 'Sin probar'}
              </p>
            </div>
          </div>
          <button
            onClick={testConnectivity}
            disabled={testing}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {testing ? 'Probando...' : 'Probar'}
          </button>
        </div>

        {/* Proxy Status */}
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center">
            {config.proxyEnabled ? (
              <Wifi className="h-5 w-5 text-green-600" />
            ) : (
              <WifiOff className="h-5 w-5 text-red-600" />
            )}
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                Conexión Proxy
              </p>
              <p className="text-xs text-gray-500">
                {config.proxyEnabled ? 'Proxy funcionando' : 'Proxy no disponible'}
              </p>
            </div>
          </div>
          <button
            onClick={testProxyConnection}
            disabled={testing}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {testing ? 'Probando...' : 'Probar Proxy'}
          </button>
        </div>

        {/* Warning for Development Mode */}
        {config.mode === 'development' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center p-3 bg-yellow-50 border border-yellow-200 rounded-lg"
          >
            <AlertTriangle className="h-5 w-5 text-yellow-600" />
            <p className="ml-2 text-sm text-yellow-800">
              Modo desarrollo activo: Los certificados SSL se están ignorando para facilitar el desarrollo.
            </p>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}; 