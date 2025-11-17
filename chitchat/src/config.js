// Configuration for ChitChat application
const config = {
  // Development configuration
  development: {
    signalingServer: 'ws://localhost:3000',
    signalingServerHttp: 'http://localhost:3000'
  },
  
  // Production configuration - same domain for both frontend and signaling
  production: {
    signalingServer: 'wss://traxfox.com',
    signalingServerHttp: 'https://traxfox.com'
  }
};

// Determine current environment
const isDevelopment = process.env.NODE_ENV === 'development' || 
                     window.location.hostname === 'localhost' || 
                     window.location.hostname === '127.0.0.1';

// Export the appropriate configuration
export const currentConfig = isDevelopment ? config.development : config.production;

// Export individual values for convenience
export const { signalingServer, signalingServerHttp } = currentConfig;

// Export environment info
export const isDev = isDevelopment;

// Helper function to get WebSocket URL with protocol detection
export const getWebSocketUrl = () => {
  if (isDevelopment) {
    return signalingServer;
  }
  
  // For production, use the same protocol as the current page
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}`;
};

export default currentConfig;
