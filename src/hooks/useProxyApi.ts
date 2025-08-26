import { useState } from 'react';
import { ProxyRefreshResponse } from '../types/sync.types';
import { API_CONFIG } from '../config/api.config';

export const useProxyApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apiCall = async <T>(url: string, options: RequestInit = {}): Promise<T> => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}${url}`, {
        headers: {
          ...API_CONFIG.HEADERS,
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const refreshProxies = async (): Promise<ProxyRefreshResponse> => {
    return apiCall<ProxyRefreshResponse>(API_CONFIG.ENDPOINTS.PROXY_REFRESH, {
      method: 'POST',
    });
  };

  return {
    refreshProxies,
    loading,
    error,
  };
}; 