# Configuración del Backend y Frontend

## 📋 Resumen de cambios en el Backend

El backend fue configurado con las siguientes mejoras:

### 🔐 Seguridad y CORS
- **CORS habilitado** - Permite requests desde cualquier origen
- **Headers permitidos** - Todos los headers necesarios están configurados
- **OPTIONS requests** - Permitidos sin autenticación en `SecurityConfig:32`

### 🛡️ Endpoints protegidos
- **`/api/productos/*`** - Agregados específicamente en `SecurityConfig:30`
- **Sin autenticación requerida** - Los endpoints funcionan sin usuario/contraseña

### 🔌 WebSocket mejorado
- **CORS configurado** - Acepta conexiones cross-origin
- **Timeouts optimizados** - Configuración mejorada para conexiones estables
- **`@CrossOrigin` agregado** - En `SyncController` para mayor compatibilidad

---

## 🔧 Configuración actualizada en el Frontend

### ✅ Cambios aplicados

#### 1. **Configuración centralizada**
Creado `src/config/api.config.ts` con:
- URLs de API y WebSocket
- Timeouts y configuraciones
- Headers estándar
- Endpoints definidos

#### 2. **URLs de WebSocket corregidas**
```typescript
// ANTES (incorrecto)
const WS_URL = 'https://proxy-custom-gaccel-syscom-production.up.railway.app/ws/sync';

// DESPUÉS (correcto)
const WS_URL = 'wss://proxy-custom-gaccel-syscom-production.up.railway.app/ws/sync';
```

#### 3. **Hooks actualizados**
- ✅ `useSyncApi.ts` - Usa configuración centralizada
- ✅ `useSyncWebSocket.ts` - URLs y timeouts corregidos
- ✅ `useSyncWebSocketEnhanced.ts` - Configuración unificada

### 📡 Endpoints disponibles

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| `POST` | `/api/productos/sync/start?enable=true` | Iniciar sincronización |
| `GET` | `/api/productos/sync/status` | Ver estado actual / Health check |
| `POST` | `/api/productos/sync/stop` | Detener sincronización |

**Nota**: No hay endpoint de health dedicado, se usa `/api/productos/sync/status` para verificar conectividad.

### 🔌 WebSocket configurado

```typescript
// URL del WebSocket
WS_URL: 'wss://proxy-custom-gaccel-syscom-production.up.railway.app/ws/sync'

// Topics disponibles
PROGRESS_TOPIC: '/topic/sync-progress'      // Progreso de sincronización
PROXY_LOADING_TOPIC: '/topic/proxy-loading' // Carga de proxies
```

---

## 🚀 Cómo usar

### 1. **Iniciar sincronización**
```typescript
const { startSync } = useSyncApi();
await startSync();
```

### 2. **Conectar WebSocket**
```typescript
const { connect } = useSyncWebSocket();
connect();
```

### 3. **Monitorear progreso**
```typescript
const { messages } = useSyncWebSocket();
// Los mensajes llegan automáticamente por WebSocket
```

### 4. **Actualizar proxies (NUEVO)**
```typescript
const { refreshProxies } = useProxyApi();
await refreshProxies();
```

### 5. **Monitorear carga de proxies**
```typescript
const { connect, stats, currentMessage } = useProxyLoadingWebSocket();
connect();
// Recibe notificaciones en tiempo real de la carga
```

---

## 🔧 Configuración adicional

### Si cambias el dominio del backend:

1. Actualiza `src/config/api.config.ts`:
```typescript
export const API_CONFIG = {
  BASE_URL: 'https://tu-nuevo-dominio.com',
  WS_URL: 'wss://tu-nuevo-dominio.com/ws/sync',
  // ... resto de configuración
}
```

2. Los cambios se aplicarán automáticamente a todos los hooks.

### Para desarrollo local:

```typescript
// Para desarrollo local
BASE_URL: 'http://localhost:8080',
WS_URL: 'ws://localhost:8080/ws/sync',
```

---

## ✅ Verificación

Para verificar que todo funciona correctamente:

1. **API funcionando**: Los endpoints responden sin errores 403
2. **WebSocket conectado**: No hay errores de timeout
3. **CORS resuelto**: No hay errores de cross-origin
4. **Progreso en tiempo real**: Los mensajes llegan correctamente

---

## 🔧 Problema resuelto: `/actuator/health` 

### ❌ **El problema**
El endpoint `http://localhost:5173/actuator/health` devolvía **304 Not Modified** porque:

