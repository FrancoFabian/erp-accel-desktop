// Configuración centralizada para URLs de API y WebSocket
export const API_CONFIG = {
  // URL base de la API
  BASE_URL: 'https://proxy-custom-gaccel-syscom-production.up.railway.app',
  
  // URL del WebSocket - SockJS requiere https:// no wss://
  WS_URL: 'https://proxy-custom-gaccel-syscom-production.up.railway.app/ws/sync',
  
  // Topics de WebSocket
  PROGRESS_TOPIC: '/topic/sync-progress',
  PROXY_LOADING_TOPIC: '/topic/proxy-loading',
  
  // Endpoints de la API
  ENDPOINTS: {
    SYNC_START: '/api/productos/sync/start?enable=true',
    SYNC_STOP: '/api/productos/sync/stop',
    SYNC_STATUS: '/api/productos/sync/status',
    PROXY_REFRESH: '/api/proxy/refresh',
  },
  
  // Configuración de timeout y reconexión
  TIMEOUTS: {
    CONNECTION: 10000,
    RECONNECT_DELAY_BASE: 1000,
    MAX_RECONNECT_ATTEMPTS: 5,
  },
  
  // Configuración de headers
  HEADERS: {
    'Content-Type': 'application/json',
  },
} as const; 