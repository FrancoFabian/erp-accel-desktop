// Configuración centralizada para URLs de API y WebSocket
// Utiliza variables de entorno para mayor flexibilidad entre ambientes

export const API_CONFIG = {
  // URL base de la API
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'https://proxy-custom-gaccel-syscom-production.up.railway.app',
  
  // URL del WebSocket - SockJS requiere https:// no wss://
  WS_URL: import.meta.env.VITE_WS_URL || 'https://proxy-custom-gaccel-syscom-production.up.railway.app/ws/sync',
  
  // Topics de WebSocket
  PROGRESS_TOPIC: import.meta.env.VITE_PROGRESS_TOPIC || '/topic/sync-progress',
  PROXY_LOADING_TOPIC: import.meta.env.VITE_PROXY_LOADING_TOPIC || '/topic/proxy-loading',
  
  // Endpoints de la API
  ENDPOINTS: {
    SYNC_START: import.meta.env.VITE_SYNC_START_ENDPOINT || '/api/productos/sync/start?enable=true',
    SYNC_STOP: import.meta.env.VITE_SYNC_STOP_ENDPOINT || '/api/productos/sync/stop',
    SYNC_STATUS: import.meta.env.VITE_SYNC_STATUS_ENDPOINT || '/api/productos/sync/status',
    PROXY_REFRESH: import.meta.env.VITE_PROXY_REFRESH_ENDPOINT || '/api/proxy/refresh',
  },
  
  // Configuración de timeout y reconexión
  TIMEOUTS: {
    CONNECTION: Number(import.meta.env.VITE_CONNECTION_TIMEOUT) || 10000,
    RECONNECT_DELAY_BASE: Number(import.meta.env.VITE_RECONNECT_DELAY_BASE) || 1000,
    MAX_RECONNECT_ATTEMPTS: Number(import.meta.env.VITE_MAX_RECONNECT_ATTEMPTS) || 5,
  },
  
  // Configuración de headers
  HEADERS: {
    'Content-Type': 'application/json',
  },
} as const;