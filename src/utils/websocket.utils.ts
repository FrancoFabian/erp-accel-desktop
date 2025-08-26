import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

export const createStompClient = (url: string) => {
  const client = new Client({
    webSocketFactory: () => new SockJS(url),
    connectHeaders: {},
    debug: (str) => {
      console.log('STOMP Debug:', str);
    },
    reconnectDelay: 5000,
    heartbeatIncoming: 4000,
    heartbeatOutgoing: 4000,
    maxWebSocketChunkSize: 8192,
  });

  return client;
};

export const formatDuration = (seconds: number): string => {
  if (seconds < 60) {
    return `${Math.round(seconds)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.round(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

export const formatTimeEstimate = (seconds?: number): string => {
  if (!seconds || seconds <= 0) return 'Calculando...';
  return `~${formatDuration(seconds)} restantes`;
};