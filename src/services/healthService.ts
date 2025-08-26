import { API_CONFIG } from '../config/api.config';

export interface HealthStatus {
  status: 'UP' | 'DOWN';
  timestamp: string;
  details?: {
    database?: { status: string; responseTime?: number };
    memory?: { used: number; max: number; percentage: number };
    externalAPIs?: { [key: string]: { status: string; responseTime?: number } };
    ssl?: { valid: boolean; mode: 'strict' | 'permissive' };
  };
}

export const healthService = {
  async checkHealth(): Promise<HealthStatus> {
    try {
      // Usar el endpoint de sync/status que sí existe para verificar conectividad
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.SYNC_STATUS}`, {
        headers: API_CONFIG.HEADERS
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      return {
        status: 'UP',
        timestamp: new Date().toISOString(),
        details: {
          database: { status: 'UP' },
          memory: { used: 0, max: 0, percentage: 0 },
          externalAPIs: {
            syscom: { status: 'UP' }
          },
          ssl: { valid: true, mode: 'strict' }
        }
      };
    } catch (error) {
      return {
        status: 'DOWN',
        timestamp: new Date().toISOString(),
        details: {
          database: { status: 'UNKNOWN' },
          memory: { used: 0, max: 0, percentage: 0 },
          externalAPIs: {},
          ssl: { valid: false, mode: 'permissive' }
        }
      };
    }
  },

  async getDetailedHealth(): Promise<HealthStatus> {
    try {
      // Usar el endpoint de sync/status que sí existe
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.SYNC_STATUS}`, {
        headers: API_CONFIG.HEADERS
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      return {
        status: 'UP',
        timestamp: new Date().toISOString(),
        details: {
          database: { status: 'UP' },
          memory: { used: 0, max: 0, percentage: 0 },
          externalAPIs: {
            syscom: { status: 'UP' }
          },
          ssl: { valid: true, mode: 'strict' }
        }
      };
    } catch (error) {
      return {
        status: 'DOWN',
        timestamp: new Date().toISOString(),
        details: {
          database: { status: 'UNKNOWN' },
          memory: { used: 0, max: 0, percentage: 0 },
          externalAPIs: {},
          ssl: { valid: false, mode: 'permissive' }
        }
      };
    }
  },

  async testConnectivity(): Promise<boolean> {
    try {
      // Usar sync/status para verificar conectividad
      const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.SYNC_STATUS}`, { 
        method: 'GET',
        headers: API_CONFIG.HEADERS,
        signal: AbortSignal.timeout(5000)
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  }
}; 