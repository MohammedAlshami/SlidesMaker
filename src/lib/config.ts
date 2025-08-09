// Configuration for the application
export const config = {
  // Backend API configuration
  backend: {
    // Flask backend URL - change this to your Flask server URL
    baseUrl: process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000',
    apiVersion: 'v1',
    endpoints: {
      chat: '/api/v1/chat',
      research: '/api/v1/research',
      presentations: '/api/v1/presentations',
      sessions: '/api/v1/sessions',
      templates: '/api/v1/templates',
      auth: '/api/v1/auth',
      health: '/health'
    }
  },
  
  // Frontend configuration
  frontend: {
    baseUrl: process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000'
  },
  
  // Default user (for development)
  defaultUser: {
    email: process.env.NEXT_PUBLIC_DEFAULT_USER_EMAIL || 'admin@example.com'
  },
  
  // Backend URL for WebSocket (alias for backward compatibility)
  backendUrl: process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000'
};

// Helper function to get full backend URL
export function getBackendUrl(endpoint: string): string {
  return `${config.backend.baseUrl}${endpoint}`;
}

// Helper function to get API path (relative to base URL)
export function getApiPath(endpoint: string): string {
  return `/api/${config.backend.apiVersion}${endpoint}`;
}

// Helper function to get full API URL (for backward compatibility)
export function getApiUrl(endpoint: string): string {
  return getBackendUrl(getApiPath(endpoint));
} 