import { useState, useRef, useCallback, useEffect } from 'react';
import { Client } from '@stomp/stompjs';
import { SyncProgressMessage, ConnectionState } from '../types/sync.types';
import { createStompClient } from '../utils/websocket.utils';
import { API_CONFIG } from '../config/api.config';

export const useSyncWebSocket = () => {
  const [connectionState, setConnectionState] = useState<ConnectionState>('DISCONNECTED');
  const [messages, setMessages] = useState<SyncProgressMessage[]>([]);
  const [isConnecting, setIsConnecting] = useState(false);
  
  const clientRef = useRef<Client | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = API_CONFIG.TIMEOUTS.MAX_RECONNECT_ATTEMPTS;

  const addMessage = useCallback((message: SyncProgressMessage) => {
    setMessages(prev => {
      const newMessages = [...prev, message];
      // Keep only last 100 messages to prevent memory issues
      return newMessages.slice(-100);
    });
  }, []);

  const clearReconnectTimeout = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  const connect = useCallback(() => {
    if (clientRef.current?.connected || isConnecting) {
      return;
    }

    setIsConnecting(true);
    setConnectionState('CONNECTING');
    clearReconnectTimeout();

    try {
      const client = createStompClient(API_CONFIG.WS_URL);
      
      client.onConnect = () => {
        console.log('STOMP connected');
        setConnectionState('CONNECTED');
        setIsConnecting(false);
        reconnectAttemptsRef.current = 0;

        // Subscribe to progress updates
        client.subscribe(API_CONFIG.PROGRESS_TOPIC, (message) => {
          try {
            const progressData: SyncProgressMessage = JSON.parse(message.body);
            addMessage(progressData);
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        });
      };

      client.onStompError = (frame) => {
        console.error('STOMP error:', frame);
        setConnectionState('ERROR');
        setIsConnecting(false);
        scheduleReconnect();
      };

      client.onWebSocketError = (error) => {
        console.error('WebSocket error:', error);
        setConnectionState('ERROR');
        setIsConnecting(false);
        scheduleReconnect();
      };

      client.onDisconnect = () => {
        console.log('STOMP disconnected');
        setConnectionState('DISCONNECTED');
        setIsConnecting(false);
        scheduleReconnect();
      };

      clientRef.current = client;
      client.activate();
    } catch (error) {
      console.error('Error creating STOMP client:', error);
      setConnectionState('ERROR');
      setIsConnecting(false);
      scheduleReconnect();
    }
  }, [isConnecting, addMessage, clearReconnectTimeout]);

  const scheduleReconnect = useCallback(() => {
    if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
      console.log('Max reconnection attempts reached');
      return;
    }

    const delay = Math.min(API_CONFIG.TIMEOUTS.RECONNECT_DELAY_BASE * Math.pow(2, reconnectAttemptsRef.current), 30000);
    reconnectAttemptsRef.current += 1;
    
    reconnectTimeoutRef.current = setTimeout(() => {
      console.log(`Attempting to reconnect (${reconnectAttemptsRef.current}/${maxReconnectAttempts})`);
      connect();
    }, delay);
  }, [connect]);

  const disconnect = useCallback(() => {
    clearReconnectTimeout();
    
    if (clientRef.current?.connected) {
      clientRef.current.deactivate();
    }
    
    clientRef.current = null;
    setConnectionState('DISCONNECTED');
    setIsConnecting(false);
    reconnectAttemptsRef.current = 0;
  }, [clearReconnectTimeout]);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    connectionState,
    messages,
    isConnecting,
    connect,
    disconnect,
    clearMessages,
    canReconnect: reconnectAttemptsRef.current < maxReconnectAttempts,
  };
};