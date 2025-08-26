import toast from 'react-hot-toast';

export interface SSLError {
  type: 'SSL_CERTIFICATE' | 'SSL_HANDSHAKE' | 'FORBIDDEN' | 'CONNECTION' | 'UNKNOWN';
  message: string;
  userFriendlyMessage: string;
  canRetry: boolean;
}

export const errorHandlingService = {
  handleSSLError(error: any): SSLError {
    const errorMessage = error.message || error.toString();
    const status = error.status || error.response?.status;

    if (errorMessage.includes('SSL') || errorMessage.includes('certificate')) {
      return {
        type: 'SSL_CERTIFICATE',
        message: errorMessage,
        userFriendlyMessage: 'Error de certificados SSL - Verificando configuración...',
        canRetry: true
      };
    }

    if (errorMessage.includes('handshake') || errorMessage.includes('TLS')) {
      return {
        type: 'SSL_HANDSHAKE',
        message: errorMessage,
        userFriendlyMessage: 'Error en la conexión SSL - Reintentando con configuración permisiva...',
        canRetry: true
      };
    }

    if (status === 403) {
      return {
        type: 'FORBIDDEN',
        message: errorMessage,
        userFriendlyMessage: 'Acceso denegado - Verificando permisos y certificados...',
        canRetry: true
      };
    }

    if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
      return {
        type: 'CONNECTION',
        message: errorMessage,
        userFriendlyMessage: 'Error de conexión - Verificando conectividad...',
        canRetry: true
      };
    }

    return {
      type: 'UNKNOWN',
      message: errorMessage,
      userFriendlyMessage: 'Error desconocido - Reintentando...',
      canRetry: false
    };
  },

  async retryWithFallback<T>(
    primaryFn: () => Promise<T>,
    fallbackFn?: () => Promise<T>,
    maxRetries: number = 3
  ): Promise<T> {
    let lastError: any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await primaryFn();
      } catch (error) {
        lastError = error;
        const sslError = this.handleSSLError(error);
        
        if (attempt === maxRetries) {
          toast.error(`${sslError.userFriendlyMessage} (Intento ${attempt}/${maxRetries})`);
          
          if (fallbackFn && sslError.canRetry) {
            try {
              toast.loading('Intentando conexión alternativa...');
              const result = await fallbackFn();
              toast.dismiss();
              toast.success('Conexión establecida con método alternativo');
              return result;
            } catch (fallbackError) {
              toast.dismiss();
              toast.error('Todos los métodos de conexión fallaron');
              throw fallbackError;
            }
          }
          throw error;
        } else if (sslError.canRetry) {
          toast.loading(`${sslError.userFriendlyMessage} (Intento ${attempt}/${maxRetries})`);
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
          toast.dismiss();
        } else {
          throw error;
        }
      }
    }

    throw lastError;
  },

  showConnectionError(error: SSLError): void {
    const toastOptions = {
      duration: 5000,
      style: {
        background: '#FEF2F2',
        border: '1px solid #FECACA',
        color: '#DC2626',
      },
    };

    switch (error.type) {
      case 'SSL_CERTIFICATE':
        toast.error('🔒 ' + error.userFriendlyMessage, toastOptions);
        break;
      case 'SSL_HANDSHAKE':
        toast.error('🤝 ' + error.userFriendlyMessage, toastOptions);
        break;
      case 'FORBIDDEN':
        toast.error('🚫 ' + error.userFriendlyMessage, toastOptions);
        break;
      case 'CONNECTION':
        toast.error('🌐 ' + error.userFriendlyMessage, toastOptions);
        break;
      default:
        toast.error('⚠️ ' + error.userFriendlyMessage, toastOptions);
    }
  }
}; 