export interface SyncProgressMessage {
  type: "SYNC_PROGRESS";
  status: "STARTED" | "CATEGORY_STARTED" | "PAGE_PROGRESS" | "CATEGORY_COMPLETED" | "COMPLETED" | "ERROR";
  totalCategories?: number;
  currentCategory?: number;
  currentCategoryName?: string;
  totalPages?: number;
  currentPage?: number;
  totalProducts?: number;
  processedProducts?: number;
  percentage?: number;
  message?: string;
  error?: string;
  timestamp: string;
  estimatedTimeRemaining?: number;
}

export interface SyncStatus {
  syncInProgress: boolean;
  websocketEndpoint: string;
  progressTopic: string;
}

export interface SyncResponse {
  status: string;
  message: string;
  websocketEndpoint?: string;
  progressTopic?: string;
}

export type ConnectionState = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'ERROR';

export type SyncState = 'IDLE' | 'STARTING' | 'SYNCING' | 'COMPLETED' | 'ERROR' | 'STOPPED';

export interface SyncStats {
  totalCategories: number;
  completedCategories: number;
  totalProducts: number;
  processedProducts: number;
  percentage: number;
  startTime?: Date;
  endTime?: Date;
  duration?: number;
}

// Tipos para Proxy Loading
export interface ProxyLoadingMessage {
  type: "PROXY_LOADING";
  status: "STARTED" | "SOURCE_COMPLETED" | "COMPLETED" | "ERROR";
  totalSources?: number;
  completedSources?: number;
  totalProxies?: number;
  loadedProxies?: number;
  percentage?: number;
  message?: string;
  timestamp: string;
}

export interface ProxyRefreshResponse {
  status: string;
  message: string;
  websocketEndpoint?: string;
  proxyTopic?: string;
  totalSources?: number;
}

export type ProxyLoadingState = 'IDLE' | 'LOADING' | 'COMPLETED' | 'ERROR';

export interface ProxyLoadingStats {
  totalSources: number;
  completedSources: number;
  totalProxies: number;
  loadedProxies: number;
  percentage: number;
  startTime?: Date;
  endTime?: Date;
  duration?: number;
}