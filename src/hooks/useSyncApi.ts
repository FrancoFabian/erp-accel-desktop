import { useState } from 'react';
import { SyncStatus, SyncResponse } from '../types/sync.types';
import { API_CONFIG } from '../config/api.config';

export const useSyncApi = () => {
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

  const startSync = async (): Promise<SyncResponse> => {
    return apiCall<SyncResponse>(API_CONFIG.ENDPOINTS.SYNC_START, {
      method: 'POST',
    });
  };

  const stopSync = async (): Promise<SyncResponse> => {
    return apiCall<SyncResponse>(API_CONFIG.ENDPOINTS.SYNC_STOP, {
      method: 'POST',
    });
  };

  const getSyncStatus = async (): Promise<SyncStatus> => {
    return apiCall<SyncStatus>(API_CONFIG.ENDPOINTS.SYNC_STATUS);
  };

  return {
    startSync,
    stopSync,
    getSyncStatus,
    loading,
    error,
  };
};