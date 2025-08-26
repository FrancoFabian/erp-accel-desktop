import { useState, useRef, useCallback, useEffect } from 'react';
import { Client } from '@stomp/stompjs';
import { ProxyLoadingMessage, ConnectionState, ProxyLoadingState, ProxyLoadingStats } from '../types/sync.types';
import { createStompClient } from '../utils/websocket.utils';
import { API_CONFIG } from '../config/api.config';

export const useProxyLoadingWebSocket = () => {
  const [connectionState, setConnectionState] = useState<ConnectionState>('DISCONNECTED');
  const [proxyLoadingState, setProxyLoadingState] = useState<ProxyLoadingState>('IDLE');
  const [messages, setMessages] = useState<ProxyLoadingMessage[]>([]);
  const [stats, setStats] = useState<ProxyLoadingStats>({
    totalSources: 0,
    completedSources: 0,
    totalProxies: 0,
    loadedProxies: 0,
    percentage: 0,
  });
  const [isConnecting, setIsConnecting] = useState(false);
  const [currentMessage, setCurrentMessage] = useState<string>('');
  
  const clientRef = useRef<Client | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = API_CONFIG.TIMEOUTS.MAX_RECONNECT_ATTEMPTS;

  const addMessage = useCallback((message: ProxyLoadingMessage) => {
    setMessages(prev => {
      const newMessages = [...prev, message];
      return newMessages.slice(-50); // Keep last 50 messages
    });

    // Update stats based on message
    setStats(prev => ({
      ...prev,
      totalSources: message.totalSources || prev.totalSources,
      completedSources: message.completedSources || prev.completedSources,
      totalProxies: message.totalProxies || prev.totalProxies,
      loadedProxies: message.loadedProxies || prev.loadedProxies,
      percentage: message.percentage || prev.percentage,
    }));

    // Update current message
    setCurrentMessage(message.message || '');

    // Update loading state
    switch (message.status) {
      case 'STARTED':
        setProxyLoadingState('LOADING');
        setStats(prev => ({ ...prev, startTime: new Date() }));
        break;
      case 'SOURCE_COMPLETED':
        setProxyLoadingState('LOADING');
        break;
      case 'COMPLETED':
        setProxyLoadingState('COMPLETED');
        setStats(prev => ({ 
          ...prev, 
          endTime: new Date(),
          duration: prev.startTime ? (new Date().getTime() - prev.startTime.getTime()) / 1000 : 0
        }));
        break;
      case 'ERROR':
        setProxyLoadingState('ERROR');
        break;
    }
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
        console.log('STOMP connected for proxy loading');
        setConnectionState('CONNECTED');
        setIsConnecting(false);
        reconnectAttemptsRef.current = 0;

        // Subscribe to proxy loading updates
        client.subscribe(API_CONFIG.PROXY_LOADING_TOPIC, (message) => {
          try {
            const proxyData: ProxyLoadingMessage = JSON.parse(message.body);
            addMessage(proxyData);
          } catch (error) {
            console.error('Error parsing proxy loading WebSocket message:', error);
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
  }, [connect, maxReconnectAttempts]);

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
    setCurrentMessage('');
  }, []);

  const resetStats = useCallback(() => {
    setStats({
      totalSources: 0,
      completedSources: 0,
      totalProxies: 0,
      loadedProxies: 0,
      percentage: 0,
    });
    setProxyLoadingState('IDLE');
    clearMessages();
  }, [clearMessages]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    connectionState,
    proxyLoadingState,
    messages,
    stats,
    currentMessage,
    isConnecting,
    connect,
    disconnect,
    clearMessages,
    resetStats,
    canReconnect: reconnectAttemptsRef.current < maxReconnectAttempts,
  };
}; 