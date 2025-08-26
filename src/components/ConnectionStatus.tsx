import React from 'react';
import { Wifi, WifiOff, AlertCircle, Loader2 } from 'lucide-react';
import { ConnectionState } from '../types/sync.types';

interface ConnectionStatusProps {
  connectionState: ConnectionState;
  isConnecting: boolean;
  onReconnect: () => void;
  canReconnect: boolean;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  connectionState,
  isConnecting,
  onReconnect,
  canReconnect,
}) => {
  const getStatusConfig = () => {
    switch (connectionState) {
      case 'CONNECTED':
        return {
          icon: Wifi,
          text: 'Conectado',
          bgColor: 'bg-green-100',
          textColor: 'text-green-800',
          iconColor: 'text-green-600',
        };
      case 'CONNECTING':
        return {
          icon: Loader2,
          text: isConnecting ? 'Conectando...' : 'Conectando',
          bgColor: 'bg-blue-100',
          textColor: 'text-blue-800',
          iconColor: 'text-blue-600',
          animate: true,
        };
      case 'ERROR':
        return {
          icon: AlertCircle,
          text: 'Error de conexión',
          bgColor: 'bg-red-100',
          textColor: 'text-red-800',
          iconColor: 'text-red-600',
        };
      default:
        return {
          icon: WifiOff,
          text: 'Desconectado',
          bgColor: 'bg-gray-100',
          textColor: 'text-gray-800',
          iconColor: 'text-gray-600',
        };
    }
  };

  const config = getStatusConfig();
  const IconComponent = config.icon;

  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${config.bgColor}`}>
      <IconComponent 
        size={16} 
        className={`${config.iconColor} ${config.animate ? 'animate-spin' : ''}`}
      />
      <span className={`text-sm font-medium ${config.textColor}`}>
        {config.text}
      </span>
      {connectionState === 'ERROR' && canReconnect && (
        <button
          onClick={onReconnect}
          className="ml-2 px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
        >
          Reconectar
        </button>
      )}
    </div>
  );
};