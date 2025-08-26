import { useState, useEffect, useCallback, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { SyncProgressMessage } from '../types/sync.types';
import { errorHandlingService } from '../services/errorHandlingService';
import toast from 'react-hot-toast';
import { API_CONFIG } from '../config/api.config';

export type WebSocketConnectionState = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'ERROR' | 'RECONNECTING';

export interface UseEnhancedSyncWebSocketReturn {
  connectionState: WebSocketConnectionState;
  messages: SyncProgressMessage[];
  isConnecting: boolean;
  connect: () => void;
  disconnect: () => void;
  clearMessages: () => void;
  canReconnect: boolean;
  reconnectAttempts: number;
  lastError: string | null;
}

export const useSyncWebSocketEnhanced = (): UseEnhancedSyncWebSocketReturn => {
  const [connectionState, setConnectionState] = useState<WebSocketConnectionState>('DISCONNECTED');
  const [messages, setMessages] = useState<SyncProgressMessage[]>([]);
  const [isConnecting, setIsConnecting] = useState(false);
  const [canReconnect, setCanReconnect] = useState(true);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [lastError, setLastError] = useState<string | null>(null);

  const clientRef = useRef<Client | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const shouldReconnectRef = useRef(true);

  const clearReconnectTimeout = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  const scheduleReconnect = useCallback(() => {
    if (!shouldReconnectRef.current || reconnectAttempts >= API_CONFIG.TIMEOUTS.MAX_RECONNECT_ATTEMPTS) {
      setCanReconnect(false);
      return;
    }

    const delay = API_CONFIG.TIMEOUTS.RECONNECT_DELAY_BASE * Math.pow(2, reconnectAttempts);
    setConnectionState('RECONNECTING');
    
    reconnectTimeoutRef.current = setTimeout(() => {
      if (shouldReconnectRef.current) {
        connect();
      }
    }, delay);
  }, [reconnectAttempts]);

  const connect = useCallback(async () => {
    if (connectionState === 'CONNECTING' || connectionState === 'CONNECTED') {
      return;
    }

    try {
      setIsConnecting(true);
      setConnectionState('CONNECTING');
      setLastError(null);

      // Disconnect existing client
      if (clientRef.current) {
        clientRef.current.deactivate();
      }

      const client = new Client({
        webSocketFactory: () => new SockJS(API_CONFIG.WS_URL),
        connectHeaders: {},
        debug: (str) => {
          console.log('STOMP Debug:', str);
        },
        reconnectDelay: 0, // We handle reconnection manually
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        onConnect: () => {
          setConnectionState('CONNECTED');
          setIsConnecting(false);
          setReconnectAttempts(0);
          setCanReconnect(true);
          clearReconnectTimeout();
          toast.success('WebSocket conectado');

          // Subscribe to sync progress
          client.subscribe(API_CONFIG.PROGRESS_TOPIC, (message) => {
            try {
              const progressMessage: SyncProgressMessage = JSON.parse(message.body);
              setMessages(prev => [...prev, progressMessage]);
            } catch (error) {
              console.error('Error parsing WebSocket message:', error);
            }
          });
        },
        onStompError: (frame) => {
          console.error('STOMP Error:', frame);
          const errorMessage = frame.headers?.message || 'Error de conexión WebSocket';
          setLastError(errorMessage);
          setConnectionState('ERROR');
          setIsConnecting(false);
          
          const sslError = errorHandlingService.handleSSLError(new Error(errorMessage));
          errorHandlingService.showConnectionError(sslError);
          
          if (sslError.canRetry && shouldReconnectRef.current) {
            setReconnectAttempts(prev => prev + 1);
            scheduleReconnect();
          }
        },
        onWebSocketError: (error) => {
          console.error('WebSocket Error:', error);
          const errorMessage = 'Error de conexión WebSocket';
          setLastError(errorMessage);
          setConnectionState('ERROR');
          setIsConnecting(false);
          
          const sslError = errorHandlingService.handleSSLError(error);
          errorHandlingService.showConnectionError(sslError);
          
          if (sslError.canRetry && shouldReconnectRef.current) {
            setReconnectAttempts(prev => prev + 1);
            scheduleReconnect();
          }
        },
        onDisconnect: () => {
          setConnectionState('DISCONNECTED');
          setIsConnecting(false);
          
          if (shouldReconnectRef.current && reconnectAttempts < API_CONFIG.TIMEOUTS.MAX_RECONNECT_ATTEMPTS) {
            setReconnectAttempts(prev => prev + 1);
            scheduleReconnect();
          }
        }
      });

      clientRef.current = client;
      
      // Use error handling service for connection with fallback
      await errorHandlingService.retryWithFallback(
        () => {
          client.activate();
          return new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(() => {
              reject(new Error('Connection timeout'));
            }, API_CONFIG.TIMEOUTS.CONNECTION);

            const originalOnConnect = client.onConnect;
            client.onConnect = (frame) => {
              clearTimeout(timeout);
              if (originalOnConnect) originalOnConnect(frame);
              resolve();
            };

            const originalOnStompError = client.onStompError;
            client.onStompError = (frame) => {
              clearTimeout(timeout);
              if (originalOnStompError) originalOnStompError(frame);
              reject(new Error(frame.headers?.message || 'STOMP Error'));
            };
          });
        },
        () => {
          // Fallback: try with different configuration
          const fallbackClient = new Client({
            webSocketFactory: () => new SockJS(API_CONFIG.WS_URL),
            connectHeaders: {},
            debug: () => {}, // Disable debug for fallback
            reconnectDelay: 0,
            onConnect: () => {
              setConnectionState('CONNECTED');
              setIsConnecting(false);
              setReconnectAttempts(0);
              toast.success('WebSocket conectado (modo fallback)');
            }
          });
          
          clientRef.current = fallbackClient;
          fallbackClient.activate();
          return Promise.resolve();
        },
        2
      );

    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
      setConnectionState('ERROR');
      setIsConnecting(false);
      setLastError(error instanceof Error ? error.message : 'Error desconocido');
      
      if (shouldReconnectRef.current && reconnectAttempts < API_CONFIG.TIMEOUTS.MAX_RECONNECT_ATTEMPTS) {
        setReconnectAttempts(prev => prev + 1);
        scheduleReconnect();
      }
    }
  }, [connectionState, reconnectAttempts, scheduleReconnect]);

  const disconnect = useCallback(() => {
    shouldReconnectRef.current = false;
    clearReconnectTimeout();
    
    if (clientRef.current) {
      clientRef.current.deactivate();
      clientRef.current = null;
    }
    
    setConnectionState('DISCONNECTED');
    setIsConnecting(false);
    setReconnectAttempts(0);
    setCanReconnect(true);
    setLastError(null);
  }, [clearReconnectTimeout]);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      shouldReconnectRef.current = false;
      clearReconnectTimeout();
      if (clientRef.current) {
        clientRef.current.deactivate();
      }
    };
  }, [clearReconnectTimeout]);

  return {
    connectionState,
    messages,
    isConnecting,
    connect,
    disconnect,
    clearMessages,
    canReconnect,
    reconnectAttempts,
    lastError
  };
}; 