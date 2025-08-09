import { config } from './config';

export interface WebSocketMessage {
  type: string;
  data: any;
}

export interface ResearchProgress {
  session_id: string;
  status: 'starting' | 'in_progress' | 'completed' | 'error';
  message?: string;
  progress?: number;
  current_query?: string;
  total_queries?: number;
}

export interface ResearchCompleted {
  session_id: string;
  status: 'completed';
  results: any[];
  total_sources: number;
  findings: {
    summary: string;
    keyFindings: string[];
    sources: any[];
    recommendations: string[];
  };
}

export interface ChatStreamChunk {
  session_id: string;
  chunk: string;
  is_complete: boolean;
}

export interface ChatStreamCompleted {
  session_id: string;
  full_response: string;
  actions: {
    startResearch?: boolean;
    startGeneration?: boolean;
    showResearchCanvas?: boolean;
  };
  metadata: {
    topic?: string;
    slideCount?: number;
    audience?: string;
    isDirectRequest?: boolean;
  };
}

class WebSocketService {
  private socket: any = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private eventListeners: Map<string, Function[]> = new Map();
  private isConnecting = false;
  private isConnectedState = false;

  constructor() {
    this.connect();
  }

  private getWebSocketUrl(): string {
    const backendUrl = config.backendUrl || 'http://localhost:5000';
    // Use the same URL as the backend, Socket.IO will handle the WebSocket upgrade
    return backendUrl;
  }

  private connect(): void {
    if (this.isConnecting || this.socket?.connected) {
      return;
    }

    this.isConnecting = true;
    
    try {
      // Import socket.io-client dynamically to avoid SSR issues
      import('socket.io-client').then(({ io }) => {
        console.log('🔌 Attempting to connect to:', this.getWebSocketUrl());
        
        this.socket = io(this.getWebSocketUrl(), {
          transports: ['polling', 'websocket'],
          timeout: 20000,
          reconnection: true,
          reconnectionAttempts: this.maxReconnectAttempts,
          reconnectionDelay: this.reconnectDelay,
          forceNew: true,
          upgrade: true,
          rememberUpgrade: false
        });

        this.setupEventListeners();
        this.isConnecting = false;
      }).catch((error) => {
        console.error('Failed to load socket.io-client:', error);
        this.isConnecting = false;
      });
    } catch (error) {
      console.error('WebSocket connection failed:', error);
      this.isConnecting = false;
    }
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('🔌 WebSocket connected successfully');
      console.log('🔌 Socket ID:', this.socket.id);
      this.reconnectAttempts = 0;
      this.isConnectedState = true;
      this.emit('connected', { status: 'connected' });
    });

    this.socket.on('disconnect', (reason: string) => {
      console.log('🔌 WebSocket disconnected:', reason);
      this.isConnectedState = false;
      this.emit('disconnected', { reason });
    });

    this.socket.on('connect_error', (error: any) => {
      console.error('🔌 WebSocket connection error:', error);
      console.error('🔌 Error details:', {
        message: error.message,
        description: error.description,
        context: error.context
      });
      this.reconnectAttempts++;
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('🔌 Max reconnection attempts reached');
        this.emit('connection_failed', { error: 'Max reconnection attempts reached' });
      } else {
        console.log(`🔌 Reconnection attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
      }
    });

    // Research events
    this.socket.on('research_started', (data: any) => {
      console.log('🔬 Research started:', data);
      this.emit('research_started', data);
    });

    this.socket.on('research_progress', (data: ResearchProgress) => {
      console.log('🔬 Research progress:', data);
      this.emit('research_progress', data);
    });

    this.socket.on('research_completed', (data: ResearchCompleted) => {
      console.log('🔬 Research completed:', data);
      this.emit('research_completed', data);
    });

    this.socket.on('research_error', (data: any) => {
      console.error('🔬 Research error:', data);
      this.emit('research_error', data);
    });

    // Chat events
    this.socket.on('chat_stream_started', (data: any) => {
      console.log('💬 Chat stream started:', data);
      this.emit('chat_stream_started', data);
    });

    this.socket.on('chat_stream_chunk', (data: ChatStreamChunk) => {
      console.log('💬 Chat stream chunk:', data);
      this.emit('chat_stream_chunk', data);
    });

    this.socket.on('chat_stream_completed', (data: ChatStreamCompleted) => {
      console.log('💬 Chat stream completed:', data);
      this.emit('chat_stream_completed', data);
    });

    this.socket.on('chat_error', (data: any) => {
      console.error('💬 Chat error:', data);
      this.emit('chat_error', data);
    });

    // Session events
    this.socket.on('session_joined', (data: any) => {
      console.log('📋 Session joined:', data);
      this.emit('session_joined', data);
    });
  }

  public isConnected(): boolean {
    const connected = this.socket?.connected || this.isConnectedState;
    console.log('🔌 isConnected check:', connected, 'socket:', !!this.socket, 'state:', this.isConnectedState);
    return connected;
  }

  public joinSession(sessionId: string): void {
    if (this.isConnected()) {
      this.socket.emit('join_session', { session_id: sessionId });
    }
  }

  public leaveSession(sessionId: string): void {
    if (this.isConnected()) {
      this.socket.emit('leave_session', { session_id: sessionId });
    }
  }

  public startResearch(data: {
    session_id: string;
    topic: string;
    context?: string;
    user_email?: string;
  }): void {
    if (this.isConnected()) {
      this.socket.emit('start_research', data);
    } else {
      console.error('WebSocket not connected');
    }
  }

  public sendChatMessage(data: {
    session_id: string;
    message: string;
    conversation_history?: any[];
    user_email?: string;
  }): void {
    console.log('🔌 Attempting to send chat message, connected:', this.isConnected());
    if (this.isConnected()) {
      console.log('🔌 Sending chat message:', data);
      this.socket.emit('chat_message', data);
    } else {
      console.error('❌ WebSocket not connected, cannot send message');
      // Try to reconnect and retry after a short delay
      this.connect();
      setTimeout(() => {
        if (this.isConnected()) {
          console.log('🔌 Retrying chat message after reconnection');
          this.socket.emit('chat_message', data);
        } else {
          console.error('❌ Still not connected after retry');
        }
      }, 1000);
    }
  }

  public waitForConnection(): Promise<void> {
    return new Promise((resolve) => {
      if (this.isConnected()) {
        resolve();
        return;
      }
      
      const checkConnection = () => {
        if (this.isConnected()) {
          resolve();
        } else {
          setTimeout(checkConnection, 100);
        }
      };
      
      checkConnection();
    });
  }

  public on(event: string, callback: Function): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)!.push(callback);
  }

  public off(event: string, callback?: Function): void {
    if (!callback) {
      this.eventListeners.delete(event);
    } else {
      const listeners = this.eventListeners.get(event);
      if (listeners) {
        const index = listeners.indexOf(callback);
        if (index > -1) {
          listeners.splice(index, 1);
        }
      }
    }
  }

  private emit(event: string, data: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

// Create singleton instance
export const websocketService = new WebSocketService();

// Export for use in components
export default websocketService;