1. **Ruta incorrecta**: El frontend intentaba acceder a `/actuator/health` en el puerto 5173 (frontend)
2. **Debería ir al backend**: `https://proxy-custom-gaccel-syscom-production.up.railway.app/actuator/health`
3. **Rutas relativas**: El `healthService` usaba rutas relativas que no apuntaban al backend

### ✅ **La solución**

```typescript
// ❌ ANTES (incorrecto)
const response = await fetch('/actuator/health');

// ✅ DESPUÉS (correcto)
const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ACTUATOR_HEALTH}`);
```

### 🔧 **Cambios aplicados**
1. **healthService.ts** - Actualizado para usar URLs absolutas del backend
2. **SSLConfigPanel.tsx** - Corregido para usar configuración centralizada
3. **api.config.ts** - Agregados endpoints `/health` y `/actuator/health`

### 📡 **Endpoints de salud configurados**

| Endpoint | URL completa | Función |
|----------|-------------|---------|
| `/health` | `https://backend.com/health` | Health check básico |
| `/actuator/health` | `https://backend.com/actuator/health` | Health check detallado |

---

## 🐛 Resolución de problemas

### Error 403 en OPTIONS
- ✅ **Resuelto** - OPTIONS requests permitidos sin autenticación

### WebSocket timeout
- ✅ **Resuelto** - Timeouts optimizados y configuración mejorada

### Errores de CORS
- ✅ **Resuelto** - CORS configurado para cualquier origen

### Conexión fallida
- ✅ **Mejorado** - Sistema de reconexión automática implementado

### Status 304 en `/actuator/health`
- ✅ **Resuelto** - healthService ahora usa URLs absolutas del backend

---

## 🆕 **NUEVO: Proxy Loading en Tiempo Real**

### 🔧 **¿Qué es?**
Sistema de notificaciones WebSocket para monitorear la carga de proxies desde 7 fuentes diferentes.

### 📡 **Nuevo WebSocket Topic**
```typescript
// Topic para recibir notificaciones de proxy loading
PROXY_LOADING_TOPIC: '/topic/proxy-loading'
```

### 🔄 **Estructura de mensajes**
```typescript
{
  "type": "PROXY_LOADING",
  "status": "STARTED|SOURCE_COMPLETED|COMPLETED|ERROR",
  "totalSources": 7,
  "completedSources": 3,
  "totalProxies": 1250,
  "loadedProxies": 850,
  "percentage": 42.8,
  "message": "Fuente 3/7 completada: +180 proxies",
  "timestamp": "2025-01-13T08:54:10"
}
```

### 🎯 **Estados del proceso**
- **STARTED**: Inicio de carga (7 fuentes)
- **SOURCE_COMPLETED**: Cada fuente completada
- **COMPLETED**: Proceso terminado con estadísticas finales
- **ERROR**: Error crítico en el proceso

### 📊 **Nuevo endpoint**
```typescript
// Endpoint actualizado que devuelve JSON con info del WebSocket
POST /api/proxy/refresh
```

### 🎨 **Componentes implementados**
1. **`useProxyLoadingWebSocket`** - Hook para WebSocket de proxy loading
2. **`useProxyApi`** - Hook para API de proxy refresh
3. **`ProxyLoadingPanel`** - Componente UI para mostrar progreso
4. **Integración en `SyncDashboard`** - Panel agregado al dashboard principal

### 🚀 **Uso en el frontend**
```typescript
// Conectar al WebSocket para proxy loading
const { connect, stats, currentMessage, proxyLoadingState } = useProxyLoadingWebSocket();

// Iniciar carga de proxies
const { refreshProxies } = useProxyApi();
await refreshProxies();

// Estados disponibles
switch(proxyLoadingState) {
  case 'LOADING':
    // Mostrar "Cargando proxies..."
    break;
  case 'COMPLETED':
    // "Carga completada: X proxies de Y fuentes"
    break;
  case 'ERROR':
    // Mostrar error
    break;
}
```

### ✅ **Características**
- **Backward compatible** - Frontend actual sigue funcionando
- **Opcional** - Las notificaciones son para mejorar UX
- **Tiempo real** - Progreso actualizado instantáneamente
- **Estadísticas detalladas** - Fuentes, proxies, porcentaje, duración
- **Reconexión automática** - Manejo robusto de conexiones
- **UI intuitiva** - Panel expandible con controles

### 🔧 **Configuración**
Todo está pre-configurado en `src/config/api.config.ts`:
```typescript
PROXY_LOADING_TOPIC: '/topic/proxy-loading',
ENDPOINTS: {
  PROXY_REFRESH: '/api/proxy/refresh',
  // ... otros endpoints
}
``` 